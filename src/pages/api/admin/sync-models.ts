import type { NextApiRequest, NextApiResponse } from "next";
import { adminAuth } from "../../../lib/middleware/auth";
import { syncModelsToJson } from "../../../lib/utils/sync-models";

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
      await syncModelsToJson();
      res.json({ message: "Models synced to models.json successfully" });
    } catch (error) {
      console.error("Error syncing models:", error);
      res.status(500).json({ error: "Failed to sync models" });
    }
  });
}
