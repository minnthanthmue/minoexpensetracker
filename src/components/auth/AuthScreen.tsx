import { useState } from 'react';
import { supabase } from '../../lib/supabase';

interface AuthScreenProps {
  onAuthenticated: () => void;
}

export function AuthScreen({ onAuthenticated }: AuthScreenProps) {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const result = isLogin
        ? await supabase.auth.signInWithPassword({ email, password })
        : await supabase.auth.signUp({ email, password });

      if (result.error) throw result.error;

      if (result.data.session) {
        onAuthenticated();
      } else if (!isLogin) {
        setError('Check your email to confirm your account.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen flex items-center justify-center bg-[#faf9fc] px-6">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-sm rounded-3xl bg-white p-7 shadow-sm"
      >
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-semibold tracking-tight">mino</h1>
          <p className="mt-2 text-sm text-gray-500">
            Less clutter. More clarity.
          </p>
          <h2 className="mt-8 text-xl font-medium">
            {isLogin ? 'Welcome back' : 'Create your account'}
          </h2>
        </div>

        <label className="mb-2 block text-sm">Email</label>
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="mb-5 w-full rounded-xl border border-gray-200 px-4 py-3 outline-none focus:border-gray-400"
          placeholder="you@example.com"
        />

        <label className="mb-2 block text-sm">Password</label>
        <input
          type="password"
          required
          minLength={6}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="mb-4 w-full rounded-xl border border-gray-200 px-4 py-3 outline-none focus:border-gray-400"
          placeholder="At least 6 characters"
        />

        {error && (
          <p role="alert" className="mb-4 text-sm text-red-600">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-xl bg-[#25232b] py-3 font-medium text-white disabled:opacity-50"
        >
          {loading ? 'Please wait...' : isLogin ? 'Log in' : 'Sign up'}
        </button>

        <p className="mt-6 text-center text-sm text-gray-500">
          {isLogin ? "Don't have an account?" : 'Already have an account?'}
          {' '}
          <button
            type="button"
            onClick={() => {
              setIsLogin(!isLogin);
              setError('');
            }}
            className="font-medium text-gray-900"
          >
            {isLogin ? 'Sign up' : 'Log in'}
          </button>
        </p>
      </form>
    </main>
  );
}
