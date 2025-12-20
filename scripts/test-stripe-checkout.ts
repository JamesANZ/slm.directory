/**
 * Test script to verify Stripe checkout session creation
 * This tests the Stripe API integration directly
 */
import Stripe from "stripe";
import dotenv from "dotenv";
import { resolve } from "path";

// Load environment variables from .env.local
dotenv.config({ path: resolve(process.cwd(), ".env.local") });

const stripeSecretKey = process.env.STRIPE_SECRET_KEY;

async function testCheckoutSession() {
  console.log("Testing Stripe Checkout Session Creation...\n");

  if (!stripeSecretKey) {
    console.error("❌ STRIPE_SECRET_KEY is not set");
    process.exit(1);
  }

  const stripe = new Stripe(stripeSecretKey, {
    apiVersion: "2023-10-16",
  });

  try {
    // Test creating a checkout session with a test product
    console.log("Creating a test checkout session...");

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ["card"],
      mode: "subscription",
      line_items: [
        {
          price_data: {
            currency: "usd",
            product_data: {
              name: "Test Featured Listing",
              description: "Monthly featured listing on SLM Directory",
            },
            recurring: {
              interval: "month",
            },
            unit_amount: 10000, // $100.00 in cents
          },
          quantity: 1,
        },
      ],
      success_url:
        "http://localhost:3000/submit?success=true&session_id={CHECKOUT_SESSION_ID}",
      cancel_url: "http://localhost:3000/submit?canceled=true",
      metadata: {
        testSubmissionId: "test_123",
      },
    });

    console.log("✅ Checkout session created successfully!");
    console.log(`   Session ID: ${session.id}`);
    console.log(`   URL: ${session.url}`);
    console.log(`   Mode: ${session.mode}`);
    console.log(`   Status: ${session.status}\n`);

    // Verify we can retrieve the session
    console.log("Retrieving the created session...");
    const retrievedSession = await stripe.checkout.sessions.retrieve(
      session.id,
    );
    console.log("✅ Session retrieved successfully!");
    console.log(`   Retrieved Session ID: ${retrievedSession.id}`);
    console.log(`   Status: ${retrievedSession.status}\n`);

    console.log("Summary:");
    console.log("  ✅ Stripe API connection: Working");
    console.log("  ✅ Checkout session creation: Working");
    console.log("  ✅ Session retrieval: Working");
    console.log("\n💡 You can test the full flow by:");
    console.log("   1. Submitting a featured project or job through the UI");
    console.log("   2. The app will redirect to Stripe checkout");
    console.log("   3. Use test card: 4242 4242 4242 4242");
    console.log("   4. Use any future expiry date and any CVC");
  } catch (error: any) {
    console.error("❌ Test failed:");
    console.error(`   Error: ${error.message}`);
    if (error.type) {
      console.error(`   Type: ${error.type}`);
    }
    if (error.code) {
      console.error(`   Code: ${error.code}`);
    }
    process.exit(1);
  }
}

testCheckoutSession();
