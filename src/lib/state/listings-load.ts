/**
 * My-listings fetch.
 *
 * Replaces `isLoading` plus two arrays that were updated independently.
 * `loaded` with `null` for one side keeps the previous list (a failed
 * response does not wipe data that was already shown). `fail` ends the
 * load and keeps both lists, matching the previous catch path.
 */

export type ListingsLoadState<TJob, TProject> =
  | { status: "loading"; jobs: TJob[]; projects: TProject[] }
  | { status: "ready"; jobs: TJob[]; projects: TProject[] };

export type ListingsLoadEvent<TJob, TProject> =
  | { type: "start" }
  | { type: "loaded"; jobs: TJob[] | null; projects: TProject[] | null }
  | { type: "fail" };

export const initialListingsLoad: ListingsLoadState<never, never> = {
  status: "loading",
  jobs: [],
  projects: [],
};

export function transitionListingsLoad<TJob, TProject>(
  state: ListingsLoadState<TJob, TProject>,
  event: ListingsLoadEvent<TJob, TProject>,
): ListingsLoadState<TJob, TProject> {
  switch (event.type) {
    case "start":
      return { status: "loading", jobs: state.jobs, projects: state.projects };
    case "loaded":
      return {
        status: "ready",
        jobs: event.jobs ?? state.jobs,
        projects: event.projects ?? state.projects,
      };
    case "fail":
      return { status: "ready", jobs: state.jobs, projects: state.projects };
    default: {
      const _exhaustive: never = event;
      return _exhaustive;
    }
  }
}
