import { Socket } from 'socket.io';
import { Room } from '../models/Room';
import { User } from '../models/User';
import { generateRoomCode } from '../utils/roomCode';

const ROOM_TTL = 30 * 60 * 1000;
const GAME_TIMER = 120;

interface CreateRoomData {
  hero: string;
  heroine: string;
  movie: string;
}

interface JoinRoomData {
  roomCode: string;
}

interface SubmitGuessData {
  roomCode: string;
  category: 'hero' | 'heroine' | 'movie';
  guess: string;
}

interface SendHintData {
  roomCode: string;
  label: string;
  value: string;
}

function maskAnswer(answer: string): string {
  if (!answer) return '';
  return answer[0] + '_'.repeat(answer.length - 1);
}

export function gameHandler(socket: Socket): void {
  socket.on('room:create', async (data: CreateRoomData) => {
    try {
      const { hero, heroine, movie } = data;

      if (!hero?.trim() || !heroine?.trim() || !movie?.trim()) {
        socket.emit('room:error', { message: 'All fields are required' });
        return;
      }

      const code = generateRoomCode();
      const expiresAt = new Date(Date.now() + ROOM_TTL);

      const room = new Room({
        code,
        hostId: socket.data.userId,
        answers: {
          hero: hero.trim(),
          heroine: heroine.trim(),
          movie: movie.trim(),
        },
        status: 'WAITING',
        expiresAt,
        score: new Map([[socket.data.userId, 0]]),
      });

      await room.save();

      socket.join(code);
      socket.data.roomCode = code;

      socket.emit('room:created', {
        code,
        maskedAnswers: {
          hero: maskAnswer(hero.trim()),
          heroine: maskAnswer(heroine.trim()),
          movie: maskAnswer(movie.trim()),
        },
      });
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

      const code = roomCode.toUpperCase();
      const room = await Room.findOne({ code, status: 'WAITING' });

      if (!room) {
        socket.emit('room:error', { message: 'Room not found or already started' });
        return;
      }

      if (room.hostId.toString() === socket.data.userId) {
        socket.emit('room:error', { message: 'Cannot join your own room' });
        return;
      }

      room.guestId = socket.data.userId;
      room.status = 'PLAYING';
      room.score.set(socket.data.userId, 0);
      await room.save();

      socket.join(code);
      socket.data.roomCode = code;

      const hostUser = await User.findById(room.hostId).select('username avatar');
      const guestUser = await User.findById(socket.data.userId).select('username avatar');

      const roomWithAnswers = await Room.findById(room._id).select('+answers');
      const answers = roomWithAnswers?.answers;

      const maskedData = {
        hero: maskAnswer(answers?.hero || ''),
        heroine: maskAnswer(answers?.heroine || ''),
        movie: maskAnswer(answers?.movie || ''),
      };

      socket.to(code).emit('room:player-joined', {
        guestId: socket.data.userId,
        guest: guestUser,
      });

      socket.emit('game:started', {
        maskedAnswers: maskedData,
        timer: GAME_TIMER,
        players: [
          { id: room.hostId, ...(hostUser?.toJSON() || {}), role: 'host' },
          { id: socket.data.userId, ...(guestUser?.toJSON() || {}), role: 'guesser' },
        ],
      });

      socket.to(code).emit('game:started', {
        maskedAnswers: maskedData,
        timer: GAME_TIMER,
        players: [
          { id: room.hostId, ...(hostUser?.toJSON() || {}), role: 'host' },
          { id: socket.data.userId, ...(guestUser?.toJSON() || {}), role: 'guesser' },
        ],
      });
    } catch (error) {
      console.error('Room join error:', error);
      socket.emit('room:error', { message: 'Failed to join room' });
    }
  });

  socket.on('guess:submit', async (data: SubmitGuessData) => {
    try {
      const { roomCode, category, guess } = data;
      if (!roomCode || !category || !guess) return;

      const room = await Room.findOne({ code: roomCode }).select('+answers');
      if (!room || !room.answers) return;

      const correctAnswer = room.answers[category].toLowerCase();
      const isCorrect = guess.toLowerCase().trim() === correctAnswer;
      const userId = socket.data.userId;

      room.guesses.push({
        playerId: userId,
        category,
        guess: guess.trim(),
        correct: isCorrect,
        timestamp: new Date(),
      });

      if (isCorrect) {
        let points = category === 'movie' ? 20 : 10;

        const existingCorrect = room.guesses.filter(
          (g) => g.playerId.toString() === userId && g.correct
        ).length;

        if (existingCorrect === 2) {
          points += 10;
        }

        const currentScore = room.score.get(userId) || 0;
        room.score.set(userId, currentScore + points);

        socket.emit('guess:result', {
          category,
          correct: true,
          points,
          answer: room.answers[category],
        });

        socket.to(roomCode).emit('guess:result', {
          category,
          correct: true,
          points,
          guessedBy: userId,
        });

        const allCorrect = ['hero', 'heroine', 'movie'].every((cat) =>
          room.guesses.some(
            (g) => g.playerId.toString() === userId && g.category === cat && g.correct
          )
        );

        if (allCorrect) {
          room.status = 'FINISHED';

          await User.findByIdAndUpdate(room.hostId, {
            $inc: { totalWins: 1, totalGames: 1 },
          });

          await User.findByIdAndUpdate(room.guestId, {
            $inc: { totalGames: 1 },
          });

          const totalPoints = room.score.get(userId) || 0;
          const finalScore = totalPoints + 10;

          socket.emit('game:over', {
            winner: userId,
            score: finalScore,
            answers: room.answers,
            guesses: room.guesses,
          });

          socket.to(roomCode).emit('game:over', {
            winner: userId,
            score: finalScore,
            answers: room.answers,
            guesses: room.guesses,
          });
        }
      } else {
        socket.emit('guess:result', {
          category,
          correct: false,
          wrongCount: room.guesses.filter(
            (g) => g.playerId.toString() === userId && !g.correct
          ).length,
        });
      }

      await room.save();
    } catch (error) {
      console.error('Guess error:', error);
      socket.emit('guess:error', { message: 'Failed to process guess' });
    }
  });

  socket.on('hint:send', async (data: SendHintData) => {
    try {
      const { roomCode, label, value } = data;
      if (!roomCode || !label || !value) return;

      const room = await Room.findOne({ code: roomCode });
      if (!room) return;
      if (room.hostId.toString() !== socket.data.userId) return;

      const hint = { label, value, timestamp: new Date() };
      room.hints.push(hint);
      await room.save();

      socket.to(roomCode).emit('hint:received', hint);
      socket.emit('hint:received', hint);
    } catch (error) {
      console.error('Hint error:', error);
    }
  });

  socket.on('game:timeout', async (data: { roomCode: string }) => {
    try {
      const { roomCode } = data;
      if (!roomCode) return;

      const room = await Room.findOne({ code: roomCode }).select('+answers');
      if (!room) return;

      room.status = 'FINISHED';
      await room.save();

      socket.emit('game:over', {
        winner: null,
        score: 0,
        answers: room.answers,
        guesses: room.guesses,
        timeout: true,
      });

      socket.to(roomCode).emit('game:over', {
        winner: null,
        score: 0,
        answers: room.answers,
        guesses: room.guesses,
        timeout: true,
      });
    } catch (error) {
      console.error('Timeout error:', error);
    }
  });

  socket.on('room:leave', async () => {
    const roomCode = socket.data.roomCode;
    if (!roomCode) return;

    const room = await Room.findOne({ code: roomCode });
    if (room) {
      room.status = 'FINISHED';
      await room.save();
    }

    socket.to(roomCode).emit('room:player-left', {
      userId: socket.data.userId,
    });

    socket.leave(roomCode);
    delete socket.data.roomCode;
  });
}
