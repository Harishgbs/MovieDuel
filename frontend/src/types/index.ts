export interface User {
  id: string;
  username: string;
  avatar: string;
  totalWins: number;
  totalGames: number;
  totalGuesses: number;
  correctGuesses: number;
  fastestWin: number | null;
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

export interface MovieDetails {
  id: string;
  title: string;
  hero: string;
  heroine: string;
  year: string;
  industry: Exclude<MovieIndustry, 'all'> | 'other';
  hints: { label: string; value: string }[];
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
}

export interface Guess {
  playerId: string;
  category: 'hero' | 'heroine' | 'movie';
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
  category: 'hero' | 'heroine' | 'movie';
  points: number;
  score: number;
  answer?: string;
  maskedAnswers: MaskedAnswers;
  solvedCategories: ('hero' | 'heroine' | 'movie')[];
  status: 'PLAYING' | 'WON' | 'LOST';
  answers?: MaskedAnswers;
  elapsedSeconds?: number;
}
