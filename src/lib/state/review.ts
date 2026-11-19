/**
 * Moderation status for a submission.
 *
 * The status string was already a union, but approve/reject each assigned it
 * directly and decided cache invalidation inline. Timestamps are audit fields
 * carried alongside the status; rejecting does not erase `approvedAt`, and
 * approving does not erase `rejectedAt`.
 */

export const REVIEW_STATUSES = ["pending", "approved", "rejected"] as const;

export type ReviewStatus = (typeof REVIEW_STATUSES)[number];

export type ReviewState = {
  status: ReviewStatus;
  approvedAt?: Date;
  rejectedAt?: Date;
};

export type ReviewEvent =
  | { type: "approve"; at: Date }
  | { type: "reject"; at: Date }
  | { type: "markApproved" };

export type ReviewTransition =
  | { ok: true; state: ReviewState; invalidateCache: boolean }
  | { ok: false; error: string };

export function isReviewStatus(value: unknown): value is ReviewStatus {
  return (
    typeof value === "string" &&
    (REVIEW_STATUSES as readonly string[]).includes(value)
  );
}

export function createdApproved(at: Date): ReviewState {
  return { status: "approved", approvedAt: at };
}

export function transitionReview(
  state: ReviewState,
  event: ReviewEvent,
): ReviewTransition {
  switch (event.type) {
    case "approve":
      if (state.status === "approved") {
        return { ok: false, error: "Submission is already approved" };
      }
      return {
        ok: true,
        invalidateCache: true,
        state: {
          status: "approved",
          approvedAt: event.at,
          ...(state.rejectedAt ? { rejectedAt: state.rejectedAt } : {}),
        },
      };
    case "reject":
      if (state.status === "rejected") {
        return { ok: false, error: "Submission is already rejected" };
      }
      return {
        ok: true,
        invalidateCache: state.status === "approved",
        state: {
          status: "rejected",
          rejectedAt: event.at,
          ...(state.approvedAt ? { approvedAt: state.approvedAt } : {}),
        },
      };
    case "markApproved":
      return {
        ok: true,
        invalidateCache: false,
        state: { ...state, status: "approved" },
      };
    default: {
      const _exhaustive: never = event;
      return _exhaustive;
    }
  }
}

export function applyReview<
  T extends {
    status: ReviewStatus;
    approvedAt?: Date;
    rejectedAt?: Date;
  },
>(doc: T, event: ReviewEvent): ReviewTransition {
  const result = transitionReview(
    {
      status: doc.status,
      approvedAt: doc.approvedAt,
      rejectedAt: doc.rejectedAt,
    },
    event,
  );
  if (result.ok) {
    doc.status = result.state.status;
    if (result.state.approvedAt) {
      doc.approvedAt = result.state.approvedAt;
    }
    if (result.state.rejectedAt) {
      doc.rejectedAt = result.state.rejectedAt;
    }
  }
  return result;
}
