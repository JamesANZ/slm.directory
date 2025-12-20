import type { NextApiRequest, NextApiResponse } from "next";
import Stripe from "stripe";
import { connectDatabase } from "../../../lib/database";
import { Submission } from "../../../lib/models/Submission";
import { StripeCheckoutSessionRequest } from "../../../types";
import mongoose from "mongoose";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || "", {
  apiVersion: "2023-10-16",
});

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse,
) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    await connectDatabase();

    const { submissionId, userEmail }: StripeCheckoutSessionRequest = req.body;

    if (!submissionId) {
      return res.status(400).json({ error: "Submission ID is required" });
    }

    // Validate ObjectId format
    if (!mongoose.Types.ObjectId.isValid(submissionId)) {
      return res.status(400).json({ error: "Invalid submission ID format" });
    }

    // Validate email if provided
    if (userEmail && typeof userEmail === "string") {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(userEmail.trim())) {
        return res.status(400).json({ error: "Invalid email address" });
      }
    }

    // Verify submission exists and is valid for checkout
    const submission = await Submission.findById(submissionId);
    if (!submission) {
      return res.status(404).json({ error: "Submission not found" });
    }

    // Allow checkout for approved submissions that are featured but haven't paid yet
    // or for pending submissions
    if (submission.status !== "pending" && submission.status !== "approved") {
      return res
        .status(400)
        .json({ error: "Submission status is invalid for checkout" });
    }

    // Only allow checkout if submission is featured and doesn't have active payment
    if (!submission.featured) {
      return res
        .status(400)
        .json({ error: "Submission is not marked as featured" });
    }

    // Check if submission already has an active subscription
    if (submission.stripeSubscriptionId) {
      return res
        .status(400)
        .json({ error: "Submission already has an active subscription" });
    }

    // Create Stripe checkout session
    const origin = req.headers.origin || "http://localhost:3000";
    const session = await stripe.checkout.sessions.create({
      payment_method_types: ["card"],
      mode: "subscription",
      line_items: [
        {
          price_data: {
            currency: "usd",
            product_data: {
              name: `Featured Listing: ${submission.name}`,
              description: "Monthly featured listing on SLM Directory",
            },
            recurring: {
              interval: "month",
            },
            unit_amount: 10000, // $100.00 in cents
          },
          quantity: 1,
        },
      ],
      customer_email: userEmail,
      success_url: `${origin}/submit?success=true&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/submit?canceled=true`,
      metadata: {
        submissionId: submissionId.toString(),
      },
    });

    res.json({ sessionId: session.id, url: session.url });
  } catch (error) {
    console.error("Error creating checkout session:", error);
    res.status(500).json({ error: "Failed to create checkout session" });
  }
}
