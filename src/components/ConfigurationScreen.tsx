import { StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { colors, spacing } from "@/theme/tokens";

export function ConfigurationScreen({ errors }: { errors: string[] }) {
  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.content}>
        <Text style={styles.title}>OneStep needs configuration</Text>
        <Text style={styles.description}>
          Add the public Firebase settings and API base URL to the project root&apos;s .env.local file, then restart Expo.
        </Text>
        {errors.map((error) => (
          <Text key={error} style={styles.error}>
            {error}
          </Text>
        ))}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    backgroundColor: colors.background,
    flex: 1,
  },
  content: {
    alignSelf: "center",
    gap: spacing.md,
    justifyContent: "center",
    maxWidth: 560,
    padding: spacing.lg,
    flex: 1,
    width: "100%",
  },
  title: {
    color: colors.text,
    fontSize: 26,
    fontWeight: "700",
  },
  description: {
    color: colors.muted,
    fontSize: 16,
    lineHeight: 23,
  },
  error: {
    color: colors.danger,
    fontSize: 14,
  },
});
