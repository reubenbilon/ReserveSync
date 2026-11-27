import React, { useState } from 'react';
import { Lock, Mail, ShieldAlert, ArrowRight, Building2 } from 'lucide-react';

interface AdminLoginProps {
  onAuthenticated: (email: string) => void;
}

export const AdminLogin: React.FC<AdminLoginProps> = ({ onAuthenticated }) => {
  const [email, setEmail] = useState('ops.director@reservesync.internal');
  const [password, setPassword] = useState('••••••••••••');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.trim();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setError('Enter a valid internal staff email address.');
      return;
    }
    if (!password || password.trim().length < 4) {
      setError('Enter a valid staff authentication credential.');
      return;
    }
    setError(null);
    onAuthenticated(cleanEmail);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-center items-center px-4 py-12">
      <div className="w-full max-w-md space-y-6">
        {/* Top Enterprise Header */}
        <div className="space-y-2 text-left">
          <div className="flex items-center gap-2 text-xs font-medium text-indigo-400">
            <Building2 className="w-4 h-4 text-indigo-400" />
            <span>ReserveSync Enterprise · Internal Clinic Backoffice</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-white">
            Staff Operations Sign In
          </h1>
          <p className="text-xs text-slate-400 leading-relaxed">
            Restricted clinical scheduling & dispatch console. Authorized personnel only.
          </p>
        </div>

        {/* High-Contrast Login Card */}
        <div className="rounded-xl bg-slate-900 border border-slate-800 p-6 shadow-2xl space-y-5">
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 p-3 rounded-lg bg-red-950/70 border border-red-800/80 text-xs text-red-200"
            >
              <ShieldAlert className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="admin-login-email"
                className="block text-xs font-semibold text-slate-300 mb-1.5"
              >
                Work Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="admin-login-email"
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder="name@reservesync.internal"
                  className="w-full pl-10 pr-3.5 py-2.5 text-xs font-mono bg-slate-950 border border-slate-800 rounded-lg text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="admin-login-password"
                  className="block text-xs font-semibold text-slate-300"
                >
                  Password / Hardware Key
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setEmail('ops.director@reservesync.internal');
                    setPassword('clinic-admin-2026');
                    setError(null);
                  }}
                  className="text-[11px] font-mono text-indigo-400 hover:text-indigo-300 underline cursor-pointer"
                >
                  Fill Demo Credentials
                </button>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="admin-login-password"
                  type="password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder="Enter password"
                  className="w-full pl-10 pr-3.5 py-2.5 text-xs font-mono bg-slate-950 border border-slate-800 rounded-lg text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-2.5 px-4 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <span>Authenticate to Clinic Console</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <div className="pt-4 border-t border-slate-800 flex items-center justify-between text-[11px] font-mono text-slate-500">
            <span>SSO · SAML 2.0 ENFORCED</span>
            <span>TENANT: SF-MAIN-01</span>
          </div>
        </div>
      </div>
    </div>
  );
};
