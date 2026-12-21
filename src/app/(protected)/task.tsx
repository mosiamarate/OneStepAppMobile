import { useState } from "react";
import { router } from "expo-router";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  serverTimestamp,
} from "firebase/firestore";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";

import { Button } from "@/components/Button";
import { InlineMessage } from "@/components/InlineMessage";
import { ProductNavigation } from "@/components/ProductNavigation";
import { Screen } from "@/components/Screen";
import {
  BREAK_INTERVAL_MINUTES,
  BREAK_OPTIONS_MINUTES,
  DEFAULT_FOCUS_MINUTES,
  MAX_FOCUS_MINUTES,
} from "@/constants/focus";
import { getFirebaseServices } from "@/lib/firebase";
import { useAuth } from "@/providers/AuthProvider";
import {
  createFocusSession,
  findUnfinishedFocusSession,
} from "@/services/focusSessionService";
import { colors, spacing } from "@/theme/tokens";

const presets = [10, 25, 45, 90];

export default function TaskScreen() {
  const { user } = useAuth();
  const [title, setTitle] = useState("");
  const [duration, setDuration] = useState(String(DEFAULT_FOCUS_MINUTES));
  const [breakDuration, setBreakDuration] = useState<number>(
    BREAK_OPTIONS_MINUTES[0]
  );
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const selectedDuration = Number(duration);

  async function startFocus() {
    const trimmedTitle = title.trim();
    if (!user) {
      setError("Sign in again before starting a focus session.");
      return;
    }
    if (trimmedTitle.length < 3) {
      setError("Your task is too short. Add a little more detail.");
      return;
    }
    if (trimmedTitle.length > 100) {
      setError("Keep your task under 100 characters.");
      return;
    }
    if (
      !Number.isInteger(selectedDuration) ||
      selectedDuration < 1 ||
      selectedDuration > MAX_FOCUS_MINUTES
    ) {
      setError("Choose a focus time between 1 minute and 24 hours.");
      return;
    }

    setError(null);
    setSaving(true);
    let taskId: string | null = null;
    try {
      const unfinished = await findUnfinishedFocusSession(user.uid);
      if (unfinished) {
        setError("Resume or end your unfinished focus session before starting another.");
        return;
      }

      const { db } = getFirebaseServices();
      const taskRef = await addDoc(collection(db, "tasks"), {
        userId: user.uid,
        title: trimmedTitle,
        durationMinutes: selectedDuration,
        completed: false,
        status: "active",
        createdAt: serverTimestamp(),
      });
      taskId = taskRef.id;

      const session = await createFocusSession({
        userId: user.uid,
        taskId,
        taskTitle: trimmedTitle,
        durationMinutes: selectedDuration,
        breakDurationMinutes: breakDuration,
      });
      router.replace(`/focus?sessionId=${session.id}`);
    } catch (startError) {
      console.error("Could not start focus session:", startError);
      if (taskId) {
        try {
          const { db } = getFirebaseServices();
          await deleteDoc(doc(db, "tasks", taskId));
        } catch (rollbackError) {
          console.error("Could not remove the incomplete task record:", rollbackError);
        }
      }
      setError(
        startError instanceof Error
          ? startError.message
          : "We couldn’t start your focus session. Please try again."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <Screen keyboardAware>
      <ProductNavigation />
      <View style={styles.intro}>
        <Text style={styles.eyebrow}>ONE TASK</Text>
        <Text style={styles.title}>What’s one small task you want to focus on?</Text>
        <Text style={styles.subtitle}>
          You don’t need to plan your whole day. Choose the next gentle step.
        </Text>
      </View>

      {error ? <InlineMessage tone="error">{error}</InlineMessage> : null}

      <View style={styles.card}>
        <Text style={styles.label}>Your focus task</Text>
        <TextInput
          accessibilityLabel="Your focus task"
          maxLength={100}
          multiline
          onChangeText={setTitle}
          placeholder="Example: Review my notes for 25 minutes"
          placeholderTextColor={colors.muted}
          style={styles.taskInput}
          textAlignVertical="top"
          value={title}
        />
        <Text style={styles.counter}>{title.length}/100</Text>

        <Text style={styles.sectionTitle}>Choose your focus time</Text>
        <Text style={styles.help}>Pick what feels realistic for your energy.</Text>
        <View style={styles.presets}>
          {presets.map((minutes) => (
            <Pressable
              key={minutes}
              accessibilityRole="button"
              accessibilityState={{ selected: selectedDuration === minutes }}
              onPress={() => setDuration(String(minutes))}
              style={[
                styles.preset,
                selectedDuration === minutes && styles.presetSelected,
              ]}
            >
              <Text
                style={[
                  styles.presetText,
                  selectedDuration === minutes && styles.presetTextSelected,
                ]}
              >
                {minutes < 60 ? `${minutes} min` : `${minutes / 60} hr ${minutes % 60 ? `${minutes % 60} min` : ""}`}
              </Text>
            </Pressable>
          ))}
        </View>

        <Text style={styles.label}>Custom time in minutes (1–1440)</Text>
        <TextInput
          accessibilityLabel="Focus duration in minutes"
          keyboardType="number-pad"
          maxLength={4}
          onChangeText={setDuration}
          style={styles.durationInput}
          value={duration}
        />

        {selectedDuration >= BREAK_INTERVAL_MINUTES ? (
          <View style={styles.breakSection}>
            <Text style={styles.label}>Break after each hour of focus</Text>
            <Text style={styles.help}>
              You can take a short break when a full hour is complete.
            </Text>
            <View style={styles.presets}>
              {BREAK_OPTIONS_MINUTES.map((minutes) => (
                <Pressable
                  key={minutes}
                  accessibilityRole="button"
                  accessibilityState={{ selected: breakDuration === minutes }}
                  onPress={() => setBreakDuration(minutes)}
                  style={[
                    styles.preset,
                    breakDuration === minutes && styles.presetSelected,
                  ]}
                >
                  <Text
                    style={[
                      styles.presetText,
                      breakDuration === minutes && styles.presetTextSelected,
                    ]}
                  >
                    {minutes} min
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>
        ) : null}
      </View>

      <Button
        title="Start focus session"
        loading={saving}
        onPress={() => void startFocus()}
      />
      <Button
        title="Back to dashboard"
        variant="secondary"
        onPress={() => router.replace("/dashboard")}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  intro: {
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
    fontSize: 29,
    fontWeight: "700",
    lineHeight: 36,
  },
  subtitle: {
    color: colors.muted,
    fontSize: 15,
    lineHeight: 22,
  },
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 20,
    borderWidth: 1,
    gap: spacing.sm,
    marginBottom: spacing.lg,
    padding: spacing.md,
  },
  label: {
    color: colors.text,
    fontSize: 14,
    fontWeight: "600",
  },
  taskInput: {
    backgroundColor: colors.background,
    borderColor: colors.border,
    borderRadius: 14,
    borderWidth: 1,
    color: colors.text,
    fontSize: 16,
    minHeight: 88,
    padding: spacing.md,
  },
  counter: {
    color: colors.muted,
    fontSize: 12,
    textAlign: "right",
  },
  sectionTitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: "700",
    marginTop: spacing.md,
  },
  help: {
    color: colors.muted,
    fontSize: 13,
    lineHeight: 19,
  },
  presets: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
    marginVertical: spacing.sm,
  },
  preset: {
    alignItems: "center",
    backgroundColor: colors.background,
    borderColor: colors.border,
    borderRadius: 12,
    borderWidth: 1,
    justifyContent: "center",
    minHeight: 44,
    paddingHorizontal: spacing.md,
  },
  presetSelected: {
    backgroundColor: "#172b48",
    borderColor: colors.accent,
  },
  presetText: {
    color: colors.muted,
    fontSize: 14,
    fontWeight: "600",
  },
  presetTextSelected: {
    color: colors.text,
  },
  durationInput: {
    backgroundColor: colors.background,
    borderColor: colors.border,
    borderRadius: 12,
    borderWidth: 1,
    color: colors.text,
    fontSize: 16,
    minHeight: 48,
    paddingHorizontal: spacing.md,
  },
  breakSection: {
    gap: spacing.xs,
    marginTop: spacing.md,
  },
});
