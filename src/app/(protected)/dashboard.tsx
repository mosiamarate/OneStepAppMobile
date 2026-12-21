import { useCallback, useEffect, useMemo, useState } from "react";
import { router, type Href } from "expo-router";
import { StyleSheet, Text, View } from "react-native";

import { Button } from "@/components/Button";
import { InlineMessage } from "@/components/InlineMessage";
import { LoadingScreen } from "@/components/LoadingScreen";
import { ProductNavigation } from "@/components/ProductNavigation";
import { Screen } from "@/components/Screen";
import { logoutUser, getAuthErrorMessage } from "@/features/auth/authService";
import {
  emptyStats,
  getDashboardStats,
  type MobileDashboardStats,
} from "@/services/dashboardService";
import { useAuth } from "@/providers/AuthProvider";
import { colors, spacing } from "@/theme/tokens";

function getGreeting(hour: number): string {
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

function formatDuration(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = Math.round(minutes % 60);
  if (hours === 0) return `${remainingMinutes} min`;
  if (remainingMinutes === 0) return `${hours} hr`;
  return `${hours} hr ${remainingMinutes} min`;
}

export default function DashboardScreen() {
  const { user } = useAuth();
  const userId = user?.uid;
  const [stats, setStats] = useState<MobileDashboardStats>(emptyStats);
  const [statsLoading, setStatsLoading] = useState(true);
  const [statsError, setStatsError] = useState<string | null>(null);
  const [logoutError, setLogoutError] = useState<string | null>(null);
  const [loggingOut, setLoggingOut] = useState(false);

  const name = useMemo(() => {
    const displayName = user?.displayName?.trim();
    return displayName?.split(/\s+/)[0] || user?.email?.split("@")[0] || "there";
  }, [user?.displayName, user?.email]);

  const loadStats = useCallback(async () => {
    if (!userId) return;
    try {
      setStats(await getDashboardStats(userId));
      setStatsError(null);
    } catch (loadError) {
      console.error("Could not load OneStep dashboard:", loadError);
      setStatsError("We couldn’t load your dashboard data. Check your connection and Firestore access.");
    } finally {
      setStatsLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    if (!userId) return;
    let active = true;

    void getDashboardStats(userId)
      .then((nextStats) => {
        if (!active) return;
        setStats(nextStats);
        setStatsError(null);
      })
      .catch((loadError: unknown) => {
        console.error("Could not load OneStep dashboard:", loadError);
        if (active) {
          setStatsError(
            "We couldn’t load your dashboard data. Check your connection and Firestore access."
          );
        }
      })
      .finally(() => {
        if (active) setStatsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [userId]);

  async function handleLogout() {
    setLogoutError(null);
    setLoggingOut(true);
    try {
      await logoutUser();
      router.replace("/login");
    } catch (error) {
      setLogoutError(getAuthErrorMessage(error));
    } finally {
      setLoggingOut(false);
    }
  }

  if (statsLoading) {
    return <LoadingScreen label="Loading your OneStep dashboard..." />;
  }

  const unfinished = stats.unfinishedSession;
  const primaryPath: Href = unfinished
    ? { pathname: "/focus", params: { sessionId: unfinished.id } }
    : stats.latestMood
      ? "/task"
      : "/mood";
  const primaryLabel = unfinished
    ? "Resume focus"
    : stats.latestMood
      ? "Choose one task"
      : "Start check-in";

  return (
    <Screen>
      <ProductNavigation />
      <View style={styles.heading}>
        <Text style={styles.eyebrow}>YOUR NEXT STEP</Text>
        <Text style={styles.title}>
          {getGreeting(new Date().getHours())}, {name}.
        </Text>
        <Text style={styles.subtitle}>
          Start calmly. Check in with yourself, choose one task, and focus gently.
        </Text>
      </View>

      {statsError ? (
        <InlineMessage tone="error">{statsError}</InlineMessage>
      ) : (
        <>
          {unfinished ? (
            <View style={styles.resumeCard}>
              <Text style={styles.cardEyebrow}>YOUR FOCUS SESSION IS STILL HERE</Text>
              <Text style={styles.cardTitle}>{unfinished.taskTitle}</Text>
              <Text style={styles.body}>
                {formatDuration(Math.ceil(unfinished.remainingTime / 60))} remaining.
                You don’t have to start over.
              </Text>
              <Button
                title="Resume focus"
                onPress={() => router.push(primaryPath)}
              />
            </View>
          ) : (
            <View style={styles.nextCard}>
              <Text style={styles.cardEyebrow}>YOUR NEXT STEP</Text>
              <Text style={styles.cardTitle}>
                {stats.activeTask?.title ?? "What would you like to focus on?"}
              </Text>
              <Text style={styles.body}>
                {stats.activeTask
                  ? `${formatDuration(stats.activeTask.durationMinutes)} session`
                  : "Choose one clear task and give it your attention."}
              </Text>
              <Button
                title={primaryLabel}
                onPress={() => router.push(primaryPath)}
              />
              {!stats.latestMood ? (
                <Button
                  title="Choose a task without checking in"
                  variant="secondary"
                  onPress={() => router.push("/task")}
                />
              ) : null}
            </View>
          )}

          <View style={styles.statsGrid}>
            <Stat label="Today’s mood" value={stats.latestMood?.label ?? "Not checked in"} />
            <Stat label="Focus time" value={`${stats.focusMinutesToday} min`} />
            <Stat label="Tasks completed" value={String(stats.completedTasksToday)} />
            <Stat label="Focus sessions" value={String(stats.focusSessionsToday)} />
          </View>

          <View style={styles.lastFocusCard}>
            <Text style={styles.cardEyebrow}>LAST FOCUS</Text>
            <Text style={styles.cardTitle}>
              {stats.lastFocusTask ?? "Every small step still counts."}
            </Text>
            <Text style={styles.body}>
              {stats.lastFocusTask
                ? "You made time for one thing."
                : "Your completed sessions will appear here."}
            </Text>
          </View>
        </>
      )}

      {logoutError ? <InlineMessage tone="error">{logoutError}</InlineMessage> : null}
      {statsError ? (
        <Button
          title="Try loading again"
          variant="secondary"
          onPress={() => {
            setStatsLoading(true);
            void loadStats();
          }}
        />
      ) : null}
      <Button
        title="Sign out"
        variant="secondary"
        loading={loggingOut}
        onPress={() => void handleLogout()}
      />
    </Screen>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={styles.statValue}>{value}</Text>
    </View>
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
    fontSize: 30,
    fontWeight: "700",
  },
  subtitle: {
    color: colors.muted,
    fontSize: 15,
    lineHeight: 22,
  },
  resumeCard: {
    backgroundColor: "#10233a",
    borderColor: "#1d4b77",
    borderRadius: 18,
    borderWidth: 1,
    gap: spacing.md,
    marginBottom: spacing.md,
    padding: spacing.md,
  },
  nextCard: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 18,
    borderWidth: 1,
    gap: spacing.md,
    marginBottom: spacing.md,
    padding: spacing.md,
  },
  cardEyebrow: {
    color: colors.accent,
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 1.5,
  },
  cardTitle: {
    color: colors.text,
    fontSize: 19,
    fontWeight: "700",
    lineHeight: 26,
  },
  body: {
    color: colors.muted,
    fontSize: 14,
    lineHeight: 21,
  },
  statsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  stat: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 14,
    borderWidth: 1,
    flexBasis: "48%",
    flexGrow: 1,
    gap: spacing.xs,
    minHeight: 88,
    padding: spacing.md,
  },
  statLabel: {
    color: colors.muted,
    fontSize: 12,
  },
  statValue: {
    color: colors.text,
    fontSize: 18,
    fontWeight: "700",
  },
  lastFocusCard: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 18,
    borderWidth: 1,
    gap: spacing.sm,
    marginBottom: spacing.md,
    padding: spacing.md,
  },
});
