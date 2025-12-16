import type { NextApiRequest, NextApiResponse } from "next";
import { connectDatabase } from "../../lib/database";
import { Submission } from "../../lib/models/Submission";
import { validateSubmission } from "../../lib/utils/validation";
import { requireAuth, getSession } from "../../lib/utils/auth";
import { SubmitRequest } from "../../types";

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

    const submissionData: SubmitRequest = req.body;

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

    const userEmail = session.user.email;

    const submission = new Submission({
      userEmail: userEmail,
      name: sanitizeString(submissionData.name),
      description: sanitizeString(submissionData.description),
      link: submissionData.link.trim(),
      creator: sanitizeString(submissionData.creator),
      parameters: sanitizeString(submissionData.parameters),
      ram: sanitizeString(submissionData.ram),
      diskSpace: sanitizeString(submissionData.diskSpace),
      featured: submissionData.featured,
      paymentStatus: "none",
      status: "pending",
    });

    await submission.save();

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
