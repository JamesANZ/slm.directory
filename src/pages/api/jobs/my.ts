import type { NextApiRequest, NextApiResponse } from "next";
import { connectDatabase } from "../../../lib/database";
import { Job } from "../../../lib/models/Job";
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

    // Fetch user's jobs
    const jobs = await Job.find({ userEmail: userEmail })
      .sort({ createdAt: -1 })
      .select(
        "jobTitle companyName location jobType description requirements applicationLink salaryRange experienceLevel category featured paymentStatus status createdAt",
      )
      .lean();

    // Transform to match frontend needs
    const jobsList = jobs.map((job: any) => ({
      _id: job._id.toString(),
      jobTitle: job.jobTitle,
      companyName: job.companyName,
      location: job.location,
      jobType: job.jobType,
      description: job.description,
      requirements: job.requirements,
      applicationLink: job.applicationLink,
      salaryRange: job.salaryRange,
      experienceLevel: job.experienceLevel,
      category: job.category,
      featured: isPubliclyFeatured(job.featured, job.paymentStatus),
      status: job.status,
      createdAt: job.createdAt,
    }));

    res.json(jobsList);
  } catch (error) {
    console.error("Error fetching user jobs:", error);
    res.status(500).json({ error: "Failed to fetch jobs" });
  }
}
