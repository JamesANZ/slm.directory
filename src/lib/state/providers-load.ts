/**
 * Sign-in provider list.
 *
 * `null` meant "still loading" (and also "the request failed"). A ready
 * state always carries the provider map, so the loading flag is not a
 * separate boolean.
 */

export type ProvidersLoadState<T extends object> =
  | { status: "loading" }
  | { status: "ready"; providers: T };

export type ProvidersLoadEvent<T extends object> =
  | { type: "loaded"; providers: T | null | undefined }
  | { type: "failed" };

export const initialProvidersLoad: ProvidersLoadState<never> = {
  status: "loading",
};

export function transitionProvidersLoad<T extends object>(
  state: ProvidersLoadState<T>,
  event: ProvidersLoadEvent<T>,
): ProvidersLoadState<T> {
  switch (event.type) {
    case "failed":
      return state;
    case "loaded":
      if (event.providers) {
        return { status: "ready", providers: event.providers };
      }
      return state;
    default: {
      const _exhaustive: never = event;
      return _exhaustive;
    }
  }
}
