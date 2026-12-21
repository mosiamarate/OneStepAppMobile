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
import {
  getAuthErrorMessage,
  registerUser,
  sendVerificationCode,
} from "@/features/auth/authService";
import { useAuth } from "@/providers/AuthProvider";
import { colors, spacing } from "@/theme/tokens";

export default function SignupScreen() {
  const { user, loading, error: authError, refreshUser } = useAuth();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const emailInput = useRef<ComponentRef<typeof TextInput>>(null);
  const passwordInput = useRef<ComponentRef<typeof TextInput>>(null);
  const confirmInput = useRef<ComponentRef<typeof TextInput>>(null);

  if (loading) return <LoadingScreen label="Checking your account..." />;
  if (authError) {
    return <LoadingScreen label={authError} onRetry={() => void refreshUser()} />;
  }
  if (user) return <Redirect href={getAuthDestination(user)} />;

  async function submitSignup() {
    Keyboard.dismiss();
    setError(null);
    if (!fullName.trim()) {
      setError("Please enter your full name.");
      return;
    }
    if (!email.trim()) {
      setError("Please enter your email address.");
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

    setSubmitting(true);
    try {
      const newUser = await registerUser(fullName, email, password);
      await sendVerificationCode(newUser);
      await refreshUser();
      router.replace("/verify-email");
    } catch (signupError) {
      setError(getAuthErrorMessage(signupError));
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
            <Text style={styles.title}>Create account</Text>
            <Text style={styles.subtitle}>Start gently. One step at a time.</Text>
            {error ? <InlineMessage tone="error">{error}</InlineMessage> : null}

            <View style={styles.field}>
              <Text style={styles.label}>Full name</Text>
              <TextInput
                accessibilityLabel="Full name"
                autoComplete="name"
                onChangeText={setFullName}
                onSubmitEditing={() => emailInput.current?.focus()}
                placeholder="Your name"
                placeholderTextColor={colors.muted}
                returnKeyType="next"
                style={styles.input}
                textContentType="name"
                value={fullName}
              />
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>Email address</Text>
              <TextInput
                accessibilityLabel="Email address"
                ref={emailInput}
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
                autoComplete="new-password"
                onChangeText={setPassword}
                onSubmitEditing={() => confirmInput.current?.focus()}
                placeholder="At least 6 characters"
                placeholderTextColor={colors.muted}
                returnKeyType="next"
                secureTextEntry
                style={styles.input}
                textContentType="newPassword"
                value={password}
              />
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>Confirm password</Text>
              <TextInput
                accessibilityLabel="Confirm password"
                ref={confirmInput}
                autoCapitalize="none"
                autoComplete="new-password"
                onChangeText={setConfirmPassword}
                onSubmitEditing={() => void submitSignup()}
                placeholder="Enter your password again"
                placeholderTextColor={colors.muted}
                returnKeyType="done"
                secureTextEntry
                style={styles.input}
                textContentType="newPassword"
                value={confirmPassword}
              />
            </View>

            <Button
              title="Create account"
              loading={submitting}
              onPress={() => void submitSignup()}
            />
            <Pressable
              accessibilityRole="button"
              onPress={() => router.replace("/login")}
              style={styles.footer}
            >
              <Text style={styles.footerText}>
                Already have an account? <Text style={styles.link}>Log in</Text>
              </Text>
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
  footer: {
    alignItems: "center",
    padding: spacing.sm,
  },
  footerText: {
    color: colors.muted,
    fontSize: 14,
  },
  link: {
    color: colors.accent,
    fontWeight: "700",
  },
});
