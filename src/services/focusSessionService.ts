import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  runTransaction,
  serverTimestamp,
  where,
} from "firebase/firestore";

import {
  BREAK_INTERVAL_MINUTES,
  BREAK_OPTIONS_MINUTES,
  MAX_FOCUS_MINUTES,
} from "@/constants/focus";
import { getFirebaseServices } from "@/lib/firebase";
import {
  normalizeFocusSession,
  type FocusSession,
  type FocusSessionStatus,
} from "@/types/focusSession";

const AFTER_SESSION_MOOD_LABELS: Record<string, string> = {
  better: "Better",
  proud: "Proud",
  calm: "Calm",
  tired: "Tired",
  same: "Same",
  stressed: "Still stressed",
};

export async function getUserFocusSessions(
  userId: string
): Promise<FocusSession[]> {
  const { db } = getFirebaseServices();
  const snapshot = await getDocs(
    query(collection(db, "focusSessions"), where("userId", "==", userId))
  );
  return snapshot.docs.map((item) =>
    normalizeFocusSession(item.id, item.data())
  );
}

export async function getFocusSession(
  userId: string,
  sessionId: string
): Promise<FocusSession | null> {
  const { db } = getFirebaseServices();
  const snapshot = await getDoc(doc(db, "focusSessions", sessionId));
  if (!snapshot.exists() || snapshot.data().userId !== userId) return null;
  return normalizeFocusSession(sessionId, snapshot.data());
}

export async function findUnfinishedFocusSession(
  userId: string
): Promise<FocusSession | null> {
  const sessions = await getUserFocusSessions(userId);
  return (
    sessions
      .filter((session) =>
        ["active", "paused", "interrupted"].includes(session.status)
      )
      .sort(
        (left, right) =>
          getTime(right.lastActiveAt ?? right.startedAt) -
          getTime(left.lastActiveAt ?? left.startedAt)
      )[0] ?? null
  );
}

export async function createFocusSession(input: {
  userId: string;
  taskId: string;
  taskTitle: string;
  durationMinutes: number;
  breakDurationMinutes: number;
}): Promise<FocusSession> {
  const { db } = getFirebaseServices();
  const duration = Math.round(input.durationMinutes);
  const breakDuration = BREAK_OPTIONS_MINUTES.find(
    (minutes) => minutes === input.breakDurationMinutes
  );

  if (
    !input.userId ||
    !input.taskId ||
    !input.taskTitle.trim() ||
    duration < 1 ||
    duration > MAX_FOCUS_MINUTES ||
    breakDuration === undefined
  ) {
    throw new Error("Invalid focus session details.");
  }
  if (await findUnfinishedFocusSession(input.userId)) {
    throw new Error("You already have an unfinished focus session.");
  }

  const sessionRef = await addDoc(collection(db, "focusSessions"), {
    userId: input.userId,
    taskId: input.taskId,
    taskTitle: input.taskTitle.trim(),
    status: "active",
    originalDuration: duration,
    duration: duration,
    durationMinutes: duration,
    remainingTime: duration * 60,
    remainingSeconds: duration * 60,
    focusedSeconds: 0,
    nextBreakAtMinutes: BREAK_INTERVAL_MINUTES,
    breakDurationMinutes: breakDuration,
    actualDuration: 0,
    interruptionCount: 0,
    startedAt: serverTimestamp(),
    lastActiveAt: serverTimestamp(),
    pausedAt: null,
    interruptedAt: null,
    completedAt: null,
    cancelledAt: null,
    completed: false,
    interrupted: false,
  });

  return normalizeFocusSession(sessionRef.id, {
    ...input,
    status: "active",
    originalDuration: duration,
    remainingTime: duration * 60,
    focusedSeconds: 0,
    nextBreakAtMinutes: BREAK_INTERVAL_MINUTES,
    interruptionCount: 0,
    breakDurationMinutes: breakDuration,
  });
}

export async function updateFocusSession(
  userId: string,
  sessionId: string,
  nextStatus: FocusSessionStatus,
  remainingTime: number,
  focusedSeconds: number,
  nextBreakAtMinutes?: number
): Promise<void> {
  const { db } = getFirebaseServices();
  const sessionRef = doc(db, "focusSessions", sessionId);

  await runTransaction(db, async (transaction) => {
    const snapshot = await transaction.get(sessionRef);
    if (!snapshot.exists()) throw new Error("Focus session not found.");

    const current = normalizeFocusSession(sessionId, snapshot.data());
    if (current.userId !== userId) throw new Error("Focus session not found.");
    if (!isAllowedTransition(current.status, nextStatus)) {
      throw new Error("This focus session can no longer be changed.");
    }

    const safeRemaining = Math.min(
      current.originalDuration * 60,
      Math.max(0, Math.round(remainingTime))
    );
    const safeFocused = Math.min(
      current.originalDuration * 60,
      Math.max(0, Math.round(focusedSeconds))
    );
    const safeNextBreakAtMinutes = Math.min(
      MAX_FOCUS_MINUTES + BREAK_INTERVAL_MINUTES,
      Math.max(
        BREAK_INTERVAL_MINUTES,
        Math.round(nextBreakAtMinutes ?? current.nextBreakAtMinutes)
      )
    );
    const updates: Record<string, unknown> = {
      status: nextStatus,
      remainingTime: safeRemaining,
      remainingSeconds: safeRemaining,
      focusedSeconds: safeFocused,
      nextBreakAtMinutes: safeNextBreakAtMinutes,
      actualDuration: Math.round(safeFocused / 60),
      lastActiveAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      completed: nextStatus === "completed",
      interrupted: nextStatus === "interrupted",
    };

    if (nextStatus === "paused") updates.pausedAt = serverTimestamp();
    if (nextStatus === "interrupted") {
      updates.interruptedAt = serverTimestamp();
      updates.interruptionCount = current.interruptionCount + 1;
    }
    if (nextStatus === "completed") {
      updates.completedAt = serverTimestamp();
      updates.remainingTime = 0;
      updates.remainingSeconds = 0;
      updates.focusedSeconds = current.originalDuration * 60;
      updates.actualDuration = current.originalDuration;
    }
    if (nextStatus === "cancelled") updates.cancelledAt = serverTimestamp();

    transaction.update(sessionRef, updates);
  });
}

export async function updateFocusReflection(
  userId: string,
  sessionId: string,
  afterMood: string | null,
  reflection: string | null
): Promise<void> {
  const { db } = getFirebaseServices();
  const sessionRef = doc(db, "focusSessions", sessionId);
  await runTransaction(db, async (transaction) => {
    const snapshot = await transaction.get(sessionRef);
    if (!snapshot.exists()) throw new Error("Focus session not found.");
    const session = normalizeFocusSession(sessionId, snapshot.data());
    if (session.userId !== userId || session.status !== "completed") {
      throw new Error("Focus session not found.");
    }
    const reflectionText = reflection?.trim() || null;
    transaction.update(sessionRef, {
      afterMood,
      reflection: reflectionText,
      updatedAt: serverTimestamp(),
    });
    if (afterMood || reflectionText) {
      const moodRef = doc(collection(db, "moods"));
      transaction.set(moodRef, {
        userId,
        mood: afterMood || "custom",
        moodLabel: AFTER_SESSION_MOOD_LABELS[afterMood ?? ""] ??
          "After-session reflection",
        note: reflectionText ?? "",
        phase: "after_focus",
        focusSessionId: session.id,
        taskId: session.taskId,
        taskTitle: session.taskTitle,
        durationMinutes: session.originalDuration,
        createdAt: serverTimestamp(),
      });
    }
  });
}

export async function reconcileFocusSession(
  userId: string,
  session: FocusSession
): Promise<FocusSession> {
  if (session.status !== "active") return session;
  const lastActiveTime = getTime(session.lastActiveAt);
  const inactiveSeconds = lastActiveTime
    ? Math.max(0, Math.floor((Date.now() - lastActiveTime) / 1000))
    : 0;
  const remainingTime = Math.max(0, session.remainingTime - inactiveSeconds);
  const focusedSeconds = session.originalDuration * 60 - remainingTime;
  await updateFocusSession(
    userId,
    session.id,
    "interrupted",
    remainingTime,
    focusedSeconds
  );
  return {
    ...session,
    status: "interrupted",
    remainingTime,
    focusedSeconds,
    interruptionCount: session.interruptionCount + 1,
  };
}

function isAllowedTransition(
  current: FocusSessionStatus,
  next: FocusSessionStatus
): boolean {
  if (current === next) return true;
  if (current === "active") {
    return ["paused", "interrupted", "completed", "cancelled"].includes(next);
  }
  if (current === "paused") return ["active", "interrupted", "cancelled"].includes(next);
  if (current === "interrupted") return ["active", "cancelled"].includes(next);
  return false;
}

function getTime(value: unknown): number {
  if (
    typeof value === "object" &&
    value !== null &&
    "toDate" in value &&
    typeof value.toDate === "function"
  ) {
    return value.toDate().getTime();
  }
  return 0;
}
