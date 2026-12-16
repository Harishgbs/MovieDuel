import { Router, Response } from 'express';
import { authenticateToken, AuthRequest } from '../middleware/auth';
import { SinglePlayerGame } from '../models/SinglePlayerGame';
import { MatchHistory } from '../models/MatchHistory';
import { User } from '../models/User';
import { getRandomMovie } from '../services/movieService';
import { maskAnswer, isGuessMatch, revealOneLetter, matchAnyUnsolvedCategory } from '../utils/gameText';

const router = Router();
const SESSION_TTL = 30 * 60 * 1000;
const MAX_HINTS = 3;
const HINT_COST = 3;

router.post('/start', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const industry = typeof req.body.industry === 'string' ? req.body.industry : 'all';
    const actor = typeof req.body.actor === 'string' ? req.body.actor : '';
    const rawLimit = Number(req.body.timeLimit);
    const timeLimit = Number.isFinite(rawLimit) ? Math.min(Math.max(rawLimit, 30), 300) : 120;

    const user = await User.findById(req.userId).select('+recentMovies');
    const recentMovies = user?.recentMovies || [];
    const pastSessions = await SinglePlayerGame.find({ userId: req.userId })
      .sort({ createdAt: -1 })
      .limit(50)
      .select('+answers');
    const pastTitles = pastSessions
      .map((s) => s.answers?.movie)
      .filter((t): t is string => Boolean(t));
    const excludeTitles = Array.from(new Set([...pastTitles, ...recentMovies]));

    const movie = await getRandomMovie(industry, excludeTitles, actor);
    const maskedAnswers = {
      hero: maskAnswer(movie.hero),
      heroine: maskAnswer(movie.heroine),
      movie: maskAnswer(movie.title),
    };

    const session = new SinglePlayerGame({
      userId: req.userId,
      industry,
      answers: {
        hero: movie.hero,
        heroine: movie.heroine,
        movie: movie.title,
        posterUrl: movie.posterUrl,
      },
      maskedAnswers,
      hints: movie.hints,
      timeLimit,
      startedAt: new Date(),
      expiresAt: new Date(Date.now() + SESSION_TTL),
    });

    await session.save();

    if (user) {
      const updated = [...excludeTitles.filter((t) => t !== movie.title), movie.title].slice(-150);
      user.recentMovies = updated;
      await user.save();
    }

    res.status(201).json({
      sessionId: session._id.toString(),
      industry: session.industry,
      maskedAnswers: session.maskedAnswers,
      hints: session.hints,
      timeLimit: session.timeLimit,
      hintsUsed: 0,
      maxHints: MAX_HINTS,
    });
  } catch (error) {
    console.error('Single player start error:', error);
    res.status(500).json({ message: 'Failed to start single player game' });
  }
});

router.post('/:sessionId/hint', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const requestedCategory = req.body.category as 'hero' | 'heroine' | 'movie' | undefined;

    const session = await SinglePlayerGame.findOne({
      _id: req.params.sessionId,
      userId: req.userId,
    }).select('+answers');

    if (!session) {
      res.status(404).json({ message: 'Game session not found' });
      return;
    }

    if (session.status !== 'PLAYING') {
      res.status(400).json({ message: 'Game has already ended' });
      return;
    }

    if (session.hintsUsed >= MAX_HINTS) {
      res.status(400).json({ message: `Maximum ${MAX_HINTS} letter hints used for this round` });
      return;
    }

    const categories: ('hero' | 'heroine' | 'movie')[] = ['hero', 'heroine', 'movie'];
    const targetCategory =
      requestedCategory &&
      categories.includes(requestedCategory) &&
      !session.solvedCategories.includes(requestedCategory)
        ? requestedCategory
        : categories.find((c) => !session.solvedCategories.includes(c));

    if (!targetCategory) {
      res.status(400).json({ message: 'All categories are already solved' });
      return;
    }

    session.maskedAnswers[targetCategory] = revealOneLetter(
      session.answers[targetCategory],
      session.maskedAnswers[targetCategory]
    );
    session.hintsUsed += 1;
    session.score = Math.max(0, session.score - HINT_COST);
    await session.save();

    res.json({
      category: targetCategory,
      maskedAnswers: session.maskedAnswers,
      hintsUsed: session.hintsUsed,
      maxHints: MAX_HINTS,
      score: session.score,
    });
  } catch (error) {
    console.error('Single player hint error:', error);
    res.status(500).json({ message: 'Failed to reveal hint' });
  }
});

router.post('/:sessionId/guess', authenticateToken, async (req: AuthRequest, res: Response) => {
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

    const session = await SinglePlayerGame.findOne({
      _id: req.params.sessionId,
      userId: req.userId,
    }).select('+answers');

    if (!session) {
      res.status(404).json({ message: 'Game session not found' });
      return;
    }

    if (session.status !== 'PLAYING') {
      res.status(400).json({ message: 'Game has already ended' });
      return;
    }

    const elapsedSeconds = Math.floor((Date.now() - session.startedAt.getTime()) / 1000);
    if (elapsedSeconds > session.timeLimit + 2) {
      session.status = 'LOST';
      await session.save();
      await User.findByIdAndUpdate(req.userId, { $inc: { totalGames: 1 } });
      res.json({
        correct: false,
        timedOut: true,
        status: 'LOST',
        score: session.score,
        answers: session.answers,
      });
      return;
    }

    if (category && session.solvedCategories.includes(category)) {
      res.json({
        correct: true,
        alreadySolved: true,
        category,
        answer: session.answers[category],
        score: session.score,
        maskedAnswers: session.maskedAnswers,
        solvedCategories: session.solvedCategories,
        status: session.status,
      });
      return;
    }

    const matchedCategory: 'hero' | 'heroine' | 'movie' | null = category
      ? isGuessMatch(guess, session.answers[category], category)
        ? category
        : null
      : matchAnyUnsolvedCategory(guess, session.answers, session.solvedCategories);

    const isCorrect = matchedCategory !== null;

    session.guesses.push({
      category: matchedCategory || category || 'any',
      guess: guess.trim(),
      correct: isCorrect,
      timestamp: new Date(),
    });

    await User.findByIdAndUpdate(req.userId, {
      $inc: {
        totalGuesses: 1,
        ...(isCorrect ? { correctGuesses: 1 } : {}),
      },
    });

    let points = 0;
    if (isCorrect && matchedCategory) {
      points = matchedCategory === 'movie' ? 20 : 10;
      session.solvedCategories.push(matchedCategory);
      session.maskedAnswers[matchedCategory] = session.answers[matchedCategory];

      if (session.solvedCategories.length === 3) {
        points += 10;
        session.status = 'WON';

        const user = await User.findById(req.userId);
        if (user) {
          user.totalGames += 1;
          user.totalWins += 1;
          if (user.fastestWin === null || elapsedSeconds < user.fastestWin) {
            user.fastestWin = Math.max(1, elapsedSeconds);
          }
          await user.save();

          await MatchHistory.create({
            mode: 'solo',
            industry: session.industry,
            players: [{ userId: user._id, username: user.username, score: session.score + points }],
            winnerId: user._id,
            summary: `Solo: ${session.answers.movie} (${Math.max(1, elapsedSeconds)}s)`,
          });
        }
      }

      session.score += points;
    }

    await session.save();

    res.json({
      correct: isCorrect,
      category: matchedCategory || category || 'any',
      points,
      score: session.score,
      answer: isCorrect && matchedCategory ? session.answers[matchedCategory] : undefined,
      maskedAnswers: session.maskedAnswers,
      solvedCategories: session.solvedCategories,
      status: session.status,
      answers: session.status === 'WON' ? session.answers : undefined,
      elapsedSeconds,
    });
  } catch (error) {
    console.error('Single player guess error:', error);
    res.status(500).json({ message: 'Failed to process guess' });
  }
});

router.post('/:sessionId/timeout', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const session = await SinglePlayerGame.findOne({
      _id: req.params.sessionId,
      userId: req.userId,
    }).select('+answers');

    if (!session) {
      res.status(404).json({ message: 'Game session not found' });
      return;
    }

    if (session.status === 'PLAYING') {
      session.status = 'LOST';
      await session.save();
      const user = await User.findByIdAndUpdate(
        req.userId,
        { $inc: { totalGames: 1 } },
        { new: true }
      );
      if (user) {
        await MatchHistory.create({
          mode: 'solo',
          industry: session.industry,
          players: [{ userId: user._id, username: user.username, score: session.score }],
          winnerId: null,
          summary: `Solo: ${session.answers.movie} (Time Up)`,
        });
      }
    }

    res.json({
      status: session.status,
      score: session.score,
      answers: session.answers,
    });
  } catch (error) {
    console.error('Single player timeout error:', error);
    res.status(500).json({ message: 'Failed to end game' });
  }
});

export default router;
