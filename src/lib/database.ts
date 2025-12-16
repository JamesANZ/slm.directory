import mongoose from "mongoose";

const DATABASE_NAME = "models";

export const connectDatabase = async (): Promise<void> => {
  // Default to localhost MongoDB if MONGODB_URI is not set
  let mongoUri =
    process.env.MONGODB_URI || `mongodb://localhost:27017/${DATABASE_NAME}`;

  // Ensure database name is in the connection string
  if (
    mongoUri &&
    !mongoUri.includes(`/${DATABASE_NAME}`) &&
    !mongoUri.includes(`/${DATABASE_NAME}?`)
  ) {
    // If URI doesn't have a database name, append it
    const separator = mongoUri.includes("?") ? "&" : "?";
    if (mongoUri.endsWith("/") || mongoUri.match(/\/[^\/\?]+$/)) {
      // Already has a path, replace or append database name
      mongoUri = mongoUri.replace(/\/[^\/\?]*(\?|$)/, `/${DATABASE_NAME}$1`);
    } else {
      mongoUri = `${mongoUri}/${DATABASE_NAME}`;
    }
  }

  // If already connected, return early
  if (mongoose.connection.readyState === 1) {
    return;
  }

  try {
    // Set connection options with explicit database name
    const options = {
      dbName: DATABASE_NAME,
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
    };

    await mongoose.connect(mongoUri, options);
  } catch (error) {
    throw error;
  }
};
