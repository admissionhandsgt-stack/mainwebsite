import { after } from "next/server";

/**
 * Run `task` once the current response has gone out, so it sees the caches this request cleared (2026-12-08).
 *
 * Next 15 does not clear a tag the moment a route calls `revalidateTag`: it queues it, and runs the queue while the
 * response closes (`executeRevalidates` in next/dist/server/revalidation-utils.js, awaited by pipeToNodeResponse before
 * `res.end()`). A page re-read inside the same request is rendered from the cache it has just "cleared" — the old words —
 * so the watcher recorded "no change". That is how 52 of the 83 answers the research bot put on pages between 28 Nov
 * and 8 Dec moved their page's "Updated" time, sitemap lastmod and IndexNow ping only at the page's next routine sweep
 * (a college page: the next night) instead of the minute they went up. `after()` callbacks run once the response has
 * closed, i.e. after that queue.
 *
 * Call it before the route returns: an `after()` registered once the response has closed may never run (its close event
 * has passed). Returns false outside a request (a script) — there nothing is queued, so the caller runs the task itself.
 * The task's errors are logged, never thrown.
 */
export function afterResponse(task: () => Promise<unknown>): boolean {
  try {
    after(async () => {
      try {
        await task();
      } catch (error) {
        console.error("[afterResponse]", error);
      }
    });
    return true;
  } catch {
    return false;
  }
}
