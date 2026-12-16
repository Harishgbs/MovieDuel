import mongoose, { Document, Schema } from 'mongoose';

export interface ISinglePlayerGame extends Document {
  userId: mongoose.Types.ObjectId;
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
  solvedCategories: ('hero' | 'heroine' | 'movie')[];
  guesses: {
    category: 'hero' | 'heroine' | 'movie' | 'any';
    guess: string;
    correct: boolean;
    timestamp: Date;
  }[];
  score: number;
  hintsUsed: number;
  timeLimit: number;
  startedAt: Date;
  status: 'PLAYING' | 'WON' | 'LOST';
  expiresAt: Date;
}

const singlePlayerGameSchema = new Schema<ISinglePlayerGame>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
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
    solvedCategories: [{ type: String, enum: ['hero', 'heroine', 'movie'] }],
    guesses: [
      {
        category: { type: String, enum: ['hero', 'heroine', 'movie', 'any'] },
        guess: String,
        correct: Boolean,
        timestamp: { type: Date, default: Date.now },
      },
    ],
    score: { type: Number, default: 0 },
    hintsUsed: { type: Number, default: 0 },
    timeLimit: { type: Number, default: 120 },
    startedAt: { type: Date, default: Date.now },
    status: { type: String, enum: ['PLAYING', 'WON', 'LOST'], default: 'PLAYING' },
    expiresAt: { type: Date, required: true },
  },
  { timestamps: true }
);

singlePlayerGameSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const SinglePlayerGame = mongoose.model<ISinglePlayerGame>(
  'SinglePlayerGame',
  singlePlayerGameSchema
);
