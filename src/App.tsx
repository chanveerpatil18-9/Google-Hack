/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { useCallback, useEffect, useState } from 'react';
import { AuthModal } from './components/AuthModal.tsx';
import { DashboardShell } from './components/dashboard/DashboardShell.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { LandingPage } from './components/landing/LandingPage.tsx';
import { ApiRequestError, api } from './lib/api.ts';
import type { WorkspaceSnapshot } from './types.ts';

const AUTH_TOKEN_KEY = 'marketmate.authToken';

export default function App() {
  const [token, setToken] = useState<string | null>(null);
  const [workspace, setWorkspace] = useState<WorkspaceSnapshot | null>(null);
  const [view, setView] = useState<'landing' | 'dashboard'>('landing');
  const [sessionStatus, setSessionStatus] = useState<'restoring' | 'ready' | 'error'>(
    () => (localStorage.getItem(AUTH_TOKEN_KEY) ? 'restoring' : 'ready'),
  );
  const [sessionError, setSessionError] = useState<string | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [selectedPlan, setSelectedPlan] = useState<string | null>(null);
  const [demoLoading, setDemoLoading] = useState(false);

  const restoreSession = useCallback(async () => {
    const savedToken = localStorage.getItem(AUTH_TOKEN_KEY);
    if (!savedToken) {
      setSessionStatus('ready');
      return;
    }

    setSessionStatus('restoring');
    setSessionError(null);
    try {
      const savedWorkspace = await api.getWorkspace(savedToken);
      setToken(savedToken);
      setWorkspace(savedWorkspace);
      setView('dashboard');
      setSessionStatus('ready');
    } catch (error) {
      if (error instanceof ApiRequestError && error.status === 401) {
        localStorage.removeItem(AUTH_TOKEN_KEY);
        setToken(null);
        setWorkspace(null);
        setView('landing');
        setAuthMode('login');
        setAuthModalOpen(true);
        setSessionStatus('ready');
        return;
      }
      setSessionError(
        error instanceof Error ? error.message : 'Unable to restore your saved workspace.',
      );
      setSessionStatus('error');
    }
  }, []);

  useEffect(() => {
    void restoreSession();
  }, [restoreSession]);

  const handleLaunchDemo = async () => {
    if (token && workspace) {
      setView('dashboard');
      window.scrollTo({ top: 0, behavior: 'auto' });
      return;
    }
    setDemoLoading(true);
    try {
      const res = await api.loginDemo();
      handleAuthenticated(res.token, res.workspace);
      window.scrollTo({ top: 0, behavior: 'auto' });
    } catch {
      setAuthMode('login');
      setAuthModalOpen(true);
    } finally {
      setDemoLoading(false);
    }
  };

  const handleOpenAuth = (mode: 'login' | 'register', plan?: string) => {
    if (token && workspace && mode === 'login') {
      setView('dashboard');
      window.scrollTo({ top: 0, behavior: 'auto' });
      return;
    }
    setAuthMode(mode);
    setSelectedPlan(plan ?? null);
    setAuthModalOpen(true);
  };

  const handleAuthenticated = (nextToken: string, nextWorkspace: WorkspaceSnapshot) => {
    localStorage.setItem(AUTH_TOKEN_KEY, nextToken);
    setToken(nextToken);
    setWorkspace(nextWorkspace);
    setSessionStatus('ready');
    setSessionError(null);
    setAuthModalOpen(false);
    setView('dashboard');
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleSignOut = () => {
    localStorage.removeItem(AUTH_TOKEN_KEY);
    setToken(null);
    setWorkspace(null);
    setView('landing');
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
      <AnimatePresence mode="wait">
        {sessionStatus !== 'ready' ? (
          <motion.main
            key="session-restore"
            className="min-h-screen bg-[#F5F2EB] text-[#171717] flex items-center justify-center p-6"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <div className="w-full max-w-md rounded-xl border border-[#E5E0D8] bg-white p-8 text-center">
              <h1 className="font-display text-xl font-semibold">
                {sessionStatus === 'restoring' ? 'Restoring your workspace' : 'Workspace unavailable'}
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-[#66625B]">
                {sessionStatus === 'restoring'
                  ? 'Checking your saved sign-in and loading your workspace.'
                  : sessionError}
              </p>
              {sessionStatus === 'error' && (
                <button
                  type="button"
                  onClick={() => void restoreSession()}
                  className="mt-5 rounded-lg bg-[#315BDB] px-4 py-2.5 text-sm font-semibold text-white"
                >
                  Retry
                </button>
              )}
            </div>
          </motion.main>
        ) : view === 'dashboard' && token && workspace ? (
          <motion.div
            key="dashboard"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
          >
            <DashboardShell
              token={token}
              workspace={workspace}
              onWorkspaceUpdate={(updater) =>
                setWorkspace((prev) => (prev ? updater(prev) : prev))
              }
              onExitToLanding={() => {
                setView('landing');
                window.scrollTo({ top: 0, behavior: 'auto' });
              }}
              onSignOut={handleSignOut}
            />
          </motion.div>
        ) : (
          <motion.div
            key="landing"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
          >
            <LandingPage
              onLaunchDemo={handleLaunchDemo}
              onOpenAuth={handleOpenAuth}
              demoLoading={demoLoading}
            />
          </motion.div>
        )}
      </AnimatePresence>

      <AuthModal
        open={authModalOpen}
        initialMode={authMode}
        selectedPlan={selectedPlan}
        onClose={() => setAuthModalOpen(false)}
        onAuthenticated={handleAuthenticated}
      />
      </MotionConfig>
    </ErrorBoundary>
  );
}
