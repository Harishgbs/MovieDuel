import mongoose, { Document, Schema } from 'mongoose';

export interface IMatchPlayer {
  userId: mongoose.Types.ObjectId;
  username: string;
  score: number;
}

export interface IMatchHistory extends Document {
  mode: 'solo' | 'duel' | 'daily';
  industry: string;
  players: IMatchPlayer[];
  winnerId?: mongoose.Types.ObjectId | null;
  summary: string;
  createdAt: Date;
}

const matchHistorySchema = new Schema<IMatchHistory>(
  {
    mode: { type: String, enum: ['solo', 'duel', 'daily'], required: true },
    industry: { type: String, default: 'all' },
    players: [
      {
        userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
        username: { type: String, required: true },
        score: { type: Number, default: 0 },
      },
    ],
    winnerId: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    summary: { type: String, default: '' },
  },
  { timestamps: true }
);

matchHistorySchema.index({ 'players.userId': 1, createdAt: -1 });

export const MatchHistory = mongoose.model<IMatchHistory>('MatchHistory', matchHistorySchema);
