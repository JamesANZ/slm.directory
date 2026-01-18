import type { NextApiRequest, NextApiResponse } from "next";
import { connectDatabase } from "../../lib/database";
import { Submission } from "../../lib/models/Submission";
import { validateSubmission } from "../../lib/utils/validation";
import { requireAuth, getSession } from "../../lib/utils/auth";
import { SubmitRequest } from "../../types";
import { invalidateModelsCache } from "../../lib/cache";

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

    // Create submission with featured=false initially
    // Featured will only be set to true after successful payment via webhook
    const submission = new Submission({
      userEmail: userEmail,
      name: sanitizeString(submissionData.name),
      description: sanitizeString(submissionData.description),
      links: sanitizeLinks(submissionData.links),
      creator: sanitizeString(submissionData.creator),
      parameters: sanitizeString(submissionData.parameters),
      ram: sanitizeString(submissionData.ram),
      diskSpace: sanitizeString(submissionData.diskSpace),
      featured: false, // Always start as false, set to true only after payment confirmation
      paymentStatus: "none",
      status: "approved", // Auto-approve submissions so they're displayed immediately
      approvedAt: new Date(),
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
