import { useState, type FormEvent } from 'react';
import {
  ArrowRight,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  Sparkles,
  Wallet,
  CheckCircle2,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';

interface AuthScreenProps {
  onAuthenticated: () => void;
}

export function AuthScreen({ onAuthenticated }: AuthScreenProps) {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [emailSent, setEmailSent] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError('');
    setEmailSent(false);

    try {
      const result = isLogin
        ? await supabase.auth.signInWithPassword({
            email: email.trim(),
            password,
          })
        : await supabase.auth.signUp({
            email: email.trim(),
            password,
          });

      if (result.error) throw result.error;

      if (result.data.session) {
        onAuthenticated();
      } else if (!isLogin) {
        setEmailSent(true);
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Something went wrong. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  }

  function switchMode() {
    setIsLogin(!isLogin);
    setError('');
    setEmailSent(false);
    setPassword('');
  }

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#f8f7fc] px-5 py-10 flex items-center justify-center">
      {/* Background decoration */}
      <div className="pointer-events-none absolute -top-32 -left-28 h-80 w-80 rounded-full bg-pink-200/60 blur-[90px]" />
      <div className="pointer-events-none absolute -right-28 top-20 h-96 w-96 rounded-full bg-blue-200/60 blur-[100px]" />
      <div className="pointer-events-none absolute -bottom-40 left-1/4 h-80 w-80 rounded-full bg-purple-200/50 blur-[100px]" />

      <div className="relative z-10 w-full max-w-[420px]">
        {/* Branding */}
        <div className="mb-8 text-center">
          <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-[22px] border border-white/80 bg-white/70 shadow-lg shadow-purple-100/60 backdrop-blur-xl">
            <Wallet size={27} strokeWidth={1.7} className="text-[#7770a9]" />
          </div>

          <h1 className="text-[34px] font-semibold tracking-[-1.8px] text-[#292735]">
            mino<span className="text-[#a69acb]">.</span>
          </h1>

          <p className="mt-2 text-sm text-[#92909e]">
            Less clutter. More clarity.
          </p>
        </div>

        {/* Auth card */}
        <section className="rounded-[30px] border border-white/90 bg-white/75 p-6 shadow-[0_20px_70px_rgba(91,79,130,0.10)] backdrop-blur-2xl sm:p-8">
          {emailSent ? (
            <div className="py-7 text-center">
              <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-[#eaf7f0]">
                <CheckCircle2 size={30} className="text-[#62a982]" />
              </div>

              <h2 className="text-2xl font-semibold tracking-tight text-[#292735]">
                Check your inbox
              </h2>

              <p className="mx-auto mt-3 max-w-[280px] text-sm leading-6 text-[#898795]">
                We've sent a confirmation link to
                <span className="mt-1 block break-all font-medium text-[#55516d]">
                  {email}
                </span>
              </p>

              <button
                type="button"
                onClick={() => {
                  setEmailSent(false);
                  setIsLogin(true);
                  setPassword('');
                }}
                className="mt-8 w-full rounded-2xl bg-[#292735] px-5 py-3.5 text-sm font-medium text-white transition hover:bg-[#454052] active:scale-[0.98]"
              >
                Back to log in
              </button>
            </div>
          ) : (
            <>
              {/* Heading */}
              <div className="mb-7">
                <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-[#f1effa] px-3 py-1.5 text-[11px] font-medium text-[#8278ac]">
                  <Sparkles size={13} />
                  YOUR PERSONAL FINANCE SPACE
                </div>

                <h2 className="text-[26px] font-semibold tracking-[-1px] text-[#292735]">
                  {isLogin ? 'Welcome back.' : 'A fresh start.'}
                </h2>

                <p className="mt-1.5 text-sm text-[#92909e]">
                  {isLogin
                    ? 'Your money, a little more organized.'
                    : 'Create your account and start with clarity.'}
                </p>
              </div>

              {/* Login / Signup switch */}
              <div className="mb-7 grid grid-cols-2 rounded-2xl bg-[#f3f2f7] p-1">
                <button
                  type="button"
                  onClick={() => {
                    if (!isLogin) switchMode();
                  }}
                  className={`rounded-xl py-2.5 text-sm font-medium transition-all ${
                    isLogin
                      ? 'bg-white text-[#343142] shadow-sm'
                      : 'text-[#9693a1] hover:text-[#55516d]'
                  }`}
                >
                  Log in
                </button>

                <button
                  type="button"
                  onClick={() => {
                    if (isLogin) switchMode();
                  }}
                  className={`rounded-xl py-2.5 text-sm font-medium transition-all ${
                    !isLogin
                      ? 'bg-white text-[#343142] shadow-sm'
                      : 'text-[#9693a1] hover:text-[#55516d]'
                  }`}
                >
                  Sign up
                </button>
              </div>

              {/* Form */}
              <form onSubmit={handleSubmit} className="space-y-5">
                <div>
                  <label
                    htmlFor="mino-email"
                    className="mb-2 block text-xs font-semibold text-[#55516d]"
                  >
                    Email address
                  </label>

                  <div className="flex items-center gap-3 rounded-2xl border border-[#eae8f0] bg-white/80 px-4 transition focus-within:border-[#b9addd] focus-within:ring-4 focus-within:ring-[#c9bce9]/15">
                    <Mail size={17} className="shrink-0 text-[#aaa5bb]" />

                    <input
                      id="mino-email"
                      type="email"
                      required
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full bg-transparent py-3.5 text-sm text-[#343142] outline-none placeholder:text-[#b7b4c0]"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="mino-password"
                    className="mb-2 block text-xs font-semibold text-[#55516d]"
                  >
                    Password
                  </label>

                  <div className="flex items-center gap-3 rounded-2xl border border-[#eae8f0] bg-white/80 px-4 transition focus-within:border-[#b9addd] focus-within:ring-4 focus-within:ring-[#c9bce9]/15">
                    <LockKeyhole size={17} className="shrink-0 text-[#aaa5bb]" />

                    <input
                      id="mino-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      autoComplete={isLogin ? 'current-password' : 'new-password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="At least 6 characters"
                      className="w-full min-w-0 bg-transparent py-3.5 text-sm text-[#343142] outline-none placeholder:text-[#b7b4c0]"
                    />

                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="shrink-0 text-[#aaa5bb] transition hover:text-[#625b7d]"
                    >
                      {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                    </button>
                  </div>
                </div>

                {error && (
                  <div
                    role="alert"
                    className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-xs leading-5 text-red-600"
                  >
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="group flex w-full items-center justify-center gap-2 rounded-2xl bg-[#302d3c] py-4 text-sm font-semibold text-white shadow-lg shadow-[#302d3c]/10 transition-all hover:-translate-y-0.5 hover:bg-[#454052] hover:shadow-xl disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {loading
                    ? 'Please wait...'
                    : isLogin
                      ? 'Log in to mino'
                      : 'Create my account'}

                  {!loading && (
                    <ArrowRight
                      size={17}
                      className="transition-transform group-hover:translate-x-1"
                    />
                  )}
                </button>
              </form>

              <p className="mt-6 text-center text-xs leading-5 text-[#aaa7b3]">
                {isLogin
                  ? "New to mino? "
                  : 'Already have an account? '}

                <button
                  type="button"
                  onClick={switchMode}
                  className="font-semibold text-[#7770a9] hover:text-[#514b78]"
                >
                  {isLogin ? 'Create an account' : 'Log in instead'}
                </button>
              </p>
            </>
          )}
        </section>

        <p className="mt-7 text-center text-[11px] text-[#aaa7b3]">
          A little more clarity, one day at a time.
        </p>
      </div>
    </main>
  );
}