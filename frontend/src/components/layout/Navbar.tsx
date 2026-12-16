import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { isSoundMuted, setSoundMuted } from '../../lib/sound';
import { Avatar } from '../ui/Avatar';
import { Button } from '../ui/Button';
import { LogOut, Trophy, Film, Calendar, Volume2, VolumeX } from 'lucide-react';

export function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [muted, setMuted] = useState(isSoundMuted());

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const toggleSound = () => {
    const next = !muted;
    setMuted(next);
    setSoundMuted(next);
  };

  const isActive = (path: string) => location.pathname === path;

  return (
    <nav className="glass border-b border-duel-border sticky top-0 z-40">
      <div className="h-1 film-strip opacity-70" />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <Link to="/dashboard" className="flex items-center gap-2.5 shrink-0">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-duel-purple to-duel-crimson flex items-center justify-center shadow-md shadow-duel-purple/30">
              <Film size={20} className="text-white" />
            </div>
            <span className="text-xl font-extrabold gradient-text tracking-tight">
              Movie Duel
            </span>
          </Link>

          {user && (
            <div className="flex items-center gap-2 sm:gap-4">
              <Link
                to="/daily"
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-colors ${
                  isActive('/daily')
                    ? 'bg-duel-gold/20 text-duel-gold border border-duel-gold/30'
                    : 'text-gray-300 hover:text-duel-gold hover:bg-white/5'
                }`}
                title="Daily Challenge"
              >
                <Calendar size={16} />
                <span className="hidden sm:inline">Daily</span>
              </Link>

              <Link
                to="/leaderboard"
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-colors ${
                  isActive('/leaderboard')
                    ? 'bg-duel-purple/20 text-duel-purple-light'
                    : 'text-gray-300 hover:text-white hover:bg-white/5'
                }`}
                title="Leaderboard"
              >
                <Trophy size={16} />
                <span className="hidden md:inline">Ranks</span>
              </Link>

              <button
                type="button"
                onClick={toggleSound}
                className="p-2 rounded-lg text-gray-400 hover:text-white hover:bg-white/5 transition-colors"
                title={muted ? 'Unmute Sound Effects' : 'Mute Sound Effects'}
              >
                {muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
              </button>

              <Link
                to="/profile"
                className="flex items-center gap-2 text-gray-300 hover:text-white transition-colors pl-1"
              >
                <Avatar username={user.username} src={user.avatar} size="sm" />
                <span className="text-sm font-medium hidden sm:block max-w-[110px] truncate">
                  {user.username}
                </span>
              </Link>

              <Button variant="ghost" size="sm" onClick={handleLogout} title="Logout">
                <LogOut size={16} />
              </Button>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
}
