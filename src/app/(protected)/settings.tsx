import { router } from "expo-router";
import { StyleSheet, Text, View } from "react-native";

import { Button } from "@/components/Button";
import { ProductNavigation } from "@/components/ProductNavigation";
import { Screen } from "@/components/Screen";
import { useAuth } from "@/providers/AuthProvider";
import { colors, spacing } from "@/theme/tokens";

export default function SettingsScreen() {
  const { user } = useAuth();

  return (
    <Screen>
      <ProductNavigation />
      <View style={styles.heading}>
        <Text style={styles.eyebrow}>SETTINGS</Text>
        <Text style={styles.title}>Your account.</Text>
        <Text style={styles.subtitle}>
          Manage your profile, privacy, and account details.
        </Text>
      </View>
      <View style={styles.card}>
        <Text style={styles.cardTitle}>{user?.displayName || "OneStep User"}</Text>
        <Text style={styles.subtitle}>{user?.email}</Text>
      </View>
      <Button
        title="Profile"
        onPress={() => router.push("/settings/profile")}
      />
      <Button
        title="Data & privacy"
        variant="secondary"
        onPress={() => router.push("/settings/data")}
      />
      <Button
        title="Account security"
        variant="secondary"
        onPress={() => router.push("/settings/account")}
      />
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
    fontSize: 30,
    fontWeight: "700",
  },
  subtitle: {
    color: colors.muted,
    fontSize: 14,
    lineHeight: 21,
  },
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 16,
    borderWidth: 1,
    gap: spacing.xs,
    marginBottom: spacing.lg,
    padding: spacing.md,
  },
  cardTitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: "700",
  },
});
