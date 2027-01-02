import { pageCopy } from "@/lib/pageCopy";

/**
 * Which seats a state's private medical colleges have (owner, 2027-01-02: "UP mai private colleges mai sirf minority quota
 * hai … management, NRI nahi hai"). The published allotments agree: Uttar Pradesh's private colleges have an open list and a
 * minority list. The states are typed in Admin → Content → "Site: MBBS quota facts by state", one a line. Server only.
 */
export async function noPaidNote(state: string): Promise<string | null> {
  const c = await pageCopy("site.ug_quota_facts", { state });
  return c.no_paid.split("\n").some((s) => s.trim().toLowerCase() === state.trim().toLowerCase()) ? c.no_paid_note : null;
}
