import express from 'express';
import http from 'http';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import rateLimit from 'express-rate-limit';
import mongoose from 'mongoose';
import { Server } from 'socket.io';
import dotenv from 'dotenv';
import { connectDB } from './config/db';
import authRoutes from './routes/auth';
import profileRoutes from './routes/profile';
import leaderboardRoutes from './routes/leaderboard';
import roomRoutes from './routes/room';
import movieRoutes from './routes/movies';
import singlePlayerRoutes from './routes/singlePlayer';
import dailyRoutes from './routes/daily';
import { gameHandler } from './socket/gameHandler';
import { chatHandler } from './socket/chatHandler';
import { voiceHandler } from './socket/voiceHandler';

dotenv.config();

const app = express();
app.set('trust proxy', 1);
const server = http.createServer(app);

const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map((o) => o.trim().replace(/\/+$/, ''))
  .filter(Boolean);

const io = new Server(server, {
  cors: {
    origin: allowedOrigins,
    methods: ['GET', 'POST'],
    credentials: true,
  },
  pingInterval: 10000,
  pingTimeout: 5000,
});

app.use(helmet());
app.use(compression());
app.use(
  cors({
    origin: allowedOrigins,
    credentials: true,
  })
);
app.use(express.json({ limit: '100kb' }));

const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many requests, please slow down and try again shortly.' },
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many login/signup attempts. Please wait a few minutes.' },
});

const searchLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many searches, please wait a moment.' },
});

app.use('/api/', generalLimiter);
app.use('/api/auth/login', authLimiter);
app.use('/api/auth/signup', authLimiter);
app.use('/api/movies/search', searchLimiter);

app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    db: mongoose.connection.readyState === 1 ? 'connected' : 'reconnecting',
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/', (_req, res, next) => {
  if (mongoose.connection.readyState !== 1) {
    res.status(503).json({
      message: 'Database is reconnecting. Please try again in a few seconds.',
    });
    return;
  }
  next();
});

app.use('/api/auth', authRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/leaderboard', leaderboardRoutes);
app.use('/api/rooms', roomRoutes);
app.use('/api/movies', movieRoutes);
app.use('/api/single-player', singlePlayerRoutes);
app.use('/api/daily', dailyRoutes);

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

  gameHandler(io, socket);
  chatHandler(io, socket);
  voiceHandler(socket);

  socket.on('disconnect', () => {
    console.log(`User disconnected: ${socket.data.username} (${socket.id})`);
    if (socket.data.roomCode) {
      socket.to(socket.data.roomCode).emit('room:player-status', {
        userId: socket.data.userId,
        online: false,
      });
    }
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
