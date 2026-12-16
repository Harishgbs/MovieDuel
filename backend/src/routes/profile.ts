import { Router, Response } from 'express';
import { User } from '../models/User';
import { MatchHistory } from '../models/MatchHistory';
import { authenticateToken, AuthRequest } from '../middleware/auth';

const router = Router();

router.get('/', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const user = await User.findById(req.userId);
    if (!user) {
      res.status(404).json({ message: 'User not found' });
      return;
    }
    res.json({ user });
  } catch {
    res.status(500).json({ message: 'Server error' });
  }
});

router.put('/', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const { username, avatar } = req.body;
    const updateData: Record<string, string> = {};

    if (typeof username === 'string' && username.trim()) {
      updateData.username = username.trim();
      updateData.usernameLower = username.trim().toLowerCase();
    }
    if (typeof avatar === 'string' && avatar.trim()) {
      updateData.avatar = avatar.trim();
    }

    const user = await User.findByIdAndUpdate(req.userId, updateData, {
      new: true,
      runValidators: true,
    });

    if (!user) {
      res.status(404).json({ message: 'User not found' });
      return;
    }

    res.json({ user });
  } catch (error: unknown) {
    const err = error as { code?: number };
    if (err.code === 11000) {
      res.status(409).json({ message: 'Name already taken' });
      return;
    }
    res.status(500).json({ message: 'Server error' });
  }
});

router.get('/history', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const history = await MatchHistory.find({ 'players.userId': req.userId })
      .sort({ createdAt: -1 })
      .limit(20)
      .lean();

    res.json({ history });
  } catch (error) {
    console.error('Profile history error:', error);
    res.status(500).json({ message: 'Failed to load match history' });
  }
});

export default router;
