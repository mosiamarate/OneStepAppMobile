import { useEffect, useState } from "react";
import { router } from "expo-router";
import { updateProfile } from "@firebase/auth";
import { doc, serverTimestamp, setDoc } from "firebase/firestore";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";

import { Button } from "@/components/Button";
import { InlineMessage } from "@/components/InlineMessage";
import { ProductNavigation } from "@/components/ProductNavigation";
import { Screen } from "@/components/Screen";
import { getFirebaseServices } from "@/lib/firebase";
import { useAuth } from "@/providers/AuthProvider";
import {
  loadCompletionSoundPreference,
  saveCompletionSoundPreference,
} from "@/services/preferencesService";
import { colors, spacing } from "@/theme/tokens";

function formatAccountDate(dateValue: string | null | undefined): string {
  if (!dateValue) return "Not available";
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return "Not available";
  return date.toLocaleDateString(undefined, {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

export default function ProfileSettingsScreen() {
  const { user, refreshUser } = useAuth();
  const [editedDisplayName, setEditedDisplayName] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [completionSoundEnabled, setCompletionSoundEnabled] = useState(true);
  const [soundPreferenceLoading, setSoundPreferenceLoading] = useState(true);
  const [message, setMessage] = useState<{
    tone: "success" | "error";
    text: string;
  } | null>(null);

  const displayName = editedDisplayName ?? user?.displayName ?? "";

  useEffect(() => {
    let active = true;
    loadCompletionSoundPreference()
      .then((enabled) => {
        if (active) setCompletionSoundEnabled(enabled);
      })
      .catch((loadError: unknown) => {
        console.error("Could not load completion sound preference:", loadError);
        if (active) {
          setMessage({
            tone: "error",
            text: "We couldn’t load your completion sound preference.",
          });
        }
      })
      .finally(() => {
        if (active) setSoundPreferenceLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  async function changeCompletionSound(enabled: boolean) {
    const previousValue = completionSoundEnabled;
    setCompletionSoundEnabled(enabled);
    setMessage(null);
    try {
      await saveCompletionSoundPreference(enabled);
    } catch (saveError) {
      console.error("Could not save completion sound preference:", saveError);
      setCompletionSoundEnabled(previousValue);
      setMessage({
        tone: "error",
        text: "We couldn’t save your completion sound preference.",
      });
    }
  }

  async function saveProfile() {
    const name = displayName.trim();
    if (!user || !name) {
      setMessage({ tone: "error", text: "Display name cannot be empty." });
      return;
    }

    setSaving(true);
    setMessage(null);
    try {
      const { auth, db } = getFirebaseServices();
      if (auth.currentUser) {
        await updateProfile(auth.currentUser, { displayName: name });
      }
      await setDoc(
        doc(db, "users", user.uid),
        {
          uid: user.uid,
          email: user.email ?? "",
          displayName: name,
          fullName: name,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
      await refreshUser();
      setEditedDisplayName(name);
      setMessage({ tone: "success", text: "Your profile has been updated." });
    } catch (saveError) {
      console.error("Could not update profile:", saveError);
      setMessage({ tone: "error", text: "We couldn’t update your profile." });
    } finally {
      setSaving(false);
    }
  }

  return (
    <Screen keyboardAware>
      <ProductNavigation />
      <View style={styles.heading}>
        <Text style={styles.eyebrow}>PROFILE</Text>
        <Text style={styles.title}>Your details.</Text>
        <Text style={styles.subtitle}>
          Keep your OneStep profile up to date.
        </Text>
      </View>
      {message ? (
        <InlineMessage tone={message.tone}>{message.text}</InlineMessage>
      ) : null}
      <View style={styles.preferenceCard}>
        <View style={styles.preferenceCopy}>
          <Text style={styles.accountName}>Focus completion sound</Text>
          <Text style={styles.accountMeta}>
            Play a gentle bell when a focus session ends.
          </Text>
        </View>
        <Pressable
          accessibilityLabel="Enable focus completion sound"
          accessibilityRole="switch"
          accessibilityState={{
            checked: completionSoundEnabled,
            disabled: soundPreferenceLoading,
          }}
          disabled={soundPreferenceLoading}
          onPress={() => void changeCompletionSound(!completionSoundEnabled)}
          style={[
            styles.soundToggle,
            completionSoundEnabled && styles.soundToggleEnabled,
            soundPreferenceLoading && styles.disabled,
          ]}
        >
          <Text
            style={[
              styles.soundToggleText,
              completionSoundEnabled && styles.soundToggleTextEnabled,
            ]}
          >
            {completionSoundEnabled ? "On" : "Off"}
          </Text>
        </Pressable>
      </View>
      <View style={styles.accountCard}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>
            {(displayName || user?.email || "U").charAt(0).toUpperCase()}
          </Text>
        </View>
        <View style={styles.accountDetails}>
          <Text style={styles.accountName}>{displayName || "OneStep User"}</Text>
          <Text style={styles.accountMeta}>{user?.email}</Text>
          <Text style={styles.accountMeta}>
            Account created: {formatAccountDate(user?.metadata.creationTime)}
          </Text>
        </View>
      </View>
      <View style={styles.card}>
        <Text style={styles.label}>Display name</Text>
        <TextInput
          accessibilityLabel="Display name"
          autoCapitalize="words"
          maxLength={80}
          onChangeText={setEditedDisplayName}
          placeholder="Your name"
          placeholderTextColor={colors.muted}
          style={styles.input}
          value={displayName}
        />
        <Text style={styles.label}>Email address</Text>
        <TextInput
          accessibilityLabel="Email address"
          editable={false}
          style={[styles.input, styles.readOnly]}
          value={user?.email ?? ""}
        />
        <Text style={styles.label}>Account ID</Text>
        <TextInput
          accessibilityLabel="Account ID"
          editable={false}
          style={[styles.input, styles.readOnly, styles.uid]}
          value={user?.uid ?? ""}
        />
      </View>
      <Button title="Save profile" loading={saving} onPress={() => void saveProfile()} />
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
  },
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 16,
    borderWidth: 1,
    gap: spacing.sm,
    marginBottom: spacing.lg,
    padding: spacing.md,
  },
  accountCard: {
    alignItems: "center",
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 16,
    borderWidth: 1,
    flexDirection: "row",
    gap: spacing.md,
    marginBottom: spacing.md,
    padding: spacing.md,
  },
  preferenceCard: {
    alignItems: "center",
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 16,
    borderWidth: 1,
    flexDirection: "row",
    gap: spacing.md,
    justifyContent: "space-between",
    marginBottom: spacing.md,
    padding: spacing.md,
  },
  preferenceCopy: {
    flex: 1,
    gap: spacing.xs,
  },
  soundToggle: {
    alignItems: "center",
    borderColor: colors.border,
    borderRadius: 12,
    borderWidth: 1,
    minWidth: 56,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  soundToggleEnabled: {
    backgroundColor: colors.accent,
    borderColor: colors.accent,
  },
  soundToggleText: {
    color: colors.muted,
    fontSize: 13,
    fontWeight: "700",
  },
  soundToggleTextEnabled: {
    color: colors.background,
  },
  disabled: {
    opacity: 0.5,
  },
  avatar: {
    alignItems: "center",
    backgroundColor: "#10233a",
    borderColor: "#1d4b77",
    borderRadius: 16,
    borderWidth: 1,
    height: 56,
    justifyContent: "center",
    width: 56,
  },
  avatarText: {
    color: colors.accent,
    fontSize: 24,
    fontWeight: "700",
  },
  accountDetails: {
    flex: 1,
    gap: spacing.xs,
  },
  accountName: {
    color: colors.text,
    fontSize: 18,
    fontWeight: "700",
  },
  accountMeta: {
    color: colors.muted,
    fontSize: 12,
  },
  label: {
    color: colors.text,
    fontSize: 14,
    fontWeight: "600",
    marginTop: spacing.sm,
  },
  input: {
    backgroundColor: colors.background,
    borderColor: colors.border,
    borderRadius: 12,
    borderWidth: 1,
    color: colors.text,
    fontSize: 16,
    minHeight: 50,
    paddingHorizontal: spacing.md,
  },
  readOnly: {
    color: colors.muted,
  },
  uid: {
    fontFamily: "monospace",
    fontSize: 12,
  },
});
