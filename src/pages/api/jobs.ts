import type { NextApiRequest, NextApiResponse } from "next";
import { connectDatabase } from "../../lib/database";
import { Job } from "../../lib/models/Job";
import { validateJob } from "../../lib/utils/job-validation";
import { requireAuth, getSession } from "../../lib/utils/auth";
import { PostJobRequest } from "../../types";
import { get, set, invalidateJobsCache, CACHE_KEYS } from "../../lib/cache";
import { isPubliclyFeatured, transitionBilling } from "../../lib/state/billing";
import { createdApproved } from "../../lib/state/review";

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse,
) {
  if (req.method === "POST") {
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
        return res
          .status(401)
          .json({ error: "User email not found in session" });
      }

      const userEmail = session.user.email;
      const jobData: PostJobRequest = {
        ...req.body,
        userEmail: userEmail, // Use session email, not the one from request body
      };

      // Validate input
      const validation = validateJob(jobData);
      if (!validation.valid) {
        return res.status(400).json({ errors: validation.errors });
      }

      // Sanitize and create job
      const sanitizeString = (str: string): string => {
        return str
          .trim()
          .replace(/[<>]/g, "")
          .replace(/javascript:/gi, "")
          .replace(/on\w+=/gi, "");
      };

      // Featured stays false until the Stripe webhook confirms payment.
      const billing = transitionBilling(
        { status: "none", featured: false },
        { type: "initializeUnpaid" },
      );
      const review = createdApproved(new Date());
      const job = new Job({
        userEmail: userEmail,
        jobTitle: sanitizeString(jobData.jobTitle),
        companyName: sanitizeString(jobData.companyName),
        location: sanitizeString(jobData.location),
        jobType: jobData.jobType,
        description: sanitizeString(jobData.description),
        requirements: jobData.requirements
          ? sanitizeString(jobData.requirements)
          : undefined,
        applicationLink: jobData.applicationLink.trim(),
        salaryRange: jobData.salaryRange
          ? sanitizeString(jobData.salaryRange)
          : undefined,
        experienceLevel: jobData.experienceLevel,
        category: jobData.category
          ? sanitizeString(jobData.category)
          : undefined,
        featured: billing.featured,
        paymentStatus: billing.status,
        status: review.status,
        approvedAt: review.approvedAt,
      });

      await job.save();

      // Invalidate jobs cache after creating a new job
      await invalidateJobsCache();

      res.status(201).json({
        message: "Job posting created successfully",
        jobId: job._id,
        requiresPayment: jobData.featured,
      });
    } catch (error) {
      console.error("Error creating job posting:", error);
      res.status(500).json({ error: "Failed to create job posting" });
    }
  } else if (req.method === "GET") {
    try {
      // Check cache first
      const cachedJobs = await get<any[]>(CACHE_KEYS.JOBS_APPROVED);
      if (cachedJobs) {
        return res.json(cachedJobs);
      }

      // Cache miss - fetch from MongoDB
      await connectDatabase();

      // Fetch approved jobs from MongoDB
      const jobs = await Job.find({ status: "approved" })
        .sort({ featured: -1, createdAt: -1 })
        .select(
          "jobTitle companyName location jobType description requirements applicationLink salaryRange experienceLevel category featured paymentStatus createdAt",
        )
        .lean(); // Use lean() for better performance

      // Transform to match frontend needs
      // Only show as featured if both featured flag is true AND payment status is active (or none for seed data)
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
        createdAt: job.createdAt,
      }));

      // Cache the result (15 minutes TTL by default)
      await set(CACHE_KEYS.JOBS_APPROVED, jobsList);

      res.json(jobsList);
    } catch (error) {
      console.error("Error fetching jobs:", error);
      res.status(500).json({ error: "Failed to fetch jobs" });
    }
  } else {
    return res.status(405).json({ error: "Method not allowed" });
  }
}
