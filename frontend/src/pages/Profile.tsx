import { useState, FormEvent } from 'react';
import { PageLayout } from '../components/layout/PageLayout';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Avatar } from '../components/ui/Avatar';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
import { Gamepad2, Trophy, Target, Clock, Edit2, Save, X } from 'lucide-react';

export function Profile() {
  const { user, updateUser } = useAuth();
  const [editing, setEditing] = useState(false);
  const [username, setUsername] = useState(user?.username || '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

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
  ];

  return (
    <PageLayout>
      <div className="max-w-2xl mx-auto">
        <Card className="text-center mb-6">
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

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {stats.map((stat) => (
            <Card key={stat.label} className="text-center">
              <stat.icon size={20} className={`mx-auto mb-2 ${stat.color}`} />
              <p className="text-xl font-bold">{stat.value}</p>
              <p className="text-xs text-gray-400">{stat.label}</p>
            </Card>
          ))}
        </div>
      </div>
    </PageLayout>
  );
}
