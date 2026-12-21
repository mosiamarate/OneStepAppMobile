import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { router, useLocalSearchParams } from "expo-router";
import { useAudioPlayer } from "expo-audio";
import {
  doc,
  serverTimestamp,
  updateDoc,
} from "firebase/firestore";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";

import { Button } from "@/components/Button";
import { InlineMessage } from "@/components/InlineMessage";
import { LoadingScreen } from "@/components/LoadingScreen";
import { ProductNavigation } from "@/components/ProductNavigation";
import { Screen } from "@/components/Screen";
import { POST_SESSION_BREAK_OPTIONS_MINUTES } from "@/constants/focus";
import { getFirebaseServices } from "@/lib/firebase";
import { useAuth } from "@/providers/AuthProvider";
import { playCompletionChime } from "@/services/audioService";
import {
  getFocusSession,
  reconcileFocusSession,
  updateFocusReflection,
  updateFocusSession,
} from "@/services/focusSessionService";
import type { FocusSession } from "@/types/focusSession";
import { colors, spacing } from "@/theme/tokens";

const afterSessionMoods = [
  { id: "better", label: "Better" },
  { id: "proud", label: "Proud" },
  { id: "calm", label: "Calm" },
  { id: "tired", label: "Tired" },
  { id: "same", label: "Same" },
  { id: "stressed", label: "Still stressed" },
];

type BreakKind = "scheduled" | "after-session" | null;

function formatTime(totalSeconds: number): string {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  if (hours > 0) {
    return `${hours}:${String(minutes % 60).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  }
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

function getTimestamp(value: unknown): number | null {
  if (
    typeof value === "object" &&
    value !== null &&
    "toDate" in value &&
    typeof value.toDate === "function"
  ) {
    return value.toDate().getTime();
  }
  return null;
}

export default function FocusScreen() {
  const { user } = useAuth();
  const params = useLocalSearchParams<{ sessionId?: string }>();
  const sessionId = Array.isArray(params.sessionId)
    ? params.sessionId[0]
    : params.sessionId;
  const completionPlayer = useAudioPlayer(
    require("../../../assets/audio/onestep-bell.mp3")
  );
  const [session, setSession] = useState<FocusSession | null>(null);
  const [seconds, setSeconds] = useState(0);
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);
  const [breakPrompt, setBreakPrompt] = useState(false);
  const [breakKind, setBreakKind] = useState<BreakKind>(null);
  const [breakSeconds, setBreakSeconds] = useState(0);
  const breakSecondsRef = useRef(breakSeconds);
  const [breakRunning, setBreakRunning] = useState(false);
  const [afterMood, setAfterMood] = useState("");
  const [reflection, setReflection] = useState("");
  const [showEndOptions, setShowEndOptions] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [savingReflection, setSavingReflection] = useState(false);
  const completionStarted = useRef(false);
  const completionSoundState = useRef<{
    sessionId: string | null;
    status: FocusSession["status"] | null;
  }>({ sessionId: null, status: null });
  const completionSoundPlayedFor = useRef<string | null>(null);
  const secondsRef = useRef(seconds);
  const checkpointUserId = session?.userId;
  const checkpointSessionId = session?.id;
  const checkpointDuration = session?.originalDuration;
  const checkpointNextBreakAt = session?.nextBreakAtMinutes;

  useEffect(() => {
    secondsRef.current = seconds;
  }, [seconds]);

  useEffect(() => {
    breakSecondsRef.current = breakSeconds;
  }, [breakSeconds]);

  useEffect(() => {
    let active = true;

    async function loadSession() {
      if (!user || !sessionId) {
        setError("This focus session could not be found.");
        setLoading(false);
        return;
      }

      try {
        const found = await getFocusSession(user.uid, sessionId);
        if (!found) {
          setError("This focus session could not be found.");
          return;
        }

        const lastActive = getTimestamp(found.lastActiveAt);
        const wasInterrupted =
          found.status === "active" &&
          lastActive !== null &&
          Date.now() - lastActive > 30_000;
        const restored =
          wasInterrupted
            ? await reconcileFocusSession(user.uid, found)
            : found;

        if (!active) return;
        setSession(restored);
        setSeconds(restored.remainingTime);
        setRunning(restored.status === "active");
      } catch (loadError) {
        console.error("Could not load focus session:", loadError);
        if (active) setError("We couldn’t restore this focus session.");
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadSession();
    return () => {
      active = false;
    };
  }, [sessionId, user]);

  useEffect(() => {
    if (!session) return;
    if (completionSoundState.current.sessionId !== session.id) {
      completionSoundState.current = {
        sessionId: session.id,
        status: session.status,
      };
      return;
    }

    const previousStatus = completionSoundState.current.status;
    completionSoundState.current.status = session.status;
    if (
      session.status !== "completed" ||
      previousStatus === "completed" ||
      completionSoundPlayedFor.current === session.id
    ) {
      return;
    }
    completionSoundPlayedFor.current = session.id;

    let active = true;
    async function playCompletionSound() {
      try {
        if (!active) return;
        await playCompletionChime(completionPlayer);
      } catch (soundError) {
        console.error("Could not play focus completion sound:", soundError);
      }
    }

    void playCompletionSound();
    return () => {
      active = false;
    };
  }, [completionPlayer, session]);

  const elapsedSeconds = session
    ? Math.max(0, session.originalDuration * 60 - seconds)
    : 0;
  const progress = useMemo(() => {
    if (!session) return 0;
    return Math.min(
      100,
      Math.max(0, (elapsedSeconds / (session.originalDuration * 60)) * 100)
    );
  }, [elapsedSeconds, session]);

  const resumeFocus = useCallback(async () => {
    if (!user || !session) return;
    setError(null);
    try {
      await updateFocusSession(
        user.uid,
        session.id,
        "active",
        secondsRef.current,
        session.originalDuration * 60 - secondsRef.current,
        session.nextBreakAtMinutes
      );
      setSession((current) => (current ? { ...current, status: "active" } : current));
      setBreakPrompt(false);
      setRunning(true);
    } catch (resumeError) {
      console.error("Could not resume focus session:", resumeError);
      setError("We couldn’t resume this focus session. Please try again.");
    }
  }, [session, user]);

  const saveCompletion = useCallback(async () => {
    if (!user || !session || completionStarted.current) return;
    completionStarted.current = true;
    setSaving(true);
    setError(null);
    try {
      await updateFocusSession(
        user.uid,
        session.id,
        "completed",
        0,
        session.originalDuration * 60
      );
      if (session.taskId) {
        const { db } = getFirebaseServices();
        await updateDoc(doc(db, "tasks", session.taskId), {
          completed: true,
          status: "completed",
          completedAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      setSession((current) =>
        current ? { ...current, status: "completed", remainingTime: 0 } : current
      );
      setRunning(false);
    } catch (completionError) {
      completionStarted.current = false;
      console.error("Could not save completed focus session:", completionError);
      setError("Your session finished, but we couldn’t save it. Please retry.");
    } finally {
      setSaving(false);
    }
  }, [session, user]);

  useEffect(() => {
    if (!running || !session || session.status !== "active") return;
    const timer = setInterval(() => {
      const nextSeconds = Math.max(0, secondsRef.current - 1);
      secondsRef.current = nextSeconds;
      setSeconds(nextSeconds);

      if (nextSeconds === 0) {
        setRunning(false);
        void saveCompletion();
        return;
      }

      const elapsed = session.originalDuration * 60 - nextSeconds;
      const nextBreak = session.nextBreakAtMinutes;
      if (
        nextBreak >= session.originalDuration ||
        elapsed < nextBreak * 60
      ) {
        return;
      }

      const updatedNextBreak = nextBreak + 60;
      setRunning(false);
      setBreakPrompt(true);
      setSession((current) =>
        current
          ? { ...current, status: "paused", nextBreakAtMinutes: updatedNextBreak }
          : current
      );
      void updateFocusSession(
        session.userId,
        session.id,
        "paused",
        nextSeconds,
        elapsed,
        updatedNextBreak
      ).catch((breakError) => {
        console.error("Could not pause for scheduled break:", breakError);
        setError("We couldn’t save your scheduled break. Please try again.");
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [running, saveCompletion, session]);

  useEffect(() => {
    if (
      !running ||
      !checkpointUserId ||
      !checkpointSessionId ||
      checkpointDuration === undefined ||
      checkpointNextBreakAt === undefined
    ) {
      return;
    }
    const checkpoint = setInterval(() => {
      void updateFocusSession(
        checkpointUserId,
        checkpointSessionId,
        "active",
        secondsRef.current,
        checkpointDuration * 60 - secondsRef.current,
        checkpointNextBreakAt
      ).catch((checkpointError) => {
        console.error("Could not save focus progress:", checkpointError);
        setError("Your focus progress could not be saved. Check your connection.");
      });
    }, 15_000);
    return () => clearInterval(checkpoint);
  }, [
    running,
    checkpointUserId,
    checkpointSessionId,
    checkpointDuration,
    checkpointNextBreakAt,
  ]);

  useEffect(() => {
    if (!breakRunning) return;
    const timer = setInterval(() => {
      const nextSeconds = Math.max(0, breakSecondsRef.current - 1);
      breakSecondsRef.current = nextSeconds;
      setBreakSeconds(nextSeconds);
      if (nextSeconds === 0) {
        setBreakRunning(false);
        if (breakKind === "scheduled") void resumeFocus();
        setBreakKind(null);
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [breakKind, breakRunning, resumeFocus]);

  async function toggleFocus() {
    if (!user || !session || saving) return;
    if (running) {
      setError(null);
      try {
        await updateFocusSession(
          user.uid,
          session.id,
          "paused",
          seconds,
          elapsedSeconds,
          session.nextBreakAtMinutes
        );
        setSession((current) =>
          current ? { ...current, status: "paused" } : current
        );
        setRunning(false);
      } catch (pauseError) {
        console.error("Could not pause focus session:", pauseError);
        setError("We couldn’t pause this focus session. Please try again.");
      }
    } else {
      await resumeFocus();
    }
  }

  async function endSession(status: "cancelled" | "completed") {
    if (!user || !session) return;
    setSaving(true);
    setError(null);
    try {
      await updateFocusSession(
        user.uid,
        session.id,
        status,
        status === "completed" ? 0 : seconds,
        status === "completed" ? session.originalDuration * 60 : elapsedSeconds,
        session.nextBreakAtMinutes
      );
      if (session.taskId) {
        const { db } = getFirebaseServices();
        await updateDoc(doc(db, "tasks", session.taskId), {
          completed: status === "completed",
          status,
          ...(status === "completed"
            ? { completedAt: serverTimestamp() }
            : { endedAt: serverTimestamp(), remainingSeconds: seconds }),
          updatedAt: serverTimestamp(),
        });
      }
      setSession((current) =>
        current
          ? {
              ...current,
              status,
              remainingTime: status === "completed" ? 0 : seconds,
            }
          : current
      );
      setSeconds(status === "completed" ? 0 : seconds);
      setRunning(false);
      setShowEndOptions(false);
    } catch (endError) {
      console.error("Could not save focus session end state:", endError);
      setError("We couldn’t save this session. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  function startBreak(minutes: number, kind: Exclude<BreakKind, null>) {
    breakSecondsRef.current = minutes * 60;
    setBreakKind(kind);
    setBreakSeconds(minutes * 60);
    setBreakRunning(true);
    setBreakPrompt(false);
  }

  async function saveAfterSession(): Promise<boolean> {
    if (!user || !session) return false;
    setSavingReflection(true);
    setError(null);
    try {
      await updateFocusReflection(
        user.uid,
        session.id,
        afterMood || null,
        reflection.trim() || null
      );
      return true;
    } catch (reflectionError) {
      console.error("Could not save after-session reflection:", reflectionError);
      setError("Your focus session is saved, but we couldn’t save the reflection.");
      return false;
    } finally {
      setSavingReflection(false);
    }
  }

  async function finishAfterSession(destination: "/dashboard" | "/mood") {
    if (await saveAfterSession()) router.replace(destination);
  }

  if (loading) return <LoadingScreen label="Preparing your focus space..." />;

  if (!session) {
    return (
      <Screen>
        <ProductNavigation />
        <InlineMessage tone="error">
          {error ?? "This focus session could not be found."}
        </InlineMessage>
        <View style={styles.promptCard}>
          <Text style={styles.promptTitle}>Your progress is saved.</Text>
          <Button
            title="Back to dashboard"
            onPress={() => router.replace("/dashboard")}
          />
          <Button
            title="Start another check-in"
            variant="secondary"
            onPress={() => router.replace("/mood")}
          />
        </View>
      </Screen>
    );
  }

  const completed = session.status === "completed";
  const cancelled = session.status === "cancelled";

  return (
    <Screen>
      <ProductNavigation />
      <View style={styles.heading}>
        <Text style={styles.eyebrow}>{breakRunning ? "TAKE A BREATH" : "FOCUS TIME"}</Text>
        <Text style={styles.title}>{session.taskTitle}</Text>
        <Text style={styles.subtitle}>
          {completed
            ? "You made space for one thing. That counts."
            : cancelled
              ? "Your progress has been saved."
              : breakRunning
                ? "Let your mind rest before the next step."
                : "One thing at a time."}
        </Text>
      </View>

      {error ? <InlineMessage tone="error">{error}</InlineMessage> : null}

      <View style={styles.timerCard}>
        <Text style={styles.timerLabel}>
          {breakRunning ? "BREAK" : completed ? "SESSION COMPLETE" : running ? "FOCUSING" : "PAUSED"}
        </Text>
        <Text accessibilityLiveRegion="polite" style={styles.timer}>
          {formatTime(breakRunning ? breakSeconds : seconds)}
        </Text>
        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${progress}%` }]} />
        </View>
        <Text style={styles.progressLabel}>
          {Math.floor(elapsedSeconds / 60)} of {session.originalDuration} focus minutes
        </Text>
      </View>

      {breakPrompt ? (
        <View style={styles.promptCard}>
          <Text style={styles.promptTitle}>You’ve focused for an hour.</Text>
          <Text style={styles.subtitle}>
            A short break is ready whenever you are.
          </Text>
          <Button
            title={`Take a ${session.breakDurationMinutes}-minute break`}
            onPress={() =>
              startBreak(session.breakDurationMinutes, "scheduled")
            }
          />
          <Button
            title="Skip and keep going"
            variant="secondary"
            onPress={() => void resumeFocus()}
          />
        </View>
      ) : null}

      {breakRunning ? (
        <Button
          title="Finish break"
          variant="secondary"
          onPress={() => {
            breakSecondsRef.current = 0;
            setBreakRunning(false);
            setBreakSeconds(0);
            if (breakKind === "scheduled") void resumeFocus();
            setBreakKind(null);
          }}
        />
      ) : null}

      {!completed && !cancelled && !breakPrompt && !breakRunning ? (
        <>
          <Button
            title={running ? "Pause focus" : "Resume focus"}
            loading={saving}
            onPress={() => void toggleFocus()}
          />
          {seconds === 0 && session.status !== "completed" && error ? (
            <Button
              title="Retry saving completion"
              variant="secondary"
              loading={saving}
              onPress={() => void saveCompletion()}
            />
          ) : null}
          <Button
            title="End session"
            variant="secondary"
            onPress={() => setShowEndOptions((visible) => !visible)}
          />
        </>
      ) : null}

      {showEndOptions && !completed ? (
        <View style={styles.promptCard}>
          <Text style={styles.promptTitle}>What would you like to do?</Text>
          <Button
            title="Keep focusing"
            variant="secondary"
            onPress={() => setShowEndOptions(false)}
          />
          <Button
            title="Complete this task now"
            loading={saving}
            onPress={() => void endSession("completed")}
          />
          <Button
            title="End and save progress"
            variant="secondary"
            loading={saving}
            onPress={() => void endSession("cancelled")}
          />
        </View>
      ) : null}

      {completed ? (
        <>
          <View style={styles.reflectionCard}>
            <Text style={styles.promptTitle}>How do you feel now?</Text>
            <View style={styles.moodChoices}>
              {afterSessionMoods.map((mood) => (
                <Pressable
                  key={mood.id}
                  accessibilityRole="button"
                  accessibilityState={{ selected: afterMood === mood.id }}
                  onPress={() => setAfterMood(mood.id)}
                  style={[
                    styles.moodChoice,
                    afterMood === mood.id && styles.moodChoiceSelected,
                  ]}
                >
                  <Text style={styles.moodText}>{mood.label}</Text>
                </Pressable>
              ))}
            </View>
            <TextInput
              accessibilityLabel="Optional session reflection"
              maxLength={220}
              multiline
              onChangeText={setReflection}
              placeholder="Anything you’d like to remember about this session?"
              placeholderTextColor={colors.muted}
              style={styles.reflectionInput}
              textAlignVertical="top"
              value={reflection}
            />
          </View>
          <Button
            title="Finish for today"
            loading={savingReflection}
            onPress={() => void finishAfterSession("/dashboard")}
          />
          <Button
            title="Start another check-in"
            variant="secondary"
            loading={savingReflection}
            onPress={() => void finishAfterSession("/mood")}
          />
          {POST_SESSION_BREAK_OPTIONS_MINUTES.map((minutes) => (
            <Button
              key={minutes}
              title={`Take a ${minutes}-minute break`}
              variant="secondary"
              onPress={() => startBreak(minutes, "after-session")}
            />
          ))}
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  heading: {
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  eyebrow: {
    color: colors.accent,
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 2,
  },
  title: {
    color: colors.text,
    fontSize: 26,
    fontWeight: "700",
    lineHeight: 34,
  },
  subtitle: {
    color: colors.muted,
    fontSize: 15,
    lineHeight: 22,
  },
  timerCard: {
    alignItems: "center",
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 22,
    borderWidth: 1,
    gap: spacing.md,
    marginBottom: spacing.lg,
    padding: spacing.xl,
  },
  timerLabel: {
    color: colors.accent,
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 2,
  },
  timer: {
    color: colors.text,
    fontSize: 64,
    fontVariant: ["tabular-nums"],
    fontWeight: "300",
    letterSpacing: -2,
  },
  progressTrack: {
    backgroundColor: colors.border,
    borderRadius: 5,
    height: 7,
    overflow: "hidden",
    width: "100%",
  },
  progressFill: {
    backgroundColor: colors.accent,
    height: "100%",
  },
  progressLabel: {
    color: colors.muted,
    fontSize: 13,
  },
  promptCard: {
    backgroundColor: "#10233a",
    borderColor: "#1d4b77",
    borderRadius: 18,
    borderWidth: 1,
    gap: spacing.md,
    marginBottom: spacing.lg,
    padding: spacing.md,
  },
  promptTitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: "700",
  },
  reflectionCard: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 18,
    borderWidth: 1,
    gap: spacing.md,
    marginBottom: spacing.md,
    padding: spacing.md,
  },
  moodChoices: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
  },
  moodChoice: {
    borderColor: colors.border,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  moodChoiceSelected: {
    backgroundColor: "#172b48",
    borderColor: colors.accent,
  },
  moodText: {
    color: colors.text,
    fontSize: 13,
    fontWeight: "600",
  },
  reflectionInput: {
    backgroundColor: colors.background,
    borderColor: colors.border,
    borderRadius: 12,
    borderWidth: 1,
    color: colors.text,
    minHeight: 88,
    padding: spacing.md,
  },
});
