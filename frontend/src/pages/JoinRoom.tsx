import { useState, FormEvent, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageLayout } from '../components/layout/PageLayout';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Avatar } from '../components/ui/Avatar';
import { useGame } from '../hooks/useGame';
import { useSocket } from '../context/SocketContext';
import { api } from '../lib/api';
import { PublicRoomEntry } from '../types';
import { ArrowLeft, LogIn, Globe, RefreshCw } from 'lucide-react';

export function JoinRoom() {
  const [code, setCode] = useState('');
  const [localError, setLocalError] = useState('');
  const [publicRooms, setPublicRooms] = useState<PublicRoomEntry[]>([]);
  const [loadingLobby, setLoadingLobby] = useState(true);
  const { game, joinRoom, clearError } = useGame();
  const { socket } = useSocket();
  const navigate = useNavigate();

  const fetchLobby = useCallback(() => {
    setLoadingLobby(true);
    api.rooms
      .public()
      .then((res) => setPublicRooms(res.rooms || []))
      .catch(() => setPublicRooms([]))
      .finally(() => setLoadingLobby(false));
  }, []);

  useEffect(() => {
    clearError();
    fetchLobby();
  }, [clearError, fetchLobby]);

  useEffect(() => {
    if (!socket) return;
    socket.on('lobby:updated', fetchLobby);
    return () => {
      socket.off('lobby:updated', fetchLobby);
    };
  }, [socket, fetchLobby]);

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
      <div className="max-w-2xl mx-auto space-y-6">
        <button
          onClick={() => navigate('/dashboard')}
          className="flex items-center gap-2 text-gray-400 hover:text-white transition-colors"
        >
          <ArrowLeft size={18} />
          Back to Dashboard
        </button>

        <Card>
          <div className="text-center mb-6">
            <div className="w-16 h-16 bg-duel-accent/20 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <LogIn size={32} className="text-duel-accent" />
            </div>
            <h1 className="text-2xl font-bold">Join by Room Code</h1>
            <p className="text-gray-400 text-sm">Enter your friend&apos;s 6-character room code</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4 max-w-md mx-auto">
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

        <Card>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Globe size={18} className="text-duel-accent" />
              <h2 className="text-lg font-bold">Open Public Lobby</h2>
            </div>
            <Button variant="ghost" size="sm" onClick={fetchLobby} disabled={loadingLobby}>
              <RefreshCw size={14} className={loadingLobby ? 'animate-spin' : ''} />
            </Button>
          </div>

          {loadingLobby ? (
            <p className="text-sm text-gray-400 py-6 text-center">Loading open duels...</p>
          ) : publicRooms.length === 0 ? (
            <p className="text-sm text-gray-500 py-6 text-center">
              No public rooms waiting right now — create one with &ldquo;Public (Open Lobby)&rdquo;!
            </p>
          ) : (
            <div className="space-y-2">
              {publicRooms.map((room) => (
                <div
                  key={room.code}
                  className="bg-duel-dark border border-duel-border rounded-xl p-3 flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3">
                    <Avatar
                      username={room.host?.username || 'Host'}
                      src={room.host?.avatar}
                      size="sm"
                    />
                    <div>
                      <p className="text-sm font-semibold">{room.host?.username || 'Player'}</p>
                      <p className="text-xs text-gray-400">
                        {room.maxRounds} Rounds · {room.industry.toUpperCase()} · #{room.code}
                      </p>
                    </div>
                  </div>
                  <Button size="sm" onClick={() => joinRoom(room.code)}>
                    Join Duel
                  </Button>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </PageLayout>
  );
}
