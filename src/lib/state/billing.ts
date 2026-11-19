/**
 * Featured-listing billing.
 *
 * `paymentStatus` and `featured` were assigned as a pair. Combinations such
 * as active-but-not-featured or past-due-but-featured were representable, and
 * every webhook branch had to set both fields. Each variant below is the only
 * legal pair for that status. Documents already stored may still hold an
 * older pair; `isPubliclyFeatured` keeps the existing read rule for those.
 */

export const PAYMENT_STATUSES = [
  "none",
  "active",
  "past_due",
  "canceled",
] as const;

export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export type BillingState =
  | { status: "none"; featured: false }
  | { status: "active"; featured: true }
  | { status: "past_due"; featured: false }
  | { status: "canceled"; featured: false };

export type BillingEvent =
  | { type: "initializeUnpaid" }
  | { type: "seed"; featured: boolean }
  | { type: "checkoutCompleted" }
  | { type: "subscriptionUpdated"; stripeStatus: string }
  | { type: "subscriptionDeleted" }
  | { type: "paymentFailed" }
  | { type: "paymentSucceeded" };

export function isPaymentStatus(value: unknown): value is PaymentStatus {
  return (
    typeof value === "string" &&
    (PAYMENT_STATUSES as readonly string[]).includes(value)
  );
}

function storedBilling(paymentStatus: PaymentStatus): BillingState {
  switch (paymentStatus) {
    case "active":
      return { status: "active", featured: true };
    case "past_due":
      return { status: "past_due", featured: false };
    case "canceled":
      return { status: "canceled", featured: false };
    case "none":
      return { status: "none", featured: false };
    default: {
      const _exhaustive: never = paymentStatus;
      return _exhaustive;
    }
  }
}

/**
 * Events assign an absolute next state, matching the webhook and the create
 * paths. The current state is required so every write goes through one
 * function; today's events do not branch on it.
 */
export function transitionBilling(
  _state: BillingState,
  event: BillingEvent,
): BillingState {
  switch (event.type) {
    case "initializeUnpaid":
      return { status: "none", featured: false };
    case "seed":
      return event.featured
        ? { status: "active", featured: true }
        : { status: "none", featured: false };
    case "checkoutCompleted":
    case "paymentSucceeded":
      return { status: "active", featured: true };
    case "subscriptionUpdated":
      return event.stripeStatus === "active"
        ? { status: "active", featured: true }
        : { status: "past_due", featured: false };
    case "subscriptionDeleted":
      return { status: "canceled", featured: false };
    case "paymentFailed":
      return { status: "past_due", featured: false };
    default: {
      const _exhaustive: never = event;
      return _exhaustive;
    }
  }
}

export function applyBilling<
  T extends { paymentStatus: PaymentStatus; featured: boolean },
>(doc: T, event: BillingEvent): BillingState {
  const current = isPaymentStatus(doc.paymentStatus)
    ? storedBilling(doc.paymentStatus)
    : { status: "none" as const, featured: false as const };
  const next = transitionBilling(current, event);
  doc.paymentStatus = next.status;
  doc.featured = next.featured;
  return next;
}

/**
 * Directory cards treat a listing as featured when the flag is set and
 * payment is active, or when payment is `none` (seeded rows).
 */
export function isPubliclyFeatured(
  featured: boolean,
  paymentStatus: string | null | undefined,
): boolean {
  return (
    featured === true &&
    (paymentStatus === "active" || paymentStatus === "none")
  );
}

/**
 * models.json sync only keeps featured when payment is active.
 * Seeded `none` rows are not featured in that file.
 */
export function isCatalogSyncedFeatured(
  featured: boolean,
  paymentStatus: string | null | undefined,
): boolean {
  return featured === true && paymentStatus === "active";
}
