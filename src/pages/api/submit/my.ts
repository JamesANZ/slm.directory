import type { NextApiRequest, NextApiResponse } from "next";
import { connectDatabase } from "../../../lib/database";
import { Submission } from "../../../lib/models/Submission";
import { requireAuth, getSession } from "../../../lib/utils/auth";
import { isPubliclyFeatured } from "../../../lib/state/billing";

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse,
) {
  if (req.method !== "GET") {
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

    const userEmail = session.user.email.toLowerCase();

    // Fetch user's submissions
    const submissions = await Submission.find({ userEmail: userEmail })
      .sort({ createdAt: -1 })
      .select(
        "name description link creator parameters ram diskSpace featured paymentStatus status createdAt",
      )
      .lean();

    // Transform to match frontend needs
    const submissionsList = submissions.map((submission: any) => ({
      _id: submission._id.toString(),
      name: submission.name,
      description: submission.description,
      link: submission.link,
      creator: submission.creator,
      parameters: submission.parameters,
      ram: submission.ram,
      diskSpace: submission.diskSpace,
      featured: isPubliclyFeatured(
        submission.featured,
        submission.paymentStatus,
      ),
      status: submission.status,
      createdAt: submission.createdAt,
    }));

    res.json(submissionsList);
  } catch (error) {
    console.error("Error fetching user submissions:", error);
    res.status(500).json({ error: "Failed to fetch submissions" });
  }
}
