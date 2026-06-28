import { Router, Response } from 'express';
import { Room } from '../models/Room';
import { authenticateToken, AuthRequest } from '../middleware/auth';

const router = Router();

router.get('/:code', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const room = await Room.findOne({ code: req.params.code.toUpperCase() })
      .populate('hostId', 'username avatar')
      .populate('guestId', 'username avatar');

    if (!room) {
      res.status(404).json({ message: 'Room not found' });
      return;
    }

    res.json({ room });
  } catch {
    res.status(500).json({ message: 'Server error' });
  }
});

export default router;
