import mongoose, { Schema, Document } from "mongoose";
import { ISubmission } from "../../types";
import { PAYMENT_STATUSES } from "../state/billing";
import { REVIEW_STATUSES } from "../state/review";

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
    required: false, // Optional for backward compatibility
    trim: true,
    match: [/^https?:\/\/.+/, "Please enter a valid URL"],
  },
  links: {
    type: [
      {
        label: {
          type: String,
          required: true,
          trim: true,
          maxlength: 50,
        },
        url: {
          type: String,
          required: true,
          trim: true,
          match: [/^https?:\/\/.+/, "Please enter a valid URL"],
        },
      },
    ],
    required: false,
    validate: {
      validator: function (links: Array<{ label: string; url: string }>) {
        if (!links || links.length === 0) return true; // Empty is OK (backward compat)
        return links.length >= 1 && links.length <= 5;
      },
      message: "Must have between 1 and 5 links",
    },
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
    enum: [...PAYMENT_STATUSES],
    default: "none",
  },
  stripeSubscriptionId: {
    type: String,
    trim: true,
  },
  status: {
    type: String,
    enum: [...REVIEW_STATUSES],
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
