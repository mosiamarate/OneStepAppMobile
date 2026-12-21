import { useState } from "react";
import { Redirect, router } from "expo-router";
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { Button } from "@/components/Button";
import { InlineMessage } from "@/components/InlineMessage";
import { LoadingScreen } from "@/components/LoadingScreen";
import {
  getAuthErrorMessage,
  logoutUser,
  sendVerificationCode,
  verifyEmailCode,
} from "@/features/auth/authService";
import { useAuth } from "@/providers/AuthProvider";
import { colors, spacing } from "@/theme/tokens";

export default function VerifyEmailScreen() {
  const { user, loading, error: authError, refreshUser } = useAuth();
  const [otp, setOtp] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  if (loading) {
    return <LoadingScreen label="Checking your account..." />;
  }

  if (authError) {
    return <LoadingScreen label={authError} onRetry={() => void refreshUser()} />;
  }

  if (!user) {
    return <Redirect href="/login" />;
  }

  const authenticatedUser = user;

  if (authenticatedUser.emailVerified) {
    return <Redirect href="/dashboard" />;
  }

  async function handleSendCode() {
    setError(null);
    setMessage(null);
    setSending(true);
    try {
      await sendVerificationCode(authenticatedUser);
      if (await refreshUser()) {
        setMessage("If your account needs verification, a code has been sent to your email.");
      }
    } catch (sendError) {
      setError(getAuthErrorMessage(sendError));
    } finally {
      setSending(false);
    }
  }

  async function handleVerify() {
    setError(null);
    setMessage(null);
    if (!/^\d{6}$/.test(otp)) {
      setError("Enter the 6-digit code from your email.");
      return;
    }

    setVerifying(true);
    try {
      await verifyEmailCode(authenticatedUser, otp);
      if (await refreshUser()) {
        router.replace("/dashboard");
      }
    } catch (verifyError) {
      setError(getAuthErrorMessage(verifyError));
    } finally {
      setVerifying(false);
    }
  }

  async function handleLogout() {
    setError(null);
    setLoggingOut(true);
    try {
      await logoutUser();
      router.replace("/login");
    } catch (logoutError) {
      setError(getAuthErrorMessage(logoutError));
    } finally {
      setLoggingOut(false);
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
            <Text style={styles.title}>Verify your email</Text>
            <Text style={styles.subtitle}>
              Enter the six-digit code sent to {user.email || "your email address"}.
            </Text>

            {error ? <InlineMessage tone="error">{error}</InlineMessage> : null}
            {message ? <InlineMessage tone="success">{message}</InlineMessage> : null}

            <TextInput
              accessibilityLabel="Six-digit verification code"
              autoComplete="one-time-code"
              keyboardType="number-pad"
              maxLength={6}
              onChangeText={(value) => setOtp(value.replace(/\D/g, ""))}
              placeholder="000000"
              placeholderTextColor={colors.muted}
              style={styles.input}
              value={otp}
            />

            <Button
              title="Verify email"
              loading={verifying}
              onPress={() => void handleVerify()}
            />
            <Button
              title="Send a new code"
              variant="secondary"
              loading={sending}
              onPress={() => void handleSendCode()}
            />
            <Button
              title="Sign out"
              variant="secondary"
              loading={loggingOut}
              onPress={() => void handleLogout()}
            />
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
    marginBottom: spacing.md,
  },
  input: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 12,
    borderWidth: 1,
    color: colors.text,
    fontSize: 24,
    letterSpacing: 8,
    minHeight: 58,
    paddingHorizontal: spacing.md,
    textAlign: "center",
  },
});
