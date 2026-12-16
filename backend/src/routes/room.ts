import { Router, Response } from 'express';
import { Room } from '../models/Room';
import { authenticateToken, AuthRequest } from '../middleware/auth';
import { maskAnswer } from '../utils/gameText';

const router = Router();

router.get('/public', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const rooms = await Room.find({
      isPublic: true,
      status: 'WAITING',
      guestId: null,
      hostId: { $ne: req.userId },
      expiresAt: { $gt: new Date() },
    })
      .sort({ createdAt: -1 })
      .limit(20)
      .populate('hostId', 'username avatar')
      .lean();

    const list = rooms.map((r) => ({
      code: r.code,
      industry: r.industry,
      maxRounds: r.maxRounds,
      host: r.hostId,
      createdAt: r.createdAt,
    }));

    res.json({ rooms: list });
  } catch (error) {
    console.error('Public rooms error:', error);
    res.status(500).json({ message: 'Failed to load public lobby' });
  }
});

router.get('/:code', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const room = await Room.findOne({ code: req.params.code.toUpperCase() })
      .select('+answers')
      .populate('hostId', 'username avatar')
      .populate('guestId', 'username avatar');

    if (!room) {
      res.status(404).json({ message: 'Room not found' });
      return;
    }

    const hostId = (room.hostId as unknown as { _id: { toString(): string } })?._id?.toString();
    const guestId = (room.guestId as unknown as { _id: { toString(): string } })?._id?.toString();

    if (req.userId !== hostId && guestId && req.userId !== guestId) {
      res.status(403).json({ message: 'Not a participant in this room' });
      return;
    }

    const solvedCategories = new Set(
      room.guesses.filter((g) => g.correct).map((g) => g.category)
    );

    const maskedAnswers = room.answers
      ? {
          hero: solvedCategories.has('hero')
            ? room.answers.hero
            : room.maskedAnswers?.hero || maskAnswer(room.answers.hero),
          heroine: solvedCategories.has('heroine')
            ? room.answers.heroine
            : room.maskedAnswers?.heroine || maskAnswer(room.answers.heroine),
          movie: solvedCategories.has('movie')
            ? room.answers.movie
            : room.maskedAnswers?.movie || maskAnswer(room.answers.movie),
        }
      : null;

    res.json({
      room: {
        code: room.code,
        status: room.status,
        industry: room.industry,
        isPublic: room.isPublic,
        currentRound: room.currentRound,
        maxRounds: room.maxRounds,
        roundTimer: room.roundTimer,
        host: room.hostId,
        guest: room.guestId,
        setterId: room.setterId?.toString() || null,
        guesserId: room.guesserId?.toString() || null,
        winnerId: room.winnerId?.toString() || null,
        scores: Object.fromEntries(room.score),
        maskedAnswers,
        hints: room.hints,
        guesses: room.guesses,
        roundHistory: room.roundHistory,
        buzzer: {
          activePlayerId: room.buzzer?.activePlayerId?.toString() || null,
          attemptedPlayerIds: (room.buzzer?.attemptedPlayerIds || []).map((id) => id.toString()),
        },
        answers: room.status === 'FINISHED' ? room.answers : undefined,
      },
    });
  } catch (error) {
    console.error('Get room error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

export default router;
