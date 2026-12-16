import { Router, Response } from 'express';
import mongoose from 'mongoose';
import { authenticateToken, AuthRequest } from '../middleware/auth';
import { DailyChallenge, IDailyChallenge } from '../models/DailyChallenge';
import { MatchHistory } from '../models/MatchHistory';
import { User } from '../models/User';
import { getDailySeedMovie, resolvePosterForTitle } from '../services/movieService';
import { maskAnswer, isGuessMatch, revealOneLetter, matchAnyUnsolvedCategory } from '../utils/gameText';

const router = Router();
const DAILY_TIME_LIMIT = 120;
const MAX_HINTS = 3;
const HINT_COST = 3;

function getTodayDateKey(): string {
  return new Date().toISOString().slice(0, 10);
}

function getYesterdayDateKey(): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
}

async function getOrCreateDaily(dateKey: string): Promise<IDailyChallenge> {
  const existing = await DailyChallenge.findOne({ dateKey }).select('+answers');
  if (existing) return existing;

  const movie = getDailySeedMovie(dateKey);
  const posterUrl = await resolvePosterForTitle(movie.title, movie.year, movie.industry);
  const created = new DailyChallenge({
    dateKey,
    industry: movie.industry,
    answers: {
      hero: movie.hero,
      heroine: movie.heroine,
      movie: movie.title,
      posterUrl,
    },
    maskedAnswers: {
      hero: maskAnswer(movie.hero),
      heroine: maskAnswer(movie.heroine),
      movie: maskAnswer(movie.title),
    },
    hints: movie.hints,
    attempts: [],
  });
  try {
    await created.save();
    return created;
  } catch (err) {
    const retry = await DailyChallenge.findOne({ dateKey }).select('+answers');
    if (retry) return retry;
    throw err;
  }
}

router.get('/', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const dateKey = getTodayDateKey();
    const daily = await getOrCreateDaily(dateKey);
    const user = await User.findById(req.userId).select('dailyStreak lastDailyDate');

    let attempt = daily.attempts.find((a) => a.userId.toString() === req.userId);
    if (!attempt) {
      daily.attempts.push({
        userId: new mongoose.Types.ObjectId(req.userId),
        score: 0,
        won: false,
        elapsedSeconds: 0,
        solvedCategories: [],
        guessesCount: 0,
        startedAt: new Date(),
        maskedAnswers: { ...daily.maskedAnswers },
        hintsUsed: 0,
      });
      await daily.save();
      attempt = daily.attempts[daily.attempts.length - 1];
    }

    const finished = Boolean(attempt.completedAt);

    res.json({
      dateKey,
      industry: daily.industry,
      timeLimit: DAILY_TIME_LIMIT,
      hints: daily.hints,
      maskedAnswers: attempt.maskedAnswers || daily.maskedAnswers,
      solvedCategories: attempt.solvedCategories,
      score: attempt.score,
      won: attempt.won,
      finished,
      elapsedSeconds: attempt.elapsedSeconds,
      hintsUsed: attempt.hintsUsed || 0,
      maxHints: MAX_HINTS,
      dailyStreak: user?.dailyStreak || 0,
      answers: finished ? daily.answers : undefined,
    });
  } catch (error) {
    console.error('Daily GET error:', error);
    res.status(500).json({ message: 'Failed to load Daily Challenge' });
  }
});

router.post('/hint', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const dateKey = getTodayDateKey();
    const daily = await getOrCreateDaily(dateKey);
    const attempt = daily.attempts.find((a) => a.userId.toString() === req.userId);

    if (!attempt || attempt.completedAt) {
      res.status(400).json({ message: 'Daily challenge already completed' });
      return;
    }

    if ((attempt.hintsUsed || 0) >= MAX_HINTS) {
      res.status(400).json({ message: `Maximum ${MAX_HINTS} letter hints used` });
      return;
    }

    const requested = req.body.category as 'hero' | 'heroine' | 'movie' | undefined;
    const cats: ('hero' | 'heroine' | 'movie')[] = ['hero', 'heroine', 'movie'];
    const target =
      requested && cats.includes(requested) && !attempt.solvedCategories.includes(requested)
        ? requested
        : cats.find((c) => !attempt.solvedCategories.includes(c));

    if (!target) {
      res.status(400).json({ message: 'All categories solved' });
      return;
    }

    attempt.maskedAnswers[target] = revealOneLetter(
      daily.answers[target],
      attempt.maskedAnswers[target]
    );
    attempt.hintsUsed = (attempt.hintsUsed || 0) + 1;
    attempt.score = Math.max(0, attempt.score - HINT_COST);
    await daily.save();

    res.json({
      category: target,
      maskedAnswers: attempt.maskedAnswers,
      hintsUsed: attempt.hintsUsed,
      maxHints: MAX_HINTS,
      score: attempt.score,
    });
  } catch (error) {
    console.error('Daily hint error:', error);
    res.status(500).json({ message: 'Failed to reveal hint' });
  }
});

router.post('/guess', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const { category, guess } = req.body as {
      category?: 'hero' | 'heroine' | 'movie';
      guess?: string;
    };

    if (!guess?.trim()) {
      res.status(400).json({ message: 'Guess is required' });
      return;
    }

    if (category && !['hero', 'heroine', 'movie'].includes(category)) {
      res.status(400).json({ message: 'Invalid category' });
      return;
    }

    const dateKey = getTodayDateKey();
    const daily = await getOrCreateDaily(dateKey);
    const attempt = daily.attempts.find((a) => a.userId.toString() === req.userId);

    if (!attempt) {
      res.status(404).json({ message: 'Daily attempt not initialized' });
      return;
    }

    if (attempt.completedAt) {
      res.status(400).json({ message: 'You have already completed today’s challenge' });
      return;
    }

    const elapsedSeconds = Math.max(
      1,
      Math.floor((Date.now() - new Date(attempt.startedAt).getTime()) / 1000)
    );

    if (elapsedSeconds > DAILY_TIME_LIMIT + 3) {
      attempt.completedAt = new Date();
      attempt.elapsedSeconds = DAILY_TIME_LIMIT;
      attempt.won = false;
      await daily.save();
      const user = await User.findByIdAndUpdate(
        req.userId,
        { $inc: { totalGames: 1 } },
        { new: true }
      );
      if (user) {
        await MatchHistory.create({
          mode: 'daily',
          industry: daily.industry,
          players: [{ userId: user._id, username: user.username, score: attempt.score }],
          winnerId: null,
          summary: `Daily ${dateKey}: Timed out`,
        });
      }
      res.json({
        correct: false,
        timedOut: true,
        finished: true,
        won: false,
        score: attempt.score,
        answers: daily.answers,
        maskedAnswers: attempt.maskedAnswers,
        solvedCategories: attempt.solvedCategories,
        dailyStreak: user?.dailyStreak || 0,
      });
      return;
    }

    if (category && attempt.solvedCategories.includes(category)) {
      res.json({
        correct: true,
        alreadySolved: true,
        category,
        answer: daily.answers[category],
        score: attempt.score,
        maskedAnswers: attempt.maskedAnswers,
        solvedCategories: attempt.solvedCategories,
        finished: false,
        won: false,
      });
      return;
    }

    const matchedCategory: 'hero' | 'heroine' | 'movie' | null = category
      ? isGuessMatch(guess, daily.answers[category], category)
        ? category
        : null
      : matchAnyUnsolvedCategory(guess, daily.answers, attempt.solvedCategories);

    const isCorrect = matchedCategory !== null;
    attempt.guessesCount += 1;

    await User.findByIdAndUpdate(req.userId, {
      $inc: {
        totalGuesses: 1,
        ...(isCorrect ? { correctGuesses: 1 } : {}),
      },
    });

    let points = 0;
    let updatedStreak = 0;
    if (isCorrect && matchedCategory) {
      points = matchedCategory === 'movie' ? 20 : 10;
      attempt.solvedCategories.push(matchedCategory);
      attempt.maskedAnswers[matchedCategory] = daily.answers[matchedCategory];

      if (attempt.solvedCategories.length === 3) {
        points += 10;
        attempt.won = true;
        attempt.completedAt = new Date();
        attempt.elapsedSeconds = elapsedSeconds;
      }

      attempt.score += points;
    }

    await daily.save();

    if (attempt.completedAt && attempt.won) {
      const user = await User.findById(req.userId);
      if (user) {
        const yesterday = getYesterdayDateKey();
        if (user.lastDailyDate === yesterday) {
          user.dailyStreak += 1;
        } else if (user.lastDailyDate !== dateKey) {
          user.dailyStreak = 1;
        }
        user.lastDailyDate = dateKey;
        user.totalGames += 1;
        user.totalWins += 1;
        if (user.fastestWin === null || elapsedSeconds < user.fastestWin) {
          user.fastestWin = elapsedSeconds;
        }
        await user.save();
        updatedStreak = user.dailyStreak;

        await MatchHistory.create({
          mode: 'daily',
          industry: daily.industry,
          players: [{ userId: user._id, username: user.username, score: attempt.score }],
          winnerId: user._id,
          summary: `Daily ${dateKey}: ${daily.answers.movie} (${elapsedSeconds}s)`,
        });
      }
    }

    res.json({
      correct: isCorrect,
      category: matchedCategory || category || 'any',
      points,
      score: attempt.score,
      answer: isCorrect && matchedCategory ? daily.answers[matchedCategory] : undefined,
      maskedAnswers: attempt.maskedAnswers,
      solvedCategories: attempt.solvedCategories,
      finished: Boolean(attempt.completedAt),
      won: attempt.won,
      elapsedSeconds: attempt.elapsedSeconds,
      dailyStreak: updatedStreak,
      answers: attempt.completedAt ? daily.answers : undefined,
    });
  } catch (error) {
    console.error('Daily guess error:', error);
    res.status(500).json({ message: 'Failed to submit daily guess' });
  }
});

router.post('/timeout', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const dateKey = getTodayDateKey();
    const daily = await getOrCreateDaily(dateKey);
    const attempt = daily.attempts.find((a) => a.userId.toString() === req.userId);

    if (!attempt) {
      res.status(404).json({ message: 'Daily attempt not found' });
      return;
    }

    if (!attempt.completedAt) {
      attempt.completedAt = new Date();
      attempt.won = false;
      attempt.elapsedSeconds = DAILY_TIME_LIMIT;
      await daily.save();

      const user = await User.findByIdAndUpdate(
        req.userId,
        { $inc: { totalGames: 1 } },
        { new: true }
      );
      if (user) {
        await MatchHistory.create({
          mode: 'daily',
          industry: daily.industry,
          players: [{ userId: user._id, username: user.username, score: attempt.score }],
          winnerId: null,
          summary: `Daily ${dateKey}: Timed out`,
        });
      }
    }

    res.json({
      finished: true,
      won: attempt.won,
      score: attempt.score,
      answers: daily.answers,
    });
  } catch (error) {
    console.error('Daily timeout error:', error);
    res.status(500).json({ message: 'Failed to finish daily challenge' });
  }
});

export default router;
