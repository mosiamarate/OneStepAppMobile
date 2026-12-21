import { useState } from "react";
import { router } from "expo-router";
import {
  collection,
  addDoc,
  serverTimestamp,
} from "firebase/firestore";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";

import { Button } from "@/components/Button";
import { InlineMessage } from "@/components/InlineMessage";
import { ProductNavigation } from "@/components/ProductNavigation";
import { Screen } from "@/components/Screen";
import { moods, type MoodId } from "@/constants/moods";
import { useAuth } from "@/providers/AuthProvider";
import { getFirebaseServices } from "@/lib/firebase";
import { colors, spacing } from "@/theme/tokens";

export default function MoodScreen() {
  const { user } = useAuth();
  const [selectedMood, setSelectedMood] = useState<MoodId | null>(null);
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const selected = moods.find((mood) => mood.id === selectedMood);
  const canContinue = Boolean(selectedMood || note.trim());

  async function saveCheckIn() {
    if (!user) {
      setError("Sign in again before saving your check-in.");
      return;
    }
    if (!canContinue) {
      setError("Choose how you feel or add a short note.");
      return;
    }

    setError(null);
    setSaving(true);
    try {
      const { db } = getFirebaseServices();
      await addDoc(collection(db, "moods"), {
        userId: user.uid,
        mood: selectedMood ?? "custom",
        moodLabel: selected?.label ?? "Custom reflection",
        note: note.trim(),
        phase: "before_focus",
        createdAt: serverTimestamp(),
      });
      router.push("/task");
    } catch (saveError) {
      console.error("Could not save mood check-in:", saveError);
      setError("We couldn’t save your check-in. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Screen keyboardAware>
      <ProductNavigation />
      <View style={styles.intro}>
        <Text style={styles.eyebrow}>DAILY CHECK-IN</Text>
        <Text style={styles.title}>How are you feeling today?</Text>
        <Text style={styles.subtitle}>
          No pressure. Take a moment to notice where you are before choosing one
          task.
        </Text>
      </View>

      {error ? <InlineMessage tone="error">{error}</InlineMessage> : null}

      <View style={styles.moods}>
        {moods.map((mood) => {
          const active = selectedMood === mood.id;
          return (
            <Pressable
              key={mood.id}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              onPress={() => setSelectedMood(mood.id)}
              style={[styles.moodCard, active && styles.moodCardSelected]}
            >
              <Text style={styles.symbol}>{mood.symbol}</Text>
              <Text style={styles.moodTitle}>{mood.label}</Text>
              <Text style={styles.moodDescription}>{mood.description}</Text>
            </Pressable>
          );
        })}
      </View>

      {selected ? (
        <View style={styles.response}>
          <Text style={styles.responseText}>{selected.response}</Text>
        </View>
      ) : null}

      <View style={styles.field}>
        <Text style={styles.label}>Add a short note (optional)</Text>
        <TextInput
          accessibilityLabel="Optional mood note"
          multiline
          maxLength={220}
          onChangeText={setNote}
          placeholder="I feel tired, but I want to do one small thing today."
          placeholderTextColor={colors.muted}
          style={styles.input}
          textAlignVertical="top"
          value={note}
        />
        <Text style={styles.counter}>{note.length}/220</Text>
      </View>

      <Button
        title="Continue to one task"
        disabled={!canContinue}
        loading={saving}
        onPress={() => void saveCheckIn()}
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
    fontSize: 30,
    fontWeight: "700",
  },
  subtitle: {
    color: colors.muted,
    fontSize: 15,
    lineHeight: 22,
  },
  moods: {
    gap: spacing.sm,
  },
  moodCard: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 16,
    borderWidth: 1,
    gap: spacing.xs,
    padding: spacing.md,
  },
  moodCardSelected: {
    backgroundColor: "#172b48",
    borderColor: colors.accent,
  },
  symbol: {
    color: colors.accent,
    fontSize: 24,
    fontWeight: "700",
  },
  moodTitle: {
    color: colors.text,
    fontSize: 17,
    fontWeight: "700",
  },
  moodDescription: {
    color: colors.muted,
    fontSize: 14,
  },
  response: {
    backgroundColor: "#10233a",
    borderColor: "#1d4b77",
    borderRadius: 14,
    borderWidth: 1,
    marginTop: spacing.md,
    padding: spacing.md,
  },
  responseText: {
    color: "#bfdbfe",
    fontSize: 14,
    lineHeight: 21,
    textAlign: "center",
  },
  field: {
    gap: spacing.sm,
    marginVertical: spacing.lg,
  },
  label: {
    color: colors.text,
    fontSize: 14,
    fontWeight: "600",
  },
  input: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 14,
    borderWidth: 1,
    color: colors.text,
    fontSize: 16,
    minHeight: 96,
    padding: spacing.md,
  },
  counter: {
    color: colors.muted,
    fontSize: 12,
    textAlign: "right",
  },
});
