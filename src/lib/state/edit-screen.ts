/**
 * Edit-page screen.
 *
 * Replaces `isLoading` + `isSubmitting` + `message`. Loading is its own phase,
 * so the form cannot be both loading and submitting. Once the record has
 * loaded (or failed to load), feedback uses the form-action machine.
 */

import {
  FormActionEvent,
  FormActionState,
  formActionView,
  transitionFormAction,
} from "./form-action";

export type EditScreenState =
  | { phase: "loading"; held: FormActionState }
  | { phase: "ready"; action: FormActionState };

export type EditScreenEvent =
  | { type: "loadStart" }
  | { type: "loadSuccess" }
  | { type: "loadFailure"; text: string }
  | { type: "form"; event: FormActionEvent };

export const initialEditScreen: EditScreenState = {
  phase: "loading",
  held: { status: "idle" },
};

function suspendedAction(state: EditScreenState): FormActionState {
  return state.phase === "loading" ? state.held : state.action;
}

export function transitionEditScreen(
  state: EditScreenState,
  event: EditScreenEvent,
): EditScreenState {
  switch (event.type) {
    case "loadStart":
      // Loading replaces the screen. The form machine is suspended, including
      // any notice already on it, and restored if the load does not set one.
      return { phase: "loading", held: suspendedAction(state) };
    case "loadSuccess":
      return { phase: "ready", action: suspendedAction(state) };
    case "loadFailure":
      return {
        phase: "ready",
        action: { status: "error", text: event.text },
      };
    case "form":
      if (state.phase !== "ready") return state;
      return {
        phase: "ready",
        action: transitionFormAction(state.action, event.event),
      };
    default: {
      const _exhaustive: never = event;
      return _exhaustive;
    }
  }
}

export function editScreenView(state: EditScreenState): {
  isLoading: boolean;
  isSubmitting: boolean;
  message: { type: "success" | "error"; text: string } | null;
} {
  if (state.phase === "loading") {
    return { isLoading: true, isSubmitting: false, message: null };
  }
  const action = formActionView(state.action);
  return { isLoading: false, ...action };
}
