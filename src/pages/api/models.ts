import type { NextApiRequest, NextApiResponse } from "next";
import { connectDatabase } from "../../lib/database";
import { Submission } from "../../lib/models/Submission";

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse,
) {
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    await connectDatabase();

    // Fetch approved submissions from MongoDB
    const submissions = await Submission.find({ status: "approved" })
      .sort({ featured: -1, name: 1 })
      .select(
        "name description link creator parameters ram diskSpace featured paymentStatus",
      )
      .lean(); // Use lean() for better performance

    // Transform to match IModel interface
    // Only show as featured if both featured flag is true AND payment status is active (or none for seed data)
    const models = submissions.map((sub: any) => ({
      _id: sub._id.toString(),
      name: sub.name,
      description: sub.description,
      link: sub.link,
      creator: sub.creator,
      parameters: sub.parameters,
      ram: sub.ram,
      diskSpace: sub.diskSpace,
      featured:
        sub.featured &&
        (sub.paymentStatus === "active" || sub.paymentStatus === "none"),
    }));

    res.json(models);
  } catch (error) {
    console.error("Error fetching models:", error);
    res.status(500).json({ error: "Failed to fetch models" });
  }
}
