import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  applyBilling,
  isCatalogSyncedFeatured,
  isPubliclyFeatured,
  transitionBilling,
  type BillingEvent,
  type BillingState,
} from "./billing";
import {
  editScreenView,
  initialEditScreen,
  transitionEditScreen,
} from "./edit-screen";
import {
  formActionView,
  initialFormAction,
  transitionFormAction,
} from "./form-action";
import {
  initialListingsLoad,
  transitionListingsLoad,
} from "./listings-load";
import {
  initialNewsletter,
  newsletterView,
  transitionNewsletter,
} from "./newsletter";
import {
  initialProvidersLoad,
  transitionProvidersLoad,
} from "./providers-load";
import {
  applyReview,
  createdApproved,
  transitionReview,
  type ReviewState,
} from "./review";

const unpaid: BillingState = { status: "none", featured: false };

function assertLegalBilling(state: BillingState) {
  if (state.status === "active") {
    assert.equal(state.featured, true);
  } else {
    assert.equal(state.featured, false);
  }
}

describe("form action", () => {
  it("starts idle with no message", () => {
    assert.deepEqual(formActionView(initialFormAction), {
      isSubmitting: false,
      message: null,
    });
  });

  it("keeps a success notice visible while checkout is still submitting", () => {
    const submitting = transitionFormAction(initialFormAction, {
      type: "submit",
    });
    const announced = transitionFormAction(submitting, {
      type: "announce",
      outcome: "success",
      text: "Submission received!",
    });
    assert.deepEqual(formActionView(announced), {
      isSubmitting: true,
      message: { type: "success", text: "Submission received!" },
    });
    const settled = transitionFormAction(announced, { type: "finish" });
    assert.deepEqual(settled, {
      status: "success",
      text: "Submission received!",
    });
  });

  it("replaces the in-flight notice when payment redirect fails", () => {
    let state = transitionFormAction(initialFormAction, { type: "submit" });
    state = transitionFormAction(state, {
      type: "announce",
      outcome: "success",
      text: "Redirecting",
    });
    state = transitionFormAction(state, {
      type: "announce",
      outcome: "error",
      text: "Payment redirect failed",
    });
    state = transitionFormAction(state, { type: "finish" });
    assert.deepEqual(state, {
      status: "error",
      text: "Payment redirect failed",
    });
  });

  it("ignores a second submit and clears a notice without leaving submitting", () => {
    const submitting = transitionFormAction(initialFormAction, {
      type: "submit",
    });
    assert.equal(
      transitionFormAction(submitting, { type: "submit" }),
      submitting,
    );
    const withNotice = transitionFormAction(submitting, {
      type: "announce",
      outcome: "success",
      text: "ok",
    });
    const dismissed = transitionFormAction(withNotice, { type: "dismiss" });
    assert.deepEqual(formActionView(dismissed), {
      isSubmitting: true,
      message: null,
    });
    assert.deepEqual(transitionFormAction(dismissed, { type: "finish" }), {
      status: "idle",
    });
  });

  it("notifies from idle and dismisses a settled message", () => {
    const notified = transitionFormAction(initialFormAction, {
      type: "notify",
      outcome: "error",
      text: "Payment was canceled.",
    });
    assert.deepEqual(notified, {
      status: "error",
      text: "Payment was canceled.",
    });
    assert.deepEqual(transitionFormAction(notified, { type: "dismiss" }), {
      status: "idle",
    });
  });
});

describe("edit screen", () => {
  it("loads into a ready form and surfaces load errors on that form", () => {
    assert.deepEqual(editScreenView(initialEditScreen), {
      isLoading: true,
      isSubmitting: false,
      message: null,
    });
    const failed = transitionEditScreen(initialEditScreen, {
      type: "loadFailure",
      text: "Project not found",
    });
    assert.deepEqual(editScreenView(failed), {
      isLoading: false,
      isSubmitting: false,
      message: { type: "error", text: "Project not found" },
    });
    const loaded = transitionEditScreen(initialEditScreen, {
      type: "loadSuccess",
    });
    assert.equal(loaded.phase, "ready");
    assert.deepEqual(editScreenView(loaded).message, null);
  });

  it("ignores form events while loading and restores a prior notice after a later success", () => {
    const failed = transitionEditScreen(initialEditScreen, {
      type: "loadFailure",
      text: "Project not found",
    });
    const reloading = transitionEditScreen(failed, { type: "loadStart" });
    assert.equal(editScreenView(reloading).isLoading, true);
    assert.equal(
      transitionEditScreen(reloading, {
        type: "form",
        event: { type: "submit" },
      }),
      reloading,
    );
    const restored = transitionEditScreen(reloading, { type: "loadSuccess" });
    assert.deepEqual(editScreenView(restored).message, {
      type: "error",
      text: "Project not found",
    });
  });

  it("submits only after the form is ready", () => {
    const ready = transitionEditScreen(initialEditScreen, {
      type: "loadSuccess",
    });
    let state = transitionEditScreen(ready, {
      type: "form",
      event: { type: "submit" },
    });
    assert.equal(editScreenView(state).isSubmitting, true);
    state = transitionEditScreen(state, {
      type: "form",
      event: {
        type: "announce",
        outcome: "success",
        text: "Project updated successfully! Redirecting...",
      },
    });
    state = transitionEditScreen(state, {
      type: "form",
      event: { type: "finish" },
    });
    assert.deepEqual(editScreenView(state), {
      isLoading: false,
      isSubmitting: false,
      message: {
        type: "success",
        text: "Project updated successfully! Redirecting...",
      },
    });
  });
});

describe("newsletter", () => {
  it("shows the form until subscribe succeeds", () => {
    assert.deepEqual(newsletterView(initialNewsletter), {
      showForm: true,
      isSubmitting: false,
      emailMessage: "",
      emailMessageType: "",
    });
    const invalid = transitionNewsletter(initialNewsletter, {
      type: "invalid",
      text: "Please enter a valid email address.",
    });
    assert.equal(newsletterView(invalid).showForm, true);
    assert.equal(newsletterView(invalid).emailMessageType, "error");

    const submitting = transitionNewsletter(invalid, { type: "submit" });
    assert.equal(newsletterView(submitting).isSubmitting, true);
    assert.equal(
      newsletterView(submitting).emailMessage,
      "Please enter a valid email address.",
    );
    assert.equal(
      transitionNewsletter(submitting, { type: "submit" }),
      submitting,
    );

    const subscribed = transitionNewsletter(submitting, {
      type: "succeed",
      text: "Thanks for subscribing!",
    });
    assert.deepEqual(newsletterView(subscribed), {
      showForm: false,
      isSubmitting: false,
      emailMessage: "Thanks for subscribing!",
      emailMessageType: "success",
    });
    assert.equal(
      transitionNewsletter(subscribed, { type: "invalid", text: "nope" }),
      subscribed,
    );
  });

  it("returns to the form with an error when subscribe fails", () => {
    const submitting = transitionNewsletter(initialNewsletter, {
      type: "submit",
    });
    const failed = transitionNewsletter(submitting, {
      type: "fail",
      text: "✗ Something went wrong. Please try again later.",
    });
    assert.deepEqual(newsletterView(failed), {
      showForm: true,
      isSubmitting: false,
      emailMessage: "✗ Something went wrong. Please try again later.",
      emailMessageType: "error",
    });
  });
});

describe("listings load", () => {
  it("keeps the previous list when a side fails to load", () => {
    const ready = transitionListingsLoad(initialListingsLoad, {
      type: "loaded",
      jobs: ["job-a"],
      projects: ["project-a"],
    });
    const loading = transitionListingsLoad(ready, { type: "start" });
    assert.equal(loading.status, "loading");
    assert.deepEqual(loading.jobs, ["job-a"]);

    const partial = transitionListingsLoad(loading, {
      type: "loaded",
      jobs: ["job-b"],
      projects: null,
    });
    assert.deepEqual(partial, {
      status: "ready",
      jobs: ["job-b"],
      projects: ["project-a"],
    });

    const failed = transitionListingsLoad(
      transitionListingsLoad(partial, { type: "start" }),
      { type: "fail" },
    );
    assert.deepEqual(failed, {
      status: "ready",
      jobs: ["job-b"],
      projects: ["project-a"],
    });
  });
});

describe("providers load", () => {
  it("stays loading until a provider map arrives", () => {
    assert.equal(initialProvidersLoad.status, "loading");
    const stillLoading = transitionProvidersLoad(initialProvidersLoad, {
      type: "loaded",
      providers: null,
    });
    assert.equal(stillLoading.status, "loading");
    const failed = transitionProvidersLoad(stillLoading, { type: "failed" });
    assert.equal(failed.status, "loading");
    const ready = transitionProvidersLoad(failed, {
      type: "loaded",
      providers: { github: { id: "github" } },
    });
    assert.deepEqual(ready, {
      status: "ready",
      providers: { github: { id: "github" } },
    });
  });
});

describe("billing", () => {
  const events: BillingEvent[] = [
    { type: "initializeUnpaid" },
    { type: "seed", featured: true },
    { type: "seed", featured: false },
    { type: "checkoutCompleted" },
    { type: "subscriptionUpdated", stripeStatus: "active" },
    { type: "subscriptionUpdated", stripeStatus: "past_due" },
    { type: "subscriptionUpdated", stripeStatus: "canceled" },
    { type: "subscriptionDeleted" },
    { type: "paymentFailed" },
    { type: "paymentSucceeded" },
  ];

  it("only produces legal featured/payment pairs", () => {
    for (const event of events) {
      assertLegalBilling(transitionBilling(unpaid, event));
    }
  });

  it("matches the webhook and seed assignments", () => {
    assert.deepEqual(
      transitionBilling(unpaid, { type: "initializeUnpaid" }),
      { status: "none", featured: false },
    );
    assert.deepEqual(
      transitionBilling(unpaid, { type: "seed", featured: true }),
      { status: "active", featured: true },
    );
    assert.deepEqual(
      transitionBilling(unpaid, { type: "seed", featured: false }),
      { status: "none", featured: false },
    );
    assert.deepEqual(
      transitionBilling(
        { status: "active", featured: true },
        { type: "paymentFailed" },
      ),
      { status: "past_due", featured: false },
    );
    assert.deepEqual(
      transitionBilling(
        { status: "past_due", featured: false },
        { type: "paymentSucceeded" },
      ),
      { status: "active", featured: true },
    );
    assert.deepEqual(
      transitionBilling(
        { status: "active", featured: true },
        { type: "subscriptionDeleted" },
      ),
      { status: "canceled", featured: false },
    );
    assert.deepEqual(
      transitionBilling(
        { status: "none", featured: false },
        { type: "subscriptionUpdated", stripeStatus: "trialing" },
      ),
      { status: "past_due", featured: false },
    );

    const doc = {
      paymentStatus: "none" as const,
      featured: false,
    };
    applyBilling(doc, { type: "checkoutCompleted" });
    assert.deepEqual(doc, { paymentStatus: "active", featured: true });
  });

  it("keeps the public and catalog featured rules", () => {
    assert.equal(isPubliclyFeatured(true, "active"), true);
    assert.equal(isPubliclyFeatured(true, "none"), true);
    assert.equal(isPubliclyFeatured(true, "past_due"), false);
    assert.equal(isPubliclyFeatured(true, "canceled"), false);
    assert.equal(isPubliclyFeatured(false, "active"), false);
    assert.equal(isPubliclyFeatured(false, "none"), false);

    assert.equal(isCatalogSyncedFeatured(true, "active"), true);
    assert.equal(isCatalogSyncedFeatured(true, "none"), false);
    assert.equal(isCatalogSyncedFeatured(false, "active"), false);
  });
});

describe("review", () => {
  const pending: ReviewState = { status: "pending" };

  it("approves pending and rejects a second approve", () => {
    const at = new Date("2026-01-01T00:00:00.000Z");
    const approved = transitionReview(pending, { type: "approve", at });
    assert.equal(approved.ok, true);
    if (!approved.ok) return;
    assert.equal(approved.invalidateCache, true);
    assert.deepEqual(approved.state, {
      status: "approved",
      approvedAt: at,
    });

    const again = transitionReview(approved.state, { type: "approve", at });
    assert.deepEqual(again, {
      ok: false,
      error: "Submission is already approved",
    });
  });

  it("rejects pending without cache invalidation and keeps approvedAt when leaving approved", () => {
    const at = new Date("2026-02-01T00:00:00.000Z");
    const rejected = transitionReview(pending, { type: "reject", at });
    assert.equal(rejected.ok, true);
    if (!rejected.ok) return;
    assert.equal(rejected.invalidateCache, false);
    assert.equal(rejected.state.status, "rejected");

    const approvedAt = new Date("2026-01-01T00:00:00.000Z");
    const fromApproved = transitionReview(
      { status: "approved", approvedAt },
      { type: "reject", at },
    );
    assert.equal(fromApproved.ok, true);
    if (!fromApproved.ok) return;
    assert.equal(fromApproved.invalidateCache, true);
    assert.equal(fromApproved.state.approvedAt, approvedAt);
    assert.equal(fromApproved.state.rejectedAt, at);

    const again = transitionReview(fromApproved.state, { type: "reject", at });
    assert.deepEqual(again, {
      ok: false,
      error: "Submission is already rejected",
    });
  });

  it("marks seeded rows approved without inventing approvedAt", () => {
    const marked = transitionReview(
      { status: "pending", rejectedAt: new Date("2026-03-01T00:00:00.000Z") },
      { type: "markApproved" },
    );
    assert.equal(marked.ok, true);
    if (!marked.ok) return;
    assert.equal(marked.state.status, "approved");
    assert.equal(marked.state.approvedAt, undefined);
    assert.ok(marked.state.rejectedAt);

    const created = createdApproved(new Date("2026-04-01T00:00:00.000Z"));
    assert.equal(created.status, "approved");
    assert.ok(created.approvedAt);

    const doc = {
      status: "pending" as const,
      approvedAt: undefined,
      rejectedAt: undefined,
    };
    const applied = applyReview(doc, {
      type: "approve",
      at: new Date("2026-05-01T00:00:00.000Z"),
    });
    assert.equal(applied.ok, true);
    assert.equal(doc.status, "approved");
    assert.ok(doc.approvedAt);
  });
});
