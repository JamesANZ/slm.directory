import type { NextApiRequest, NextApiResponse } from "next";
import { connectDatabase } from "../../../lib/database";
import { Job } from "../../../lib/models/Job";
import { validateJob } from "../../../lib/utils/job-validation";
import { requireAuth, getSession } from "../../../lib/utils/auth";
import { PostJobRequest } from "../../../types";
import { invalidateJobsCache } from "../../../lib/cache";

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse,
) {
  const { id } = req.query;

  if (!id || typeof id !== "string") {
    return res.status(400).json({ error: "Invalid job ID" });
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

    if (req.method === "GET") {
      // Get a single job
      const job = (await Job.findById(id).lean()) as any;

      if (!job) {
        return res.status(404).json({ error: "Job not found" });
      }

      // Check ownership
      if (job.userEmail && job.userEmail.toLowerCase() !== userEmail) {
        return res.status(403).json({ error: "Access denied" });
      }

      res.json({
        _id: job._id.toString(),
        userEmail: job.userEmail,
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
        featured: job.featured,
        createdAt: job.createdAt,
      });
    } else if (req.method === "PUT" || req.method === "PATCH") {
      // Update a job
      const job = await Job.findById(id);

      if (!job) {
        return res.status(404).json({ error: "Job not found" });
      }

      // Check ownership
      if (job.userEmail.toLowerCase() !== userEmail) {
        return res.status(403).json({ error: "Access denied" });
      }

      const jobData: PostJobRequest = {
        ...req.body,
        userEmail: userEmail, // Use session email, not the one from request body
      };

      // Validate input
      const validation = validateJob(jobData);
      if (!validation.valid) {
        return res.status(400).json({ errors: validation.errors });
      }

      // Sanitize string input
      const sanitizeString = (str: string): string => {
        return str
          .trim()
          .replace(/[<>]/g, "")
          .replace(/javascript:/gi, "")
          .replace(/on\w+=/gi, "");
      };

      // Update job fields
      job.jobTitle = sanitizeString(jobData.jobTitle);
      job.companyName = sanitizeString(jobData.companyName);
      job.location = sanitizeString(jobData.location);
      job.jobType = jobData.jobType;
      job.description = sanitizeString(jobData.description);
      job.requirements = jobData.requirements
        ? sanitizeString(jobData.requirements)
        : undefined;
      job.applicationLink = jobData.applicationLink.trim();
      job.salaryRange = jobData.salaryRange
        ? sanitizeString(jobData.salaryRange)
        : undefined;
      job.experienceLevel = jobData.experienceLevel;
      job.category = jobData.category
        ? sanitizeString(jobData.category)
        : undefined;
      // Note: We don't update featured status here as it's tied to payment
      // If user wants to change featured status, they should create a new listing

      await job.save();

      // Invalidate jobs cache after updating a job
      await invalidateJobsCache();

      res.json({
        message: "Job updated successfully",
        jobId: job._id,
      });
    } else if (req.method === "DELETE") {
      // Delete a job
      const job = await Job.findById(id);

      if (!job) {
        return res.status(404).json({ error: "Job not found" });
      }

      // Check ownership
      if (job.userEmail.toLowerCase() !== userEmail) {
        return res.status(403).json({ error: "Access denied" });
      }

      await job.deleteOne();

      // Invalidate jobs cache after deleting a job
      await invalidateJobsCache();

      res.json({
        message: "Job deleted successfully",
        jobId: job._id,
      });
    } else {
      return res.status(405).json({ error: "Method not allowed" });
    }
  } catch (error) {
    console.error("Error in job API:", error);
    res.status(500).json({ error: "Internal server error" });
  }
}
