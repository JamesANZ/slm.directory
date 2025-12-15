import type { NextApiRequest, NextApiResponse } from "next";
import { connectDatabase } from "../../../lib/database";
import { Submission } from "../../../lib/models/Submission";
import { adminAuth } from "../../../lib/middleware/auth";

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse,
) {
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  // Apply admin auth middleware
  adminAuth(req, res, async () => {
    try {
      await connectDatabase();

      const { status } = req.query;

      // Validate status if provided
      if (
        status &&
        !["pending", "approved", "rejected"].includes(status as string)
      ) {
        return res.status(400).json({
          error: "Invalid status. Must be pending, approved, or rejected",
        });
      }

      const query = status ? { status } : {};

      const submissions = await Submission.find(query).sort({ createdAt: -1 });

      res.json(submissions);
    } catch (error) {
      console.error("Error fetching submissions:", error);
      res.status(500).json({ error: "Failed to fetch submissions" });
    }
  });
}
