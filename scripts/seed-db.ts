import fs from "fs";
import path from "path";
import dotenv from "dotenv";
import { connectDatabase } from "../src/lib/database";
import { Submission } from "../src/lib/models/Submission";
import { IModel } from "../src/types";
import { transitionBilling } from "../src/lib/state/billing";
import { applyReview, createdApproved } from "../src/lib/state/review";

// Load environment variables
dotenv.config();

const SEED_EMAIL = "system@slm.directory";

async function seedDatabase() {
  try {
    await connectDatabase();

    // Read models.json
    const modelsPath = path.join(process.cwd(), "public", "models.json");
    const modelsData = fs.readFileSync(modelsPath, "utf-8");
    const models: IModel[] = JSON.parse(modelsData);

    let created = 0;
    let updated = 0;

    for (const model of models) {
      // Check if model already exists by name
      const existing = await Submission.findOne({ name: model.name });

      const billing = transitionBilling(
        { status: "none", featured: false },
        { type: "seed", featured: model.featured },
      );

      if (existing) {
        // Update existing model to ensure it's approved and has correct data.
        // markApproved does not invent an approvedAt when one was never stored.
        existing.description = model.description;
        existing.link = model.link;
        existing.creator = model.creator;
        existing.parameters = model.parameters;
        existing.ram = model.ram;
        existing.diskSpace = model.diskSpace;
        existing.featured = billing.featured;
        existing.paymentStatus = billing.status;
        applyReview(existing, { type: "markApproved" });
        await existing.save();
        updated++;
      } else {
        const review = createdApproved(new Date());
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
          featured: billing.featured,
          paymentStatus: billing.status,
          status: review.status,
          approvedAt: review.approvedAt,
        });

        await submission.save();
        created++;
      }
    }

    process.exit(0);
  } catch (error) {
    console.error("Error seeding database:", error);
    process.exit(1);
  }
}

seedDatabase();
