import { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageLayout } from '../components/layout/PageLayout';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { MaskedAnswer } from '../components/game/MaskedAnswer';
import { GuessPanel } from '../components/game/GuessPanel';
import { GuessHistory } from '../components/game/GuessHistory';
import { PosterImage } from '../components/game/PosterImage';
import { useTimer } from '../hooks/useTimer';
import { useAuth } from '../context/AuthContext';
import { sounds } from '../lib/sound';
import { api } from '../lib/api';
import { IndustryInfo, ActorSuggestion, MaskedAnswers, Hint, Guess } from '../types';
import {
  ArrowLeft,
  Clock,
  Crown,
  Lightbulb,
  RefreshCw,
  Sparkles,
  Zap,
  Users,
  UserCheck,
  X,
  Loader2,
} from 'lucide-react';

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

  // Actor filter
  const [actorQuery, setActorQuery] = useState('');
  const [actorOptions, setActorOptions] = useState<ActorSuggestion[]>([]);
  const [selectedActor, setSelectedActor] = useState<ActorSuggestion | null>(null);
  const [searchingActors, setSearchingActors] = useState(false);
  const actorSeqRef = useRef(0);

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

  useEffect(() => {
    const seq = ++actorSeqRef.current;
    const timer = setTimeout(async () => {
      setSearchingActors(true);
      try {
        const res = await api.movies.actors(actorQuery.trim(), selectedIndustry);
        if (seq === actorSeqRef.current) setActorOptions(res.actors || []);
      } catch {
        if (seq === actorSeqRef.current) setActorOptions([]);
      } finally {
        if (seq === actorSeqRef.current) setSearchingActors(false);
      }
    }, actorQuery.trim() ? 250 : 0);
    return () => clearTimeout(timer);
  }, [actorQuery, selectedIndustry]);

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
        actor: selectedActor?.id || '',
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

  const handleGuess = async (guess: string) => {
    if (!sessionId || status !== 'playing') return;
    setError('');
    try {
      const res = await api.singlePlayer.guess(sessionId, { guess });
      if (res.correct) sounds.correct();
      else sounds.wrong();

      setGuesses((prev) => [
        ...prev,
        {
          playerId: user?.id || '',
          category: res.category,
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
                  Guess the Hero, Heroine, and Movie in one box before time runs out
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
                      onClick={() => {
                        setSelectedIndustry(ind.id);
                        setSelectedActor(null);
                      }}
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
                  Filter by Actor (Optional)
                </label>
                {selectedActor ? (
                  <div className="flex items-center justify-between bg-duel-purple/15 border border-duel-purple/40 rounded-xl px-3.5 py-2.5">
                    <div className="flex items-center gap-2">
                      <UserCheck size={16} className="text-duel-purple-light" />
                      <span className="text-sm font-semibold">{selectedActor.name}</span>
                      <span className="text-xs text-duel-purple-light">movies only</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedActor(null)}
                      className="text-gray-400 hover:text-white"
                    >
                      <X size={16} />
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div className="relative">
                      <Users size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500" />
                      <input
                        type="text"
                        value={actorQuery}
                        onChange={(e) => setActorQuery(e.target.value)}
                        placeholder="Search any actor (e.g. Vimal, Vijay, Prabhas, Trisha)..."
                        className="w-full pl-10 pr-10 py-2 bg-duel-dark border border-duel-border rounded-xl text-sm text-white placeholder-gray-500 outline-none focus:ring-2 focus:ring-duel-purple/50 focus:border-duel-purple"
                      />
                      {searchingActors && (
                        <Loader2
                          size={15}
                          className="absolute right-3.5 top-1/2 -translate-y-1/2 text-duel-purple-light animate-spin"
                        />
                      )}
                    </div>
                    {actorOptions.length > 0 && !actorQuery.trim() && (
                      <div className="flex flex-wrap gap-1.5">
                        {actorOptions.slice(0, 8).map((actor) => (
                          <button
                            key={actor.id}
                            type="button"
                            onClick={() => {
                              setSelectedActor(actor);
                              setActorQuery('');
                            }}
                            className="px-2.5 py-1 rounded-lg bg-duel-dark border border-duel-border text-xs text-gray-300 hover:border-duel-purple hover:text-white transition-colors"
                          >
                            {actor.name}
                          </button>
                        ))}
                      </div>
                    )}
                    {actorOptions.length > 0 && actorQuery.trim() && (
                      <div className="bg-duel-card border border-duel-border rounded-xl max-h-48 overflow-y-auto">
                        {actorOptions.map((actor) => (
                          <button
                            key={actor.id}
                            type="button"
                            onClick={() => {
                              setSelectedActor(actor);
                              setActorQuery('');
                            }}
                            className="w-full flex items-center justify-between px-3.5 py-2 text-left hover:bg-duel-purple/20 transition-colors border-b border-duel-border/40 last:border-none"
                          >
                            <div>
                              <p className="text-sm font-medium text-white">{actor.name}</p>
                              <p className="text-xs text-gray-400">
                                {actor.subtitle || 'Actor'} · {actor.industry}
                              </p>
                            </div>
                            <span className="text-[10px] px-2 py-0.5 rounded bg-duel-purple/20 text-duel-purple-light uppercase">
                              {actor.source}
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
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
            {selectedActor && (
              <span className="text-xs px-2.5 py-1 rounded-lg bg-duel-purple/20 text-duel-purple-light">
                {selectedActor.name}
              </span>
            )}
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
          <GuessPanel onSubmit={handleGuess} solvedCategories={solvedCategories} />
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="glass rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Lightbulb size={18} className="text-duel-gold" />
                <h3 className="font-semibold">Clues &amp; Hints</h3>
              </div>
              <span className="text-xs text-gray-400">
                Letter Hints left:{' '}
                <strong className="text-duel-accent">
                  {maxHints - hintsUsed}/{maxHints}
                </strong>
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
                <div className="flex flex-col sm:flex-row gap-4 items-center mb-6 text-left">
                  {revealedAnswers.posterUrl && (
                    <PosterImage
                      src={revealedAnswers.posterUrl}
                      alt={revealedAnswers.movie}
                      className="w-24 h-36 rounded-xl shadow-lg border border-duel-border"
                      iconSize={24}
                    />
                  )}
                  <div className="flex-1 w-full space-y-2">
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
