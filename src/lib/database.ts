import mongoose from "mongoose";

const DATABASE_NAME = "models";

export const connectDatabase = async (
  dbName = DATABASE_NAME,
): Promise<void> => {
  // Default to localhost MongoDB if MONGODB_URI is not set
  let mongoUri =
    process.env.MONGODB_URI || `mongodb://localhost:27017/${dbName}`;

  // If already connected, return early
  if (mongoose.connection.readyState === 1) {
    return;
  }

  try {
    const options = {
      dbName,
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
    };

    await mongoose.connect(mongoUri, options);
  } catch (error) {
    throw error;
  }
};
