import type { NextApiRequest, NextApiResponse } from "next";
import { connectDatabase } from "../../lib/database";
import { Submission } from "../../lib/models/Submission";
import { get, set, CACHE_KEYS } from "../../lib/cache";
import { isPubliclyFeatured } from "../../lib/state/billing";

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse,
) {
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    // Check cache first
    const cachedModels = await get<any[]>(CACHE_KEYS.MODELS_APPROVED);
    if (cachedModels) {
      return res.json(cachedModels);
    }

    // Cache miss - fetch from MongoDB
    await connectDatabase();

    // Fetch approved submissions from MongoDB
    const submissions = await Submission.find({ status: "approved" })
      .sort({ featured: -1, name: 1 })
      .select(
        "name description link links creator parameters ram diskSpace featured paymentStatus",
      )
      .lean(); // Use lean() for better performance

    // Transform to match IModel interface
    // Only show as featured if both featured flag is true AND payment status is active (or none for seed data)
    const models = submissions.map((sub: any) => {
      // Handle backward compatibility: convert old `link` to `links` array if needed
      let links: Array<{ label: string; url: string }> | undefined;
      if (sub.links && Array.isArray(sub.links) && sub.links.length > 0) {
        // New format: use links array
        links = sub.links;
      } else if (sub.link) {
        // Old format: convert single link to links array
        links = [{ label: "View Project", url: sub.link }];
      }

      return {
        _id: sub._id.toString(),
        name: sub.name,
        description: sub.description,
        links: links,
        creator: sub.creator,
        parameters: sub.parameters,
        ram: sub.ram,
        diskSpace: sub.diskSpace,
        featured: isPubliclyFeatured(sub.featured, sub.paymentStatus),
      };
    });

    // Cache the result (15 minutes TTL by default)
    await set(CACHE_KEYS.MODELS_APPROVED, models);

    res.json(models);
  } catch (error) {
    console.error("Error fetching models:", error);
    res.status(500).json({ error: "Failed to fetch models" });
  }
}
