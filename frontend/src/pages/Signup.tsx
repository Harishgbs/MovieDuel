import { useState, useEffect, FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Gamepad2, AlertCircle, CheckCircle2 } from 'lucide-react';

export function Signup() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [usernameStatus, setUsernameStatus] = useState<'idle' | 'checking' | 'available' | 'taken'>('idle');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { signup } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    const trimmed = username.trim();
    if (trimmed.length < 3) {
      setUsernameStatus('idle');
      return;
    }

    setUsernameStatus('checking');
    const timer = setTimeout(() => {
      api.auth
        .checkUsername(trimmed)
        .then((res) => setUsernameStatus(res.available ? 'available' : 'taken'))
        .catch(() => setUsernameStatus('idle'));
    }, 300);

    return () => clearTimeout(timer);
  }, [username]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    const clean = username.trim();
    if (clean.length < 3 || clean.length > 20) {
      setError('Name must be between 3 and 20 characters');
      return;
    }

    if (usernameStatus === 'taken') {
      setError('This username is already taken. Please choose another.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }

    setLoading(true);

    try {
      await signup(clean, password);
      navigate('/dashboard');
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Signup failed';
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-duel-black flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-gradient-radial from-duel-purple/10 via-transparent to-transparent pointer-events-none" />

      <div className="relative w-full max-w-md">
        <div className="text-center mb-8">
          <Link to="/" className="inline-flex items-center gap-2 mb-6">
            <Gamepad2 size={32} className="text-duel-purple" />
            <span className="text-2xl font-bold gradient-text">Movie Duel</span>
          </Link>
          <h1 className="text-2xl font-bold">Create Account</h1>
          <p className="text-gray-400 mt-1">Just pick a unique name and password to play</p>
        </div>

        <form onSubmit={handleSubmit} className="glass rounded-2xl p-6 space-y-4">
          {error && (
            <div className="flex items-center gap-2 bg-red-500/10 border border-red-500/20 rounded-lg p-3 text-sm text-red-400">
              <AlertCircle size={16} />
              {error}
            </div>
          )}

          <div>
            <Input
              label="Name (Unique)"
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="MovieFan42"
              required
              minLength={3}
              maxLength={20}
            />
            {usernameStatus === 'available' && (
              <p className="text-xs text-duel-success mt-1 flex items-center gap-1">
                <CheckCircle2 size={12} /> Username is available
              </p>
            )}
            {usernameStatus === 'taken' && (
              <p className="text-xs text-red-400 mt-1 flex items-center gap-1">
                <AlertCircle size={12} /> This username is already taken
              </p>
            )}
          </div>

          <Input
            label="Password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="At least 6 characters"
            required
            minLength={6}
          />

          <Input
            label="Confirm Password"
            type="password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="••••••••"
            required
          />

          <Button
            type="submit"
            loading={loading}
            disabled={usernameStatus === 'taken'}
            className="w-full"
            size="lg"
          >
            Create Account
          </Button>
        </form>

        <p className="text-center mt-6 text-gray-400 text-sm">
          Already have an account?{' '}
          <Link to="/login" className="text-duel-purple-light hover:text-duel-purple font-semibold">
            Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}
