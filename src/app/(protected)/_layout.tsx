import { Redirect, Slot } from "expo-router";

import { LoadingScreen } from "@/components/LoadingScreen";
import { useAuth } from "@/providers/AuthProvider";

export default function ProtectedLayout() {
  const { user, loading, error, refreshUser } = useAuth();

  if (loading) {
    return <LoadingScreen label="Checking your account..." />;
  }

  if (error) {
    return <LoadingScreen label={error} onRetry={() => void refreshUser()} />;
  }

  if (!user) {
    return <Redirect href="/login" />;
  }

  if (!user.emailVerified) {
    return <Redirect href="/verify-email" />;
  }

  return <Slot />;
}
