import { Redirect, router } from "expo-router";
import { StyleSheet, Text, View } from "react-native";

import { Button } from "@/components/Button";
import { Screen } from "@/components/Screen";
import { LoadingScreen } from "@/components/LoadingScreen";
import { useAuth } from "@/providers/AuthProvider";
import { getAuthDestination } from "@/features/auth/authPolicy";
import { colors, spacing } from "@/theme/tokens";

export default function IndexRoute() {
  const { user, loading, error, refreshUser } = useAuth();

  if (loading) {
    return <LoadingScreen label="Loading OneStep..." />;
  }

  if (error) {
    return <LoadingScreen label={error} onRetry={() => void refreshUser()} />;
  }

  if (user) {
    return <Redirect href={getAuthDestination(user)} />;
  }

  return (
    <Screen>
      <View style={styles.hero}>
        <Text style={styles.brand}>ONESTEP</Text>
        <Text style={styles.title}>
          Slow down, relax, and focus on one task at a time.
        </Text>
        <Text style={styles.subtitle}>
          When everything feels like a lot, start smaller. Check in with
          yourself, choose one next step, and focus at your own pace.
        </Text>
        <Button title="Get started" onPress={() => router.push("/signup")} />
        <Button
          title="I already have an account"
          variant="secondary"
          onPress={() => router.push("/login")}
        />
      </View>

      <View style={styles.preview}>
        <Text style={styles.eyebrow}>A MOMENT FOR YOURSELF</Text>
        <Text style={styles.previewTitle}>Start where you are.</Text>
        <Text style={styles.copy}>Today, I feel a little tired.</Text>
        <View style={styles.task}>
          <Text style={styles.eyebrow}>ONE THING TO FOCUS ON</Text>
          <Text style={styles.taskTitle}>Review my notes for 25 minutes</Text>
        </View>
        <Text style={styles.timer}>25:00</Text>
        <Text style={styles.copy}>One thing at a time.</Text>
      </View>

      <View style={styles.steps}>
        <Text style={styles.sectionTitle}>A calmer way to get things done.</Text>
        <Step number="01" title="Check in" text="Notice how you feel, without pressure to change it." />
        <Step number="02" title="Choose one thing" text="Name the next task that feels manageable." />
        <Step number="03" title="Find your focus" text="Set a pace that works for you and begin." />
      </View>
    </Screen>
  );
}

function Step({ number, title, text }: { number: string; title: string; text: string }) {
  return (
    <View style={styles.step}>
      <Text style={styles.stepNumber}>{number}</Text>
      <View style={styles.stepCopy}>
        <Text style={styles.stepTitle}>{title}</Text>
        <Text style={styles.copy}>{text}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: {
    gap: spacing.md,
    marginBottom: spacing.xl,
    marginTop: spacing.md,
  },
  brand: {
    color: colors.accent,
    fontSize: 13,
    fontWeight: "800",
    letterSpacing: 4,
  },
  title: {
    color: colors.text,
    fontSize: 34,
    fontWeight: "700",
    lineHeight: 41,
  },
  subtitle: {
    color: colors.muted,
    fontSize: 16,
    lineHeight: 24,
  },
  preview: {
    alignItems: "center",
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 22,
    borderWidth: 1,
    gap: spacing.sm,
    marginBottom: spacing.xl,
    padding: spacing.lg,
  },
  eyebrow: {
    color: colors.accent,
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 1.7,
  },
  previewTitle: {
    color: colors.text,
    fontSize: 23,
    fontWeight: "700",
  },
  copy: {
    color: colors.muted,
    fontSize: 14,
    lineHeight: 21,
    textAlign: "center",
  },
  task: {
    alignSelf: "stretch",
    backgroundColor: colors.background,
    borderRadius: 14,
    gap: spacing.sm,
    marginTop: spacing.sm,
    padding: spacing.md,
  },
  taskTitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: "600",
  },
  timer: {
    color: colors.text,
    fontSize: 52,
    fontWeight: "300",
    letterSpacing: -2,
    marginTop: spacing.sm,
  },
  steps: {
    gap: spacing.md,
  },
  sectionTitle: {
    color: colors.text,
    fontSize: 23,
    fontWeight: "700",
    marginBottom: spacing.sm,
  },
  step: {
    alignItems: "flex-start",
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 16,
    borderWidth: 1,
    flexDirection: "row",
    gap: spacing.md,
    padding: spacing.md,
  },
  stepNumber: {
    color: colors.accent,
    fontSize: 14,
    fontWeight: "800",
  },
  stepCopy: {
    flex: 1,
    gap: spacing.xs,
  },
  stepTitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: "700",
  },
});
