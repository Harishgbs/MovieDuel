import { useState, useEffect, useCallback } from 'react';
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
import { MaskedAnswers, Hint, Guess } from '../types';
import {
  ArrowLeft,
  Calendar,
  Clock,
  Crown,
  Flame,
  Lightbulb,
  Share2,
  Sparkles,
  Check,
} from 'lucide-react';

export function DailyChallenge() {
  const navigate = useNavigate();
  const { user, updateUser } = useAuth();

  const [loading, setLoading] = useState(true);
  const [dateKey, setDateKey] = useState('');
  const [industry, setIndustry] = useState('');
  const [timeLimit, setTimeLimit] = useState(120);
  const [maskedAnswers, setMaskedAnswers] = useState<MaskedAnswers | null>(null);
  const [revealedAnswers, setRevealedAnswers] = useState<MaskedAnswers | null>(null);
  const [solvedCategories, setSolvedCategories] = useState<('hero' | 'heroine' | 'movie')[]>([]);
  const [hints, setHints] = useState<Hint[]>([]);
  const [guesses, setGuesses] = useState<Guess[]>([]);
  const [score, setScore] = useState(0);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [maxHints, setMaxHints] = useState(3);
  const [dailyStreak, setDailyStreak] = useState(user?.dailyStreak || 0);
  const [finished, setFinished] = useState(false);
  const [won, setWon] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [hintLoading, setHintLoading] = useState(false);
  const [copiedShare, setCopiedShare] = useState(false);
  const [error, setError] = useState('');

  const refreshProfile = useCallback(() => {
    api.auth
      .me()
      .then((res) => updateUser(res.user))
      .catch(() => {});
  }, [updateUser]);

  useEffect(() => {
    api.daily
      .get()
      .then((res) => {
        setDateKey(res.dateKey);
        setIndustry(res.industry);
        setTimeLimit(res.timeLimit);
        setMaskedAnswers(res.maskedAnswers);
        setSolvedCategories(res.solvedCategories || []);
        setHints(res.hints || []);
        setScore(res.score);
        setHintsUsed(res.hintsUsed);
        setMaxHints(res.maxHints);
        setDailyStreak(res.dailyStreak);
        setFinished(res.finished);
        setWon(res.won);
        setElapsedSeconds(res.elapsedSeconds);
        if (res.answers) setRevealedAnswers(res.answers);
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : 'Failed to load Daily Challenge');
      })
      .finally(() => setLoading(false));
  }, []);

  const handleExpire = useCallback(async () => {
    if (finished || loading) return;
    try {
      const res = await api.daily.timeout();
      setFinished(true);
      setWon(res.won);
      setScore(res.score);
      setRevealedAnswers(res.answers);
      refreshProfile();
    } catch {
      setFinished(true);
    }
  }, [finished, loading, refreshProfile]);

  const { time, formattedTime } = useTimer(timeLimit, handleExpire, !loading && !finished);

  useEffect(() => {
    if (!loading && !finished && time > 0 && time <= 10) {
      sounds.tick();
    }
  }, [time, loading, finished]);

  const handleGuess = async (guess: string) => {
    if (finished) return;
    setError('');
    try {
      const res = await api.daily.guess({ guess });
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

      if (res.finished) {
        setFinished(true);
        setWon(res.won);
        if (res.won) sounds.win();
        if (res.answers) setRevealedAnswers(res.answers);
        if (res.elapsedSeconds) setElapsedSeconds(res.elapsedSeconds);
        if (res.dailyStreak !== undefined) setDailyStreak(res.dailyStreak);
        refreshProfile();
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to submit guess');
    }
  };

  const handleRevealHint = async (category: 'hero' | 'heroine' | 'movie') => {
    if (finished || hintsUsed >= maxHints) return;
    setHintLoading(true);
    setError('');
    try {
      const res = await api.daily.hint(category);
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

  const handleShare = async () => {
    const grid = (['hero', 'heroine', 'movie'] as const)
      .map((c) => (solvedCategories.includes(c) ? '🟩' : '🟥'))
      .join('');
    const text = `🎬 Movie Duel Daily (${dateKey})\n${grid} Score: ${score} pts${
      won ? ` · ${elapsedSeconds}s` : ''
    }\n🔥 Streak: ${dailyStreak}\nPlay: https://movie-duel-jet.vercel.app`;
    await navigator.clipboard.writeText(text);
    setCopiedShare(true);
    setTimeout(() => setCopiedShare(false), 2500);
  };

  if (loading) {
    return (
      <PageLayout>
        <div className="flex justify-center py-20">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-duel-gold" />
        </div>
      </PageLayout>
    );
  }

  return (
    <PageLayout>
      <div className="max-w-4xl mx-auto space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            onClick={() => navigate('/dashboard')}
            className="flex items-center gap-2 text-gray-400 hover:text-white transition-colors"
          >
            <ArrowLeft size={18} />
            Back
          </button>

          <div className="flex items-center gap-2 sm:gap-3">
            <div className="glass rounded-lg px-3 py-1.5 flex items-center gap-1.5 text-xs sm:text-sm">
              <Calendar size={15} className="text-duel-gold" />
              <span>{dateKey}</span>
            </div>
            <div className="glass rounded-lg px-3 py-1.5 flex items-center gap-1.5 text-xs sm:text-sm text-duel-crimson font-semibold">
              <Flame size={15} />
              <span>{dailyStreak}d Streak</span>
            </div>
            {!finished && (
              <div
                className={`flex items-center gap-1.5 glass rounded-lg px-3 py-1.5 ${
                  time > 60 ? 'text-duel-success' : time > 30 ? 'text-duel-gold' : 'text-duel-danger'
                }`}
              >
                <Clock size={16} />
                <span className="mono font-bold text-base sm:text-lg">{formattedTime}</span>
              </div>
            )}
            <div className="glass rounded-lg px-3 py-1.5 text-sm">
              <span className="text-gray-400">Score: </span>
              <span className="font-bold text-duel-gold">{score}</span>
            </div>
          </div>
        </div>

        <div className="cinema-spotlight rounded-2xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs uppercase tracking-widest text-duel-gold font-semibold">
              Daily Feature Film
            </p>
            <h1 className="text-xl sm:text-2xl font-extrabold">Today&apos;s Movie Reel</h1>
          </div>
          <span className="text-xs px-3 py-1 rounded-full bg-duel-purple/20 text-duel-purple-light uppercase font-semibold">
            {industry}
          </span>
        </div>

        {error && (
          <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-3 text-sm text-red-400">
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

        {!finished && (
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
                Hints left: <strong className="text-duel-accent">{maxHints - hintsUsed}/{maxHints}</strong>
              </span>
            </div>

            {!finished && (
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

          {finished ? (
            <Card className="text-center space-y-4">
              <div className="flex items-center justify-center gap-2">
                <Crown size={24} className={won ? 'text-duel-gold' : 'text-gray-400'} />
                <h2 className="text-xl font-bold">
                  {won ? "Today's Reel Solved!" : "Today's Reel Ended"}
                </h2>
              </div>

              {revealedAnswers && (
                <div className="flex flex-col sm:flex-row gap-3 items-center text-left">
                  {revealedAnswers.posterUrl && (
                    <PosterImage
                      src={revealedAnswers.posterUrl}
                      alt={revealedAnswers.movie}
                      className="w-20 h-28 rounded-xl shadow-md border border-duel-border"
                      iconSize={20}
                    />
                  )}
                  <div className="flex-1 w-full space-y-2">
                    {[
                      { label: 'Hero', value: revealedAnswers.hero },
                      { label: 'Heroine', value: revealedAnswers.heroine },
                      { label: 'Movie', value: revealedAnswers.movie },
                    ].map((item) => (
                      <div key={item.label} className="flex justify-between bg-duel-dark rounded-lg px-3 py-2 text-sm">
                        <span className="text-gray-400">{item.label}:</span>
                        <span className="text-duel-purple-light font-medium">{item.value}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <Button onClick={handleShare} className="w-full">
                {copiedShare ? <Check size={16} className="mr-2" /> : <Share2 size={16} className="mr-2" />}
                {copiedShare ? 'Copied Share Card!' : 'Share Daily Result'}
              </Button>
            </Card>
          ) : (
            <GuessHistory guesses={guesses} currentUserId={user?.id} />
          )}
        </div>
      </div>
    </PageLayout>
  );
}
