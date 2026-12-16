import { Server, Socket } from 'socket.io';
import mongoose from 'mongoose';
import { Room, IRoom } from '../models/Room';
import { User } from '../models/User';
import { MatchHistory } from '../models/MatchHistory';
import { generateRoomCode } from '../utils/roomCode';
import { maskAnswer, normalizeGuess, isGuessMatch, revealOneLetter, matchAnyUnsolvedCategory } from '../utils/gameText';
import { getRandomMovie, resolvePosterForTitle } from '../services/movieService';

const ROOM_TTL = 30 * 60 * 1000;
const GAME_TIMER = 120;
const BUZZER_TIMER = 60;

const roomTimers = new Map<string, NodeJS.Timeout>();
const socketActionTimestamps = new Map<string, number>();

function allowAction(socketId: string, action: string, minIntervalMs: number): boolean {
  const key = `${socketId}:${action}`;
  const now = Date.now();
  const prev = socketActionTimestamps.get(key) || 0;
  if (now - prev < minIntervalMs) return false;
  socketActionTimestamps.set(key, now);
  return true;
}

function clearRoomTimer(code: string) {
  const existing = roomTimers.get(code);
  if (existing) {
    clearTimeout(existing);
    roomTimers.delete(code);
  }
}

interface CreateRoomData {
  hero: string;
  heroine: string;
  movie: string;
  industry?: string;
  maxRounds?: number;
  isPublic?: boolean;
}

interface JoinRoomData {
  roomCode: string;
}

interface SubmitGuessData {
  roomCode: string;
  category?: 'hero' | 'heroine' | 'movie';
  guess: string;
}

interface SendHintData {
  roomCode: string;
  label: string;
  value: string;
}

interface SetMovieData {
  roomCode: string;
  hero: string;
  heroine: string;
  movie: string;
}

interface BuzzerSubmitData {
  roomCode: string;
  hero: string;
  heroine: string;
  movie: string;
}

function getScoresObject(room: IRoom): Record<string, number> {
  return Object.fromEntries(room.score);
}

function buildMaskedAnswers(room: IRoom) {
  if (!room.answers) return null;
  const solved = new Set(room.guesses.filter((g) => g.correct).map((g) => g.category));
  return {
    hero: solved.has('hero')
      ? room.answers.hero
      : room.maskedAnswers?.hero || maskAnswer(room.answers.hero),
    heroine: solved.has('heroine')
      ? room.answers.heroine
      : room.maskedAnswers?.heroine || maskAnswer(room.answers.heroine),
    movie: solved.has('movie')
      ? room.answers.movie
      : room.maskedAnswers?.movie || maskAnswer(room.answers.movie),
  };
}

async function getPlayersList(room: IRoom) {
  const hostUser = await User.findById(room.hostId).select('username avatar');
  const guestUser = room.guestId ? await User.findById(room.guestId).select('username avatar') : null;
  const setterId = room.setterId?.toString();

  const players = [];
  if (hostUser) {
    players.push({
      id: room.hostId.toString(),
      username: hostUser.username,
      avatar: hostUser.avatar,
      role: setterId === room.hostId.toString() ? 'host' : 'guesser',
    });
  }
  if (guestUser && room.guestId) {
    players.push({
      id: room.guestId.toString(),
      username: guestUser.username,
      avatar: guestUser.avatar,
      role: setterId === room.guestId.toString() ? 'host' : 'guesser',
    });
  }
  return players;
}

function scheduleServerTimeout(io: Server, code: string, seconds: number) {
  clearRoomTimer(code);
  const timer = setTimeout(() => {
    roomTimers.delete(code);
    handleRoomTimeout(io, code).catch((err) => {
      console.error('Server room timeout error:', err);
    });
  }, (seconds + 1) * 1000);
  roomTimers.set(code, timer);
}

async function finalizeMatch(
  io: Server,
  room: IRoom,
  code: string,
  extraPayload: Record<string, unknown> = {}
) {
  clearRoomTimer(code);
  const hostId = room.hostId.toString();
  const guestId = room.guestId?.toString() || '';
  const hostScore = room.score.get(hostId) || 0;
  const guestScore = guestId ? room.score.get(guestId) || 0 : 0;

  let winnerId: string | null = null;
  if (hostScore > guestScore) winnerId = hostId;
  else if (guestScore > hostScore && guestId) winnerId = guestId;

  room.status = 'FINISHED';
  room.winnerId = winnerId ? new mongoose.Types.ObjectId(winnerId) : null;
  room.rematchRequests = [];
  await room.save();

  const [hostUser, guestUser] = await Promise.all([
    User.findByIdAndUpdate(
      hostId,
      { $inc: { totalGames: 1, ...(winnerId === hostId ? { totalWins: 1 } : {}) } },
      { new: true }
    ),
    guestId
      ? User.findByIdAndUpdate(
          guestId,
          { $inc: { totalGames: 1, ...(winnerId === guestId ? { totalWins: 1 } : {}) } },
          { new: true }
        )
      : Promise.resolve(null),
  ]);

  if (hostUser && guestUser) {
    await MatchHistory.create({
      mode: 'duel',
      industry: room.industry,
      players: [
        { userId: hostUser._id, username: hostUser.username, score: hostScore },
        { userId: guestUser._id, username: guestUser.username, score: guestScore },
      ],
      winnerId: room.winnerId || null,
      summary: `${room.maxRounds}-Round Duel (${hostUser.username} ${hostScore} - ${guestScore} ${guestUser.username})`,
    });
  }

  io.to(code).emit('game:over', {
    winner: winnerId,
    scores: getScoresObject(room),
    answers: room.answers,
    guesses: room.guesses,
    roundHistory: room.roundHistory,
    ...extraPayload,
  });
}

async function completeCurrentRound(
  io: Server,
  room: IRoom,
  code: string,
  pointsEarnedThisRound: number
) {
  clearRoomTimer(code);
  const previousAnswers = room.answers
    ? {
        hero: room.answers.hero,
        heroine: room.answers.heroine,
        movie: room.answers.movie,
        posterUrl: room.answers.posterUrl,
      }
    : { hero: '', heroine: '', movie: '' };

  room.roundHistory.push({
    round: room.currentRound,
    setterId: room.setterId || undefined,
    guesserId: room.guesserId || undefined,
    answers: previousAnswers,
    pointsEarned: pointsEarnedThisRound,
  });

  if (room.currentRound < room.maxRounds && room.guestId) {
    const nextRound = room.currentRound + 1;
    const nextSetter = room.guesserId;
    const nextGuesser = room.setterId;

    room.currentRound = nextRound;
    room.setterId = nextSetter;
    room.guesserId = nextGuesser;
    room.status = 'CHOOSING';
    room.guesses = [];
    room.hints = [];
    room.answers = undefined;
    room.maskedAnswers = undefined;
    await room.save();

    const players = await getPlayersList(room);
    io.to(code).emit('round:ended', {
      completedRound: nextRound - 1,
      nextRound,
      maxRounds: room.maxRounds,
      previousAnswers,
      scores: getScoresObject(room),
      setterId: nextSetter?.toString(),
      guesserId: nextGuesser?.toString(),
      players,
      industry: room.industry,
    });
    return;
  }

  // All regular rounds finished -> check for tie
  const hostId = room.hostId.toString();
  const guestId = room.guestId?.toString() || '';
  const hostScore = room.score.get(hostId) || 0;
  const guestScore = guestId ? room.score.get(guestId) || 0 : 0;

  if (guestId && hostScore === guestScore) {
    const randomMovie = await getRandomMovie(room.industry, room.usedMovies || []);
    room.status = 'BUZZER';
    room.answers = {
      hero: randomMovie.hero,
      heroine: randomMovie.heroine,
      movie: randomMovie.title,
      posterUrl: randomMovie.posterUrl,
    };
    room.maskedAnswers = {
      hero: maskAnswer(randomMovie.hero),
      heroine: maskAnswer(randomMovie.heroine),
      movie: maskAnswer(randomMovie.title),
    };
    room.usedMovies = [...(room.usedMovies || []), randomMovie.title];
    room.guesses = [];
    room.hints = randomMovie.hints.map((h) => ({ ...h, timestamp: new Date() }));
    room.buzzer = { activePlayerId: null, attemptedPlayerIds: [] };
    room.roundTimer = BUZZER_TIMER;
    room.roundStartedAt = new Date();
    await room.save();

    scheduleServerTimeout(io, code, BUZZER_TIMER);

    io.to(code).emit('buzzer:started', {
      previousAnswers,
      scores: getScoresObject(room),
      maskedAnswers: buildMaskedAnswers(room),
      hints: room.hints,
      timer: BUZZER_TIMER,
      industry: room.industry,
    });
    return;
  }

  await finalizeMatch(io, room, code);
}

async function handleRoomTimeout(io: Server, code: string) {
  const room = await Room.findOne({ code }).select('+answers');
  if (!room) return;

  if (room.status === 'PLAYING') {
    const roundPoints = room.guesses
      .filter((g) => g.correct)
      .reduce((acc, g) => acc + (g.category === 'movie' ? 20 : 10), 0);
    await completeCurrentRound(io, room, code, roundPoints);
    return;
  }

  if (room.status === 'BUZZER') {
    const hostId = room.hostId.toString();
    const guestId = room.guestId?.toString() || '';
    const hostScore = room.score.get(hostId) || 0;
    const guestScore = guestId ? room.score.get(guestId) || 0 : 0;

    if (hostScore === guestScore) {
      const randomMovie = await getRandomMovie(room.industry, room.usedMovies || []);
      room.answers = {
        hero: randomMovie.hero,
        heroine: randomMovie.heroine,
        movie: randomMovie.title,
        posterUrl: randomMovie.posterUrl,
      };
      room.maskedAnswers = {
        hero: maskAnswer(randomMovie.hero),
        heroine: maskAnswer(randomMovie.heroine),
        movie: maskAnswer(randomMovie.title),
      };
      room.usedMovies = [...(room.usedMovies || []), randomMovie.title];
      room.hints = randomMovie.hints.map((h) => ({ ...h, timestamp: new Date() }));
      room.buzzer = { activePlayerId: null, attemptedPlayerIds: [] };
      room.roundStartedAt = new Date();
      await room.save();

      scheduleServerTimeout(io, code, BUZZER_TIMER);

      io.to(code).emit('buzzer:started', {
        previousAnswers: null,
        scores: getScoresObject(room),
        maskedAnswers: buildMaskedAnswers(room),
        hints: room.hints,
        timer: BUZZER_TIMER,
        industry: room.industry,
      });
    } else {
      await finalizeMatch(io, room, code, { timeout: true });
    }
  }
}

export function gameHandler(io: Server, socket: Socket): void {
  socket.on('room:create', async (data: CreateRoomData) => {
    try {
      if (!allowAction(socket.id, 'room:create', 1500)) return;
      const { hero, heroine, movie, industry, maxRounds, isPublic } = data;

      if (!hero?.trim() || !heroine?.trim() || !movie?.trim()) {
        socket.emit('room:error', { message: 'All movie fields are required' });
        return;
      }

      const rounds = Number.isFinite(Number(maxRounds))
        ? Math.min(Math.max(Math.floor(Number(maxRounds)), 1), 10)
        : 2;

      const code = generateRoomCode();
      const expiresAt = new Date(Date.now() + ROOM_TTL);

      const initialMasked = {
        hero: maskAnswer(hero.trim()),
        heroine: maskAnswer(heroine.trim()),
        movie: maskAnswer(movie.trim()),
      };

      const resolvedIndustry = typeof industry === 'string' && industry ? industry : 'all';
      const posterUrl = await resolvePosterForTitle(movie.trim(), '', resolvedIndustry);

      const room = new Room({
        code,
        hostId: socket.data.userId,
        setterId: socket.data.userId,
        industry: resolvedIndustry,
        isPublic: Boolean(isPublic),
        maxRounds: rounds,
        currentRound: 1,
        roundTimer: GAME_TIMER,
        answers: {
          hero: hero.trim(),
          heroine: heroine.trim(),
          movie: movie.trim(),
          posterUrl,
        },
        maskedAnswers: initialMasked,
        usedMovies: [movie.trim()],
        status: 'WAITING',
        expiresAt,
        score: new Map([[socket.data.userId, 0]]),
      });

      await room.save();

      socket.join(code);
      socket.data.roomCode = code;

      socket.emit('room:created', {
        code,
        industry: room.industry,
        isPublic: room.isPublic,
        currentRound: room.currentRound,
        maxRounds: room.maxRounds,
        setterId: socket.data.userId,
        maskedAnswers: initialMasked,
      });

      if (room.isPublic) {
        io.emit('lobby:updated');
      }
    } catch (error) {
      console.error('Room creation error:', error);
      socket.emit('room:error', { message: 'Failed to create room' });
    }
  });

  socket.on('room:join', async (data: JoinRoomData) => {
    try {
      const { roomCode } = data;
      if (!roomCode) {
        socket.emit('room:error', { message: 'Room code is required' });
        return;
      }

      const code = roomCode.trim().toUpperCase();
      const room = await Room.findOne({ code }).select('+answers');

      if (!room) {
        socket.emit('room:error', { message: 'Room not found or expired' });
        return;
      }

      const userId = socket.data.userId;
      const isHost = room.hostId.toString() === userId;
      const isGuest = room.guestId?.toString() === userId;

      if (isHost || isGuest) {
        socket.join(code);
        socket.data.roomCode = code;
        const players = await getPlayersList(room);
        const elapsedSec = room.roundStartedAt
          ? Math.floor((Date.now() - room.roundStartedAt.getTime()) / 1000)
          : 0;
        const remainingTimer =
          room.status === 'PLAYING' || room.status === 'BUZZER'
            ? Math.max(1, room.roundTimer - elapsedSec)
            : room.roundTimer;

        socket.to(code).emit('room:player-status', { userId, online: true });

        socket.emit('room:synced', {
          code: room.code,
          status: room.status,
          industry: room.industry,
          currentRound: room.currentRound,
          maxRounds: room.maxRounds,
          timer: remainingTimer,
          players,
          setterId: room.setterId?.toString() || null,
          guesserId: room.guesserId?.toString() || null,
          winnerId: room.winnerId?.toString() || null,
          scores: getScoresObject(room),
          maskedAnswers: buildMaskedAnswers(room),
          hints: room.hints,
          guesses: room.guesses,
          messages: room.messages || [],
          roundHistory: room.roundHistory,
          buzzer: {
            activePlayerId: room.buzzer?.activePlayerId?.toString() || null,
            attemptedPlayerIds: (room.buzzer?.attemptedPlayerIds || []).map((id) => id.toString()),
          },
          answers: room.status === 'FINISHED' ? room.answers : undefined,
        });
        return;
      }

      if (room.status !== 'WAITING' || room.guestId) {
        socket.emit('room:error', { message: 'Room is already full or finished' });
        return;
      }

      room.guestId = new mongoose.Types.ObjectId(userId);
      room.guesserId = new mongoose.Types.ObjectId(userId);
      room.status = 'PLAYING';
      room.roundStartedAt = new Date();
      room.score.set(userId, 0);
      await room.save();

      socket.join(code);
      socket.data.roomCode = code;

      scheduleServerTimeout(io, code, room.roundTimer);
      if (room.isPublic) io.emit('lobby:updated');

      const players = await getPlayersList(room);
      const maskedData = buildMaskedAnswers(room);

      io.to(code).emit('game:started', {
        code: room.code,
        industry: room.industry,
        currentRound: room.currentRound,
        maxRounds: room.maxRounds,
        setterId: room.setterId?.toString() || null,
        guesserId: room.guesserId?.toString() || null,
        maskedAnswers: maskedData,
        timer: room.roundTimer,
        players,
        scores: getScoresObject(room),
      });
    } catch (error) {
      console.error('Room join error:', error);
      socket.emit('room:error', { message: 'Failed to join room' });
    }
  });

  socket.on('guess:submit', async (data: SubmitGuessData) => {
    try {
      if (!allowAction(socket.id, 'guess:submit', 350)) return;
      const { roomCode, category, guess } = data;
      if (!roomCode || !guess?.trim()) return;

      const code = roomCode.trim().toUpperCase();
      const room = await Room.findOne({ code }).select('+answers');
      if (!room || !room.answers || room.status !== 'PLAYING') return;

      const userId = socket.data.userId;
      if (room.guesserId?.toString() !== userId) {
        socket.emit('room:error', { message: 'Only the guesser can submit guesses this round' });
        return;
      }

      const solvedCategories = Array.from(
        new Set(
          room.guesses
            .filter(
              (g) =>
                g.playerId.toString() === userId &&
                g.correct &&
                (g.category === 'hero' || g.category === 'heroine' || g.category === 'movie')
            )
            .map((g) => g.category as 'hero' | 'heroine' | 'movie')
        )
      );

      if (category && solvedCategories.includes(category)) return;

      const matchedCategory: 'hero' | 'heroine' | 'movie' | null = category
        ? isGuessMatch(guess, room.answers[category], category)
          ? category
          : null
        : matchAnyUnsolvedCategory(guess, room.answers, solvedCategories);

      const isCorrect = matchedCategory !== null;

      room.guesses.push({
        playerId: new mongoose.Types.ObjectId(userId),
        category: matchedCategory || category || 'any',
        guess: guess.trim(),
        correct: isCorrect,
        timestamp: new Date(),
      });

      await User.findByIdAndUpdate(userId, {
        $inc: {
          totalGuesses: 1,
          ...(isCorrect ? { correctGuesses: 1 } : {}),
        },
      });

      let points = 0;
      if (isCorrect && matchedCategory) {
        points = matchedCategory === 'movie' ? 20 : 10;

        const updatedSolved = new Set([...solvedCategories, matchedCategory]);
        if (updatedSolved.size === 3) {
          points += 10;
        }

        const currentScore = room.score.get(userId) || 0;
        room.score.set(userId, currentScore + points);
      }

      await room.save();

      io.to(code).emit('guess:result', {
        playerId: userId,
        category: matchedCategory || category || 'any',
        guess: guess.trim(),
        correct: isCorrect,
        points,
        answer: isCorrect && matchedCategory ? room.answers[matchedCategory] : undefined,
        maskedAnswers: buildMaskedAnswers(room),
        scores: getScoresObject(room),
      });

      const allCorrect = (['hero', 'heroine', 'movie'] as const).every((cat) =>
        room.guesses.some(
          (g) => g.playerId.toString() === userId && g.category === cat && g.correct
        )
      );

      if (allCorrect) {
        await completeCurrentRound(io, room, code, 50);
      }
    } catch (error) {
      console.error('Guess error:', error);
      socket.emit('room:error', { message: 'Failed to process guess' });
    }
  });

  socket.on('round:set-movie', async (data: SetMovieData) => {
    try {
      const { roomCode, hero, heroine, movie } = data;
      if (!roomCode || !hero?.trim() || !heroine?.trim() || !movie?.trim()) {
        socket.emit('room:error', { message: 'All movie fields are required' });
        return;
      }

      const code = roomCode.trim().toUpperCase();
      const room = await Room.findOne({ code }).select('+answers');
      if (!room || room.status !== 'CHOOSING') return;

      if (room.setterId?.toString() !== socket.data.userId) {
        socket.emit('room:error', { message: 'Only this round’s host can choose the movie' });
        return;
      }

      const normalizedNew = normalizeGuess(movie);
      const alreadyUsed = (room.usedMovies || []).some(
        (m) => normalizeGuess(m) === normalizedNew
      );
      if (alreadyUsed) {
        socket.emit('room:error', {
          message: 'That movie was already played in this match. Please pick a different one!',
        });
        return;
      }

      const posterUrl = await resolvePosterForTitle(movie.trim(), '', room.industry);

      room.answers = {
        hero: hero.trim(),
        heroine: heroine.trim(),
        movie: movie.trim(),
        posterUrl,
      };
      room.maskedAnswers = {
        hero: maskAnswer(hero.trim()),
        heroine: maskAnswer(heroine.trim()),
        movie: maskAnswer(movie.trim()),
      };
      room.usedMovies = [...(room.usedMovies || []), movie.trim()];
      room.guesses = [];
      room.hints = [];
      room.status = 'PLAYING';
      room.roundTimer = GAME_TIMER;
      room.roundStartedAt = new Date();
      await room.save();

      scheduleServerTimeout(io, code, room.roundTimer);

      const players = await getPlayersList(room);
      io.to(code).emit('round:started', {
        currentRound: room.currentRound,
        maxRounds: room.maxRounds,
        setterId: room.setterId?.toString() || null,
        guesserId: room.guesserId?.toString() || null,
        maskedAnswers: buildMaskedAnswers(room),
        timer: room.roundTimer,
        players,
        scores: getScoresObject(room),
      });
    } catch (error) {
      console.error('Set round movie error:', error);
      socket.emit('room:error', { message: 'Failed to start next round' });
    }
  });

  socket.on('hint:send', async (data: SendHintData) => {
    try {
      if (!allowAction(socket.id, 'hint:send', 500)) return;
      const { roomCode, label, value } = data;
      if (!roomCode || !label?.trim() || !value?.trim()) return;

      const code = roomCode.trim().toUpperCase();
      const room = await Room.findOne({ code });
      if (!room || room.status !== 'PLAYING') return;
      if (room.setterId?.toString() !== socket.data.userId) return;

      const hint = { label: label.trim(), value: value.trim(), timestamp: new Date() };
      room.hints.push(hint);
      await room.save();

      io.to(code).emit('hint:received', hint);
    } catch (error) {
      console.error('Hint error:', error);
    }
  });

  socket.on(
    'hint:reveal-letter',
    async (data: { roomCode: string; category: 'hero' | 'heroine' | 'movie' }) => {
      try {
        if (!allowAction(socket.id, 'hint:reveal', 600)) return;
        const { roomCode, category } = data;
        if (!roomCode || !['hero', 'heroine', 'movie'].includes(category)) return;

        const code = roomCode.trim().toUpperCase();
        const room = await Room.findOne({ code }).select('+answers');
        if (!room || !room.answers || room.status !== 'PLAYING') return;
        if (room.setterId?.toString() !== socket.data.userId) return;

        const currentMasked = buildMaskedAnswers(room);
        if (!currentMasked) return;

        const updatedMasked = revealOneLetter(room.answers[category], currentMasked[category]);
        if (!room.maskedAnswers) {
          room.maskedAnswers = currentMasked;
        }
        room.maskedAnswers[category] = updatedMasked;
        room.markModified('maskedAnswers');

        const labelMap = { hero: 'Hero', heroine: 'Heroine', movie: 'Movie' };
        const hint = {
          label: `Letter Hint (${labelMap[category]})`,
          value: updatedMasked,
          timestamp: new Date(),
        };
        room.hints.push(hint);
        await room.save();

        io.to(code).emit('hint:letter-revealed', {
          maskedAnswers: buildMaskedAnswers(room),
          hint,
        });
      } catch (error) {
        console.error('Reveal letter hint error:', error);
      }
    }
  );

  socket.on('game:timeout', async (data: { roomCode: string }) => {
    try {
      if (!data.roomCode) return;
      const code = data.roomCode.trim().toUpperCase();
      await handleRoomTimeout(io, code);
    } catch (error) {
      console.error('Timeout error:', error);
    }
  });

  socket.on('buzzer:press', async (data: { roomCode: string }) => {
    try {
      if (!allowAction(socket.id, 'buzzer:press', 300)) return;
      const code = data.roomCode?.trim().toUpperCase();
      if (!code) return;

      const room = await Room.findOne({ code });
      if (!room || room.status !== 'BUZZER') return;

      const userId = socket.data.userId;
      const alreadyTried = (room.buzzer?.attemptedPlayerIds || []).some(
        (id) => id.toString() === userId
      );
      if (room.buzzer?.activePlayerId || alreadyTried) return;

      room.buzzer.activePlayerId = new mongoose.Types.ObjectId(userId);
      await room.save();

      io.to(code).emit('buzzer:locked', {
        activePlayerId: userId,
        username: socket.data.username,
      });
    } catch (error) {
      console.error('Buzzer press error:', error);
    }
  });

  socket.on('buzzer:submit', async (data: BuzzerSubmitData) => {
    try {
      const code = data.roomCode?.trim().toUpperCase();
      if (!code) return;

      const room = await Room.findOne({ code }).select('+answers');
      if (!room || room.status !== 'BUZZER' || !room.answers) return;

      const userId = socket.data.userId;
      if (room.buzzer?.activePlayerId?.toString() !== userId) return;

      const heroMatch = isGuessMatch(data.hero || '', room.answers.hero, 'hero');
      const heroineMatch = isGuessMatch(data.heroine || '', room.answers.heroine, 'heroine');
      const movieMatch = isGuessMatch(data.movie || '', room.answers.movie, 'movie');
      const allCorrect = heroMatch && heroineMatch && movieMatch;

      await User.findByIdAndUpdate(userId, {
        $inc: {
          totalGuesses: 1,
          ...(allCorrect ? { correctGuesses: 1 } : {}),
        },
      });

      const currentScore = room.score.get(userId) || 0;

      if (allCorrect) {
        room.score.set(userId, currentScore + 1);
        await finalizeMatch(io, room, code, {
          buzzerOutcome: {
            userId,
            username: socket.data.username,
            correct: true,
            delta: 1,
          },
        });
        return;
      }

      room.score.set(userId, currentScore - 1);
      room.buzzer.activePlayerId = null;
      room.buzzer.attemptedPlayerIds.push(new mongoose.Types.ObjectId(userId));
      await room.save();

      io.to(code).emit('buzzer:wrong', {
        userId,
        username: socket.data.username,
        delta: -1,
        scores: getScoresObject(room),
        attemptedPlayerIds: room.buzzer.attemptedPlayerIds.map((id) => id.toString()),
      });

      if (room.buzzer.attemptedPlayerIds.length >= 2) {
        const hostId = room.hostId.toString();
        const guestId = room.guestId?.toString() || '';
        const hostScore = room.score.get(hostId) || 0;
        const guestScore = guestId ? room.score.get(guestId) || 0 : 0;

        if (hostScore !== guestScore) {
          await finalizeMatch(io, room, code);
        } else {
          const randomMovie = await getRandomMovie(room.industry, room.usedMovies || []);
          const prevAnswers = { ...room.answers };
          room.answers = {
            hero: randomMovie.hero,
            heroine: randomMovie.heroine,
            movie: randomMovie.title,
          };
          room.maskedAnswers = {
            hero: maskAnswer(randomMovie.hero),
            heroine: maskAnswer(randomMovie.heroine),
            movie: maskAnswer(randomMovie.title),
          };
          room.usedMovies = [...(room.usedMovies || []), randomMovie.title];
          room.hints = randomMovie.hints.map((h) => ({ ...h, timestamp: new Date() }));
          room.buzzer = { activePlayerId: null, attemptedPlayerIds: [] };
          room.roundStartedAt = new Date();
          await room.save();

          scheduleServerTimeout(io, code, BUZZER_TIMER);

          io.to(code).emit('buzzer:started', {
            previousAnswers: prevAnswers,
            scores: getScoresObject(room),
            maskedAnswers: buildMaskedAnswers(room),
            hints: room.hints,
            timer: BUZZER_TIMER,
            industry: room.industry,
          });
        }
      }
    } catch (error) {
      console.error('Buzzer submit error:', error);
      socket.emit('room:error', { message: 'Failed to submit buzzer answer' });
    }
  });

  socket.on('room:rematch', async (data: { roomCode: string }) => {
    try {
      const code = data.roomCode?.trim().toUpperCase();
      if (!code) return;

      const room = await Room.findOne({ code });
      if (!room || room.status !== 'FINISHED' || !room.guestId) return;

      const userId = socket.data.userId;
      if (userId !== room.hostId.toString() && userId !== room.guestId.toString()) return;

      const already = (room.rematchRequests || []).some((id) => id.toString() === userId);
      if (!already) {
        room.rematchRequests.push(new mongoose.Types.ObjectId(userId));
      }

      if (room.rematchRequests.length < 2) {
        await room.save();
        io.to(code).emit('room:rematch-status', {
          requestedIds: room.rematchRequests.map((id) => id.toString()),
          username: socket.data.username,
        });
        return;
      }

      // Both players accepted rematch -> reset match and let guest set Round 1 first
      const hostId = room.hostId.toString();
      const guestId = room.guestId.toString();
      room.currentRound = 1;
      room.setterId = room.guestId;
      room.guesserId = room.hostId;
      room.winnerId = null;
      room.status = 'CHOOSING';
      room.guesses = [];
      room.hints = [];
      room.answers = undefined;
      room.maskedAnswers = undefined;
      room.roundHistory = [];
      room.rematchRequests = [];
      room.buzzer = { activePlayerId: null, attemptedPlayerIds: [] };
      room.score = new Map([
        [hostId, 0],
        [guestId, 0],
      ]);
      room.expiresAt = new Date(Date.now() + ROOM_TTL);
      await room.save();

      const players = await getPlayersList(room);
      io.to(code).emit('round:ended', {
        completedRound: 0,
        nextRound: 1,
        maxRounds: room.maxRounds,
        previousAnswers: null,
        scores: getScoresObject(room),
        setterId: room.setterId.toString(),
        guesserId: room.guesserId.toString(),
        players,
        industry: room.industry,
      });
    } catch (error) {
      console.error('Rematch error:', error);
    }
  });

  socket.on('room:leave', async () => {
    const roomCode = socket.data.roomCode;
    if (!roomCode) return;

    clearRoomTimer(roomCode);

    const room = await Room.findOne({ code: roomCode }).select('+answers');
    if (room && room.status !== 'FINISHED') {
      room.status = 'FINISHED';
      await room.save();
      if (room.isPublic) io.emit('lobby:updated');
    }

    socket.to(roomCode).emit('room:player-left', {
      userId: socket.data.userId,
      answers: room?.answers,
      scores: room ? getScoresObject(room) : {},
    });

    socket.leave(roomCode);
    delete socket.data.roomCode;
  });
}
