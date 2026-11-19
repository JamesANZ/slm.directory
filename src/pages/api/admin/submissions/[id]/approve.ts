import type { NextApiRequest, NextApiResponse } from "next";
import { connectDatabase } from "../../../../../lib/database";
import { Submission } from "../../../../../lib/models/Submission";
import { adminAuth } from "../../../../../lib/middleware/auth";
import mongoose from "mongoose";
import { invalidateModelsCache } from "../../../../../lib/cache";
import { applyReview } from "../../../../../lib/state/review";

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse,
) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  // Apply admin auth middleware
  adminAuth(req, res, async () => {
    try {
      await connectDatabase();

      const { id } = req.query;

      // Validate ObjectId format
      if (
        !id ||
        typeof id !== "string" ||
        !mongoose.Types.ObjectId.isValid(id)
      ) {
        return res.status(400).json({ error: "Invalid submission ID format" });
      }

      const submission = await Submission.findById(id);
      if (!submission) {
        return res.status(404).json({ error: "Submission not found" });
      }

      const review = applyReview(submission, {
        type: "approve",
        at: new Date(),
      });
      if (!review.ok) {
        return res.status(400).json({ error: review.error });
      }

      await submission.save();

      if (review.invalidateCache) {
        await invalidateModelsCache();
      }

      res.json({ message: "Submission approved", submission });
    } catch (error) {
      console.error("Error approving submission:", error);
      res.status(500).json({ error: "Failed to approve submission" });
    }
  });
}
