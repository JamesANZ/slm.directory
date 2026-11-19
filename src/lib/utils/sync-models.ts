import fs from "fs/promises";
import path from "path";
import { Submission } from "../models/Submission";
import { IModel } from "../../types";
import { isCatalogSyncedFeatured } from "../state/billing";

export const syncModelsToJson = async (): Promise<void> => {
  try {
    // Get all approved submissions
    const submissions = await Submission.find({ status: "approved" }).sort({
      featured: -1,
      name: 1,
    });

    // Transform to IModel format
    const models: IModel[] = submissions.map((sub) => ({
      name: sub.name,
      description: sub.description,
      link: sub.link,
      creator: sub.creator,
      parameters: sub.parameters,
      ram: sub.ram,
      diskSpace: sub.diskSpace,
      featured: isCatalogSyncedFeatured(sub.featured, sub.paymentStatus),
    }));

    // Write to models.json in the public directory
    const jsonPath = path.join(process.cwd(), "public", "models.json");

    // Ensure directory exists
    const dir = path.dirname(jsonPath);
    try {
      await fs.mkdir(dir, { recursive: true });
    } catch (mkdirError: any) {
      // Ignore if directory already exists
      if (mkdirError.code !== "EEXIST") {
        throw mkdirError;
      }
    }

    // Write file with error handling
    try {
      await fs.writeFile(jsonPath, JSON.stringify(models, null, 2), "utf-8");
    } catch (writeError) {
      console.error("Error writing models.json file:", writeError);
      throw new Error(`Failed to write models.json: ${writeError}`);
    }
  } catch (error) {
    console.error("Error syncing models to JSON:", error);
    throw error;
  }
};
