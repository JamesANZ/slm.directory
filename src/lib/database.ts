import mongoose from "mongoose";

export const connectDatabase = async (): Promise<void> => {
  // Default to localhost MongoDB if MONGODB_URI is not set
  const mongoUri =
    process.env.MONGODB_URI || "mongodb://localhost:27017/slm-directory";

  if (!process.env.MONGODB_URI) {
    console.log(
      "MONGODB_URI not set, using default: mongodb://localhost:27017/slm-directory",
    );
  }

  // If already connected, return early
  if (mongoose.connection.readyState === 1) {
    return;
  }

  try {
    // Set connection options
    const options = {
      serverSelectionTimeoutMS: 5000, // Timeout after 5s instead of 30s
      socketTimeoutMS: 45000, // Close sockets after 45s of inactivity
    };

    await mongoose.connect(mongoUri, options);
    console.log(
      `Connected to MongoDB at ${mongoUri.replace(/\/\/.*@/, "//***@")}`,
    ); // Hide credentials in log

    // Handle connection events
    mongoose.connection.on("error", (err) => {
      console.error("MongoDB connection error:", err);
    });

    mongoose.connection.on("disconnected", () => {
      console.warn("MongoDB disconnected");
    });

    mongoose.connection.on("reconnected", () => {
      console.log("MongoDB reconnected");
    });
  } catch (error) {
    console.error("MongoDB connection error:", error);
    throw error; // Let the caller handle the error
  }
};
