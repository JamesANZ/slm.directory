import mongoose, { Schema, Document } from "mongoose";
import { IJob } from "../../types";
import { PAYMENT_STATUSES } from "../state/billing";
import { REVIEW_STATUSES } from "../state/review";

const COLLECTION_NAME = "jobs";

export interface IJobDocument extends Omit<IJob, "_id">, Document {
  _id: mongoose.Types.ObjectId;
}

const JobSchema = new Schema<IJobDocument>({
  userEmail: {
    type: String,
    required: true,
    trim: true,
    lowercase: true,
    match: [/^\S+@\S+\.\S+$/, "Please enter a valid email address"],
  },
  jobTitle: {
    type: String,
    required: true,
    trim: true,
    maxlength: 200,
  },
  companyName: {
    type: String,
    required: true,
    trim: true,
    maxlength: 200,
  },
  location: {
    type: String,
    required: true,
    trim: true,
    maxlength: 200,
  },
  jobType: {
    type: String,
    required: true,
    enum: ["Full-time", "Part-time", "Contract", "Internship", "Other"],
  },
  description: {
    type: String,
    required: true,
    trim: true,
    maxlength: 5000,
  },
  requirements: {
    type: String,
    trim: true,
    maxlength: 2000,
  },
  applicationLink: {
    type: String,
    required: true,
    trim: true,
  },
  salaryRange: {
    type: String,
    trim: true,
    maxlength: 100,
  },
  experienceLevel: {
    type: String,
    enum: ["Entry", "Mid", "Senior", "Executive"],
  },
  category: {
    type: String,
    trim: true,
    maxlength: 100,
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
    default: "approved",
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

export const Job =
  mongoose.models.Job ||
  mongoose.model<IJobDocument>("Job", JobSchema, COLLECTION_NAME);
