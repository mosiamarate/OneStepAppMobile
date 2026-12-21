import { router } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { colors, spacing } from "@/theme/tokens";

type ProductPath = "/dashboard" | "/history" | "/settings";

export function ProductNavigation() {
  return (
    <View style={styles.container}>
      <Pressable
        accessibilityRole="button"
        onPress={() => router.replace("/dashboard")}
      >
        <Text style={styles.brand}>ONESTEP</Text>
      </Pressable>
      <View style={styles.links}>
        <NavLink label="Home" path="/dashboard" />
        <NavLink label="History" path="/history" />
        <NavLink label="Settings" path="/settings" />
      </View>
    </View>
  );
}

function NavLink({ label, path }: { label: string; path: ProductPath }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.push(path)}
      style={({ pressed }) => [styles.link, pressed && styles.pressed]}
    >
      <Text style={styles.linkText}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: spacing.xl,
  },
  brand: {
    color: colors.accent,
    fontSize: 13,
    fontWeight: "800",
    letterSpacing: 3,
  },
  links: {
    flexDirection: "row",
    gap: spacing.sm,
  },
  link: {
    borderColor: colors.border,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  linkText: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: "600",
  },
  pressed: {
    opacity: 0.65,
  },
});
