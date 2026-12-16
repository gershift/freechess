"use client";

import { useDbQuery } from "@/lib/hooks/useDbQuery";
import { listActivity } from "@/lib/storage/db";
import { computeStreak, type StreakResult } from "@/lib/stats";

export function useStreak(): { streak: StreakResult; loading: boolean } {
  const { data, loading } = useDbQuery(async () => {
    const events = await listActivity(400);
    return computeStreak(events);
  }, []);
  return { streak: data ?? { current: 0, best: 0, studiedToday: false, todaySeconds: 0 }, loading };
}
