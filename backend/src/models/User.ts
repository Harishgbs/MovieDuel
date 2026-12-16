import mongoose, { Document, Schema } from 'mongoose';
import bcrypt from 'bcryptjs';

export interface IUser extends Document {
  username: string;
  usernameLower: string;
  password: string;
  avatar: string;
  totalWins: number;
  totalGames: number;
  totalGuesses: number;
  correctGuesses: number;
  fastestWin: number | null;
  dailyStreak: number;
  lastDailyDate: string | null;
  recentMovies: string[];
  accuracy: number;
  createdAt: Date;
  comparePassword(candidatePassword: string): Promise<boolean>;
}

const userSchema = new Schema<IUser>(
  {
    username: {
      type: String,
      required: [true, 'Name is required'],
      unique: true,
      trim: true,
      minlength: [3, 'Name must be at least 3 characters'],
      maxlength: [20, 'Name must be at most 20 characters'],
    },
    usernameLower: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [6, 'Password must be at least 6 characters'],
      select: false,
    },
    avatar: {
      type: String,
      default: '',
    },
    totalWins: { type: Number, default: 0 },
    totalGames: { type: Number, default: 0 },
    totalGuesses: { type: Number, default: 0 },
    correctGuesses: { type: Number, default: 0 },
    fastestWin: { type: Number, default: null },
    dailyStreak: { type: Number, default: 0 },
    lastDailyDate: { type: String, default: null },
    recentMovies: { type: [String], default: [], select: false },
  },
  { timestamps: true }
);

userSchema.index({ totalWins: -1, correctGuesses: -1 });

userSchema.pre('save', async function (next) {
  if (this.isModified('username') || !this.usernameLower) {
    this.usernameLower = this.username.trim().toLowerCase();
  }
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(12);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

userSchema.methods.comparePassword = async function (
  candidatePassword: string
): Promise<boolean> {
  return bcrypt.compare(candidatePassword, this.password);
};

userSchema.virtual('accuracy').get(function () {
  if (this.totalGuesses === 0) return 0;
  return Math.round((this.correctGuesses / this.totalGuesses) * 100);
});

userSchema.set('toJSON', {
  virtuals: true,
  transform: (_doc, ret) => {
    const obj = ret as unknown as Record<string, unknown>;
    delete obj.password;
    delete obj.__v;
    delete obj.usernameLower;
    return obj;
  },
});

export const User = mongoose.model<IUser>('User', userSchema);
