import fs from "fs";
import path from "path";
import dotenv from "dotenv";
import { connectDatabase } from "../src/lib/database";
import { Submission } from "../src/lib/models/Submission";
import { IModel } from "../src/types";

// Load environment variables
dotenv.config();

const SEED_EMAIL = "system@slm.directory";

async function seedDatabase() {
  try {
    console.log("Connecting to database...");
    await connectDatabase();

    // Read models.json
    const modelsPath = path.join(process.cwd(), "public", "models.json");
    const modelsData = fs.readFileSync(modelsPath, "utf-8");
    const models: IModel[] = JSON.parse(modelsData);

    console.log(`Found ${models.length} models to seed`);

    let created = 0;
    let skipped = 0;
    let updated = 0;

    for (const model of models) {
      // Check if model already exists by name
      const existing = await Submission.findOne({ name: model.name });

      if (existing) {
        // Update existing model to ensure it's approved and has correct data
        existing.description = model.description;
        existing.link = model.link;
        existing.creator = model.creator;
        existing.parameters = model.parameters;
        existing.ram = model.ram;
        existing.diskSpace = model.diskSpace;
        existing.featured = model.featured;
        existing.status = "approved";
        // Set payment status to active if featured, otherwise none
        existing.paymentStatus = model.featured ? "active" : "none";
        await existing.save();
        updated++;
        console.log(`Updated: ${model.name}`);
      } else {
        // Create new submission
        const submission = new Submission({
          userEmail: SEED_EMAIL,
          name: model.name,
          description: model.description,
          link: model.link,
          creator: model.creator,
          parameters: model.parameters,
          ram: model.ram,
          diskSpace: model.diskSpace,
          featured: model.featured,
          status: "approved",
          paymentStatus: model.featured ? "active" : "none",
          approvedAt: new Date(),
        });

        await submission.save();
        created++;
        console.log(`Created: ${model.name}`);
      }
    }

    console.log("\n=== Seeding Complete ===");
    console.log(`Created: ${created}`);
    console.log(`Updated: ${updated}`);
    console.log(`Skipped: ${skipped}`);
    console.log(`Total: ${models.length}`);

    process.exit(0);
  } catch (error) {
    console.error("Error seeding database:", error);
    process.exit(1);
  }
}

seedDatabase();
