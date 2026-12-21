import { collection, getDocs, query, where } from "firebase/firestore";

import { getFirebaseServices } from "@/lib/firebase";
import { normalizeFocusSession } from "@/types/focusSession";
import type { HistoryItem } from "@/types/history";

type FirestoreData = Record<string, unknown>;

export async function getFocusHistory(userId: string): Promise<HistoryItem[]> {
  const { db } = getFirebaseServices();
  const [sessionSnapshot, moodSnapshot] = await Promise.all([
    getDocs(query(collection(db, "focusSessions"), where("userId", "==", userId))),
    getDocs(query(collection(db, "moods"), where("userId", "==", userId))),
  ]);
  const afterFocusMoods = moodSnapshot.docs
    .map((item) => item.data() as FirestoreData)
    .filter((mood) => getStringValue(mood.phase) === "after_focus");

  return sessionSnapshot.docs
    .map((document) => {
      const session = normalizeFocusSession(document.id, document.data());
      const raw = document.data() as FirestoreData;
      const sessionDate =
        getDateValue(session.completedAt) ??
        getDateValue(session.cancelledAt) ??
        getDateValue(session.interruptedAt) ??
        getDateValue(session.startedAt);
      if (!sessionDate) return null;

      const mood = afterFocusMoods.find(
        (item) =>
          getStringValue(item.focusSessionId) === session.id ||
          (!getStringValue(item.focusSessionId) &&
            session.taskId &&
            getStringValue(item.taskId) === session.taskId)
      );
      const status =
        session.status === "completed" ||
        session.status === "interrupted" ||
        session.status === "cancelled"
          ? session.status
          : "unknown";

      return {
        sortTime: sessionDate.getTime(),
        item: {
          id: document.id,
          taskId: session.taskId,
          taskTitle: session.taskTitle,
          durationMinutes: Math.round(session.focusedSeconds / 60),
          originalDuration: session.originalDuration,
          focusedSeconds: session.focusedSeconds,
          remainingSeconds: session.remainingTime,
          interruptionCount: session.interruptionCount,
          status,
          dateLabel: sessionDate.toLocaleDateString(undefined, {
            weekday: "short",
            day: "numeric",
            month: "short",
            year: "numeric",
          }),
          timeLabel: sessionDate.toLocaleTimeString(undefined, {
            hour: "2-digit",
            minute: "2-digit",
          }),
          afterMoodLabel: getStringValue(mood?.moodLabel) || null,
          afterMoodId: getStringValue(mood?.mood) || null,
          reflection:
            session.reflection || getStringValue(raw.reflection) || getStringValue(mood?.note) || null,
        } satisfies HistoryItem,
      };
    })
    .filter(
      (value): value is { item: HistoryItem; sortTime: number } =>
        value !== null
    )
    .sort((left, right) => right.sortTime - left.sortTime)
    .map((value) => value.item);
}

function getDateValue(value: unknown): Date | null {
  if (
    typeof value === "object" &&
    value !== null &&
    "toDate" in value &&
    typeof value.toDate === "function"
  ) {
    return value.toDate();
  }
  if (value instanceof Date) return value;
  return null;
}

function getStringValue(value: unknown): string {
  return typeof value === "string" ? value : "";
}
