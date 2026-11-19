/**
 * Homepage email signup.
 *
 * Replaces `showForm` + `isSubmitting` + `emailMessage` + `emailMessageType`
 * (where `""` meant "no message"). Subscribed is the only state that hides
 * the form. A previous error notice stays visible while a later request is
 * in flight.
 */

export type NewsletterNotice = { type: "error"; text: string };

export type NewsletterState =
  | {
      status: "form";
      phase: "idle" | "submitting";
      notice: NewsletterNotice | null;
    }
  | { status: "subscribed"; text: string };

export type NewsletterEvent =
  | { type: "invalid"; text: string }
  | { type: "submit" }
  | { type: "succeed"; text: string }
  | { type: "fail"; text: string };

export const initialNewsletter: NewsletterState = {
  status: "form",
  phase: "idle",
  notice: null,
};

export function transitionNewsletter(
  state: NewsletterState,
  event: NewsletterEvent,
): NewsletterState {
  switch (event.type) {
    case "invalid":
      if (state.status !== "form" || state.phase === "submitting") return state;
      return {
        status: "form",
        phase: "idle",
        notice: { type: "error", text: event.text },
      };
    case "submit":
      if (state.status !== "form" || state.phase === "submitting") return state;
      return { status: "form", phase: "submitting", notice: state.notice };
    case "succeed":
      return { status: "subscribed", text: event.text };
    case "fail":
      return {
        status: "form",
        phase: "idle",
        notice: { type: "error", text: event.text },
      };
    default: {
      const _exhaustive: never = event;
      return _exhaustive;
    }
  }
}

export function newsletterView(state: NewsletterState): {
  showForm: boolean;
  isSubmitting: boolean;
  emailMessage: string;
  emailMessageType: "success" | "error" | "";
} {
  if (state.status === "subscribed") {
    return {
      showForm: false,
      isSubmitting: false,
      emailMessage: state.text,
      emailMessageType: "success",
    };
  }
  return {
    showForm: true,
    isSubmitting: state.phase === "submitting",
    emailMessage: state.notice?.text ?? "",
    emailMessageType: state.notice ? "error" : "",
  };
}
