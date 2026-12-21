export interface HistoryItem {
  id: string;
  taskId: string | null;
  taskTitle: string;
  durationMinutes: number;
  originalDuration: number;
  focusedSeconds: number;
  remainingSeconds: number;
  interruptionCount: number;
  status: "completed" | "interrupted" | "cancelled" | "unknown";
  dateLabel: string;
  timeLabel: string;
  afterMoodLabel: string | null;
  afterMoodId: string | null;
  reflection: string | null;
}
