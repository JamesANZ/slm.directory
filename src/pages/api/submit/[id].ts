import type { NextApiRequest, NextApiResponse } from "next";
import { connectDatabase } from "../../../lib/database";
import { Submission } from "../../../lib/models/Submission";
import { validateSubmission } from "../../../lib/utils/validation";
import { requireAuth, getSession } from "../../../lib/utils/auth";
import { SubmitRequest } from "../../../types";
import { invalidateModelsCache } from "../../../lib/cache";

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse,
) {
  const { id } = req.query;

  if (!id || typeof id !== "string") {
    return res.status(400).json({ error: "Invalid submission ID" });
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
      // Get a single submission
      const submission = (await Submission.findById(id).lean()) as any;

      if (!submission) {
        return res.status(404).json({ error: "Submission not found" });
      }

      // Check ownership
      if (
        submission.userEmail &&
        submission.userEmail.toLowerCase() !== userEmail
      ) {
        return res.status(403).json({ error: "Access denied" });
      }

      // Handle backward compatibility: convert old `link` to `links` array if needed
      let links: Array<{ label: string; url: string }>;
      if (
        submission.links &&
        Array.isArray(submission.links) &&
        submission.links.length > 0
      ) {
        links = submission.links;
      } else if (submission.link) {
        // Old format: convert single link to links array
        links = [{ label: "View Project", url: submission.link }];
      } else {
        links = [{ label: "", url: "" }];
      }

      res.json({
        _id: submission._id.toString(),
        userEmail: submission.userEmail,
        name: submission.name,
        description: submission.description,
        links: links,
        creator: submission.creator,
        parameters: submission.parameters,
        ram: submission.ram,
        diskSpace: submission.diskSpace,
        featured: submission.featured,
        createdAt: submission.createdAt,
      });
    } else if (req.method === "PUT" || req.method === "PATCH") {
      // Update a submission
      const submission = await Submission.findById(id);

      if (!submission) {
        return res.status(404).json({ error: "Submission not found" });
      }

      // Check ownership
      if (submission.userEmail.toLowerCase() !== userEmail) {
        return res.status(403).json({ error: "Access denied" });
      }

      const submissionData: SubmitRequest = {
        ...req.body,
        userEmail: userEmail, // Use session email, not the one from request body
      };

      // Validate input
      const validation = validateSubmission(submissionData);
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

      // Sanitize links
      const sanitizeLinks = (
        links: Array<{ label: string; url: string }>,
      ): Array<{ label: string; url: string }> => {
        return links.map((link) => ({
          label: sanitizeString(link.label),
          url: link.url.trim(),
        }));
      };

      // Update submission fields
      submission.name = sanitizeString(submissionData.name);
      submission.description = sanitizeString(submissionData.description);
      submission.links = sanitizeLinks(submissionData.links);
      submission.creator = sanitizeString(submissionData.creator);
      submission.parameters = sanitizeString(submissionData.parameters);
      submission.ram = sanitizeString(submissionData.ram);
      submission.diskSpace = sanitizeString(submissionData.diskSpace);
      // Note: We don't update featured status here as it's tied to payment
      // If user wants to change featured status, they should create a new listing

      await submission.save();

      // Invalidate models cache after updating a submission
      await invalidateModelsCache();

      res.json({
        message: "Submission updated successfully",
        submissionId: submission._id,
      });
    } else if (req.method === "DELETE") {
      // Delete a submission
      const submission = await Submission.findById(id);

      if (!submission) {
        return res.status(404).json({ error: "Submission not found" });
      }

      // Check ownership
      if (submission.userEmail.toLowerCase() !== userEmail) {
        return res.status(403).json({ error: "Access denied" });
      }

      await submission.deleteOne();

      // Invalidate models cache after deleting a submission
      await invalidateModelsCache();

      res.json({
        message: "Submission deleted successfully",
        submissionId: submission._id,
      });
    } else {
      return res.status(405).json({ error: "Method not allowed" });
    }
  } catch (error) {
    console.error("Error in submission API:", error);
    res.status(500).json({ error: "Internal server error" });
  }
}
