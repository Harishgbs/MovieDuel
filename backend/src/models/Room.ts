import mongoose, { Document, Schema } from 'mongoose';

export type RoomStatus = 'WAITING' | 'CHOOSING' | 'PLAYING' | 'BUZZER' | 'FINISHED';

export interface IHint {
  label: string;
  value: string;
  timestamp: Date;
}

export interface IGuess {
  playerId: mongoose.Types.ObjectId;
  category: 'hero' | 'heroine' | 'movie' | 'any';
  guess: string;
  correct: boolean;
  timestamp: Date;
}

export interface IGameAnswers {
  hero: string;
  heroine: string;
  movie: string;
  posterUrl?: string;
}

export interface IRoundHistoryEntry {
  round: number;
  setterId?: mongoose.Types.ObjectId;
  guesserId?: mongoose.Types.ObjectId;
  answers: IGameAnswers;
  pointsEarned: number;
}

export interface IBuzzerState {
  activePlayerId?: mongoose.Types.ObjectId | null;
  attemptedPlayerIds: mongoose.Types.ObjectId[];
}

export interface IChatMessage {
  userId: string;
  username: string;
  message: string;
  timestamp: string;
}

export interface IRoom extends Document {
  code: string;
  hostId: mongoose.Types.ObjectId;
  guestId?: mongoose.Types.ObjectId | null;
  setterId?: mongoose.Types.ObjectId | null;
  guesserId?: mongoose.Types.ObjectId | null;
  winnerId?: mongoose.Types.ObjectId | null;
  industry: string;
  isPublic: boolean;
  status: RoomStatus;
  answers?: IGameAnswers;
  maskedAnswers?: IGameAnswers;
  usedMovies: string[];
  rematchRequests: mongoose.Types.ObjectId[];
  guesses: IGuess[];
  hints: IHint[];
  score: Map<string, number>;
  currentRound: number;
  maxRounds: number;
  roundTimer: number;
  roundStartedAt?: Date;
  roundHistory: IRoundHistoryEntry[];
  buzzer: IBuzzerState;
  messages: IChatMessage[];
  createdAt: Date;
  expiresAt: Date;
}

const roomSchema = new Schema<IRoom>(
  {
    code: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      length: 6,
    },
    hostId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    guestId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    setterId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    guesserId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    winnerId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    industry: {
      type: String,
      default: 'all',
    },
    isPublic: {
      type: Boolean,
      default: false,
    },
    status: {
      type: String,
      enum: ['WAITING', 'CHOOSING', 'PLAYING', 'BUZZER', 'FINISHED'],
      default: 'WAITING',
    },
    answers: {
      type: {
        hero: { type: String, required: true },
        heroine: { type: String, required: true },
        movie: { type: String, required: true },
        posterUrl: { type: String },
      },
      select: false,
      required: false,
    },
    maskedAnswers: {
      hero: String,
      heroine: String,
      movie: String,
    },
    usedMovies: { type: [String], default: [] },
    rematchRequests: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    guesses: [
      {
        playerId: { type: Schema.Types.ObjectId, ref: 'User' },
        category: { type: String, enum: ['hero', 'heroine', 'movie', 'any'] },
        guess: String,
        correct: Boolean,
        timestamp: { type: Date, default: Date.now },
      },
    ],
    hints: [
      {
        label: String,
        value: String,
        timestamp: { type: Date, default: Date.now },
      },
    ],
    score: { type: Map, of: Number, default: new Map() },
    currentRound: { type: Number, default: 1 },
    maxRounds: { type: Number, default: 2 },
    roundTimer: { type: Number, default: 120 },
    roundStartedAt: { type: Date },
    roundHistory: [
      {
        round: Number,
        setterId: { type: Schema.Types.ObjectId, ref: 'User' },
        guesserId: { type: Schema.Types.ObjectId, ref: 'User' },
        answers: {
          hero: String,
          heroine: String,
          movie: String,
          posterUrl: String,
        },
        pointsEarned: Number,
      },
    ],
    buzzer: {
      activePlayerId: { type: Schema.Types.ObjectId, ref: 'User', default: null },
      attemptedPlayerIds: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    },
    messages: [
      {
        userId: String,
        username: String,
        message: String,
        timestamp: String,
      },
    ],
    expiresAt: { type: Date, required: true },
  },
  { timestamps: true }
);

roomSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
roomSchema.index({ isPublic: 1, status: 1, createdAt: -1 });

export const Room = mongoose.model<IRoom>('Room', roomSchema);
