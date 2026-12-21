import { useRef, useState, type ComponentRef } from "react";
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Redirect, router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";

import { Button } from "@/components/Button";
import { InlineMessage } from "@/components/InlineMessage";
import { LoadingScreen } from "@/components/LoadingScreen";
import { getAuthDestination } from "@/features/auth/authPolicy";
import { getAuthErrorMessage, loginUser } from "@/features/auth/authService";
import { useAuth } from "@/providers/AuthProvider";
import { colors, spacing } from "@/theme/tokens";

export default function LoginScreen() {
  const { user, loading, error: authError, refreshUser } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const passwordInput = useRef<ComponentRef<typeof TextInput>>(null);

  if (loading) {
    return <LoadingScreen label="Checking your account..." />;
  }

  if (authError) {
    return <LoadingScreen label={authError} onRetry={() => void refreshUser()} />;
  }

  if (user) {
    return <Redirect href={getAuthDestination(user)} />;
  }

  async function submitLogin() {
    Keyboard.dismiss();
    setError(null);

    if (!email.trim()) {
      setError("Please enter your email address.");
      return;
    }
    if (!password) {
      setError("Please enter your password.");
      return;
    }

    setSubmitting(true);
    try {
      const authenticatedUser = await loginUser(email.trim(), password);
      router.replace(getAuthDestination(authenticatedUser));
    } catch (loginError) {
      setError(getAuthErrorMessage(loginError));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "right", "bottom", "left"]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={styles.flex}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.form}>
            <Text style={styles.brand}>ONESTEP</Text>
            <Text style={styles.title}>Welcome back</Text>
            <Text style={styles.subtitle}>A calm space for overwhelmed minds.</Text>

            {error ? <InlineMessage tone="error">{error}</InlineMessage> : null}

            <View style={styles.field}>
              <Text style={styles.label}>Email address</Text>
              <TextInput
                accessibilityLabel="Email address"
                autoCapitalize="none"
                autoComplete="email"
                autoCorrect={false}
                keyboardType="email-address"
                onChangeText={setEmail}
                onSubmitEditing={() => passwordInput.current?.focus()}
                placeholder="enter your email"
                placeholderTextColor={colors.muted}
                returnKeyType="next"
                style={styles.input}
                textContentType="emailAddress"
                value={email}
              />
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>Password</Text>
              <TextInput
                accessibilityLabel="Password"
                ref={passwordInput}
                autoCapitalize="none"
                autoComplete="current-password"
                onChangeText={setPassword}
                onSubmitEditing={() => void submitLogin()}
                placeholder="Enter your password"
                placeholderTextColor={colors.muted}
                returnKeyType="done"
                secureTextEntry
                style={styles.input}
                textContentType="password"
                value={password}
              />
            </View>

            <Button
              title="Continue"
              loading={submitting}
              onPress={() => void submitLogin()}
            />
            <Pressable
              accessibilityRole="button"
              onPress={() => router.push("/forgot-password")}
              style={styles.linkButton}
            >
              <Text style={styles.link}>Forgot your password?</Text>
            </Pressable>
            <Button
              title="Create an account"
              variant="secondary"
              onPress={() => router.push("/signup")}
            />

            <View style={styles.footerContainer}>
              <Text style={styles.footer}>
                Email/password sign-in uses your existing OneStep account.
              </Text>
            </View>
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
    fontSize: 32,
    fontWeight: "700",
    marginTop: spacing.sm,
  },
  subtitle: {
    color: colors.muted,
    fontSize: 16,
    marginBottom: spacing.md,
  },
  field: {
    gap: spacing.sm,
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
  footerContainer: {
    alignItems: "center",
    minHeight: 44,
    justifyContent: "center",
  },
  footer: {
    color: colors.muted,
    fontSize: 13,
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
