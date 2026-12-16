import { Link } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import { Gamepad2, Users, Zap, Shield, MessageCircle, User } from 'lucide-react';

const features = [
  { icon: User, title: 'Solo Mode', desc: 'Beat the timer on random movies across industries' },
  { icon: Users, title: '1v1 Rounds', desc: 'Alternate setting & guessing with buzzer tie-breakers' },
  { icon: Zap, title: 'Smart Search', desc: 'Online movie suggestions with auto-filled cast' },
  { icon: Shield, title: 'Fair Play', desc: 'Server-side validation prevents cheating' },
  { icon: MessageCircle, title: 'In-Game Chat', desc: 'Real-time messaging with typing indicators' },
];

export function Landing() {
  return (
    <div className="min-h-screen bg-duel-black overflow-hidden">
      <div className="absolute inset-0 bg-gradient-radial from-duel-purple/10 via-transparent to-transparent pointer-events-none" />

      <nav className="relative z-10 flex items-center justify-between max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="flex items-center gap-2">
          <Gamepad2 size={32} className="text-duel-purple" />
          <span className="text-2xl font-bold gradient-text">Movie Duel</span>
        </div>
        <div className="flex items-center gap-3">
          <Link to="/login">
            <Button variant="ghost">Login</Button>
          </Link>
          <Link to="/signup">
            <Button>Sign Up</Button>
          </Link>
        </div>
      </nav>

      <section className="relative z-10 flex flex-col items-center justify-center text-center px-4 pt-20 pb-16">
        <div className="inline-flex items-center gap-2 glass rounded-full px-4 py-1.5 mb-8">
          <span className="w-2 h-2 rounded-full bg-duel-success animate-pulse" />
          <span className="text-sm text-gray-400">Single Player &amp; Real-Time 1v1</span>
        </div>

        <h1 className="text-5xl sm:text-6xl lg:text-7xl font-extrabold tracking-tight mb-6">
          <span className="gradient-text">Movie Duel</span>
          <br />
          <span className="text-white">Guess &amp; Conquer</span>
        </h1>

        <p className="text-lg sm:text-xl text-gray-400 max-w-2xl mb-10">
          Test your cinema knowledge solo against the clock or challenge friends across Hollywood, Kollywood, Tollywood, Bollywood, and more!
        </p>

        <div className="flex flex-col sm:flex-row gap-4">
          <Link to="/signup">
            <Button size="lg" className="text-lg px-10">
              <Gamepad2 size={20} className="mr-2" />
              Start Playing
            </Button>
          </Link>
          <Link to="/login">
            <Button size="lg" variant="secondary" className="text-lg px-10">
              I already have an account
            </Button>
          </Link>
        </div>
      </section>

      <section className="relative z-10 max-w-6xl mx-auto px-4 pb-20">
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4">
          {features.map((feature, i) => (
            <div key={i} className="glass rounded-xl p-5 text-center hover:border-duel-purple/50 transition-all duration-300">
              <feature.icon size={24} className="text-duel-purple-light mx-auto mb-3" />
              <h3 className="font-semibold mb-1 text-sm">{feature.title}</h3>
              <p className="text-xs text-gray-500">{feature.desc}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
