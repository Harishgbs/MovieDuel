import mongoose, { Document, Schema } from 'mongoose';

export type RoomStatus = 'WAITING' | 'PLAYING' | 'FINISHED';

export interface IHint {
  label: string;
  value: string;
  timestamp: Date;
}

export interface IGuess {
  playerId: mongoose.Types.ObjectId;
  category: 'hero' | 'heroine' | 'movie';
  guess: string;
  correct: boolean;
  timestamp: Date;
}

export interface IGameAnswers {
  hero: string;
  heroine: string;
  movie: string;
}

export interface IRoom extends Document {
  code: string;
  hostId: mongoose.Types.ObjectId;
  guestId?: mongoose.Types.ObjectId;
  status: RoomStatus;
  answers?: IGameAnswers;
  guesses: IGuess[];
  hints: IHint[];
  score: Map<string, number>;
  currentRound: number;
  maxRounds: number;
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
    status: {
      type: String,
      enum: ['WAITING', 'PLAYING', 'FINISHED'],
      default: 'WAITING',
    },
    answers: {
      type: {
        hero: { type: String, required: true },
        heroine: { type: String, required: true },
        movie: { type: String, required: true },
      },
      select: false,
      required: false,
    },
    guesses: [
      {
        playerId: { type: Schema.Types.ObjectId, ref: 'User' },
        category: { type: String, enum: ['hero', 'heroine', 'movie'] },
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
    maxRounds: { type: Number, default: 1 },
    expiresAt: { type: Date, required: true },
  },
  { timestamps: true }
);

roomSchema.index({ code: 1 });
roomSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const Room = mongoose.model<IRoom>('Room', roomSchema);
