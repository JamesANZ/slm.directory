import mongoose, { Schema, Document } from "mongoose";
import { IUser } from "../../types";

export interface IUserDocument extends Omit<IUser, "_id">, Document {
  _id: mongoose.Types.ObjectId;
}

const UserSchema = new Schema<IUserDocument>({
  email: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    lowercase: true,
    match: [/^\S+@\S+\.\S+$/, "Please enter a valid email address"],
  },
  name: {
    type: String,
    required: true,
    trim: true,
    maxlength: 200,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

export const User =
  mongoose.models.User || mongoose.model<IUserDocument>("User", UserSchema);
