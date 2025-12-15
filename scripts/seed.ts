import { connectDatabase } from "../src/lib/database";
import { Submission } from "../src/lib/models/Submission";
import fs from "fs";
import path from "path";
import { IModel } from "../src/types";

async function seedDatabase() {
  try {
    console.log("Connecting to database...");
    await connectDatabase();

    // Read models.json file
    const modelsPath = path.join(process.cwd(), "public", "models.json");
    const modelsData = fs.readFileSync(modelsPath, "utf-8");
    const models: IModel[] = JSON.parse(modelsData);

    console.log(`Found ${models.length} models to seed`);

    // Clear existing approved submissions (optional - comment out if you want to keep existing data)
    const deletedCount = await Submission.deleteMany({ status: "approved" });
    console.log(
      `Cleared ${deletedCount.deletedCount} existing approved submissions`,
    );

    // Insert models as approved submissions
    const submissions = models.map((model) => ({
      userEmail: "system@slm.directory", // System email for seeded data
      name: model.name,
      description: model.description,
      link: model.link,
      creator: model.creator,
      parameters: model.parameters,
      ram: model.ram,
      diskSpace: model.diskSpace,
      featured: model.featured,
      paymentStatus: model.featured ? "active" : "none",
      status: "approved" as const,
      createdAt: new Date(),
      approvedAt: new Date(),
    }));

    const result = await Submission.insertMany(submissions);
    console.log(
      `Successfully seeded ${result.length} models into the database`,
    );

    // Summary
    const featuredCount = models.filter((m) => m.featured).length;
    console.log(`\nSummary:`);
    console.log(`- Total models: ${result.length}`);
    console.log(`- Featured models: ${featuredCount}`);
    console.log(`- Regular models: ${result.length - featuredCount}`);

    process.exit(0);
  } catch (error) {
    console.error("Error seeding database:", error);
    process.exit(1);
  }
}

seedDatabase();
