import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { AuthProvider } from "@/providers/AuthProvider";
import { ConfigurationScreen } from "@/components/ConfigurationScreen";
import { colors } from "@/theme/tokens";
import { getMobileConfigErrors } from "@/lib/env";

export default function RootLayout() {
  const configErrors = getMobileConfigErrors();

  if (configErrors.length > 0) {
    return (
      <SafeAreaProvider>
        <StatusBar style="light" />
        <ConfigurationScreen errors={configErrors} />
      </SafeAreaProvider>
    );
  }

  return (
    <SafeAreaProvider>
      <AuthProvider>
        <StatusBar style="light" />
        <Stack
          screenOptions={{
            contentStyle: { backgroundColor: colors.background },
            headerShown: false,
          }}
        />
      </AuthProvider>
    </SafeAreaProvider>
  );
}
