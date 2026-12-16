import mongoose, { Document, Schema } from 'mongoose';

export interface IDailyAttempt {
  userId: mongoose.Types.ObjectId;
  score: number;
  won: boolean;
  elapsedSeconds: number;
  solvedCategories: ('hero' | 'heroine' | 'movie')[];
  guessesCount: number;
  startedAt: Date;
  completedAt?: Date;
  maskedAnswers: { hero: string; heroine: string; movie: string };
  hintsUsed: number;
}

export interface IDailyChallenge extends Document {
  dateKey: string;
  industry: string;
  answers: {
    hero: string;
    heroine: string;
    movie: string;
    posterUrl?: string;
  };
  maskedAnswers: {
    hero: string;
    heroine: string;
    movie: string;
  };
  hints: { label: string; value: string }[];
  attempts: IDailyAttempt[];
  createdAt: Date;
}

const dailyChallengeSchema = new Schema<IDailyChallenge>(
  {
    dateKey: { type: String, required: true, unique: true },
    industry: { type: String, default: 'all' },
    answers: {
      type: {
        hero: { type: String, required: true },
        heroine: { type: String, required: true },
        movie: { type: String, required: true },
        posterUrl: { type: String },
      },
      select: false,
      required: true,
    },
    maskedAnswers: {
      hero: { type: String, required: true },
      heroine: { type: String, required: true },
      movie: { type: String, required: true },
    },
    hints: [{ label: String, value: String }],
    attempts: [
      {
        userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
        score: { type: Number, default: 0 },
        won: { type: Boolean, default: false },
        elapsedSeconds: { type: Number, default: 0 },
        solvedCategories: [{ type: String, enum: ['hero', 'heroine', 'movie'] }],
        guessesCount: { type: Number, default: 0 },
        startedAt: { type: Date, default: Date.now },
        completedAt: { type: Date },
        maskedAnswers: {
          hero: String,
          heroine: String,
          movie: String,
        },
        hintsUsed: { type: Number, default: 0 },
      },
    ],
  },
  { timestamps: true }
);

export const DailyChallenge = mongoose.model<IDailyChallenge>(
  'DailyChallenge',
  dailyChallengeSchema
);
