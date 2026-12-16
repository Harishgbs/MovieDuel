import { Router, Request, Response } from 'express';
import { User, IUser } from '../models/User';
import { generateToken, authenticateToken, AuthRequest } from '../middleware/auth';

const router = Router();

function serializeUser(user: IUser) {
  return {
    id: user._id.toString(),
    username: user.username,
    avatar: user.avatar,
    totalWins: user.totalWins,
    totalGames: user.totalGames,
    totalGuesses: user.totalGuesses,
    correctGuesses: user.correctGuesses,
    fastestWin: user.fastestWin,
    dailyStreak: user.dailyStreak || 0,
    accuracy: user.accuracy,
  };
}

router.post('/signup', async (req: Request, res: Response) => {
  try {
    const { username, password } = req.body;
    const trimmedName = typeof username === 'string' ? username.trim() : '';

    if (!trimmedName || !password) {
      res.status(400).json({ message: 'Name and password are required' });
      return;
    }

    if (trimmedName.length < 3 || trimmedName.length > 20) {
      res.status(400).json({ message: 'Name must be between 3 and 20 characters' });
      return;
    }

    if (typeof password !== 'string' || password.length < 6) {
      res.status(400).json({ message: 'Password must be at least 6 characters' });
      return;
    }

    const usernameLower = trimmedName.toLowerCase();
    const existingUser = await User.findOne({ usernameLower });

    if (existingUser) {
      res.status(409).json({ message: 'Name is already taken' });
      return;
    }

    const avatar = `https://api.dicebear.com/7.x/identicon/svg?seed=${encodeURIComponent(trimmedName)}`;

    const user = new User({ username: trimmedName, usernameLower, password, avatar });
    await user.save();

    const token = generateToken(user._id.toString());

    res.status(201).json({
      token,
      user: serializeUser(user),
    });
  } catch (error: unknown) {
    const err = error as { code?: number; message?: string };
    if (err.code === 11000) {
      res.status(409).json({ message: 'Name is already taken' });
      return;
    }
    console.error('Signup error:', error);
    res.status(500).json({ message: 'Server error during signup' });
  }
});

router.post('/login', async (req: Request, res: Response) => {
  try {
    const { username, password } = req.body;
    const trimmedName = typeof username === 'string' ? username.trim() : '';

    if (!trimmedName || !password) {
      res.status(400).json({ message: 'Name and password are required' });
      return;
    }

    const usernameLower = trimmedName.toLowerCase();
    const user = await User.findOne({
      $or: [{ usernameLower }, { username: trimmedName }],
    }).select('+password');

    if (!user) {
      res.status(401).json({ message: 'Invalid name or password' });
      return;
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      res.status(401).json({ message: 'Invalid name or password' });
      return;
    }

    const token = generateToken(user._id.toString());

    res.json({
      token,
      user: serializeUser(user),
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ message: 'Server error during login' });
  }
});

router.get('/me', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const user = await User.findById(req.userId);
    if (!user) {
      res.status(404).json({ message: 'User not found' });
      return;
    }
    res.json({ user: serializeUser(user) });
  } catch {
    res.status(500).json({ message: 'Server error fetching profile' });
  }
});

export default router;
