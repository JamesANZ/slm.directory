import { Types } from "mongoose";
import type { PaymentStatus } from "../lib/state/billing";
import type { ReviewStatus } from "../lib/state/review";

export interface ISubmission {
  _id?: Types.ObjectId;
  userEmail: string;
  name: string;
  description: string;
  link?: string; // Deprecated: kept for backward compatibility
  links?: Array<{ label: string; url: string }>;
  creator: string;
  parameters: string;
  ram: string;
  diskSpace: string;
  featured: boolean;
  paymentStatus: PaymentStatus;
  stripeSubscriptionId?: string;
  status: ReviewStatus;
  createdAt: Date;
  approvedAt?: Date;
  rejectedAt?: Date;
}

export interface IUser {
  _id?: Types.ObjectId;
  email: string;
  name: string;
  createdAt: Date;
}

export interface IModel {
  _id?: string;
  name: string;
  description: string;
  link?: string; // Deprecated: kept for backward compatibility
  links?: Array<{ label: string; url: string }>;
  creator: string;
  parameters: string;
  ram: string;
  diskSpace: string;
  featured: boolean;
}

export interface SubmitRequest {
  userEmail: string;
  name: string;
  description: string;
  links: Array<{ label: string; url: string }>;
  creator: string;
  parameters: string;
  ram: string;
  diskSpace: string;
  featured: boolean;
}

export interface IJob {
  _id?: Types.ObjectId;
  userEmail: string;
  jobTitle: string;
  companyName: string;
  location: string;
  jobType: "Full-time" | "Part-time" | "Contract" | "Internship" | "Other";
  description: string;
  requirements?: string;
  applicationLink: string;
  salaryRange?: string;
  experienceLevel?: "Entry" | "Mid" | "Senior" | "Executive";
  category?: string;
  featured: boolean;
  paymentStatus: PaymentStatus;
  stripeSubscriptionId?: string;
  status: ReviewStatus;
  createdAt: Date;
  approvedAt?: Date;
  rejectedAt?: Date;
}

export interface PostJobRequest {
  userEmail: string;
  jobTitle: string;
  companyName: string;
  location: string;
  jobType: "Full-time" | "Part-time" | "Contract" | "Internship" | "Other";
  description: string;
  requirements?: string;
  applicationLink: string;
  salaryRange?: string;
  experienceLevel?: "Entry" | "Mid" | "Senior" | "Executive";
  category?: string;
  featured: boolean;
}

// Re-export Stripe types
export type {
  StripeCheckoutSessionRequest,
  StripeWebhookEvent,
} from "./stripe";
