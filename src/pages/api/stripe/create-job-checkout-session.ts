import type { NextApiRequest, NextApiResponse } from "next";
import Stripe from "stripe";
import { connectDatabase } from "../../../lib/database";
import { Job } from "../../../lib/models/Job";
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

    const { jobId, userEmail } = req.body;

    if (!jobId) {
      return res.status(400).json({ error: "Job ID is required" });
    }

    // Validate ObjectId format
    if (!mongoose.Types.ObjectId.isValid(jobId)) {
      return res.status(400).json({ error: "Invalid job ID format" });
    }

    // Validate email if provided
    if (userEmail && typeof userEmail === "string") {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(userEmail.trim())) {
        return res.status(400).json({ error: "Invalid email address" });
      }
    }

    // Verify job exists and is approved
    const job = await Job.findById(jobId);
    if (!job) {
      return res.status(404).json({ error: "Job not found" });
    }

    if (job.status !== "approved") {
      return res.status(400).json({ error: "Job is not approved" });
    }

    // Check if job already has an active subscription
    if (job.stripeSubscriptionId) {
      return res
        .status(400)
        .json({ error: "Job already has an active subscription" });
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
              name: `Featured Job: ${job.jobTitle} at ${job.companyName}`,
              description: "Monthly featured job listing on SLM Directory",
            },
            recurring: {
              interval: "month",
            },
            unit_amount: 5000, // $50.00 in cents
          },
          quantity: 1,
        },
      ],
      customer_email: userEmail,
      success_url: `${origin}/post-job?success=true&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/post-job?canceled=true`,
      metadata: {
        jobId: jobId.toString(),
      },
    });

    res.json({ sessionId: session.id, url: session.url });
  } catch (error) {
    console.error("Error creating checkout session:", error);
    res.status(500).json({ error: "Failed to create checkout session" });
  }
}
