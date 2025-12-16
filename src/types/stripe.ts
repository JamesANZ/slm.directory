export interface StripeCheckoutSessionRequest {
  submissionId: string;
  userEmail?: string;
}

export type StripeWebhookEvent =
  | "checkout.session.completed"
  | "customer.subscription.created"
  | "customer.subscription.updated"
  | "customer.subscription.deleted"
  | "invoice.payment_failed"
  | "invoice.payment_succeeded";

