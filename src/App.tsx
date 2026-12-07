/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { useState } from 'react';
import { AuthModal } from './components/AuthModal.tsx';
import { DashboardShell } from './components/dashboard/DashboardShell.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { LandingPage } from './components/landing/LandingPage.tsx';
import { api } from './lib/api.ts';
import type { WorkspaceSnapshot } from './types.ts';

export default function App() {
  const [token, setToken] = useState<string | null>(null);
  const [workspace, setWorkspace] = useState<WorkspaceSnapshot | null>(null);
  const [view, setView] = useState<'landing' | 'dashboard'>('landing');
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [selectedPlan, setSelectedPlan] = useState<string | null>(null);
  const [demoLoading, setDemoLoading] = useState(false);

  const handleLaunchDemo = async () => {
    if (token && workspace) {
      setView('dashboard');
      window.scrollTo({ top: 0, behavior: 'auto' });
      return;
    }
    setDemoLoading(true);
    try {
      const res = await api.loginDemo();
      setToken(res.token);
      setWorkspace(res.workspace);
      setView('dashboard');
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
    setToken(nextToken);
    setWorkspace(nextWorkspace);
    setAuthModalOpen(false);
    setView('dashboard');
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleSignOut = () => {
    setToken(null);
    setWorkspace(null);
    setView('landing');
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
      <AnimatePresence mode="wait">
        {view === 'dashboard' && token && workspace ? (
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
