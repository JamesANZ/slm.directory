import type { NextApiRequest, NextApiResponse } from "next";
import Stripe from "stripe";
import { connectDatabase } from "../../../lib/database";
import { Submission } from "../../../lib/models/Submission";
import mongoose from "mongoose";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || "", {
  apiVersion: "2023-10-16",
});

// Disable body parsing for webhook route
export const config = {
  api: {
    bodyParser: false,
  },
};

async function buffer(readable: any) {
  const chunks = [];
  for await (const chunk of readable) {
    chunks.push(typeof chunk === "string" ? Buffer.from(chunk) : chunk);
  }
  return Buffer.concat(chunks);
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse,
) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const sig = req.headers["stripe-signature"];
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!sig || !webhookSecret) {
    return res.status(400).send("Missing signature or webhook secret");
  }

  let event: Stripe.Event;

  try {
    const buf = await buffer(req);
    event = stripe.webhooks.constructEvent(buf, sig, webhookSecret);
  } catch (err: any) {
    console.error("Webhook signature verification failed:", err.message);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  try {
    await connectDatabase();

    // Handle different event types
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;
        const submissionId = session.metadata?.submissionId;

        if (!submissionId) {
          console.warn(
            "checkout.session.completed event missing submissionId in metadata",
          );
          break;
        }

        // Validate ObjectId format
        if (!mongoose.Types.ObjectId.isValid(submissionId)) {
          console.error(
            `Invalid submissionId format in webhook: ${submissionId}`,
          );
          break;
        }

        const submission = await Submission.findById(submissionId);
        if (!submission) {
          console.error(`Submission not found for ID: ${submissionId}`);
          break;
        }

        // Get subscription ID from session if available
        const subscriptionId = session.subscription as string;
        if (subscriptionId) {
          submission.stripeSubscriptionId = subscriptionId;
        }
        submission.paymentStatus = "active";
        submission.featured = true;
        await submission.save();
        console.log(
          `Updated submission ${submissionId} after checkout completion`,
        );
        break;
      }

      case "customer.subscription.created":
      case "customer.subscription.updated": {
        const subscription = event.data.object as Stripe.Subscription;
        // Find submission by subscription ID (set during checkout.session.completed)
        const submission = await Submission.findOne({
          stripeSubscriptionId: subscription.id,
        });

        if (submission) {
          submission.paymentStatus =
            subscription.status === "active" ? "active" : "past_due";
          submission.featured = subscription.status === "active";
          await submission.save();
          console.log(
            `Updated submission ${submission._id} for subscription ${subscription.id}`,
          );
        } else {
          console.warn(
            `No submission found for subscription ID: ${subscription.id}`,
          );
        }
        break;
      }

      case "customer.subscription.deleted": {
        const subscription = event.data.object as Stripe.Subscription;
        const submission = await Submission.findOne({
          stripeSubscriptionId: subscription.id,
        });

        if (submission) {
          submission.paymentStatus = "canceled";
          submission.featured = false;
          await submission.save();
          console.log(`Canceled subscription for submission ${submission._id}`);
        } else {
          console.warn(
            `No submission found for deleted subscription ID: ${subscription.id}`,
          );
        }
        break;
      }

      case "invoice.payment_failed": {
        const invoice = event.data.object as Stripe.Invoice;
        const subscriptionId = invoice.subscription as string;

        if (!subscriptionId) {
          console.warn("invoice.payment_failed event missing subscription ID");
          break;
        }

        const submission = await Submission.findOne({
          stripeSubscriptionId: subscriptionId,
        });
        if (submission) {
          submission.paymentStatus = "past_due";
          submission.featured = false;
          await submission.save();
          console.log(`Marked submission ${submission._id} as past_due`);
        } else {
          console.warn(
            `No submission found for subscription ID: ${subscriptionId}`,
          );
        }
        break;
      }

      case "invoice.payment_succeeded": {
        const invoice = event.data.object as Stripe.Invoice;
        const subscriptionId = invoice.subscription as string;

        if (!subscriptionId) {
          console.warn(
            "invoice.payment_succeeded event missing subscription ID",
          );
          break;
        }

        const submission = await Submission.findOne({
          stripeSubscriptionId: subscriptionId,
        });
        if (submission) {
          submission.paymentStatus = "active";
          submission.featured = true;
          await submission.save();
          console.log(`Marked submission ${submission._id} as active`);
        } else {
          console.warn(
            `No submission found for subscription ID: ${subscriptionId}`,
          );
        }
        break;
      }

      default:
        console.log(`Unhandled webhook event type: ${event.type}`);
        break;
    }

    res.json({ received: true });
  } catch (error) {
    console.error("Error processing webhook:", error);
    // Return 200 to Stripe to prevent retries for processing errors
    // Log the error for manual investigation
    res.status(200).json({
      received: true,
      error: "Webhook processing failed but acknowledged",
    });
  }
}
