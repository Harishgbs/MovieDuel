import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Avatar } from '../ui/Avatar';
import { Button } from '../ui/Button';
import { LogOut, Trophy, User, Gamepad2 } from 'lucide-react';

export function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <nav className="glass border-b border-duel-border">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <Link to="/dashboard" className="flex items-center gap-2">
            <Gamepad2 size={28} className="text-duel-purple" />
            <span className="text-xl font-bold gradient-text">Movie Duel</span>
          </Link>

          {user && (
            <div className="flex items-center gap-4">
              <Link
                to="/leaderboard"
                className="text-gray-400 hover:text-white transition-colors"
              >
                <Trophy size={20} />
              </Link>
              <Link
                to="/profile"
                className="flex items-center gap-2 text-gray-300 hover:text-white transition-colors group"
              >
                <Avatar username={user.username} src={user.avatar} size="sm" />
                <span className="text-sm hidden sm:block">{user.username}</span>
              </Link>
              <Button variant="ghost" size="sm" onClick={handleLogout}>
                <LogOut size={16} />
              </Button>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
}
