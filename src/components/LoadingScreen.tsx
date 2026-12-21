import { ActivityIndicator, StyleSheet, Text, View } from "react-native";

import { Button } from "@/components/Button";
import { colors, spacing } from "@/theme/tokens";

interface LoadingScreenProps {
  label: string;
  onRetry?: () => void;
}

export function LoadingScreen({ label, onRetry }: LoadingScreenProps) {
  return (
    <View style={styles.container}>
      {onRetry ? null : <ActivityIndicator color={colors.accent} size="large" />}
      <Text accessibilityLiveRegion="polite" style={styles.label}>
        {label}
      </Text>
      {onRetry ? <Button title="Try again" onPress={onRetry} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    backgroundColor: colors.background,
    flex: 1,
    gap: spacing.md,
    justifyContent: "center",
    padding: spacing.lg,
  },
  label: {
    color: colors.muted,
    fontSize: 16,
    textAlign: "center",
  },
});
