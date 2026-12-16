import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { PageLayout } from '../components/layout/PageLayout';
import { Card } from '../components/ui/Card';
import { Avatar } from '../components/ui/Avatar';
import { Plus, LogIn, Gamepad2, Trophy, Target, Zap, Calendar, Flame } from 'lucide-react';

export function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const stats = [
    { label: 'Games Played', value: user?.totalGames || 0, icon: Gamepad2, color: 'text-duel-purple-light' },
    { label: 'Wins', value: user?.totalWins || 0, icon: Trophy, color: 'text-duel-gold' },
    { label: 'Accuracy', value: `${user?.accuracy || 0}%`, icon: Target, color: 'text-duel-success' },
    { label: 'Daily Streak', value: `${user?.dailyStreak || 0}d`, icon: Flame, color: 'text-duel-crimson' },
  ];

  return (
    <PageLayout>
      <div className="max-w-5xl mx-auto">
        <div className="cinema-spotlight rounded-2xl p-6 mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Avatar username={user?.username || ''} src={user?.avatar} size="lg" />
            <div>
              <p className="text-xs uppercase tracking-widest text-duel-gold font-semibold mb-0.5">
                Now Showing
              </p>
              <h1 className="text-2xl sm:text-3xl font-extrabold">
                Welcome, {user?.username}
              </h1>
              <p className="text-gray-400 text-sm">
                Pick a mode — Solo rush, Daily Reel, or 1v1 Duel!
              </p>
            </div>
          </div>

          <button
            onClick={() => navigate('/daily')}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-duel-gold to-amber-600 text-black font-bold text-sm hover:opacity-95 transition-opacity shrink-0"
          >
            <Calendar size={16} />
            Play Today&apos;s Reel
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 mb-8">
          {stats.map((stat) => (
            <Card key={stat.label} className="text-center p-4 sm:p-5">
              <stat.icon size={22} className={`mx-auto mb-2 ${stat.color}`} />
              <p className="text-xl sm:text-2xl font-bold">{stat.value}</p>
              <p className="text-xs sm:text-sm text-gray-400">{stat.label}</p>
            </Card>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <button
            onClick={() => navigate('/single-player')}
            className="glass rounded-2xl p-6 text-center hover:border-duel-gold/60 transition-all duration-300 group cursor-pointer"
          >
            <div className="w-14 h-14 bg-duel-gold/20 rounded-2xl flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform">
              <Zap size={28} className="text-duel-gold" />
            </div>
            <h2 className="text-lg font-bold mb-1.5">Single Player</h2>
            <p className="text-gray-400 text-xs sm:text-sm">
              Beat the clock on random movies across industries
            </p>
          </button>

          <button
            onClick={() => navigate('/daily')}
            className="glass rounded-2xl p-6 text-center hover:border-duel-crimson/60 transition-all duration-300 group cursor-pointer"
          >
            <div className="w-14 h-14 bg-duel-crimson/20 rounded-2xl flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform">
              <Calendar size={28} className="text-duel-crimson" />
            </div>
            <h2 className="text-lg font-bold mb-1.5">Daily Challenge</h2>
            <p className="text-gray-400 text-xs sm:text-sm">
              One global movie a day — build your streak
            </p>
          </button>

          <button
            onClick={() => navigate('/create-room')}
            className="glass rounded-2xl p-6 text-center hover:border-duel-purple/60 transition-all duration-300 group cursor-pointer"
          >
            <div className="w-14 h-14 bg-duel-purple/20 rounded-2xl flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform">
              <Plus size={28} className="text-duel-purple-light" />
            </div>
            <h2 className="text-lg font-bold mb-1.5">Create Duel</h2>
            <p className="text-gray-400 text-xs sm:text-sm">
              Host a private or public multi-round 1v1
            </p>
          </button>

          <button
            onClick={() => navigate('/join-room')}
            className="glass rounded-2xl p-6 text-center hover:border-duel-accent/60 transition-all duration-300 group cursor-pointer"
          >
            <div className="w-14 h-14 bg-duel-accent/20 rounded-2xl flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform">
              <LogIn size={28} className="text-duel-accent" />
            </div>
            <h2 className="text-lg font-bold mb-1.5">Join / Lobby</h2>
            <p className="text-gray-400 text-xs sm:text-sm">
              Enter a code or join open public duels
            </p>
          </button>
        </div>
      </div>
    </PageLayout>
  );
}
