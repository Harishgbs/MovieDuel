import { useState, FormEvent, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageLayout } from '../components/layout/PageLayout';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { useGame } from '../hooks/useGame';
import { ArrowLeft, LogIn } from 'lucide-react';

export function JoinRoom() {
  const [code, setCode] = useState('');
  const [localError, setLocalError] = useState('');
  const { game, joinRoom, clearError } = useGame();
  const navigate = useNavigate();

  useEffect(() => {
    clearError();
  }, [clearError]);

  useEffect(() => {
    if (game.status !== 'idle' && game.roomCode) {
      navigate(`/game/${game.roomCode}`);
    }
  }, [game.status, game.roomCode, navigate]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setLocalError('');

    if (code.trim().length !== 6) {
      setLocalError('Please enter a 6-character room code');
      return;
    }

    joinRoom(code.trim().toUpperCase());
  };

  const displayError = localError || game.error;

  return (
    <PageLayout>
      <div className="max-w-lg mx-auto">
        <button
          onClick={() => navigate('/dashboard')}
          className="flex items-center gap-2 text-gray-400 hover:text-white mb-6 transition-colors"
        >
          <ArrowLeft size={18} />
          Back to Dashboard
        </button>

        <Card>
          <div className="text-center mb-6">
            <div className="w-16 h-16 bg-duel-accent/20 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <LogIn size={32} className="text-duel-accent" />
            </div>
            <h1 className="text-2xl font-bold">Join Room</h1>
            <p className="text-gray-400">Enter the 6-character room code</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {displayError && (
              <div className="bg-red-500/10 border border-red-500/20 rounded-lg p-3 text-sm text-red-400">
                {displayError}
              </div>
            )}

            <Input
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="ABC123"
              className="text-center text-2xl font-bold tracking-[0.3em] uppercase"
              maxLength={6}
              required
            />

            <Button type="submit" className="w-full" size="lg" disabled={code.trim().length !== 6}>
              Join Game
            </Button>
          </form>
        </Card>
      </div>
    </PageLayout>
  );
}
