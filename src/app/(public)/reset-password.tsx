import { useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";

import { Button } from "@/components/Button";
import { InlineMessage } from "@/components/InlineMessage";
import { resetPasswordWithCode } from "@/features/auth/authService";
import { colors, spacing } from "@/theme/tokens";

export default function ResetPasswordScreen() {
  const params = useLocalSearchParams<{ email?: string }>();
  const paramEmail = Array.isArray(params.email) ? params.email[0] : params.email;
  const [email, setEmail] = useState(paramEmail ?? "");
  const [otp, setOtp] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function resetPassword() {
    setError(null);
    setMessage(null);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("Enter a valid email address.");
      return;
    }
    if (!/^\d{6}$/.test(otp)) {
      setError("Enter the six-digit code from your email.");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setSaving(true);
    try {
      await resetPasswordWithCode(email, otp, password);
      setMessage("Your password has been updated. You can now sign in.");
      setPassword("");
      setConfirmPassword("");
    } catch (resetError) {
      setError(
        resetError instanceof Error
          ? resetError.message
          : "Unable to reset password with that code."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "right", "bottom", "left"]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={styles.flex}
      >
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.form}>
            <Text style={styles.brand}>ONESTEP</Text>
            <Text style={styles.title}>Choose a new password</Text>
            <Text style={styles.subtitle}>
              Enter the code sent to your email address.
            </Text>
            {error ? <InlineMessage tone="error">{error}</InlineMessage> : null}
            {message ? <InlineMessage tone="success">{message}</InlineMessage> : null}

            <Text style={styles.label}>Email address</Text>
            <TextInput
              accessibilityLabel="Email address"
              autoCapitalize="none"
              autoComplete="email"
              autoCorrect={false}
              keyboardType="email-address"
              onChangeText={setEmail}
              placeholder="you@example.com"
              placeholderTextColor={colors.muted}
              style={styles.input}
              textContentType="emailAddress"
              value={email}
            />

            <Text style={styles.label}>Six-digit reset code</Text>
            <TextInput
              accessibilityLabel="Six-digit reset code"
              autoComplete="one-time-code"
              keyboardType="number-pad"
              maxLength={6}
              onChangeText={(value) => setOtp(value.replace(/\D/g, ""))}
              placeholder="000000"
              placeholderTextColor={colors.muted}
              style={[styles.input, styles.otp]}
              value={otp}
            />

            <Text style={styles.label}>New password</Text>
            <TextInput
              accessibilityLabel="New password"
              autoCapitalize="none"
              autoComplete="new-password"
              onChangeText={setPassword}
              placeholder="At least 6 characters"
              placeholderTextColor={colors.muted}
              secureTextEntry
              style={styles.input}
              textContentType="newPassword"
              value={password}
            />

            <Text style={styles.label}>Confirm password</Text>
            <TextInput
              accessibilityLabel="Confirm new password"
              autoCapitalize="none"
              autoComplete="new-password"
              onChangeText={setConfirmPassword}
              placeholder="Enter the new password again"
              placeholderTextColor={colors.muted}
              secureTextEntry
              style={styles.input}
              textContentType="newPassword"
              value={confirmPassword}
            />

            <Button
              title="Update password"
              loading={saving}
              onPress={() => void resetPassword()}
            />
            {message ? (
              <Button
                title="Back to login"
                variant="secondary"
                onPress={() => router.replace("/login")}
              />
            ) : null}
            <Pressable
              accessibilityRole="button"
              onPress={() =>
                router.replace(`/forgot-password?email=${encodeURIComponent(email.trim())}`)
              }
              style={styles.linkButton}
            >
              <Text style={styles.link}>Request another code</Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    backgroundColor: colors.background,
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
    justifyContent: "center",
    padding: spacing.lg,
  },
  form: {
    alignSelf: "center",
    gap: spacing.md,
    maxWidth: 440,
    width: "100%",
  },
  brand: {
    color: colors.accent,
    fontSize: 13,
    fontWeight: "800",
    letterSpacing: 4,
  },
  title: {
    color: colors.text,
    fontSize: 30,
    fontWeight: "700",
    marginTop: spacing.sm,
  },
  subtitle: {
    color: colors.muted,
    fontSize: 16,
    lineHeight: 23,
  },
  label: {
    color: colors.text,
    fontSize: 14,
    fontWeight: "600",
  },
  input: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 12,
    borderWidth: 1,
    color: colors.text,
    fontSize: 16,
    minHeight: 52,
    paddingHorizontal: spacing.md,
  },
  otp: {
    fontSize: 22,
    letterSpacing: 8,
    textAlign: "center",
  },
  linkButton: {
    alignItems: "center",
    padding: spacing.sm,
  },
  link: {
    color: colors.accent,
    fontSize: 14,
    fontWeight: "600",
  },
});
