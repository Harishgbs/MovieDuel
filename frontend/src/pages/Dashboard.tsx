import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { PageLayout } from '../components/layout/PageLayout';
import { Card } from '../components/ui/Card';
import { Avatar } from '../components/ui/Avatar';
import { Plus, LogIn, Gamepad2, Trophy, Target, Zap } from 'lucide-react';

export function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const stats = [
    { label: 'Games Played', value: user?.totalGames || 0, icon: Gamepad2, color: 'text-duel-purple-light' },
    { label: 'Wins', value: user?.totalWins || 0, icon: Trophy, color: 'text-duel-gold' },
    { label: 'Accuracy', value: `${user?.accuracy || 0}%`, icon: Target, color: 'text-duel-success' },
  ];

  return (
    <PageLayout>
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center gap-4 mb-8">
          <Avatar username={user?.username || ''} src={user?.avatar} size="lg" />
          <div>
            <h1 className="text-2xl font-bold">Welcome, {user?.username}</h1>
            <p className="text-gray-400">Choose Single Player or Multiplayer duel</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
          {stats.map((stat) => (
            <Card key={stat.label} className="text-center">
              <stat.icon size={24} className={`mx-auto mb-2 ${stat.color}`} />
              <p className="text-2xl font-bold">{stat.value}</p>
              <p className="text-sm text-gray-400">{stat.label}</p>
            </Card>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <button
            onClick={() => navigate('/single-player')}
            className="glass rounded-2xl p-8 text-center hover:border-duel-gold/50 transition-all duration-300 group cursor-pointer"
          >
            <div className="w-16 h-16 bg-duel-gold/20 rounded-2xl flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform">
              <Zap size={32} className="text-duel-gold" />
            </div>
            <h2 className="text-xl font-bold mb-2">Single Player</h2>
            <p className="text-gray-400 text-sm">Guess random movies before time runs out</p>
          </button>

          <button
            onClick={() => navigate('/create-room')}
            className="glass rounded-2xl p-8 text-center hover:border-duel-purple/50 transition-all duration-300 group cursor-pointer"
          >
            <div className="w-16 h-16 bg-duel-purple/20 rounded-2xl flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform">
              <Plus size={32} className="text-duel-purple-light" />
            </div>
            <h2 className="text-xl font-bold mb-2">Create Room</h2>
            <p className="text-gray-400 text-sm">Host a multi-round 1v1 duel</p>
          </button>

          <button
            onClick={() => navigate('/join-room')}
            className="glass rounded-2xl p-8 text-center hover:border-duel-accent/50 transition-all duration-300 group cursor-pointer"
          >
            <div className="w-16 h-16 bg-duel-accent/20 rounded-2xl flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform">
              <LogIn size={32} className="text-duel-accent" />
            </div>
            <h2 className="text-xl font-bold mb-2">Join Room</h2>
            <p className="text-gray-400 text-sm">Enter a 6-character room code</p>
          </button>
        </div>
      </div>
    </PageLayout>
  );
}
