import { useState, FormEvent, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageLayout } from '../components/layout/PageLayout';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { MovieSearchPicker } from '../components/game/MovieSearchPicker';
import { useGame } from '../hooks/useGame';
import { ClipboardCopy, Eye, EyeOff, ArrowLeft, Loader2, Globe, Lock } from 'lucide-react';

export function CreateRoom() {
  const [industry, setIndustry] = useState('all');
  const [maxRounds, setMaxRounds] = useState(2);
  const [isPublic, setIsPublic] = useState(false);
  const [hero, setHero] = useState('');
  const [heroine, setHeroine] = useState('');
  const [movie, setMovie] = useState('');
  const [copied, setCopied] = useState(false);
  const [showAnswers, setShowAnswers] = useState(false);
  const [localError, setLocalError] = useState('');
  const { game, createRoom } = useGame();
  const navigate = useNavigate();

  useEffect(() => {
    if (game.status === 'playing' && game.roomCode) {
      navigate(`/game/${game.roomCode}`);
    }
  }, [game.status, game.roomCode, navigate]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setLocalError('');

    if (!hero.trim() || !heroine.trim() || !movie.trim()) {
      setLocalError('Movie, Hero, and Heroine are required');
      return;
    }

    createRoom(hero.trim(), heroine.trim(), movie.trim(), industry, maxRounds, isPublic);
  };

  const handleCopyCode = async () => {
    if (game.roomCode) {
      await navigator.clipboard.writeText(game.roomCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const displayError = localError || game.error;

  if (game.status !== 'waiting' || !game.roomCode) {
    return (
      <PageLayout>
        <div className="max-w-xl mx-auto">
          <button
            onClick={() => navigate('/dashboard')}
            className="flex items-center gap-2 text-gray-400 hover:text-white mb-6 transition-colors"
          >
            <ArrowLeft size={18} />
            Back to Dashboard
          </button>

          <Card>
            <h1 className="text-2xl font-bold mb-1">Create Multiplayer Duel</h1>
            <p className="text-gray-400 mb-6 text-sm">
              Pick the movie type, rounds, and Round 1&apos;s movie. Roles swap every round, with a buzzer tie-breaker if tied!
            </p>

            <form onSubmit={handleSubmit} className="space-y-5">
              {displayError && (
                <div className="bg-red-500/10 border border-red-500/20 rounded-lg p-3 text-sm text-red-400">
                  {displayError}
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Room Visibility
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setIsPublic(false)}
                    className={`py-2.5 px-3 rounded-xl text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-all ${
                      !isPublic
                        ? 'bg-duel-purple text-white shadow-md shadow-duel-purple/25'
                        : 'bg-duel-dark border border-duel-border text-gray-400 hover:text-white'
                    }`}
                  >
                    <Lock size={15} />
                    Private (Code Only)
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsPublic(true)}
                    className={`py-2.5 px-3 rounded-xl text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-all ${
                      isPublic
                        ? 'bg-duel-accent text-black shadow-md shadow-duel-accent/25'
                        : 'bg-duel-dark border border-duel-border text-gray-400 hover:text-white'
                    }`}
                  >
                    <Globe size={15} />
                    Public (Open Lobby)
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Number of Rounds
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {[2, 4, 6, 8].map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setMaxRounds(r)}
                      className={`py-2 rounded-lg text-sm font-semibold transition-all ${
                        maxRounds === r
                          ? 'bg-duel-purple text-white shadow-md shadow-duel-purple/25'
                          : 'bg-duel-dark border border-duel-border text-gray-400 hover:text-white'
                      }`}
                    >
                      {r} Rounds
                    </button>
                  ))}
                </div>
              </div>

              <MovieSearchPicker
                industry={industry}
                onIndustryChange={setIndustry}
                movie={movie}
                hero={hero}
                heroine={heroine}
                onChange={({ movie: m, hero: h, heroine: he }) => {
                  setMovie(m);
                  setHero(h);
                  setHeroine(he);
                }}
              />

              <Button type="submit" className="w-full" size="lg">
                Create Room
              </Button>
            </form>
          </Card>
        </div>
      </PageLayout>
    );
  }

  return (
    <PageLayout>
      <div className="max-w-lg mx-auto text-center">
        <Card className="animate-bounce-in">
          <div className="w-16 h-16 bg-duel-success/20 rounded-full flex items-center justify-center mx-auto mb-4">
            <Loader2 size={32} className="text-duel-success animate-spin" />
          </div>

          <h1 className="text-2xl font-bold mb-2">Room Created!</h1>
          <p className="text-gray-400 mb-2">
            {isPublic ? 'Listed in Public Lobby & shareable via code:' : 'Share this code with your friend:'}
          </p>
          <p className="text-xs text-duel-purple-light mb-6">
            {game.maxRounds} Rounds · {game.industry.toUpperCase()}
          </p>

          <div className="flex items-center justify-center gap-3 mb-6">
            <div className="mono text-3xl sm:text-4xl font-bold tracking-[0.3em] text-duel-purple-light bg-duel-dark px-6 py-4 rounded-xl">
              {game.roomCode}
            </div>
            <button
              onClick={handleCopyCode}
              className="glass p-4 rounded-xl hover:border-duel-purple/50 transition-all"
              type="button"
            >
              <ClipboardCopy size={20} className={copied ? 'text-duel-success' : 'text-gray-400'} />
            </button>
          </div>

          {copied && (
            <p className="text-duel-success text-sm mb-4 animate-fade-in">Copied to clipboard!</p>
          )}

          <div className="glass rounded-xl p-4 mb-6">
            <button
              type="button"
              onClick={() => setShowAnswers(!showAnswers)}
              className="flex items-center justify-center gap-2 text-sm text-gray-400 hover:text-white mb-3 transition-colors w-full"
            >
              {showAnswers ? <EyeOff size={16} /> : <Eye size={16} />}
              {showAnswers ? 'Hide Round 1 Answers' : 'Show Round 1 Answers'}
            </button>

            {showAnswers && (
              <div className="space-y-2 animate-fade-in text-left">
                {[
                  { label: 'Hero', value: hero },
                  { label: 'Heroine', value: heroine },
                  { label: 'Movie', value: movie },
                ].map((item) => (
                  <div key={item.label} className="flex justify-between text-sm">
                    <span className="text-gray-400">{item.label}:</span>
                    <span className="text-duel-purple-light font-medium">{item.value}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <p className="text-gray-500 text-sm">Waiting for Player 2 to join...</p>
        </Card>
      </div>
    </PageLayout>
  );
}
