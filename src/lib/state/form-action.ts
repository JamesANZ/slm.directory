/**
 * Form submission feedback.
 *
 * Replaces the pair `isSubmitting` + `message | null`, which could represent
 * "submitting" and a result at the same time, or a message type with no text.
 * A success or error notice may be visible while the request is still in
 * flight (the checkout redirect on post/submit does this); `finish` is what
 * leaves the submitting state.
 */

export type FormNotice = {
  type: "success" | "error";
  text: string;
};

export type FormActionState =
  | { status: "idle" }
  | { status: "submitting"; notice: FormNotice | null }
  | { status: "success"; text: string }
  | { status: "error"; text: string };

export type FormActionEvent =
  | { type: "submit" }
  | { type: "announce"; outcome: "success" | "error"; text: string }
  | { type: "finish" }
  | { type: "dismiss" }
  | { type: "notify"; outcome: "success" | "error"; text: string };

export const initialFormAction: FormActionState = { status: "idle" };

export function transitionFormAction(
  state: FormActionState,
  event: FormActionEvent,
): FormActionState {
  switch (event.type) {
    case "submit":
      if (state.status === "submitting") return state;
      return { status: "submitting", notice: null };
    case "announce":
    case "notify": {
      const notice: FormNotice = { type: event.outcome, text: event.text };
      if (state.status === "submitting") {
        return { status: "submitting", notice };
      }
      return notice.type === "success"
        ? { status: "success", text: notice.text }
        : { status: "error", text: notice.text };
    }
    case "finish": {
      if (state.status !== "submitting") return state;
      if (!state.notice) return { status: "idle" };
      return state.notice.type === "success"
        ? { status: "success", text: state.notice.text }
        : { status: "error", text: state.notice.text };
    }
    case "dismiss":
      if (state.status === "submitting") {
        return { status: "submitting", notice: null };
      }
      if (state.status === "success" || state.status === "error") {
        return { status: "idle" };
      }
      return state;
    default: {
      const _exhaustive: never = event;
      return _exhaustive;
    }
  }
}

export function formActionView(state: FormActionState): {
  isSubmitting: boolean;
  message: FormNotice | null;
} {
  switch (state.status) {
    case "idle":
      return { isSubmitting: false, message: null };
    case "submitting":
      return { isSubmitting: true, message: state.notice };
    case "success":
      return {
        isSubmitting: false,
        message: { type: "success", text: state.text },
      };
    case "error":
      return {
        isSubmitting: false,
        message: { type: "error", text: state.text },
      };
    default: {
      const _exhaustive: never = state;
      return _exhaustive;
    }
  }
}
