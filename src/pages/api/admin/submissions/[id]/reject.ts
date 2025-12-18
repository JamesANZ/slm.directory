import type { NextApiRequest, NextApiResponse } from "next";
import { connectDatabase } from "../../../../../lib/database";
import { Submission } from "../../../../../lib/models/Submission";
import { adminAuth } from "../../../../../lib/middleware/auth";
import mongoose from "mongoose";
import { invalidateModelsCache } from "../../../../../lib/cache";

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

      if (submission.status === "rejected") {
        return res
          .status(400)
          .json({ error: "Submission is already rejected" });
      }

      // Check if submission was previously approved (needs cache invalidation)
      const wasApproved = submission.status === "approved";

      submission.status = "rejected";
      submission.rejectedAt = new Date();
      await submission.save();

      // Invalidate models cache if submission was previously approved
      if (wasApproved) {
        await invalidateModelsCache();
      }

      res.json({ message: "Submission rejected", submission });
    } catch (error) {
      console.error("Error rejecting submission:", error);
      res.status(500).json({ error: "Failed to reject submission" });
    }
  });
}
