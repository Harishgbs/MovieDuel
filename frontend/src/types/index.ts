export interface User {
  id: string;
  username: string;
  avatar: string;
  totalWins: number;
  totalGames: number;
  totalGuesses: number;
  correctGuesses: number;
  fastestWin: number | null;
  dailyStreak?: number;
  accuracy: number;
}

export type MovieIndustry =
  | 'all'
  | 'hollywood'
  | 'kollywood'
  | 'tollywood'
  | 'bollywood'
  | 'mollywood'
  | 'sandalwood';

export interface IndustryInfo {
  id: MovieIndustry;
  label: string;
  languageCode: string | null;
}

export interface MovieSuggestion {
  id: string;
  title: string;
  year: string;
  industry: Exclude<MovieIndustry, 'all'> | 'other';
  posterUrl?: string;
  source: 'tmdb' | 'wikipedia' | 'imdb' | 'catalog';
  hero?: string;
  heroine?: string;
  castPreview?: string;
}

export interface CastOption {
  name: string;
  gender: 'male' | 'female' | 'unknown';
}

export interface ActorSuggestion {
  id: string;
  name: string;
  industry: Exclude<MovieIndustry, 'all'> | 'other';
  source: 'tmdb' | 'wikipedia' | 'catalog';
  subtitle?: string;
}

export interface MovieDetails {
  id: string;
  title: string;
  hero: string;
  heroine: string;
  year: string;
  industry: Exclude<MovieIndustry, 'all'> | 'other';
  posterUrl?: string;
  cast?: CastOption[];
  hints: { label: string; value: string }[];
}

export interface PublicRoomEntry {
  code: string;
  industry: string;
  maxRounds: number;
  host: {
    _id: string;
    username: string;
    avatar: string;
  };
  createdAt: string;
}

export interface Player {
  id: string;
  username: string;
  avatar: string;
  role: 'host' | 'guesser';
}

export interface MaskedAnswers {
  hero: string;
  heroine: string;
  movie: string;
  posterUrl?: string;
}

export interface Guess {
  playerId: string;
  category: 'hero' | 'heroine' | 'movie' | 'any';
  guess: string;
  correct: boolean;
  timestamp: string;
}

export interface Hint {
  label: string;
  value: string;
  timestamp?: string;
}

export interface RoundHistoryEntry {
  round: number;
  setterId?: string;
  guesserId?: string;
  answers: MaskedAnswers;
  pointsEarned: number;
}

export interface BuzzerState {
  activePlayerId: string | null;
  activeUsername?: string | null;
  attemptedPlayerIds: string[];
  lastMessage?: string | null;
}

export interface GameState {
  roomCode: string;
  status: 'idle' | 'waiting' | 'choosing' | 'playing' | 'buzzer' | 'finished';
  industry: string;
  currentRound: number;
  maxRounds: number;
  setterId: string | null;
  guesserId: string | null;
  players: Player[];
  maskedAnswers: MaskedAnswers | null;
  revealedAnswers: MaskedAnswers | null;
  previousRoundAnswers: MaskedAnswers | null;
  scores: Record<string, number>;
  timer: number;
  guesses: Guess[];
  hints: Hint[];
  roundHistory: RoundHistoryEntry[];
  buzzer: BuzzerState;
  winner: string | null;
  offlinePlayerIds: string[];
  rematchRequestedIds: string[];
  error: string | null;
}

export interface ChatMessage {
  userId: string;
  username: string;
  message: string;
  timestamp: string;
}

export interface LeaderboardEntry {
  rank: number;
  username: string;
  avatar: string;
  wins: number;
  gamesPlayed: number;
  accuracy: number;
  fastestWin: number | null;
}

export interface MatchHistoryEntry {
  _id: string;
  mode: 'solo' | 'duel' | 'daily';
  industry: string;
  players: { userId: string; username: string; score: number }[];
  winnerId?: string | null;
  summary: string;
  createdAt: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface SinglePlayerStartResponse {
  sessionId: string;
  industry: string;
  maskedAnswers: MaskedAnswers;
  hints: Hint[];
  timeLimit: number;
  hintsUsed?: number;
  maxHints?: number;
}

export interface SinglePlayerGuessResponse {
  correct: boolean;
  alreadySolved?: boolean;
  timedOut?: boolean;
  category: 'hero' | 'heroine' | 'movie' | 'any';
  points: number;
  score: number;
  answer?: string;
  maskedAnswers: MaskedAnswers;
  solvedCategories: ('hero' | 'heroine' | 'movie')[];
  status: 'PLAYING' | 'WON' | 'LOST';
  answers?: MaskedAnswers;
  elapsedSeconds?: number;
}

export interface DailyChallengeResponse {
  dateKey: string;
  industry: string;
  timeLimit: number;
  hints: Hint[];
  maskedAnswers: MaskedAnswers;
  solvedCategories: ('hero' | 'heroine' | 'movie')[];
  score: number;
  won: boolean;
  finished: boolean;
  elapsedSeconds: number;
  hintsUsed: number;
  maxHints: number;
  dailyStreak: number;
  answers?: MaskedAnswers;
}

export interface DailyGuessResponse {
  correct: boolean;
  alreadySolved?: boolean;
  timedOut?: boolean;
  category: 'hero' | 'heroine' | 'movie' | 'any';
  points: number;
  score: number;
  answer?: string;
  maskedAnswers: MaskedAnswers;
  solvedCategories: ('hero' | 'heroine' | 'movie')[];
  finished: boolean;
  won: boolean;
  elapsedSeconds?: number;
  dailyStreak?: number;
  answers?: MaskedAnswers;
}
