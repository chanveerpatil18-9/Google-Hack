import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowRight, X } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { api } from '../lib/api.ts';
import type { WorkspaceSnapshot } from '../types.ts';

interface AuthModalProps {
  open: boolean;
  initialMode?: 'login' | 'register';
  selectedPlan?: string | null;
  onClose: () => void;
  onAuthenticated: (token: string, workspace: WorkspaceSnapshot) => void;
}

export function AuthModal({
  open,
  initialMode = 'login',
  selectedPlan,
  onClose,
  onAuthenticated,
}: AuthModalProps) {
  const prefersReduced = useReducedMotion();
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [name, setName] = useState('');

  useEffect(() => {
    if (!open) return;
    setMode(initialMode);
    setError(null);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, initialMode, onClose]);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [industry, setIndustry] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res =
        mode === 'login'
          ? await api.login(email, password)
          : await api.register({ name, email, password, businessName, industry });
      onAuthenticated(res.token, res.workspace);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleDemo = async () => {
    setError(null);
    setLoading(true);
    try {
      const res = await api.loginDemo();
      onAuthenticated(res.token, res.workspace);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not open demo workspace.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={prefersReduced ? { opacity: 1 } : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={prefersReduced ? { opacity: 0 } : { opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#171717]/65 backdrop-blur-xs p-4"
          onClick={onClose}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="auth-modal-title"
            initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 16, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.98 }}
            transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-[#FFFFFF] border border-[#E5E0D8] rounded-xl p-7 shadow-2xl text-[#171717]"
          >
            <div className="flex items-start justify-between gap-4 mb-6">
              <div>
                <p className="text-xs font-medium text-[#66625B] mb-1">
                  {selectedPlan ? `Selected tier · ${selectedPlan}` : 'MarketMate Workspace'}
                </p>
                <h2
                  id="auth-modal-title"
                  className="font-display text-2xl font-semibold tracking-tight"
                >
                  {mode === 'login' ? 'Sign in to your studio' : 'Create your brand workspace'}
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close modal"
                className="p-2 text-[#A7A29A] hover:text-[#171717] transition-colors rounded-lg focus-visible:outline-2 focus-visible:outline-[#315BDB]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-1 p-1 bg-[#F5F2EB] rounded-lg mb-6">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError(null);
                }}
                className={`py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                  mode === 'login'
                    ? 'bg-[#FFFFFF] text-[#171717] shadow-xs'
                    : 'text-[#66625B] hover:text-[#171717]'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setError(null);
                }}
                className={`py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                  mode === 'register'
                    ? 'bg-[#FFFFFF] text-[#171717] shadow-xs'
                    : 'text-[#66625B] hover:text-[#171717]'
                }`}
              >
                Create Account
              </button>
            </div>

            {error && (
              <div className="mb-4 px-3.5 py-2.5 text-xs font-medium text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] rounded-lg">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === 'register' && (
                <>
                  <div>
                    <label className="block text-xs font-medium text-[#292929] mb-1.5">
                      Your name
                    </label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Elena Vance"
                      className="w-full px-3.5 py-2.5 text-sm bg-[#FAF8F4] border border-[#E5E0D8] rounded-lg focus:outline-none focus:border-[#315BDB]"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-[#292929] mb-1.5">
                        Business name
                      </label>
                      <input
                        type="text"
                        value={businessName}
                        onChange={(e) => setBusinessName(e.target.value)}
                        placeholder="Atelier Solis"
                        className="w-full px-3.5 py-2.5 text-sm bg-[#FAF8F4] border border-[#E5E0D8] rounded-lg focus:outline-none focus:border-[#315BDB]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#292929] mb-1.5">
                        Category
                      </label>
                      <input
                        type="text"
                        value={industry}
                        onChange={(e) => setIndustry(e.target.value)}
                        placeholder="Consumer Goods"
                        className="w-full px-3.5 py-2.5 text-sm bg-[#FAF8F4] border border-[#E5E0D8] rounded-lg focus:outline-none focus:border-[#315BDB]"
                      />
                    </div>
                  </div>
                </>
              )}

              <div>
                <label className="block text-xs font-medium text-[#292929] mb-1.5">
                  Work email
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="founder@ateliersolis.com"
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FAF8F4] border border-[#E5E0D8] rounded-lg focus:outline-none focus:border-[#315BDB]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#292929] mb-1.5">
                  Password
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FAF8F4] border border-[#E5E0D8] rounded-lg focus:outline-none focus:border-[#315BDB]"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 px-4 bg-[#315BDB] hover:bg-[#2649B8] disabled:opacity-60 text-white text-sm font-semibold rounded-lg transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>{loading ? 'Opening workspace...' : mode === 'login' ? 'Sign In' : 'Create Workspace'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            <div className="mt-5 pt-5 border-t border-[#E5E0D8]">
              <button
                type="button"
                disabled={loading}
                onClick={handleDemo}
                className="w-full py-2.5 px-4 bg-[#F5F2EB] hover:bg-[#EAE5DA] text-[#171717] text-xs font-semibold rounded-lg transition-colors flex items-center justify-between cursor-pointer"
              >
                <span>Explore pre-populated demo studio (Atelier Solis)</span>
                <ArrowRight className="w-3.5 h-3.5 text-[#315BDB]" />
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
