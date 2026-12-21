import { useState } from "react";
import { Platform, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";

import { Button } from "@/components/Button";
import { InlineMessage } from "@/components/InlineMessage";
import { ProductNavigation } from "@/components/ProductNavigation";
import { Screen } from "@/components/Screen";
import { useAuth } from "@/providers/AuthProvider";
import { requestApi } from "@/services/apiClient";
import { colors, spacing } from "@/theme/tokens";

export default function DataSettingsScreen() {
  const { user } = useAuth();
  const [exporting, setExporting] = useState(false);
  const [message, setMessage] = useState<{
    tone: "success" | "error";
    text: string;
  } | null>(null);

  async function exportData() {
    if (!user) return;
    setExporting(true);
    setMessage(null);
    try {
      const data = await requestApi("/api/account/export", { method: "GET" }, user);
      const contents = JSON.stringify(data, null, 2);
      const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
      const filename = `onestep-data-export-${user.uid}-${timestamp}.json`;
      if (Platform.OS === "web") {
        const blob = new Blob([contents], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        link.remove();
        URL.revokeObjectURL(url);
      } else {
        const file = new File(Paths.cache, filename);
        file.create();
        await file.write(contents);
        await Sharing.shareAsync(file.uri, {
          dialogTitle: "OneStep data export",
          mimeType: "application/json",
        });
      }
      setMessage({ tone: "success", text: "Your data export is ready." });
    } catch (exportError) {
      console.error("Could not export account data:", exportError);
      setMessage({
        tone: "error",
        text:
          exportError instanceof Error
            ? exportError.message
            : "We couldn’t export your data.",
      });
    } finally {
      setExporting(false);
    }
  }

  return (
    <Screen>
      <ProductNavigation />
      <View style={styles.heading}>
        <Text style={styles.eyebrow}>DATA & PRIVACY</Text>
        <Text style={styles.title}>Your data belongs to you.</Text>
        <Text style={styles.subtitle}>
          Download a copy of your profile, tasks, mood check-ins, and focus history.
        </Text>
      </View>
      {message ? (
        <InlineMessage tone={message.tone}>{message.text}</InlineMessage>
      ) : null}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Export my data</Text>
        <Text style={styles.subtitle}>
          OneStep will prepare a JSON copy of the information associated with
          your account.
        </Text>
        <Button
          title="Export my data"
          loading={exporting}
          onPress={() => void exportData()}
        />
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
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 16,
    borderWidth: 1,
    gap: spacing.md,
    marginBottom: spacing.lg,
    padding: spacing.md,
  },
  cardTitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: "700",
  },
});
