import mongoose from 'mongoose';

export async function connectDB(): Promise<void> {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error('MONGODB_URI is not defined in environment');
  }

  mongoose.connection.on('error', (err) => {
    console.error('MongoDB connection error:', err);
  });

  mongoose.connection.on('disconnected', () => {
    console.warn('MongoDB disconnected — driver will attempt automatic reconnect');
  });

  mongoose.connection.on('reconnected', () => {
    console.log('MongoDB reconnected');
  });

  const maxAttempts = 5;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      await mongoose.connect(uri, {
        serverSelectionTimeoutMS: 10000,
        socketTimeoutMS: 45000,
        maxPoolSize: 10,
      });
      console.log('MongoDB connected successfully');

      try {
        const usersCollection = mongoose.connection.collection('users');
        const indexes = await usersCollection.indexes();
        if (indexes.some((idx) => idx.name === 'email_1')) {
          await usersCollection.dropIndex('email_1');
          console.log('Dropped legacy users.email_1 index');
        }
        // Backfill usernameLower for any legacy users and ensure unique index
        const legacyUsers = await usersCollection
          .find({ $or: [{ usernameLower: { $exists: false } }, { usernameLower: null }] })
          .toArray();
        for (const doc of legacyUsers) {
          if (typeof doc.username === 'string' && doc.username.trim()) {
            await usersCollection.updateOne(
              { _id: doc._id },
              { $set: { usernameLower: doc.username.trim().toLowerCase() } }
            );
          }
        }
        await usersCollection.createIndex({ usernameLower: 1 }, { unique: true });
      } catch (idxErr) {
        console.warn('User index migration note:', idxErr);
      }
      return;
    } catch (error) {
      console.error(`MongoDB connection attempt ${attempt}/${maxAttempts} failed:`, error);
      if (attempt === maxAttempts) {
        process.exit(1);
      }
      await new Promise((resolve) => setTimeout(resolve, attempt * 2000));
    }
  }
}
