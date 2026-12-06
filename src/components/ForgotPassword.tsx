'use client';

import { FormEvent, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

type Step = 'email' | 'verify' | 'reset' | 'success';

export default function ForgotPassword() {
  const pathname = usePathname();
  const loginHref = pathname.startsWith('/admin') ? '/admin/login' : '/user/login';
  const [step, setStep] = useState<Step>('email');
  const [identifier, setIdentifier] = useState('');
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const submitRequest = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    setMessage('');
    setLoading(true);

    try {
      const response = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier }),
      });
      const data = await response.json();

      if (!response.ok) throw new Error(data.error || 'Unable to send a verification code');

      setMessage('If an account exists, a verification code has been sent to its registered email.');
      setStep('verify');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send a verification code');
    } finally {
      setLoading(false);
    }
  };

  const verifyCode = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    setLoading(true);

    try {
      const response = await fetch('/api/auth/forgot-password/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier, code }),
      });
      const data = await response.json();

      if (!response.ok) throw new Error(data.error || 'Unable to verify the code');

      setMessage('');
      setStep('reset');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to verify the code');
    } finally {
      setLoading(false);
    }
  };

  const resetPassword = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');

    if (newPassword !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    setLoading(true);

    try {
      const response = await fetch('/api/auth/forgot-password/reset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier, code, password: newPassword }),
      });
      const data = await response.json();

      if (!response.ok) throw new Error(data.error || 'Unable to reset your password');

      setStep('success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reset your password');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-midnight-950 via-midnight-900 to-sapphire-900/30 flex items-center justify-center px-4 py-12">
      <div className="relative z-10 w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex w-16 h-16 rounded-full bg-gradient-to-br from-sapphire-400 via-amethyst-400 to-emerald-400 shadow-lg shadow-sapphire-500/50 items-center justify-center mb-6">
            <span className="text-3xl" aria-hidden="true">🔐</span>
          </div>
          <h1 className="text-4xl font-bold text-white mb-2">Reset Password</h1>
          <p className="text-sapphire-300">Verify your account to reset your password</p>
        </div>

        <div className="card-glass backdrop-blur-md p-8 rounded-2xl border border-sapphire-500/20 shadow-2xl">
          <div className="mb-8 flex items-center justify-between" aria-label="Recovery progress">
            {[1, 2, 3].map((number) => (
              <div key={number} className="flex items-center flex-1 last:flex-none">
                <div
                  className={`h-10 w-10 rounded-full flex items-center justify-center font-bold ${
                    (number === 1 && step !== 'success') ||
                    (number === 2 && ['verify', 'reset'].includes(step)) ||
                    (number === 3 && ['reset', 'success'].includes(step))
                      ? 'bg-sapphire-600 text-white'
                      : 'bg-midnight-700 text-midnight-400'
                  }`}
                >
                  {number}
                </div>
                {number < 3 && (
                  <div
                    className={`flex-1 h-1 mx-2 ${
                      (number === 1 && ['verify', 'reset', 'success'].includes(step)) ||
                      (number === 2 && ['reset', 'success'].includes(step))
                        ? 'bg-sapphire-600'
                        : 'bg-midnight-700'
                    }`}
                  />
                )}
              </div>
            ))}
          </div>

          {error && (
            <div className="mb-6 p-4 bg-rose-500/10 border border-rose-500/30 rounded-lg" role="alert">
              <p className="text-rose-300 text-sm">{error}</p>
            </div>
          )}

          {message && (
            <div className="mb-6 p-4 bg-emerald-500/10 border border-emerald-500/30 rounded-lg" role="status">
              <p className="text-emerald-300 text-sm">{message}</p>
            </div>
          )}

          {step === 'email' && (
            <form onSubmit={submitRequest} className="space-y-5">
              <div>
                <label htmlFor="recovery-identifier" className="block text-sm font-semibold text-white mb-2">
                  Phone number or account email
                </label>
                <input
                  id="recovery-identifier"
                  type="text"
                  value={identifier}
                  onChange={(event) => setIdentifier(event.target.value)}
                  placeholder="you@example.com or +1 555 123 4567"
                  autoComplete="username"
                  disabled={loading}
                  className="w-full px-4 py-3 bg-midnight-800/50 border border-sapphire-500/30 rounded-lg text-white placeholder-midnight-400 focus:outline-none focus:border-sapphire-400 disabled:opacity-50"
                  required
                />
                <p className="text-xs text-midnight-400 mt-2">
                  We&apos;ll email the code to the address registered on your account.
                </p>
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full btn-primary py-3 rounded-lg font-semibold disabled:opacity-50"
              >
                {loading ? 'Sending...' : 'Send verification code'}
              </button>
            </form>
          )}

          {step === 'verify' && (
            <form onSubmit={verifyCode} className="space-y-5">
              <div>
                <label htmlFor="recovery-code" className="block text-sm font-semibold text-white mb-2">
                  6-digit verification code
                </label>
                <p className="text-xs text-midnight-400 mb-3">
                  Check the email address registered on your account. The code expires in 10 minutes.
                </p>
                <input
                  id="recovery-code"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  pattern="[0-9]{6}"
                  value={code}
                  onChange={(event) => setCode(event.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="000000"
                  maxLength={6}
                  disabled={loading}
                  className="w-full px-4 py-3 bg-midnight-800/50 border border-sapphire-500/30 rounded-lg text-white placeholder-midnight-400 focus:outline-none focus:border-sapphire-400 text-center text-2xl tracking-widest disabled:opacity-50"
                  required
                />
              </div>
              <button
                type="submit"
                disabled={loading || code.length !== 6}
                className="w-full btn-primary py-3 rounded-lg font-semibold disabled:opacity-50"
              >
                {loading ? 'Verifying...' : 'Verify code'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setError('');
                  setMessage('');
                  setStep('email');
                }}
                className="w-full px-4 py-3 bg-midnight-800/50 border border-sapphire-500/30 rounded-lg text-white hover:border-sapphire-400 transition-all"
              >
                Use a different phone or email
              </button>
            </form>
          )}

          {step === 'reset' && (
            <form onSubmit={resetPassword} className="space-y-5">
              <div>
                <label htmlFor="new-password" className="block text-sm font-semibold text-white mb-2">
                  New password
                </label>
                <input
                  id="new-password"
                  type="password"
                  value={newPassword}
                  onChange={(event) => setNewPassword(event.target.value)}
                  autoComplete="new-password"
                  minLength={8}
                  disabled={loading}
                  className="w-full px-4 py-3 bg-midnight-800/50 border border-sapphire-500/30 rounded-lg text-white focus:outline-none focus:border-sapphire-400 disabled:opacity-50"
                  required
                />
                <p className="text-xs text-midnight-400 mt-2">
                  At least 8 characters, including uppercase, lowercase, a number, and a special character.
                </p>
              </div>
              <div>
                <label htmlFor="confirm-password" className="block text-sm font-semibold text-white mb-2">
                  Confirm new password
                </label>
                <input
                  id="confirm-password"
                  type="password"
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  autoComplete="new-password"
                  minLength={8}
                  disabled={loading}
                  className="w-full px-4 py-3 bg-midnight-800/50 border border-sapphire-500/30 rounded-lg text-white focus:outline-none focus:border-sapphire-400 disabled:opacity-50"
                  required
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full btn-primary py-3 rounded-lg font-semibold disabled:opacity-50"
              >
                {loading ? 'Resetting...' : 'Set new password'}
              </button>
            </form>
          )}

          {step === 'success' && (
            <div className="text-center space-y-6">
              <div className="text-6xl text-emerald-400" aria-hidden="true">✓</div>
              <div>
                <h2 className="text-2xl font-bold text-emerald-400 mb-2">Password reset</h2>
                <p className="text-midnight-300">
                  Your password has been changed. Sign in with your new password.
                </p>
              </div>
              <Link
                href={loginHref}
                className="inline-block w-full btn-primary py-3 rounded-lg font-semibold text-center"
              >
                Go to login
              </Link>
            </div>
          )}

          {step !== 'success' && (
            <div className="mt-8 pt-6 border-t border-sapphire-500/20">
              <p className="text-xs text-midnight-400 text-center mb-4">
                Never share your verification code. Codes expire after 10 minutes.
              </p>
              <div className="text-center">
                <Link href={loginHref} className="text-sapphire-300 hover:text-sapphire-200 text-sm">
                  Back to login
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
