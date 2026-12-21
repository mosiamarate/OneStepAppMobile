import { useEffect, useMemo, useState } from "react";
import { router } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { Button } from "@/components/Button";
import { InlineMessage } from "@/components/InlineMessage";
import { LoadingScreen } from "@/components/LoadingScreen";
import { ProductNavigation } from "@/components/ProductNavigation";
import { Screen } from "@/components/Screen";
import { useAuth } from "@/providers/AuthProvider";
import { getFocusHistory } from "@/services/historyService";
import type { HistoryItem } from "@/types/history";
import { colors, spacing } from "@/theme/tokens";

type HistoryFilter = "all" | "completed" | "interrupted" | "cancelled";

const filters: HistoryFilter[] = ["all", "completed", "interrupted", "cancelled"];

export default function HistoryScreen() {
  const { user } = useAuth();
  const userId = user?.uid;
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<HistoryFilter>("all");

  useEffect(() => {
    let active = true;
    if (!userId) return;
    const currentUserId: string = userId;

    async function loadHistory() {
      setLoading(true);
      setError(null);
      try {
        const items = await getFocusHistory(currentUserId);
        if (active) setHistory(items);
      } catch (loadError) {
        console.error("Could not load focus history:", loadError);
        if (active) setError("We couldn’t load your focus history. Check your connection.");
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadHistory();
    return () => {
      active = false;
    };
  }, [userId]);

  const visibleHistory = useMemo(
    () =>
      filter === "all"
        ? history
        : history.filter((item) => item.status === filter),
    [filter, history]
  );
  const summary = useMemo(
    () => ({
      focusMinutes: Math.round(
        history.reduce((total, item) => total + item.focusedSeconds, 0) / 60
      ),
      completed: history.filter((item) => item.status === "completed").length,
      interrupted: history.filter((item) => item.status === "interrupted").length,
      cancelled: history.filter((item) => item.status === "cancelled").length,
    }),
    [history]
  );

  if (loading) return <LoadingScreen label="Loading your focus history..." />;

  return (
    <Screen>
      <ProductNavigation />
      <View style={styles.heading}>
        <Text style={styles.eyebrow}>HISTORY</Text>
        <Text style={styles.title}>Your focus history.</Text>
        <Text style={styles.subtitle}>
          A calm record of your sessions. Every small step still counts.
        </Text>
      </View>

      <View style={styles.summary}>
        <SummaryCard label="Focus time" value={`${summary.focusMinutes} min`} />
        <SummaryCard label="Completed" value={String(summary.completed)} />
        <SummaryCard label="Interrupted" value={String(summary.interrupted)} />
        <SummaryCard label="Ended early" value={String(summary.cancelled)} />
      </View>

      <View style={styles.filters}>
        {filters.map((value) => (
          <Pressable
            key={value}
            accessibilityRole="button"
            accessibilityState={{ selected: filter === value }}
            onPress={() => setFilter(value)}
            style={[styles.filter, filter === value && styles.filterSelected]}
          >
            <Text
              style={[
                styles.filterText,
                filter === value && styles.filterTextSelected,
              ]}
            >
              {value === "all"
                ? "All"
                : value === "cancelled"
                  ? "Cancelled"
                  : value.charAt(0).toUpperCase() + value.slice(1)}
            </Text>
          </Pressable>
        ))}
      </View>

      {error ? <InlineMessage tone="error">{error}</InlineMessage> : null}
      {!error && visibleHistory.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.cardTitle}>
            {history.length === 0
              ? "No focus sessions yet."
              : `No ${filter} sessions found.`}
          </Text>
          <Text style={styles.subtitle}>
            {history.length === 0
              ? "Complete your first focus session and your progress will appear here."
              : "Try another filter to see more of your progress."}
          </Text>
          <Button
            title="Start a check-in"
            onPress={() => router.push("/mood")}
          />
        </View>
      ) : (
        visibleHistory.map((item) => (
          <HistoryCard key={item.id} item={item} />
        ))
      )}
    </Screen>
  );
}

function SummaryCard({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.summaryCard}>
      <Text style={styles.summaryLabel}>{label}</Text>
      <Text style={styles.summaryValue}>{value}</Text>
    </View>
  );
}

function HistoryCard({ item }: { item: HistoryItem }) {
  const statusColor =
    item.status === "completed"
      ? colors.success
      : item.status === "interrupted"
        ? "#fbbf24"
        : colors.muted;

  return (
    <View style={styles.card}>
      <Text style={styles.date}>
        {item.dateLabel} · {item.timeLabel}
      </Text>
      <Text style={styles.cardTitle}>{item.taskTitle}</Text>
      <View style={styles.chips}>
        <Text style={styles.chip}>{item.durationMinutes} min focused</Text>
        <Text style={[styles.chip, { color: statusColor }]}>{item.status}</Text>
        {item.afterMoodLabel ? (
          <Text style={styles.chip}>{item.afterMoodLabel}</Text>
        ) : null}
      </View>
      {item.status === "interrupted" ? (
        <Text style={styles.body}>
          {Math.ceil(item.remainingSeconds / 60)} min remaining
        </Text>
      ) : null}
      {item.interruptionCount > 0 ? (
        <Text style={styles.body}>Interruptions: {item.interruptionCount}</Text>
      ) : null}
      {item.reflection ? <Text style={styles.reflection}>{item.reflection}</Text> : null}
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
    fontSize: 14,
    lineHeight: 21,
  },
  summary: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  summaryCard: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 14,
    borderWidth: 1,
    flexBasis: "47%",
    flexGrow: 1,
    gap: spacing.xs,
    padding: spacing.md,
  },
  summaryLabel: {
    color: colors.muted,
    fontSize: 12,
  },
  summaryValue: {
    color: colors.text,
    fontSize: 19,
    fontWeight: "700",
  },
  filters: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.xs,
    marginBottom: spacing.md,
  },
  filter: {
    borderColor: colors.border,
    borderRadius: 20,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  filterSelected: {
    backgroundColor: colors.accent,
    borderColor: colors.accent,
  },
  filterText: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: "600",
  },
  filterTextSelected: {
    color: colors.background,
  },
  empty: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 18,
    borderWidth: 1,
    gap: spacing.md,
    padding: spacing.lg,
  },
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 18,
    borderWidth: 1,
    gap: spacing.sm,
    marginBottom: spacing.md,
    padding: spacing.md,
  },
  date: {
    color: colors.muted,
    fontSize: 12,
  },
  cardTitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: "700",
  },
  chips: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
  },
  chip: {
    color: colors.accent,
    fontSize: 12,
    fontWeight: "600",
    textTransform: "capitalize",
  },
  body: {
    color: colors.muted,
    fontSize: 13,
  },
  reflection: {
    borderLeftColor: colors.border,
    borderLeftWidth: 2,
    color: colors.muted,
    fontSize: 14,
    fontStyle: "italic",
    paddingLeft: spacing.md,
  },
});
