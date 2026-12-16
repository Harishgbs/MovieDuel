import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageLayout } from '../components/layout/PageLayout';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { MaskedAnswer } from '../components/game/MaskedAnswer';
import { GuessPanel } from '../components/game/GuessPanel';
import { GuessHistory } from '../components/game/GuessHistory';
import { useTimer } from '../hooks/useTimer';
import { useAuth } from '../context/AuthContext';
import { sounds } from '../lib/sound';
import { api } from '../lib/api';
import { IndustryInfo, MaskedAnswers, Hint, Guess } from '../types';
import { ArrowLeft, Clock, Crown, Lightbulb, RefreshCw, Sparkles, Zap } from 'lucide-react';

const DEFAULT_INDUSTRIES: IndustryInfo[] = [
  { id: 'all', label: 'All Industries', languageCode: null },
  { id: 'hollywood', label: 'Hollywood', languageCode: 'en' },
  { id: 'kollywood', label: 'Kollywood (Tamil)', languageCode: 'ta' },
  { id: 'tollywood', label: 'Tollywood (Telugu)', languageCode: 'te' },
  { id: 'bollywood', label: 'Bollywood (Hindi)', languageCode: 'hi' },
  { id: 'mollywood', label: 'Mollywood (Malayalam)', languageCode: 'ml' },
  { id: 'sandalwood', label: 'Sandalwood (Kannada)', languageCode: 'kn' },
];

export function SinglePlayer() {
  const navigate = useNavigate();
  const { user, updateUser } = useAuth();
  const [industries, setIndustries] = useState<IndustryInfo[]>(DEFAULT_INDUSTRIES);
  const [selectedIndustry, setSelectedIndustry] = useState('all');
  const [timeLimit, setTimeLimit] = useState(120);

  const [sessionId, setSessionId] = useState<string | null>(null);
  const [status, setStatus] = useState<'setup' | 'playing' | 'won' | 'lost'>('setup');
  const [maskedAnswers, setMaskedAnswers] = useState<MaskedAnswers | null>(null);
  const [revealedAnswers, setRevealedAnswers] = useState<MaskedAnswers | null>(null);
  const [solvedCategories, setSolvedCategories] = useState<('hero' | 'heroine' | 'movie')[]>([]);
  const [hints, setHints] = useState<Hint[]>([]);
  const [guesses, setGuesses] = useState<Guess[]>([]);
  const [score, setScore] = useState(0);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [maxHints, setMaxHints] = useState(3);
  const [hintLoading, setHintLoading] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api.movies
      .industries()
      .then((res) => {
        if (res.industries?.length) setIndustries(res.industries);
      })
      .catch(() => {});
  }, []);

  const refreshProfile = useCallback(() => {
    api.auth
      .me()
      .then((res) => updateUser(res.user))
      .catch(() => {});
  }, [updateUser]);

  const handleExpire = useCallback(async () => {
    if (!sessionId || status !== 'playing') return;
    try {
      const res = await api.singlePlayer.timeout(sessionId);
      setStatus('lost');
      setRevealedAnswers(res.answers);
      refreshProfile();
    } catch {
      setStatus('lost');
    }
  }, [sessionId, status, refreshProfile]);

  const { time, formattedTime, reset } = useTimer(timeLimit, handleExpire, status === 'playing');

  useEffect(() => {
    if (status === 'playing' && time > 0 && time <= 10) {
      sounds.tick();
    }
  }, [time, status]);

  const handleStart = async () => {
    setError('');
    setLoading(true);
    try {
      const res = await api.singlePlayer.start({
        industry: selectedIndustry,
        timeLimit,
      });
      setSessionId(res.sessionId);
      setMaskedAnswers(res.maskedAnswers);
      setRevealedAnswers(null);
      setSolvedCategories([]);
      setHints(res.hints || []);
      setGuesses([]);
      setScore(0);
      setHintsUsed(res.hintsUsed ?? 0);
      setMaxHints(res.maxHints ?? 3);
      setStatus('playing');
      reset();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to start game');
    } finally {
      setLoading(false);
    }
  };

  const handleGuess = async (category: 'hero' | 'heroine' | 'movie', guess: string) => {
    if (!sessionId || status !== 'playing') return;
    setError('');
    try {
      const res = await api.singlePlayer.guess(sessionId, { category, guess });
      if (res.correct) sounds.correct();
      else sounds.wrong();

      setGuesses((prev) => [
        ...prev,
        {
          playerId: user?.id || '',
          category,
          guess: res.correct && res.answer ? res.answer : guess,
          correct: res.correct,
          timestamp: new Date().toISOString(),
        },
      ]);
      setMaskedAnswers(res.maskedAnswers);
      setSolvedCategories(res.solvedCategories);
      setScore(res.score);

      if (res.status === 'WON') {
        sounds.win();
        setStatus('won');
        if (res.answers) setRevealedAnswers(res.answers);
        refreshProfile();
      } else if (res.status === 'LOST') {
        setStatus('lost');
        if (res.answers) setRevealedAnswers(res.answers);
        refreshProfile();
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to submit guess');
    }
  };

  const handleRevealHint = async (category: 'hero' | 'heroine' | 'movie') => {
    if (!sessionId || status !== 'playing' || hintsUsed >= maxHints) return;
    setError('');
    setHintLoading(true);
    try {
      const res = await api.singlePlayer.hint(sessionId, category);
      setMaskedAnswers(res.maskedAnswers);
      setHintsUsed(res.hintsUsed);
      setMaxHints(res.maxHints);
      setScore(res.score);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to reveal hint');
    } finally {
      setHintLoading(false);
    }
  };

  if (status === 'setup') {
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
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 rounded-xl bg-duel-gold/20 flex items-center justify-center">
                <Zap size={20} className="text-duel-gold" />
              </div>
              <div>
                <h1 className="text-2xl font-bold">Single Player</h1>
                <p className="text-sm text-gray-400">
                  Guess the Hero, Heroine, and Movie before the timer ends
                </p>
              </div>
            </div>

            {error && (
              <div className="bg-red-500/10 border border-red-500/20 rounded-lg p-3 text-sm text-red-400 my-4">
                {error}
              </div>
            )}

            <div className="space-y-5 mt-6">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Select Movie Type
                </label>
                <div className="flex flex-wrap gap-2">
                  {industries.map((ind) => (
                    <button
                      key={ind.id}
                      type="button"
                      onClick={() => setSelectedIndustry(ind.id)}
                      className={`px-3 py-2 rounded-lg text-xs font-medium transition-all ${
                        selectedIndustry === ind.id
                          ? 'bg-duel-purple text-white shadow-md shadow-duel-purple/25'
                          : 'bg-duel-dark border border-duel-border text-gray-400 hover:text-white'
                      }`}
                    >
                      {ind.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Time Limit
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[60, 120, 180].map((sec) => (
                    <button
                      key={sec}
                      type="button"
                      onClick={() => setTimeLimit(sec)}
                      className={`py-2 rounded-lg text-sm font-semibold transition-all ${
                        timeLimit === sec
                          ? 'bg-duel-accent/20 border border-duel-accent text-duel-accent'
                          : 'bg-duel-dark border border-duel-border text-gray-400 hover:text-white'
                      }`}
                    >
                      {sec}s
                    </button>
                  ))}
                </div>
              </div>

              <Button onClick={handleStart} loading={loading} className="w-full" size="lg">
                Start Challenge
              </Button>
            </div>
          </Card>
        </div>
      </PageLayout>
    );
  }

  return (
    <PageLayout>
      <div className="max-w-4xl mx-auto space-y-4">
        <div className="flex items-center justify-between">
          <button
            onClick={() => navigate('/dashboard')}
            className="flex items-center gap-2 text-gray-400 hover:text-white transition-colors"
          >
            <ArrowLeft size={18} />
            Exit
          </button>

          <div className="flex items-center gap-3">
            <div
              className={`flex items-center gap-2 glass rounded-lg px-3 py-1.5 ${
                time > 60 ? 'text-duel-success' : time > 30 ? 'text-duel-gold' : 'text-duel-danger'
              }`}
            >
              <Clock size={16} />
              <span className="mono font-bold text-lg">{formattedTime}</span>
            </div>

            <div className="glass rounded-lg px-3 py-1.5">
              <span className="text-sm text-gray-400">Score: </span>
              <span className="font-bold text-duel-gold">{score}</span>
            </div>
          </div>
        </div>

        {error && (
          <div className="bg-red-500/10 border border-red-500/20 rounded-lg p-3 text-sm text-red-400">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <MaskedAnswer
            label="Hero"
            value={maskedAnswers?.hero || ''}
            revealed={solvedCategories.includes('hero')}
          />
          <MaskedAnswer
            label="Heroine"
            value={maskedAnswers?.heroine || ''}
            revealed={solvedCategories.includes('heroine')}
          />
          <MaskedAnswer
            label="Movie"
            value={maskedAnswers?.movie || ''}
            revealed={solvedCategories.includes('movie')}
          />
        </div>

        {status === 'playing' && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <GuessPanel
              category="hero"
              onSubmit={handleGuess}
              disabled={solvedCategories.includes('hero')}
            />
            <GuessPanel
              category="heroine"
              onSubmit={handleGuess}
              disabled={solvedCategories.includes('heroine')}
            />
            <GuessPanel
              category="movie"
              onSubmit={handleGuess}
              disabled={solvedCategories.includes('movie')}
            />
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="glass rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Lightbulb size={18} className="text-duel-gold" />
                <h3 className="font-semibold">Clues &amp; Hints</h3>
              </div>
              <span className="text-xs text-gray-400">
                Letter Hints left: <strong className="text-duel-accent">{maxHints - hintsUsed}/{maxHints}</strong>
              </span>
            </div>

            {status === 'playing' && (
              <div className="bg-duel-dark/80 rounded-lg p-2.5 border border-duel-border">
                <p className="text-xs text-gray-400 mb-2 flex items-center gap-1">
                  <Sparkles size={12} className="text-duel-accent" />
                  Reveal 1 letter (-3 pts):
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {(['hero', 'heroine', 'movie'] as const).map((cat) => (
                    <Button
                      key={cat}
                      type="button"
                      size="sm"
                      variant="secondary"
                      disabled={
                        hintLoading ||
                        hintsUsed >= maxHints ||
                        solvedCategories.includes(cat)
                      }
                      onClick={() => handleRevealHint(cat)}
                    >
                      {cat.charAt(0).toUpperCase() + cat.slice(1)}
                    </Button>
                  ))}
                </div>
              </div>
            )}

            <div className="space-y-2">
              {hints.map((hint, idx) => (
                <div key={idx} className="bg-duel-dark rounded-lg p-2.5 text-sm">
                  <span className="text-duel-purple-light font-medium">{hint.label}:</span>{' '}
                  <span className="text-gray-200">{hint.value}</span>
                </div>
              ))}
            </div>
          </div>

          <GuessHistory guesses={guesses} currentUserId={user?.id} />
        </div>

        {(status === 'won' || status === 'lost') && (
          <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <Card className="max-w-md w-full text-center animate-bounce-in">
              <div
                className={`w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4 ${
                  status === 'won'
                    ? 'bg-gradient-to-br from-duel-gold to-yellow-500'
                    : 'bg-red-500/20'
                }`}
              >
                <Crown size={40} className={status === 'won' ? 'text-white' : 'text-red-400'} />
              </div>

              <h2 className="text-3xl font-bold mb-2">
                {status === 'won' ? 'You Cracked It!' : "Time's Up!"}
              </h2>
              <p className="text-gray-400 mb-4">
                {status === 'won' ? 'Great cinema instincts!' : 'Better luck next movie!'}
              </p>

              <div className="glass rounded-xl p-4 mb-5">
                <p className="text-sm text-gray-400 mb-1">Score</p>
                <p className="text-4xl font-bold text-duel-gold">{score}</p>
              </div>

              {revealedAnswers && (
                <div className="space-y-2 mb-6 text-left">
                  {[
                    { label: 'Hero', value: revealedAnswers.hero },
                    { label: 'Heroine', value: revealedAnswers.heroine },
                    { label: 'Movie', value: revealedAnswers.movie },
                  ].map((item) => (
                    <div key={item.label} className="flex justify-between glass rounded-lg px-3 py-2">
                      <span className="text-gray-400">{item.label}:</span>
                      <span className="text-duel-purple-light font-medium">{item.value}</span>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex gap-3">
                <Button onClick={handleStart} loading={loading} className="flex-1">
                  <RefreshCw size={16} className="mr-2" />
                  Next Movie
                </Button>
                <Button onClick={() => setStatus('setup')} variant="secondary" className="flex-1">
                  Change Mode
                </Button>
              </div>
            </Card>
          </div>
        )}
      </div>
    </PageLayout>
  );
}
