import { useState } from "react";
import { router } from "expo-router";
import { signOut } from "@firebase/auth";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";

import { Button } from "@/components/Button";
import { InlineMessage } from "@/components/InlineMessage";
import { ProductNavigation } from "@/components/ProductNavigation";
import { Screen } from "@/components/Screen";
import { getFirebaseServices } from "@/lib/firebase";
import { useAuth } from "@/providers/AuthProvider";
import { requestApi } from "@/services/apiClient";
import { colors, spacing } from "@/theme/tokens";

const confirmationPhrase = "DELETE MY ACCOUNT";

export default function AccountSettingsScreen() {
  const { user } = useAuth();
  const [phrase, setPhrase] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function deleteAccount() {
    if (!user) return;
    if (phrase.trim() !== confirmationPhrase) {
      setError(`Type "${confirmationPhrase}" exactly to confirm.`);
      return;
    }

    setDeleting(true);
    setError(null);
    try {
      await requestApi("/api/account/delete", { method: "POST" }, user);
      const { auth } = getFirebaseServices();
      try {
        await signOut(auth);
      } finally {
        router.replace("/login");
      }
    } catch (deleteError) {
      console.error("Could not delete OneStep account:", deleteError);
      setError(
        deleteError instanceof Error
          ? deleteError.message
          : "We couldn’t delete your account."
      );
    } finally {
      setDeleting(false);
    }
  }

  return (
    <Screen keyboardAware>
      <ProductNavigation />
      <View style={styles.heading}>
        <Text style={styles.eyebrow}>ACCOUNT SECURITY</Text>
        <Text style={styles.title}>Account options.</Text>
        <Text style={styles.subtitle}>
          Account deletion is permanent and cannot be undone.
        </Text>
      </View>

      <View style={styles.dangerCard}>
        <Text style={styles.dangerTitle}>Delete my account</Text>
        <Text style={styles.subtitle}>
          This permanently removes your account and its associated tasks, mood
          check-ins, and focus history.
        </Text>
        {!confirming ? (
          <Button
            title="Continue to account deletion"
            variant="secondary"
            onPress={() => {
              setPhrase("");
              setError(null);
              setConfirming(true);
            }}
          />
        ) : (
          <>
            <Text style={styles.label}>
              Type {confirmationPhrase} to confirm.
            </Text>
            <TextInput
              accessibilityLabel="Account deletion confirmation"
              autoCapitalize="characters"
              onChangeText={setPhrase}
              placeholder={confirmationPhrase}
              placeholderTextColor={colors.muted}
              style={styles.input}
              value={phrase}
            />
            {error ? <InlineMessage tone="error">{error}</InlineMessage> : null}
            <Button
              title="Permanently delete account"
              loading={deleting}
              onPress={() => void deleteAccount()}
            />
            <Pressable
              accessibilityRole="button"
              disabled={deleting}
              onPress={() => setConfirming(false)}
              style={styles.cancel}
            >
              <Text style={styles.cancelText}>Cancel</Text>
            </Pressable>
          </>
        )}
      </View>
      <Button
        title="Back to settings"
        variant="secondary"
        onPress={() => router.replace("/settings")}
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
  dangerCard: {
    backgroundColor: "#281519",
    borderColor: "#7f1d1d",
    borderRadius: 18,
    borderWidth: 1,
    gap: spacing.md,
    marginBottom: spacing.lg,
    padding: spacing.md,
  },
  dangerTitle: {
    color: "#fca5a5",
    fontSize: 19,
    fontWeight: "700",
  },
  label: {
    color: colors.text,
    fontSize: 14,
    fontWeight: "600",
  },
  input: {
    backgroundColor: colors.background,
    borderColor: "#7f1d1d",
    borderRadius: 12,
    borderWidth: 1,
    color: colors.text,
    minHeight: 50,
    paddingHorizontal: spacing.md,
  },
  cancel: {
    alignItems: "center",
    padding: spacing.sm,
  },
  cancelText: {
    color: colors.muted,
    fontSize: 14,
  },
});
