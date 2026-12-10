import { useState, type FormEvent } from 'react';
import {
  ArrowRight,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  Sparkles,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';

interface AuthScreenProps {
  onAuthenticated?: () => void;
  passwordRecovery?: boolean;
}

function isValidPassword(password: string): boolean {
  return (
    password.length >= 6 &&
    /[a-z]/.test(password) &&
    /[A-Z]/.test(password) &&
    /\d/.test(password)
  );
}

export function AuthScreen({ onAuthenticated, passwordRecovery = false }: AuthScreenProps = {}) {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const requirements = [
    {
      label: 'At least 6 characters',
      valid: password.length >= 6,
    },
    {
      label: 'One lowercase letter (a–z)',
      valid: /[a-z]/.test(password),
    },
    {
      label: 'One uppercase letter (A–Z)',
      valid: /[A-Z]/.test(password),
    },
    {
      label: 'One number (0–9)',
      valid: /\d/.test(password),
    },
  ];

  const strength = requirements.filter((item) => item.valid).length;

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    setSuccess('');

    if (!passwordRecovery && !email.trim()) {
      setError('Please enter your email address.');
      return;
    }

    if (!password) {
      setError('Please enter your password.');
      return;
    }

    if (passwordRecovery && password.length < 8) {
      setError('Your password must be at least 8 characters long.');
      return;
    }

    if (passwordRecovery && password !== confirmPassword) {
      setError('Your passwords do not match.');
      return;
    }

    if (!passwordRecovery && !isLogin && !isValidPassword(password)) {
      setError(
        'Your password must meet all four requirements below.'
      );
      return;
    }

    setLoading(true);

    try {
      if (passwordRecovery) {
        const { error: updateError } = await supabase.auth.updateUser({ password });
        if (updateError) throw updateError;
        setSuccess('Your password has been updated. You can continue to Mino.');
        window.history.replaceState({}, document.title, window.location.pathname);
      } else if (isLogin) {
        const { error: authError } =
          await supabase.auth.signInWithPassword({
            email: email.trim(),
            password,
          });

        if (authError) throw authError;

        onAuthenticated?.();
      } else {
        const { data, error: authError } =
          await supabase.auth.signUp({
            email: email.trim(),
            password,
            options: {
              emailRedirectTo: window.location.origin,
            },
          });

        if (authError) throw authError;

        if (data.session) {
          onAuthenticated?.();
        } else {
          setSuccess(
            'Your account has been created! Please check your email to confirm your account.'
          );
        }
      }
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Something went wrong.';

      setError(message);
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    setError('');
    setSuccess('');

    if (!email.trim()) {
      setError('Enter your email address first, then choose Forgot password?');
      return;
    }

    setLoading(true);
    try {
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(
        email.trim(),
        { redirectTo: window.location.origin }
      );
      if (resetError) throw resetError;
      setSuccess('Password reset email sent. Follow the link in your inbox to choose a new password.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send a password reset email.');
    } finally {
      setLoading(false);
    }
  };

  const switchMode = (login: boolean) => {
    setIsLogin(login);
    setError('');
    setSuccess('');
    setPassword('');
  };

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-transparent px-4 py-10">
      {/* Background decoration */}
      <div className="pointer-events-none absolute -left-32 -top-32 h-80 w-80 rounded-full bg-pink-200/60 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-32 -right-24 h-96 w-96 rounded-full bg-blue-200/60 blur-3xl" />
      <div className="pointer-events-none absolute left-1/2 top-1/2 h-72 w-72 -translate-x-1/2 -translate-y-1/2 rounded-full bg-purple-200/40 blur-3xl" />

      <div className="relative z-10 w-full max-w-md">
        {/* Logo and heading */}
        <div className="mb-7 text-center">
          <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center">
            <img
              src="/mino-logo.png"
              alt="Mino logo"
              className="h-full w-full object-contain"
            />
          </div>

          <h1 className="text-3xl font-semibold tracking-tight text-[#292536]">
            {passwordRecovery ? 'Reset your password' : 'Welcome to Mino'}
          </h1>

          <p className="mt-2 text-sm text-[#817b91]">
            Track spending, debts and savings — less clutter, more clarity.
          </p>
        </div>

        {/* Auth card */}
        <div className="glass-panel rounded-[2rem] p-6 shadow-[0_20px_70px_rgba(91,75,130,0.12)] sm:p-8">
          {/* Login / Signup tabs */}
          {!passwordRecovery && (
          <div className="mb-7 grid grid-cols-2 rounded-2xl bg-[#f2eff8] p-1">
            <button
              type="button"
              onClick={() => switchMode(true)}
              className={`rounded-xl py-3 text-sm font-medium transition-all ${
                isLogin
                  ? 'bg-white text-[#6553a3] shadow-sm'
                  : 'text-[#9992a8] hover:text-[#6553a3]'
              }`}
            >
              Log in
            </button>

            <button
              type="button"
              onClick={() => switchMode(false)}
              className={`rounded-xl py-3 text-sm font-medium transition-all ${
                !isLogin
                  ? 'bg-white text-[#6553a3] shadow-sm'
                  : 'text-[#9992a8] hover:text-[#6553a3]'
              }`}
            >
              Sign up
            </button>
          </div>
          )}

          <div className="mb-6">
            <h2 className="text-xl font-semibold text-[#292536]">
              {passwordRecovery ? 'Choose a new password' : isLogin ? 'Welcome back' : 'Create your account'}
            </h2>

            <p className="mt-1 text-sm text-[#928ba0]">
              {passwordRecovery
                ? 'Enter and confirm your new password.'
                : isLogin
                  ? 'Log in to continue managing your money.'
                  : 'Start your personal finance journey with Mino.'}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Email */}
            {!passwordRecovery && (
            <div>
              <label
                htmlFor="mino-email"
                className="mb-2 block text-sm font-medium text-[#514b60]"
              >
                Email address
              </label>

              <div className="flex items-center gap-3 rounded-2xl border border-[#e9e4f1] bg-white/80 px-4 transition focus-within:border-[#b8a8e8] focus-within:ring-4 focus-within:ring-purple-100">
                <Mail size={18} className="shrink-0 text-[#aaa1bd]" />

                <input
                  id="mino-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="you@example.com"
                  required
                  className="w-full bg-transparent py-4 text-sm text-[#393346] outline-none placeholder:text-[#b8b2c2]"
                />
              </div>
            </div>
            )}

            {/* Password */}
            <div>
              <div className="mb-2 flex items-center justify-between">
                <label
                  htmlFor="mino-password"
                  className="block text-sm font-medium text-[#514b60]"
                >
                  Password
                </label>
              </div>

              <div className="flex items-center gap-3 rounded-2xl border border-[#e9e4f1] bg-white/80 px-4 transition focus-within:border-[#b8a8e8] focus-within:ring-4 focus-within:ring-purple-100">
                <LockKeyhole
                  size={18}
                  className="shrink-0 text-[#aaa1bd]"
                />

                <input
                  id="mino-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={
                    isLogin && !passwordRecovery ? 'current-password' : 'new-password'
                  }
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder={passwordRecovery ? "New password" : "Enter your password"}
                  required
                  className="w-full bg-transparent py-4 text-sm text-[#393346] outline-none placeholder:text-[#b8b2c2]"
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={
                    showPassword ? 'Hide password' : 'Show password'
                  }
                  className="shrink-0 text-[#aaa1bd] transition hover:text-[#6553a3]"
                >
                  {showPassword ? (
                    <EyeOff size={19} />
                  ) : (
                    <Eye size={19} />
                  )}
                </button>
              </div>

              {isLogin && !passwordRecovery && (
                <div className="mt-2 flex justify-end">
                  <button
                    type="button"
                    onClick={handleForgotPassword}
                    disabled={loading}
                    className="min-h-10 px-1 text-xs font-semibold text-[#7963b5] hover:underline disabled:opacity-50"
                  >
                    Forgot password?
                  </button>
                </div>
              )}

              {passwordRecovery && (
                <div className="mt-4">
                  <label htmlFor="mino-confirm-password" className="mb-2 block text-sm font-medium text-[#514b60]">Confirm new password</label>
                  <input
                    id="mino-confirm-password"
                    type="password"
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(event) => setConfirmPassword(event.target.value)}
                    placeholder="Re-enter your new password"
                    required
                    className="w-full rounded-2xl border border-[#e9e4f1] bg-white/80 px-4 py-4 text-sm text-[#393346] outline-none transition focus:border-[#b8a8e8] focus:ring-4 focus:ring-purple-100"
                  />
                </div>
              )}

              {/* Live password requirements - signup only */}
              {!passwordRecovery && !isLogin && (
                <div className="mt-4 rounded-2xl bg-[#f8f6fc] p-4">
                  <div className="mb-3 flex items-center justify-between">
                    <p className="text-xs font-semibold text-[#625b70]">
                      Password requirements
                    </p>

                    <span className="text-xs text-[#91899f]">
                      {strength}/4 completed
                    </span>
                  </div>

                  <div className="mb-3 flex gap-1.5">
                    {[1, 2, 3, 4].map((item) => (
                      <div
                        key={item}
                        className={`h-1.5 flex-1 rounded-full transition-colors ${
                          strength >= item
                            ? strength === 4
                              ? 'bg-emerald-400'
                              : 'bg-[#a994df]'
                            : 'bg-[#e6e1ed]'
                        }`}
                      />
                    ))}
                  </div>

                  <div className="space-y-2">
                    {requirements.map((item) => (
                      <div
                        key={item.label}
                        className="flex items-center gap-2"
                      >
                        {item.valid ? (
                          <CheckCircle2
                            size={15}
                            className="text-emerald-500"
                          />
                        ) : (
                          <XCircle
                            size={15}
                            className="text-[#c3bdcd]"
                          />
                        )}

                        <span
                          className={`text-xs ${
                            item.valid
                              ? 'text-emerald-600'
                              : 'text-[#938ca1]'
                          }`}
                        >
                          {item.label}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Error */}
            {error && (
              <div
                role="alert"
                className="rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-600"
              >
                {error}
              </div>
            )}

            {/* Success */}
            {success && (
              <div
                role="status"
                className="rounded-2xl border border-emerald-100 bg-emerald-50 px-4 py-3 text-sm leading-relaxed text-emerald-700"
              >
                {success}
              </div>
            )}

            {/* Submit */}
            <button
              type="submit"
              disabled={loading || (passwordRecovery ? password.length < 8 || password !== confirmPassword : !isLogin && !isValidPassword(password))}
              className="mino-primary-action group flex w-full items-center justify-center gap-2 rounded-2xl py-4 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? (
                <span>Processing...</span>
              ) : (
                <>
                  {passwordRecovery ? 'Update password' : isLogin ? 'Log in to Mino' : 'Create account'}
                  <ArrowRight
                    size={17}
                    className="transition-transform group-hover:translate-x-1"
                  />
                </>
              )}
            </button>
          </form>

          {!passwordRecovery && (
          <>
          <div className="my-6 flex items-center gap-3">
            <div className="h-px flex-1 bg-[#eeeaf3]" />
            <Sparkles size={14} className="text-[#b4a4d9]" />
            <div className="h-px flex-1 bg-[#eeeaf3]" />
          </div>

          <p className="text-center text-xs leading-relaxed text-[#a19aaa]">
            {isLogin
              ? "Don't have an account? "
              : 'Already have an account? '}

            <button
              type="button"
              onClick={() => switchMode(!isLogin)}
              className="font-semibold text-[#7963b5] hover:underline"
            >
              {isLogin ? 'Sign up' : 'Log in'}
            </button>
          </p>
          </>
          )}
        </div>

        <p className="mt-6 text-center text-xs text-[#a59eb1]">
          {passwordRecovery ? 'Your account security matters.' : 'Made for a clearer view of your money.'}
        </p>
      </div>
    </main>
  );
}