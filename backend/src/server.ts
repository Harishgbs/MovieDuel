import express from 'express';
import http from 'http';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { Server } from 'socket.io';
import dotenv from 'dotenv';
import { connectDB } from './config/db';
import authRoutes from './routes/auth';
import profileRoutes from './routes/profile';
import leaderboardRoutes from './routes/leaderboard';
import roomRoutes from './routes/room';
import { gameHandler } from './socket/gameHandler';
import { chatHandler } from './socket/chatHandler';
import { voiceHandler } from './socket/voiceHandler';

dotenv.config();

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    methods: ['GET', 'POST'],
    credentials: true,
  },
  pingInterval: 10000,
  pingTimeout: 5000,
});

app.use(helmet());
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:5173',
  credentials: true,
}));
app.use(express.json());

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: { message: 'Too many requests, please try again later' },
});
app.use('/api/', limiter);

app.use('/api/auth', authRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/leaderboard', leaderboardRoutes);
app.use('/api/rooms', roomRoutes);

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

io.use(async (socket, next) => {
  try {
    const token = socket.handshake.auth.token;
    if (!token) {
      return next(new Error('Authentication required'));
    }

    const jwt = await import('jsonwebtoken');
    const secret = process.env.JWT_SECRET || 'fallback-secret';
    const decoded = jwt.default.verify(token, secret) as { userId: string };

    const { User } = await import('./models/User');
    const user = await User.findById(decoded.userId).select('username avatar');
    if (!user) {
      return next(new Error('User not found'));
    }

    socket.data.userId = decoded.userId;
    socket.data.username = user.username;
    socket.data.avatar = user.avatar;
    next();
  } catch {
    next(new Error('Invalid token'));
  }
});

io.on('connection', (socket) => {
  console.log(`User connected: ${socket.data.username} (${socket.id})`);

  gameHandler(socket);
  chatHandler(socket);
  voiceHandler(socket);

  socket.on('disconnect', () => {
    console.log(`User disconnected: ${socket.data.username} (${socket.id})`);
  });
});

const PORT = parseInt(process.env.PORT || '5000', 10);

async function start() {
  await connectDB();
  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on port ${PORT}`);
  });
}

start();
