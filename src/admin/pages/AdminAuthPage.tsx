import { useState, type FormEvent } from 'react';
import { Loader2, Lock } from 'lucide-react';
import { adminFetch, setAdminToken } from '../api.ts';

export interface AdminUser {
  id: string;
  email: string;
  name?: string;
  role: 'owner';
}

interface AdminAuthPageProps {
  needsSetup: boolean;
  onAuthenticated: (user: AdminUser) => void;
}

export function AdminAuthPage({ needsSetup, onAuthenticated }: AdminAuthPageProps) {
  const [name, setName] = useState('CacaoBloom Owner');
  const [email, setEmail] = useState('cacaobloom2026@gmail.com');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (needsSetup) {
      if (password.length < 10) {
        setError('Choose a strong owner password of at least 10 characters.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
    }

    try {
      setLoading(true);
      const endpoint = needsSetup ? '/api/admin/auth/setup' : '/api/admin/auth/login';
      const payload = needsSetup
        ? { name: name.trim(), email: email.trim(), password }
        : { email: email.trim(), password };

      const res = await adminFetch<{ token: string; admin: AdminUser }>(endpoint, {
        method: 'POST',
        body: JSON.stringify(payload),
      });

      setAdminToken(res.token);
      onAuthenticated(res.admin);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F6F4F0] px-4 py-12">
      <div className="w-full max-w-md rounded-md border border-[#E2DAD0] bg-white p-8 shadow-xs">
        <div className="flex flex-col gap-4 border-b border-[#EFEAE3] pb-5">
          <div className="flex items-center justify-between">
            <img
              src="/assets/aistudio/logo_fbf7b000.jpeg"
              alt="CacaoBloom Logo"
              className="h-9 w-auto max-w-[150px] object-contain"
            />
            <div className="flex h-9 w-9 items-center justify-center rounded-md bg-[#241610] text-[#C8A56B]">
              <Lock className="h-4 w-4" strokeWidth={1.75} />
            </div>
          </div>
          <div>
            <h1 className="font-display text-xl font-semibold text-[#241610]">
              Owner Portal
            </h1>
            <p className="text-xs text-[#6D4735]">
              {needsSetup ? 'First-time owner account setup' : 'Authorized owner sign-in'}
            </p>
          </div>
        </div>

        {needsSetup && (
          <p className="mt-4 rounded bg-[#FAF7F2] px-3.5 py-2.5 text-xs leading-relaxed text-[#513426]">
            No owner password is set yet. Create your owner credentials below to lock this
            portal. Once saved, setup closes permanently. You can also configure{' '}
            <code className="font-mono">ADMIN_EMAIL</code> and{' '}
            <code className="font-mono">ADMIN_PASSWORD</code> in server environment variables.
          </p>
        )}

        {error && (
          <div className="mt-4 rounded-md border border-[#DC2626]/30 bg-[#FEF2F2] p-3 text-xs text-[#991B1B]">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {needsSetup && (
            <label className="block text-xs font-medium text-[#513426]">
              Owner Name
              <input
                required
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1.5 min-h-[42px] w-full rounded-md border border-[#E2DAD0] bg-[#FAF7F2] px-3 text-sm text-[#241610] focus:border-[#B08A4E] focus:outline-none"
              />
            </label>
          )}

          <label className="block text-xs font-medium text-[#513426]">
            Owner Email
            <input
              required
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1.5 min-h-[42px] w-full rounded-md border border-[#E2DAD0] bg-[#FAF7F2] px-3 text-sm text-[#241610] focus:border-[#B08A4E] focus:outline-none"
            />
          </label>

          <label className="block text-xs font-medium text-[#513426]">
            Password
            <input
              required
              type="password"
              autoComplete={needsSetup ? 'new-password' : 'current-password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={needsSetup ? 'Minimum 10 characters' : 'Enter password'}
              className="mt-1.5 min-h-[42px] w-full rounded-md border border-[#E2DAD0] bg-[#FAF7F2] px-3 text-sm text-[#241610] focus:border-[#B08A4E] focus:outline-none"
            />
          </label>

          {needsSetup && (
            <label className="block text-xs font-medium text-[#513426]">
              Confirm Password
              <input
                required
                type="password"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter password"
                className="mt-1.5 min-h-[42px] w-full rounded-md border border-[#E2DAD0] bg-[#FAF7F2] px-3 text-sm text-[#241610] focus:border-[#B08A4E] focus:outline-none"
              />
            </label>
          )}

          <button
            type="submit"
            disabled={loading}
            className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-md bg-[#241610] px-5 py-2.5 text-sm font-semibold text-[#FAF7F2] transition-colors hover:bg-[#3A241A] disabled:opacity-60 cursor-pointer"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>{needsSetup ? 'Create Owner Account' : 'Sign In'}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
