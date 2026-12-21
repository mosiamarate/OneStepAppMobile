import {
  BREAK_INTERVAL_MINUTES,
  BREAK_OPTIONS_MINUTES,
  DEFAULT_FOCUS_MINUTES,
  MAX_FOCUS_MINUTES,
} from "@/constants/focus";

export type FocusSessionStatus =
  | "active"
  | "paused"
  | "interrupted"
  | "completed"
  | "cancelled";

export interface FocusSession {
  id: string;
  userId: string;
  taskId: string | null;
  taskTitle: string;
  status: FocusSessionStatus;
  originalDuration: number;
  remainingTime: number;
  focusedSeconds: number;
  nextBreakAtMinutes: number;
  breakDurationMinutes: number;
  interruptionCount: number;
  startedAt: unknown;
  lastActiveAt: unknown;
  pausedAt: unknown;
  interruptedAt: unknown;
  completedAt: unknown;
  cancelledAt: unknown;
  afterMood: string | null;
  reflection: string | null;
}

export function normalizeFocusSession(
  id: string,
  data: Record<string, unknown>
): FocusSession {
  const originalDuration = clampNumber(
    data.originalDuration ?? data.durationMinutes ?? data.duration,
    1,
    MAX_FOCUS_MINUTES,
    DEFAULT_FOCUS_MINUTES
  );
  const legacyActualMinutes = clampNumber(
    data.actualDuration,
    0,
    originalDuration,
    0
  );
  const rawFocusedSeconds = clampNumber(
    data.focusedSeconds,
    0,
    originalDuration * 60,
    legacyActualMinutes * 60
  );
  const remainingTime = clampNumber(
    data.remainingTime ?? data.remainingSeconds,
    0,
    originalDuration * 60,
    Math.max(0, originalDuration * 60 - rawFocusedSeconds)
  );
  const focusedSeconds = Math.min(
    originalDuration * 60,
    Math.max(rawFocusedSeconds, originalDuration * 60 - remainingTime)
  );
  const nextBreakAtMinutes =
    typeof data.nextBreakAtMinutes === "number" &&
    Number.isFinite(data.nextBreakAtMinutes)
      ? clampNumber(
          data.nextBreakAtMinutes,
          BREAK_INTERVAL_MINUTES,
          MAX_FOCUS_MINUTES + BREAK_INTERVAL_MINUTES,
          BREAK_INTERVAL_MINUTES
        )
      : Math.max(
          BREAK_INTERVAL_MINUTES,
          (Math.floor(focusedSeconds / (BREAK_INTERVAL_MINUTES * 60)) + 1) *
            BREAK_INTERVAL_MINUTES
        );
  const storedBreakDuration =
    typeof data.breakDurationMinutes === "number"
      ? BREAK_OPTIONS_MINUTES.find(
          (minutes) => minutes === data.breakDurationMinutes
        )
      : undefined;

  return {
    id,
    userId: typeof data.userId === "string" ? data.userId : "",
    taskId: typeof data.taskId === "string" ? data.taskId : null,
    taskTitle:
      typeof data.taskTitle === "string" && data.taskTitle.trim()
        ? data.taskTitle
        : "Untitled focus session",
    status: getStatus(data),
    originalDuration,
    remainingTime,
    focusedSeconds,
    nextBreakAtMinutes,
    breakDurationMinutes: storedBreakDuration ?? BREAK_OPTIONS_MINUTES[0],
    interruptionCount: clampNumber(data.interruptionCount, 0, 100, 0),
    startedAt: data.startedAt ?? data.createdAt ?? null,
    lastActiveAt: data.lastActiveAt ?? null,
    pausedAt: data.pausedAt ?? null,
    interruptedAt: data.interruptedAt ?? null,
    completedAt: data.completedAt ?? null,
    cancelledAt: data.cancelledAt ?? null,
    afterMood: typeof data.afterMood === "string" ? data.afterMood : null,
    reflection: typeof data.reflection === "string" ? data.reflection : null,
  };
}

function getStatus(data: Record<string, unknown>): FocusSessionStatus {
  if (
    data.status === "active" ||
    data.status === "paused" ||
    data.status === "interrupted" ||
    data.status === "completed" ||
    data.status === "cancelled"
  ) {
    return data.status;
  }
  if (data.completed === true) return "completed";
  if (data.interrupted === true) return "interrupted";
  return "completed";
}

function clampNumber(value: unknown, min: number, max: number, fallback: number) {
  const number =
    typeof value === "number" && Number.isFinite(value) ? value : fallback;
  return Math.min(max, Math.max(min, number));
}
