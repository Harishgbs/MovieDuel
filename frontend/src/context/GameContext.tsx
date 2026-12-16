import { createContext, useContext, useState, useEffect, useCallback, useRef, ReactNode } from 'react';
import { useSocket } from './SocketContext';
import { useAuth } from './AuthContext';
import { sounds } from '../lib/sound';
import { GameState, MaskedAnswers, Player, Guess, Hint, RoundHistoryEntry } from '../types';

const INITIAL_TIMER = 120;

const initialGameState: GameState = {
  roomCode: '',
  status: 'idle',
  industry: 'all',
  currentRound: 1,
  maxRounds: 2,
  setterId: null,
  guesserId: null,
  players: [],
  maskedAnswers: null,
  revealedAnswers: null,
  previousRoundAnswers: null,
  scores: {},
  timer: INITIAL_TIMER,
  guesses: [],
  hints: [],
  roundHistory: [],
  buzzer: {
    activePlayerId: null,
    activeUsername: null,
    attemptedPlayerIds: [],
    lastMessage: null,
  },
  winner: null,
  offlinePlayerIds: [],
  rematchRequestedIds: [],
  error: null,
};

interface GameContextValue {
  game: GameState;
  createRoom: (
    hero: string,
    heroine: string,
    movie: string,
    industry: string,
    maxRounds: number,
    isPublic?: boolean
  ) => void;
  joinRoom: (code: string) => void;
  submitGuess: (guess: string, category?: 'hero' | 'heroine' | 'movie') => void;
  setRoundMovie: (hero: string, heroine: string, movie: string) => void;
  sendHint: (label: string, value: string) => void;
  revealLetterHint: (category: 'hero' | 'heroine' | 'movie') => void;
  pressBuzzer: () => void;
  submitBuzzerAnswer: (hero: string, heroine: string, movie: string) => void;
  requestRematch: () => void;
  leaveRoom: () => void;
  handleTimeout: () => void;
  clearError: () => void;
}

const GameContext = createContext<GameContextValue | undefined>(undefined);

export function GameProvider({ children }: { children: ReactNode }) {
  const { socket, isOnline } = useSocket();
  const { user } = useAuth();
  const [game, setGame] = useState<GameState>(initialGameState);
  const roomCodeRef = useRef<string>('');
  const statusRef = useRef<GameState['status']>('idle');

  useEffect(() => {
    roomCodeRef.current = game.roomCode;
    statusRef.current = game.status;
  }, [game.roomCode, game.status]);

  useEffect(() => {
    if (!socket) return;

    const handleReconnectSync = () => {
      if (roomCodeRef.current && statusRef.current !== 'finished') {
        socket.emit('room:join', { roomCode: roomCodeRef.current });
      }
    };

    socket.on('connect', handleReconnectSync);

    socket.on(
      'room:created',
      (data: {
        code: string;
        industry: string;
        currentRound: number;
        maxRounds: number;
        setterId: string;
        maskedAnswers: MaskedAnswers;
      }) => {
        setGame({
          ...initialGameState,
          roomCode: data.code,
          status: 'waiting',
          industry: data.industry,
          currentRound: data.currentRound,
          maxRounds: data.maxRounds,
          setterId: data.setterId,
          maskedAnswers: data.maskedAnswers,
          scores: user ? { [user.id]: 0 } : {},
          players: user
            ? [{ id: user.id, username: user.username, avatar: user.avatar, role: 'host' }]
            : [],
        });
      }
    );

    socket.on(
      'room:synced',
      (data: {
        code: string;
        status: string;
        industry: string;
        currentRound: number;
        maxRounds: number;
        timer: number;
        players: Player[];
        setterId: string | null;
        guesserId: string | null;
        winnerId: string | null;
        scores: Record<string, number>;
        maskedAnswers: MaskedAnswers | null;
        hints: Hint[];
        guesses: Guess[];
        roundHistory: RoundHistoryEntry[];
        buzzer: { activePlayerId: string | null; attemptedPlayerIds: string[] };
        answers?: MaskedAnswers;
      }) => {
        const statusMap: Record<string, GameState['status']> = {
          WAITING: 'waiting',
          CHOOSING: 'choosing',
          PLAYING: 'playing',
          BUZZER: 'buzzer',
          FINISHED: 'finished',
        };
        setGame((prev) => ({
          ...prev,
          roomCode: data.code,
          status: statusMap[data.status] || 'waiting',
          industry: data.industry,
          currentRound: data.currentRound,
          maxRounds: data.maxRounds,
          timer: data.timer,
          players: data.players,
          setterId: data.setterId,
          guesserId: data.guesserId,
          winner: data.winnerId,
          scores: data.scores || {},
          maskedAnswers: data.maskedAnswers,
          revealedAnswers: data.answers || null,
          hints: data.hints || [],
          guesses: data.guesses || [],
          roundHistory: data.roundHistory || [],
          buzzer: {
            activePlayerId: data.buzzer?.activePlayerId || null,
            activeUsername: null,
            attemptedPlayerIds: data.buzzer?.attemptedPlayerIds || [],
            lastMessage: null,
          },
          offlinePlayerIds: [],
          rematchRequestedIds: [],
          error: null,
        }));
      }
    );

    socket.on('room:player-status', (data: { userId: string; online: boolean }) => {
      setGame((prev) => {
        const nextOffline = data.online
          ? prev.offlinePlayerIds.filter((id) => id !== data.userId)
          : Array.from(new Set([...prev.offlinePlayerIds, data.userId]));
        return { ...prev, offlinePlayerIds: nextOffline };
      });
    });

    socket.on(
      'game:started',
      (data: {
        code: string;
        industry: string;
        currentRound: number;
        maxRounds: number;
        setterId: string | null;
        guesserId: string | null;
        maskedAnswers: MaskedAnswers | null;
        timer: number;
        players: Player[];
        scores: Record<string, number>;
      }) => {
        setGame((prev) => ({
          ...prev,
          roomCode: data.code || prev.roomCode,
          status: 'playing',
          industry: data.industry,
          currentRound: data.currentRound,
          maxRounds: data.maxRounds,
          setterId: data.setterId,
          guesserId: data.guesserId,
          maskedAnswers: data.maskedAnswers,
          revealedAnswers: null,
          previousRoundAnswers: null,
          timer: data.timer,
          players: data.players,
          scores: data.scores || {},
          guesses: [],
          hints: [],
          rematchRequestedIds: [],
          error: null,
        }));
      }
    );

    socket.on(
      'guess:result',
      (data: {
        playerId: string;
        category: 'hero' | 'heroine' | 'movie' | 'any';
        guess: string;
        correct: boolean;
        points: number;
        answer?: string;
        maskedAnswers: MaskedAnswers | null;
        scores: Record<string, number>;
      }) => {
        if (data.correct) sounds.correct();
        else sounds.wrong();

        setGame((prev) => ({
          ...prev,
          maskedAnswers: data.maskedAnswers || prev.maskedAnswers,
          scores: data.scores || prev.scores,
          guesses: [
            ...prev.guesses,
            {
              playerId: data.playerId,
              category: data.category,
              guess: data.correct && data.answer ? data.answer : data.guess,
              correct: data.correct,
              timestamp: new Date().toISOString(),
            },
          ],
        }));
      }
    );

    socket.on(
      'round:ended',
      (data: {
        nextRound: number;
        maxRounds: number;
        previousAnswers: MaskedAnswers | null;
        scores: Record<string, number>;
        setterId: string;
        guesserId: string;
        players: Player[];
        industry: string;
      }) => {
        setGame((prev) => ({
          ...prev,
          status: 'choosing',
          currentRound: data.nextRound,
          maxRounds: data.maxRounds,
          previousRoundAnswers: data.previousAnswers,
          revealedAnswers: null,
          winner: null,
          scores: data.scores,
          setterId: data.setterId,
          guesserId: data.guesserId,
          players: data.players,
          industry: data.industry,
          maskedAnswers: null,
          guesses: [],
          hints: [],
          rematchRequestedIds: [],
          error: null,
        }));
      }
    );

    socket.on(
      'round:started',
      (data: {
        currentRound: number;
        maxRounds: number;
        setterId: string | null;
        guesserId: string | null;
        maskedAnswers: MaskedAnswers | null;
        timer: number;
        players: Player[];
        scores: Record<string, number>;
      }) => {
        setGame((prev) => ({
          ...prev,
          status: 'playing',
          currentRound: data.currentRound,
          maxRounds: data.maxRounds,
          setterId: data.setterId,
          guesserId: data.guesserId,
          maskedAnswers: data.maskedAnswers,
          previousRoundAnswers: null,
          timer: data.timer,
          players: data.players,
          scores: data.scores,
          guesses: [],
          hints: [],
        }));
      }
    );

    socket.on(
      'buzzer:started',
      (data: {
        previousAnswers: MaskedAnswers | null;
        scores: Record<string, number>;
        maskedAnswers: MaskedAnswers | null;
        hints: Hint[];
        timer: number;
        industry: string;
      }) => {
        sounds.buzzer();
        setGame((prev) => ({
          ...prev,
          status: 'buzzer',
          previousRoundAnswers: data.previousAnswers,
          scores: data.scores,
          maskedAnswers: data.maskedAnswers,
          hints: data.hints || [],
          timer: data.timer,
          industry: data.industry,
          guesses: [],
          buzzer: {
            activePlayerId: null,
            activeUsername: null,
            attemptedPlayerIds: [],
            lastMessage: 'Tie-breaker Buzzer Round! First to buzz answers (+1 correct, -1 wrong).',
          },
        }));
      }
    );

    socket.on('buzzer:locked', (data: { activePlayerId: string; username: string }) => {
      sounds.buzzer();
      setGame((prev) => ({
        ...prev,
        buzzer: {
          ...prev.buzzer,
          activePlayerId: data.activePlayerId,
          activeUsername: data.username,
          lastMessage: `${data.username} hit the buzzer!`,
        },
      }));
    });

    socket.on(
      'buzzer:wrong',
      (data: {
        userId: string;
        username: string;
        delta: number;
        scores: Record<string, number>;
        attemptedPlayerIds: string[];
      }) => {
        sounds.wrong();
        setGame((prev) => ({
          ...prev,
          scores: data.scores,
          buzzer: {
            activePlayerId: null,
            activeUsername: null,
            attemptedPlayerIds: data.attemptedPlayerIds,
            lastMessage: `${data.username} answered wrong (${data.delta} pt)!`,
          },
        }));
      }
    );

    socket.on(
      'game:over',
      (data: {
        winner: string | null;
        scores: Record<string, number>;
        answers: MaskedAnswers;
        guesses: Guess[];
        roundHistory: RoundHistoryEntry[];
      }) => {
        if (data.winner && data.winner === user?.id) {
          sounds.win();
        }
        setGame((prev) => ({
          ...prev,
          status: 'finished',
          winner: data.winner,
          scores: data.scores || prev.scores,
          revealedAnswers: data.answers || null,
          guesses: data.guesses || prev.guesses,
          roundHistory: data.roundHistory || prev.roundHistory,
          rematchRequestedIds: [],
        }));
      }
    );

    socket.on('room:rematch-status', (data: { requestedIds: string[] }) => {
      setGame((prev) => ({
        ...prev,
        rematchRequestedIds: data.requestedIds || [],
      }));
    });

    socket.on('hint:received', (data: Hint) => {
      setGame((prev) => ({ ...prev, hints: [...prev.hints, data] }));
    });

    socket.on(
      'hint:letter-revealed',
      (data: { maskedAnswers: MaskedAnswers | null; hint: Hint }) => {
        setGame((prev) => ({
          ...prev,
          maskedAnswers: data.maskedAnswers || prev.maskedAnswers,
          hints: [...prev.hints, data.hint],
        }));
      }
    );

    socket.on(
      'room:player-left',
      (data?: { answers?: MaskedAnswers; scores?: Record<string, number> }) => {
        setGame((prev) => ({
          ...prev,
          status: 'finished',
          revealedAnswers: data?.answers || prev.revealedAnswers,
          scores: data?.scores || prev.scores,
          error: 'The other player left the room.',
        }));
      }
    );

    socket.on('room:error', (data: { message: string }) => {
      setGame((prev) => ({ ...prev, error: data.message }));
    });

    return () => {
      socket.off('connect', handleReconnectSync);
      socket.off('room:created');
      socket.off('room:synced');
      socket.off('room:player-status');
      socket.off('game:started');
      socket.off('guess:result');
      socket.off('round:ended');
      socket.off('round:started');
      socket.off('buzzer:started');
      socket.off('buzzer:locked');
      socket.off('buzzer:wrong');
      socket.off('game:over');
      socket.off('room:rematch-status');
      socket.off('hint:received');
      socket.off('hint:letter-revealed');
      socket.off('room:player-left');
      socket.off('room:error');
    };
  }, [socket, user]);

  const createRoom = useCallback(
    (
      hero: string,
      heroine: string,
      movie: string,
      industry: string,
      maxRounds: number,
      isPublic: boolean = false
    ) => {
      if (!isOnline || !socket.connected) {
        setGame((prev) => ({
          ...prev,
          error: 'Connecting to game server... Please check your connection and try again.',
        }));
        if (isOnline && !socket.connected) socket.connect();
        return;
      }
      setGame((prev) => ({ ...prev, error: null }));
      socket.emit('room:create', { hero, heroine, movie, industry, maxRounds, isPublic });
    },
    [socket, isOnline]
  );

  const joinRoom = useCallback(
    (code: string) => {
      if (!isOnline || !socket.connected) {
        roomCodeRef.current = code.trim().toUpperCase();
        setGame((prev) => ({
          ...prev,
          roomCode: code.trim().toUpperCase(),
          error: 'Connecting to game server... Will join automatically once connected.',
        }));
        if (isOnline && !socket.connected) socket.connect();
        return;
      }
      setGame((prev) => ({ ...prev, error: null }));
      socket.emit('room:join', { roomCode: code });
    },
    [socket, isOnline]
  );

  const submitGuess = useCallback(
    (guess: string, category?: 'hero' | 'heroine' | 'movie') => {
      socket.emit('guess:submit', { roomCode: game.roomCode, guess, category });
    },
    [socket, game.roomCode]
  );

  const setRoundMovie = useCallback(
    (hero: string, heroine: string, movie: string) => {
      setGame((prev) => ({ ...prev, error: null }));
      socket.emit('round:set-movie', { roomCode: game.roomCode, hero, heroine, movie });
    },
    [socket, game.roomCode]
  );

  const sendHint = useCallback(
    (label: string, value: string) => {
      socket.emit('hint:send', { roomCode: game.roomCode, label, value });
    },
    [socket, game.roomCode]
  );

  const revealLetterHint = useCallback(
    (category: 'hero' | 'heroine' | 'movie') => {
      socket.emit('hint:reveal-letter', { roomCode: game.roomCode, category });
    },
    [socket, game.roomCode]
  );

  const pressBuzzer = useCallback(() => {
    socket.emit('buzzer:press', { roomCode: game.roomCode });
  }, [socket, game.roomCode]);

  const submitBuzzerAnswer = useCallback(
    (hero: string, heroine: string, movie: string) => {
      socket.emit('buzzer:submit', { roomCode: game.roomCode, hero, heroine, movie });
    },
    [socket, game.roomCode]
  );

  const requestRematch = useCallback(() => {
    if (game.roomCode) {
      socket.emit('room:rematch', { roomCode: game.roomCode });
    }
  }, [socket, game.roomCode]);

  const leaveRoom = useCallback(() => {
    socket.emit('room:leave');
    setGame(initialGameState);
  }, [socket]);

  const handleTimeout = useCallback(() => {
    if (game.roomCode) {
      socket.emit('game:timeout', { roomCode: game.roomCode });
    }
  }, [socket, game.roomCode]);

  const clearError = useCallback(() => {
    setGame((prev) => ({ ...prev, error: null }));
  }, []);

  return (
    <GameContext.Provider
      value={{
        game,
        createRoom,
        joinRoom,
        submitGuess,
        setRoundMovie,
        sendHint,
        revealLetterHint,
        pressBuzzer,
        submitBuzzerAnswer,
        requestRematch,
        leaveRoom,
        handleTimeout,
        clearError,
      }}
    >
      {children}
    </GameContext.Provider>
  );
}

export function useGameContext() {
  const ctx = useContext(GameContext);
  if (!ctx) throw new Error('useGameContext must be used within GameProvider');
  return ctx;
}
