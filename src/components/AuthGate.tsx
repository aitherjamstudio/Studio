import React from 'react';
import { Clapperboard, Lock, LogIn } from 'lucide-react';
import { ADMIN_EMAIL } from '../db/firebase';
import { useAuth } from '../state/AuthContext';

export const AuthGate: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { loading, isAuthorized, error, signInWithGoogle } = useAuth();

  if (loading) {
    return (
      <div className="auth-screen">
        <div className="auth-card" style={{ textAlign: 'center' }}>
          <div className="brand-mark" style={{ width: 42, height: 42, margin: '0 auto 14px' }}>
            <Clapperboard size={20} />
          </div>
          <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: 13.5 }}>
            Verifying studio access…
          </p>
        </div>
      </div>
    );
  }

  if (!isAuthorized) {
    return (
      <div className="auth-screen">
        <div className="auth-card">
          <div className="auth-brand">
            <div className="brand-mark" style={{ width: 40, height: 40 }}>
              <Clapperboard size={20} />
            </div>
            <div>
              <h1 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>AitherJam Film Studio</h1>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                Private Production Workspace
              </div>
            </div>
          </div>

          <p className="auth-desc">
            This studio workspace is locked to the authorized admin account. Sign in with Google to
            continue.
          </p>

          <div className="auth-admin-pill">
            <Lock size={13} style={{ color: 'var(--accent)', flexShrink: 0 }} />
            <span>{ADMIN_EMAIL}</span>
          </div>

          {error && (
            <div className="auth-error" role="alert">
              {error}
            </div>
          )}

          <button
            type="button"
            className="btn btn-primary auth-signin-btn"
            onClick={() => void signInWithGoogle()}
          >
            <LogIn size={16} />
            <span>Sign in with Google</span>
          </button>

          <p
            style={{
              margin: '4px 0 0',
              fontSize: 11,
              color: 'var(--text-muted)',
              textAlign: 'center',
              lineHeight: 1.45,
            }}
          >
            © 2026 AitherjamStudio. All rights reserved. Unauthorized copying or use of this code
            without written permission is strictly prohibited and subject to monetary penalties and
            legal action.
          </p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
};
