import { useState, useEffect, FormEvent } from 'react';
import { PageLayout } from '../components/layout/PageLayout';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Avatar } from '../components/ui/Avatar';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
import { MatchHistoryEntry } from '../types';
import {
  Gamepad2,
  Trophy,
  Target,
  Clock,
  Edit2,
  Save,
  X,
  Flame,
  History,
} from 'lucide-react';

export function Profile() {
  const { user, updateUser } = useAuth();
  const [editing, setEditing] = useState(false);
  const [username, setUsername] = useState(user?.username || '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [history, setHistory] = useState<MatchHistoryEntry[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(true);

  useEffect(() => {
    api.profile
      .history()
      .then((res) => setHistory(res.history || []))
      .catch(() => setHistory([]))
      .finally(() => setLoadingHistory(false));
  }, []);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!username.trim()) return;

    setSaving(true);
    setError('');
    try {
      const data = await api.profile.update({ username: username.trim() });
      updateUser(data.user);
      setEditing(false);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  const stats = [
    { label: 'Games Played', value: user?.totalGames || 0, icon: Gamepad2, color: 'text-duel-purple-light' },
    { label: 'Total Wins', value: user?.totalWins || 0, icon: Trophy, color: 'text-duel-gold' },
    { label: 'Accuracy', value: `${user?.accuracy || 0}%`, icon: Target, color: 'text-duel-success' },
    { label: 'Fastest Win', value: user?.fastestWin ? `${user.fastestWin}s` : '--', icon: Clock, color: 'text-duel-accent' },
    { label: 'Daily Streak', value: `${user?.dailyStreak || 0}d`, icon: Flame, color: 'text-duel-crimson' },
  ];

  return (
    <PageLayout>
      <div className="max-w-3xl mx-auto space-y-6">
        <Card className="text-center">
          <div className="relative inline-block">
            <Avatar username={user?.username || ''} src={user?.avatar} size="lg" className="mx-auto mb-4" />
          </div>

          {editing ? (
            <form onSubmit={handleSave} className="max-w-xs mx-auto space-y-3">
              {error && <p className="text-sm text-red-400">{error}</p>}
              <Input
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Name"
                required
                minLength={3}
                maxLength={20}
              />
              <div className="flex gap-2 justify-center">
                <Button type="submit" loading={saving} size="sm">
                  <Save size={16} className="mr-1" />
                  Save
                </Button>
                <Button type="button" variant="ghost" onClick={() => setEditing(false)} size="sm">
                  <X size={16} className="mr-1" />
                  Cancel
                </Button>
              </div>
            </form>
          ) : (
            <>
              <h1 className="text-2xl font-bold mb-3">{user?.username}</h1>
              <Button variant="ghost" size="sm" onClick={() => setEditing(true)}>
                <Edit2 size={14} className="mr-1" />
                Edit Name
              </Button>
            </>
          )}
        </Card>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {stats.map((stat) => (
            <Card key={stat.label} className="text-center p-4">
              <stat.icon size={20} className={`mx-auto mb-2 ${stat.color}`} />
              <p className="text-xl font-bold">{stat.value}</p>
              <p className="text-xs text-gray-400">{stat.label}</p>
            </Card>
          ))}
        </div>

        <Card>
          <div className="flex items-center gap-2 mb-4">
            <History size={18} className="text-duel-purple-light" />
            <h2 className="text-lg font-bold">Recent Match History</h2>
          </div>

          {loadingHistory ? (
            <p className="text-sm text-gray-400 py-6 text-center">Loading history...</p>
          ) : history.length === 0 ? (
            <p className="text-sm text-gray-500 py-6 text-center">
              No completed matches yet — play Single Player, Daily Challenge, or a 1v1 Duel!
            </p>
          ) : (
            <div className="space-y-2">
              {history.map((m) => {
                const won = m.winnerId === user?.id;
                return (
                  <div
                    key={m._id}
                    className="bg-duel-dark border border-duel-border rounded-xl p-3 flex flex-wrap items-center justify-between gap-2"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] uppercase px-2 py-0.5 rounded bg-duel-purple/20 text-duel-purple-light font-semibold">
                          {m.mode}
                        </span>
                        <span className="text-sm font-medium text-white">{m.summary}</span>
                      </div>
                      <p className="text-xs text-gray-500 mt-0.5">
                        {new Date(m.createdAt).toLocaleString()} · {m.industry.toUpperCase()}
                      </p>
                    </div>
                    <span
                      className={`text-xs font-bold px-2.5 py-1 rounded-lg ${
                        won
                          ? 'bg-duel-success/20 text-duel-success'
                          : m.winnerId
                          ? 'bg-red-500/15 text-red-400'
                          : 'bg-gray-500/20 text-gray-400'
                      }`}
                    >
                      {won ? 'WON' : m.winnerId ? 'LOST' : 'ENDED'}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </div>
    </PageLayout>
  );
}
