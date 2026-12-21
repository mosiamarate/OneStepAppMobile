import { StyleSheet, Text, View } from "react-native";

import { colors, spacing } from "@/theme/tokens";

interface InlineMessageProps {
  children: string;
  tone?: "error" | "success" | "info";
}

export function InlineMessage({ children, tone = "info" }: InlineMessageProps) {
  const messageColor =
    tone === "error" ? colors.danger : tone === "success" ? colors.success : colors.muted;

  return (
    <View
      accessibilityRole={tone === "error" ? "alert" : "text"}
      style={[styles.container, { borderColor: messageColor }]}
    >
      <Text style={[styles.text, { color: messageColor }]}>{children}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    padding: spacing.md,
  },
  text: {
    fontSize: 14,
    lineHeight: 20,
  },
});
