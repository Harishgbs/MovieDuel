import mongoose from 'mongoose';

export async function connectDB(): Promise<void> {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error('MONGODB_URI is not defined in environment');
  }
  try {
    await mongoose.connect(uri);
    console.log('MongoDB connected successfully');
    // Drop legacy email unique index if migrating from an older schema
    try {
      const usersCollection = mongoose.connection.collection('users');
      const indexes = await usersCollection.indexes();
      if (indexes.some((idx) => idx.name === 'email_1')) {
        await usersCollection.dropIndex('email_1');
        console.log('Dropped legacy users.email_1 index');
      }
    } catch {
      // Collection may not exist yet; safe to ignore
    }
  } catch (error) {
    console.error('MongoDB connection error:', error);
    process.exit(1);
  }

  mongoose.connection.on('error', (err) => {
    console.error('MongoDB connection error:', err);
  });

  mongoose.connection.on('disconnected', () => {
    console.log('MongoDB disconnected');
  });
}
