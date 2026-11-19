import type { NextApiRequest, NextApiResponse } from "next";
import { connectDatabase } from "../../lib/database";
import { Submission } from "../../lib/models/Submission";
import { validateSubmission } from "../../lib/utils/validation";
import { requireAuth, getSession } from "../../lib/utils/auth";
import { SubmitRequest } from "../../types";
import { invalidateModelsCache } from "../../lib/cache";
import { transitionBilling } from "../../lib/state/billing";
import { createdApproved } from "../../lib/state/review";

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse,
) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  // Require authentication
  const isAuthenticated = await requireAuth(req, res);
  if (!isAuthenticated) {
    return;
  }

  try {
    await connectDatabase();

    // Get user email from session
    const session = await getSession(req, res);
    if (!session?.user?.email) {
      return res.status(401).json({ error: "User email not found in session" });
    }

    const userEmail = session.user.email;
    const submissionData: SubmitRequest = {
      ...req.body,
      userEmail: userEmail, // Use session email, not the one from request body
    };

    // Validate input
    const validation = validateSubmission(submissionData);
    if (!validation.valid) {
      return res.status(400).json({ errors: validation.errors });
    }

    // Sanitize and create submission
    const sanitizeString = (str: string): string => {
      return str
        .trim()
        .replace(/[<>]/g, "")
        .replace(/javascript:/gi, "")
        .replace(/on\w+=/gi, "");
    };

    // Sanitize links
    const sanitizeLinks = (
      links: Array<{ label: string; url: string }>,
    ): Array<{ label: string; url: string }> => {
      return links.map((link) => ({
        label: sanitizeString(link.label),
        url: link.url.trim(),
      }));
    };

    // Featured stays false until the Stripe webhook confirms payment.
    const billing = transitionBilling(
      { status: "none", featured: false },
      { type: "initializeUnpaid" },
    );
    const review = createdApproved(new Date());
    const submission = new Submission({
      userEmail: userEmail,
      name: sanitizeString(submissionData.name),
      description: sanitizeString(submissionData.description),
      links: sanitizeLinks(submissionData.links),
      creator: sanitizeString(submissionData.creator),
      parameters: sanitizeString(submissionData.parameters),
      ram: sanitizeString(submissionData.ram),
      diskSpace: sanitizeString(submissionData.diskSpace),
      featured: billing.featured,
      paymentStatus: billing.status,
      status: review.status,
      approvedAt: review.approvedAt,
    });

    await submission.save();

    // Invalidate models cache after creating a new submission
    await invalidateModelsCache();

    res.status(201).json({
      message: "Submission received successfully",
      submissionId: submission._id,
      requiresPayment: submissionData.featured,
    });
  } catch (error) {
    console.error("Error creating submission:", error);
    res.status(500).json({ error: "Failed to create submission" });
  }
}
