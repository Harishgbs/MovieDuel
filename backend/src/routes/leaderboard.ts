import { Router, Request, Response } from 'express';
import { User } from '../models/User';

const router = Router();

router.get('/', async (_req: Request, res: Response) => {
  try {
    const players = await User.find({ totalGames: { $gt: 0 } })
      .select('username avatar totalWins totalGames totalGuesses correctGuesses fastestWin accuracy')
      .sort({ totalWins: -1, accuracy: -1 })
      .limit(100)
      .lean();

    const ranked = players.map((player, index) => ({
      rank: index + 1,
      username: player.username,
      avatar: player.avatar,
      wins: player.totalWins,
      gamesPlayed: player.totalGames,
      accuracy: player.totalGuesses > 0
        ? Math.round((player.correctGuesses / player.totalGuesses) * 100)
        : 0,
      fastestWin: player.fastestWin,
    }));

    res.setHeader('Cache-Control', 'public, max-age=20');
    res.json({ leaderboard: ranked });
  } catch {
    res.status(500).json({ message: 'Server error fetching leaderboard' });
  }
});

export default router;
