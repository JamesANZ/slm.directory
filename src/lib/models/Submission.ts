import mongoose, { Schema, Document } from "mongoose";
import { ISubmission } from "../../types";

const COLLECTION_NAME = "models";

export interface ISubmissionDocument
  extends Omit<ISubmission, "_id">, Document {
  _id: mongoose.Types.ObjectId;
}

const SubmissionSchema = new Schema<ISubmissionDocument>({
  userEmail: {
    type: String,
    required: true,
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
  description: {
    type: String,
    required: true,
    trim: true,
    maxlength: 2000,
  },
  link: {
    type: String,
    required: true,
    trim: true,
    match: [/^https?:\/\/.+/, "Please enter a valid URL"],
  },
  creator: {
    type: String,
    required: true,
    trim: true,
    maxlength: 200,
  },
  parameters: {
    type: String,
    required: true,
    trim: true,
    maxlength: 50,
  },
  ram: {
    type: String,
    required: true,
    trim: true,
    maxlength: 200,
  },
  diskSpace: {
    type: String,
    required: true,
    trim: true,
    maxlength: 200,
  },
  featured: {
    type: Boolean,
    default: false,
  },
  paymentStatus: {
    type: String,
    enum: ["none", "active", "past_due", "canceled"],
    default: "none",
  },
  stripeSubscriptionId: {
    type: String,
    trim: true,
  },
  status: {
    type: String,
    enum: ["pending", "approved", "rejected"],
    default: "pending",
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
  approvedAt: {
    type: Date,
  },
  rejectedAt: {
    type: Date,
  },
});

export const Submission =
  mongoose.models.Submission ||
  mongoose.model<ISubmissionDocument>(
    "Submission",
    SubmissionSchema,
    COLLECTION_NAME,
  );
