import type { NextApiRequest, NextApiResponse } from "next";
import Stripe from "stripe";
import { connectDatabase } from "@/src/lib/database";
import { Submission } from "@/src/lib/models/Submission";
import { Job } from "@/src/lib/models/Job";
import mongoose from "mongoose";
import { invalidateModelsCache, invalidateJobsCache } from "@/src/lib/cache";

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
        const jobId = session.metadata?.jobId;

        // Handle job checkout
        if (jobId) {
          if (!mongoose.Types.ObjectId.isValid(jobId)) {
            console.error(`Invalid jobId format in webhook: ${jobId}`);
            break;
          }

          const job = await Job.findById(jobId);
          if (!job) {
            console.error(`Job not found for ID: ${jobId}`);
            break;
          }

          const subscriptionId = session.subscription as string;
          if (subscriptionId) {
            job.stripeSubscriptionId = subscriptionId;
          }
          job.paymentStatus = "active";
          job.featured = true;
          await job.save();
          await invalidateJobsCache();
          console.log(`Updated job ${jobId} after checkout completion`);
          break;
        }

        // Handle submission checkout
        if (submissionId) {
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

          const subscriptionId = session.subscription as string;
          if (subscriptionId) {
            submission.stripeSubscriptionId = subscriptionId;
          }
          submission.paymentStatus = "active";
          submission.featured = true;
          await submission.save();
          await invalidateModelsCache();
          console.log(
            `Updated submission ${submissionId} after checkout completion`,
          );
          break;
        }

        console.warn(
          "checkout.session.completed event missing submissionId or jobId in metadata",
        );
        break;
      }

      case "customer.subscription.created":
      case "customer.subscription.updated": {
        const subscription = event.data.object as Stripe.Subscription;
        // Only active subscriptions should have featured = true
        const isActive = subscription.status === "active";

        // Find job by subscription ID first
        const job = await Job.findOne({
          stripeSubscriptionId: subscription.id,
        });

        if (job) {
          job.paymentStatus = isActive ? "active" : "past_due";
          job.featured = isActive; // Explicitly set to false for non-active statuses
          await job.save();
          await invalidateJobsCache();
          console.log(
            `Updated job ${job._id} for subscription ${subscription.id} - status: ${subscription.status}, featured: ${job.featured}`,
          );
        } else {
          // Find submission by subscription ID
          const submission = await Submission.findOne({
            stripeSubscriptionId: subscription.id,
          });

          if (submission) {
            submission.paymentStatus = isActive ? "active" : "past_due";
            submission.featured = isActive; // Explicitly set to false for non-active statuses
            await submission.save();
            await invalidateModelsCache();
            console.log(
              `Updated submission ${submission._id} for subscription ${subscription.id} - status: ${subscription.status}, featured: ${submission.featured}`,
            );
          } else {
            console.warn(
              `No job or submission found for subscription ID: ${subscription.id}`,
            );
          }
        }
        break;
      }

      case "customer.subscription.deleted": {
        const subscription = event.data.object as Stripe.Subscription;
        const job = await Job.findOne({
          stripeSubscriptionId: subscription.id,
        });

        if (job) {
          job.paymentStatus = "canceled";
          job.featured = false;
          await job.save();
          await invalidateJobsCache();
          console.log(`Canceled subscription for job ${job._id}`);
        } else {
          const submission = await Submission.findOne({
            stripeSubscriptionId: subscription.id,
          });

          if (submission) {
            submission.paymentStatus = "canceled";
            submission.featured = false;
            await submission.save();
            await invalidateModelsCache();
            console.log(
              `Canceled subscription for submission ${submission._id}`,
            );
          } else {
            console.warn(
              `No job or submission found for deleted subscription ID: ${subscription.id}`,
            );
          }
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

        const job = await Job.findOne({
          stripeSubscriptionId: subscriptionId,
        });
        if (job) {
          job.paymentStatus = "past_due";
          job.featured = false;
          await job.save();
          await invalidateJobsCache();
          console.log(`Marked job ${job._id} as past_due`);
        } else {
          const submission = await Submission.findOne({
            stripeSubscriptionId: subscriptionId,
          });
          if (submission) {
            submission.paymentStatus = "past_due";
            submission.featured = false;
            await submission.save();
            await invalidateModelsCache();
            console.log(`Marked submission ${submission._id} as past_due`);
          } else {
            console.warn(
              `No job or submission found for subscription ID: ${subscriptionId}`,
            );
          }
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

        const job = await Job.findOne({
          stripeSubscriptionId: subscriptionId,
        });
        if (job) {
          job.paymentStatus = "active";
          job.featured = true;
          await job.save();
          await invalidateJobsCache();
          console.log(`Marked job ${job._id} as active`);
        } else {
          const submission = await Submission.findOne({
            stripeSubscriptionId: subscriptionId,
          });
          if (submission) {
            submission.paymentStatus = "active";
            submission.featured = true;
            await submission.save();
            await invalidateModelsCache();
            console.log(`Marked submission ${submission._id} as active`);
          } else {
            console.warn(
              `No job or submission found for subscription ID: ${subscriptionId}`,
            );
          }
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
