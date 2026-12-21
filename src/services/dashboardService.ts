import {
  collection,
  getDocs,
  query,
  where,
  type DocumentData,
} from "firebase/firestore";

import { getFirebaseServices } from "@/lib/firebase";
import { normalizeFocusSession, type FocusSession } from "@/types/focusSession";

export interface MobileDashboardStats {
  latestMood: { label: string; moodId: string } | null;
  completedTasksToday: number;
  focusMinutesToday: number;
  focusSessionsToday: number;
  lastFocusTask: string | null;
  activeTask: { id: string; title: string; durationMinutes: number } | null;
  unfinishedSession: FocusSession | null;
}

interface TimestampLike {
  toDate: () => Date;
}

function isTimestampLike(value: unknown): value is TimestampLike {
  return (
    typeof value === "object" &&
    value !== null &&
    "toDate" in value &&
    typeof value.toDate === "function"
  );
}

function getDateValue(value: unknown): Date | null {
  if (isTimestampLike(value)) return value.toDate();
  return value instanceof Date ? value : null;
}

function isToday(date: Date): boolean {
  const today = new Date();
  return (
    date.getFullYear() === today.getFullYear() &&
    date.getMonth() === today.getMonth() &&
    date.getDate() === today.getDate()
  );
}

function getNumberValue(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) ? value : 0;
}

function getStringValue(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function getValue(document: DocumentData, key: string): unknown {
  return document[key];
}

function getTime(value: unknown): number {
  return getDateValue(value)?.getTime() ?? 0;
}

const emptyStats: MobileDashboardStats = {
  latestMood: null,
  completedTasksToday: 0,
  focusMinutesToday: 0,
  focusSessionsToday: 0,
  lastFocusTask: null,
  activeTask: null,
  unfinishedSession: null,
};

export async function getDashboardStats(
  userId: string
): Promise<MobileDashboardStats> {
  const { db } = getFirebaseServices();
  const [moodsSnapshot, tasksSnapshot, sessionsSnapshot] = await Promise.all([
    getDocs(query(collection(db, "moods"), where("userId", "==", userId))),
    getDocs(query(collection(db, "tasks"), where("userId", "==", userId))),
    getDocs(query(collection(db, "focusSessions"), where("userId", "==", userId))),
  ]);

  const todayMoods = moodsSnapshot.docs
    .map((document) => {
      const mood = document.data();
      return {
        mood,
        date: getDateValue(getValue(mood, "createdAt")),
      };
    })
    .filter(
      (item): item is { mood: DocumentData; date: Date } =>
        item.date !== null && isToday(item.date)
    )
    .sort((left, right) => right.date.getTime() - left.date.getTime());
  const newestMood = todayMoods[0]?.mood;

  const tasks = tasksSnapshot.docs.map((document) => ({
    id: document.id,
    task: document.data(),
  }));
  const activeTask = tasks
    .filter(({ task }) => getStringValue(getValue(task, "status")) === "active")
    .sort(
      (left, right) =>
        getTime(getValue(right.task, "createdAt")) -
        getTime(getValue(left.task, "createdAt"))
    )[0];
  const completedTasksToday = tasks.reduce((count, { task }) => {
    const status = getStringValue(getValue(task, "status"));
    const completed = getValue(task, "completed") === true || status === "completed";
    const date =
      getDateValue(getValue(task, "completedAt")) ??
      getDateValue(getValue(task, "updatedAt")) ??
      getDateValue(getValue(task, "createdAt"));
    return completed && date && isToday(date) ? count + 1 : count;
  }, 0);

  const sessions = sessionsSnapshot.docs.map((document) =>
    normalizeFocusSession(document.id, document.data())
  );
  const completedToday = sessions
    .filter((session) => {
      const date = getDateValue(session.completedAt) ?? getDateValue(session.startedAt);
      return session.status === "completed" && date !== null && isToday(date);
    })
    .sort(
      (left, right) =>
        getTime(right.completedAt ?? right.startedAt) -
        getTime(left.completedAt ?? left.startedAt)
    );
  const unfinishedSession =
    sessions
      .filter((session) =>
        ["active", "paused", "interrupted"].includes(session.status)
      )
      .sort(
        (left, right) =>
          getTime(right.lastActiveAt ?? right.startedAt) -
          getTime(left.lastActiveAt ?? left.startedAt)
      )[0] ?? null;

  const latestMoodLabel = newestMood
    ? getStringValue(getValue(newestMood, "moodLabel")) ||
      getStringValue(getValue(newestMood, "mood")) ||
      "Mood checked in"
    : null;
  const latestMoodId = newestMood
    ? getStringValue(getValue(newestMood, "mood"))
    : "";

  return {
    latestMood: latestMoodLabel
      ? { label: latestMoodLabel, moodId: latestMoodId }
      : null,
    completedTasksToday,
    focusMinutesToday: completedToday.reduce((minutes, session) => {
      const raw = sessionsSnapshot.docs.find((item) => item.id === session.id)?.data();
      return (
        minutes +
        Math.round(
          session.focusedSeconds / 60 ||
            getNumberValue(raw?.actualDuration) ||
            getNumberValue(raw?.durationMinutes)
        )
      );
    }, 0),
    focusSessionsToday: completedToday.length,
    lastFocusTask: completedToday[0]?.taskTitle ?? null,
    activeTask: activeTask
      ? {
          id: activeTask.id,
          title: getStringValue(getValue(activeTask.task, "title")),
          durationMinutes: getNumberValue(
            getValue(activeTask.task, "durationMinutes")
          ),
        }
      : null,
    unfinishedSession,
  };
}

export { emptyStats };
