import assert from 'node:assert/strict';
import fs from 'node:fs';
import type { AddressInfo } from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';

const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'marketmate-test-'));
process.env.NODE_ENV = 'test';
process.env.DATA_DIR = tempDir;
process.env.ALLOWED_ORIGINS = 'https://marketmate.vercel.app';

const { createApiApp } = await import('../server.ts');
const { signToken, verifyToken } = await import('../server/auth.ts');
const { getCampaignPerformanceSummary, initializeStore } = await import('../server/store.ts');
const { describeGeminiError } = await import('../server/gemini.ts');
const { ApiError } = await import('@google/genai');

let baseUrl = '';
let server: ReturnType<ReturnType<typeof createApiApp>['listen']>;

before(async () => {
  await initializeStore();
  const app = createApiApp();
  await new Promise<void>((resolve) => {
    server = app.listen(0, '127.0.0.1', () => {
      const addr = server.address() as AddressInfo;
      baseUrl = `http://127.0.0.1:${addr.port}`;
      resolve();
    });
  });
});

after(async () => {
  await new Promise<void>((resolve) => server.close(() => resolve()));
  fs.rmSync(tempDir, { recursive: true, force: true });
});

describe('MarketMate API security, auth, and CRUD integration', () => {
  it('returns a retryable service-unavailable response for Gemini 503 errors', () => {
    assert.deepEqual(
      describeGeminiError(new ApiError({ status: 503, message: 'upstream unavailable' })),
      { status: 503, message: 'Gemini is temporarily busy. Please try again shortly.' },
    );
  });

  it('returns health check status and security headers', async () => {
    const res = await fetch(`${baseUrl}/api/health`);
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(res.headers.get('x-powered-by'), null);
    const body = (await res.json()) as { status: string; service: string };
    assert.equal(body.status, 'ok');
    assert.equal(body.service, 'marketmate-api');
  });

  it('enforces allowlisted CORS for Vercel origin and rejects unknown origins on preflight', async () => {
    const okRes = await fetch(`${baseUrl}/api/health`, {
      method: 'OPTIONS',
      headers: { Origin: 'https://marketmate.vercel.app' },
    });
    assert.equal(okRes.status, 204);
    assert.equal(okRes.headers.get('access-control-allow-origin'), 'https://marketmate.vercel.app');

    const blockedRes = await fetch(`${baseUrl}/api/health`, {
      method: 'OPTIONS',
      headers: { Origin: 'https://evil-origin.example' },
    });
    assert.equal(blockedRes.status, 403);
    assert.equal(blockedRes.headers.get('access-control-allow-origin'), null);
  });

  it('rejects unauthenticated workspace access and tampered tokens', async () => {
    const unauth = await fetch(`${baseUrl}/api/workspace`);
    assert.equal(unauth.status, 401);

    const validToken = signToken('usr_demo_solis', 60_000);
    assert.equal(verifyToken(validToken), 'usr_demo_solis');
    assert.equal(verifyToken(`${validToken}tampered`), null);

    const expiredToken = signToken('usr_demo_solis', -1000);
    assert.equal(verifyToken(expiredToken), null);
  });

  it('supports demo workspace login, analytics timeframes, and waitlist validation', async () => {
    const badLead = await fetch(`${baseUrl}/api/leads`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'not-an-email', businessName: 'Test' }),
    });
    assert.equal(badLead.status, 400);

    const demoRes = await fetch(`${baseUrl}/api/auth/demo`, { method: 'POST' });
    assert.equal(demoRes.status, 200);
    const demoData = (await demoRes.json()) as {
      token: string;
      workspace: { business: { name: string }; products: unknown[] };
    };
    assert.ok(demoData.token);
    assert.equal(demoData.workspace.business.name, 'Atelier Solis Botanicals');
    assert.ok(demoData.workspace.products.length >= 3);

    const analyticsRes = await fetch(`${baseUrl}/api/analytics?timeframe=90D`, {
      headers: { Authorization: `Bearer ${demoData.token}` },
    });
    assert.equal(analyticsRes.status, 200);
    const analytics = (await analyticsRes.json()) as {
      timeframe: string;
      dataSource: string;
      hasPerformanceData: boolean;
      totals: { revenue: number };
    };
    assert.equal(analytics.timeframe, '90D');
    assert.equal(analytics.dataSource, 'sample');
    assert.equal(analytics.hasPerformanceData, true);
    assert.ok(analytics.totals.revenue > 0);
  });

  it('enforces user isolation and blocks mass-assignment fields on PATCH', async () => {
    const regA = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Founder Alpha',
        email: 'alpha@example.com',
        password: 'StrongPassword123',
        businessName: 'Alpha Goods',
      }),
    });
    assert.equal(regA.status, 201);
    const dataA = (await regA.json()) as { token: string; workspace: { user: { id: string } } };

    const emptyAnalyticsRes = await fetch(`${baseUrl}/api/analytics?timeframe=30D`, {
      headers: { Authorization: `Bearer ${dataA.token}` },
    });
    const emptyAnalytics = (await emptyAnalyticsRes.json()) as {
      dataSource: string;
      hasPerformanceData: boolean;
      totals: { revenue: number; spend: number; conversions: number };
    };
    assert.equal(emptyAnalytics.dataSource, 'none');
    assert.equal(emptyAnalytics.hasPerformanceData, false);
    assert.deepEqual(emptyAnalytics.totals, {
      revenue: 0,
      spend: 0,
      roas: 0,
      conversionRate: 0,
      avgOrderValue: 0,
      activeCustomers: 0,
      impressions: 0,
      clicks: 0,
      conversions: 0,
    });

    const campaignRes = await fetch(`${baseUrl}/api/campaigns`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${dataA.token}`,
      },
      body: JSON.stringify({ name: 'Measured Launch', channels: ['Instagram'] }),
    });
    assert.equal(campaignRes.status, 201);
    const campaign = (await campaignRes.json()) as { id: string };
    const invalidMetricRes = await fetch(`${baseUrl}/api/campaigns/${campaign.id}/metrics`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${dataA.token}`,
      },
      body: JSON.stringify({ channel: 'Instagram', impressions: 10, clicks: 11 }),
    });
    assert.equal(invalidMetricRes.status, 400);
    const metricRes = await fetch(`${baseUrl}/api/campaigns/${campaign.id}/metrics`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${dataA.token}`,
      },
      body: JSON.stringify({
        channel: 'Instagram',
        impressions: 1000,
        clicks: 80,
        sessions: 60,
        conversions: 5,
        spend: 20,
        revenue: 120,
      }),
    });
    assert.equal(metricRes.status, 201);
    const recordedAnalyticsRes = await fetch(`${baseUrl}/api/analytics?timeframe=30D`, {
      headers: { Authorization: `Bearer ${dataA.token}` },
    });
    const recordedAnalytics = (await recordedAnalyticsRes.json()) as {
      dataSource: string;
      hasPerformanceData: boolean;
      totals: { revenue: number; spend: number; conversions: number; impressions: number; clicks: number };
      channels: Array<{ channel: string; revenue: number; conversions: number }>;
    };
    assert.equal(recordedAnalytics.dataSource, 'recorded');
    assert.equal(recordedAnalytics.hasPerformanceData, true);
    assert.equal(recordedAnalytics.totals.revenue, 120);
    assert.equal(recordedAnalytics.totals.spend, 20);
    assert.equal(recordedAnalytics.totals.conversions, 5);
    assert.equal(recordedAnalytics.totals.impressions, 1000);
    assert.equal(recordedAnalytics.totals.clicks, 80);
    assert.deepEqual(recordedAnalytics.channels, [
      { channel: 'Instagram', sessions: 60, conversions: 5, spend: 20, revenue: 120, roas: 6 },
    ]);
    assert.deepEqual(await getCampaignPerformanceSummary(dataA.workspace.user.id), [
      {
        campaignId: campaign.id,
        channel: 'Instagram',
        source: 'manual',
        impressions: 1000,
        clicks: 80,
        sessions: 60,
        conversions: 5,
        spend: 20,
        revenue: 120,
      },
    ]);
    const updatedWorkspaceRes = await fetch(`${baseUrl}/api/workspace`, {
      headers: { Authorization: `Bearer ${dataA.token}` },
    });
    const updatedWorkspace = (await updatedWorkspaceRes.json()) as {
      campaigns: Array<{ id: string; spent: number; attributedRevenue: number; conversions: number }>;
    };
    assert.deepEqual(
      updatedWorkspace.campaigns.find((entry) => entry.id === campaign.id),
      { ...campaign, userId: dataA.workspace.user.id, spent: 20, attributedRevenue: 120, conversions: 5 },
    );

    const regB = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Founder Beta',
        email: 'beta@example.com',
        password: 'StrongPassword123',
        businessName: 'Beta Goods',
      }),
    });
    assert.equal(regB.status, 201);
    const dataB = (await regB.json()) as { token: string };

    const crossBusinessMetric = await fetch(`${baseUrl}/api/campaigns/${campaign.id}/metrics`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${dataB.token}`,
      },
      body: JSON.stringify({ channel: 'Instagram', clicks: 1 }),
    });
    assert.equal(crossBusinessMetric.status, 404);

    // Create product under User A
    const createProd = await fetch(`${baseUrl}/api/products`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${dataA.token}`,
      },
      body: JSON.stringify({ name: 'Ceramic Vessel', price: 95, marginPercent: 70 }),
    });
    assert.equal(createProd.status, 201);
    const product = (await createProd.json()) as { id: string; userId: string };

    // User B cannot update User A's product
    const crossUpdate = await fetch(`${baseUrl}/api/products/${product.id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${dataB.token}`,
      },
      body: JSON.stringify({ price: 1 }),
    });
    assert.equal(crossUpdate.status, 404);

    // Mass-assignment properties like userId or unexpected keys are stripped on PATCH
    const patchA = await fetch(`${baseUrl}/api/products/${product.id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${dataA.token}`,
      },
      body: JSON.stringify({
        price: 105,
        userId: 'usr_hijacked',
        injectedAdmin: true,
      }),
    });
    assert.equal(patchA.status, 200);
    const patched = (await patchA.json()) as Record<string, unknown>;
    assert.equal(patched.price, 105);
    assert.equal(patched.userId, dataA.workspace.user.id);
    assert.equal(patched.injectedAdmin, undefined);
  });
});
