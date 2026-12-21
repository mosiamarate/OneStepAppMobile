import { FirebaseError } from "firebase/app";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  type User,
} from "@firebase/auth";

import { getFirebaseServices } from "@/lib/firebase";
import { requestApi } from "@/services/apiClient";

export async function loginUser(email: string, password: string): Promise<User> {
  const { auth } = getFirebaseServices();
  const credential = await signInWithEmailAndPassword(auth, email, password);

  try {
    await requestApi("/api/auth/session", { method: "POST" }, credential.user);
  } catch (error) {
    await signOut(auth);
    throw error;
  }

  return credential.user;
}

export async function registerUser(
  fullName: string,
  email: string,
  password: string
): Promise<User> {
  const { auth } = getFirebaseServices();
  const credential = await createUserWithEmailAndPassword(
    auth,
    email,
    password
  );
  await updateProfile(credential.user, { displayName: fullName.trim() });
  await requestApi("/api/auth/session", { method: "POST" }, credential.user);
  return credential.user;
}

export async function sendVerificationCode(user: User): Promise<void> {
  await requestApi(
    "/api/auth/send-verification",
    { method: "POST" },
    user
  );
}

export async function verifyEmailCode(user: User, otp: string): Promise<void> {
  await requestApi(
    "/api/auth/verify-email",
    {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ otp }),
    },
    user
  );

  await user.reload();
  await user.getIdToken(true);
}

export async function requestPasswordResetCode(email: string): Promise<void> {
  await requestApi("/api/auth/forgot-password", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email: email.trim().toLowerCase() }),
  });
}

export async function resetPasswordWithCode(
  email: string,
  otp: string,
  newPassword: string
): Promise<void> {
  await requestApi("/api/auth/reset-password", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      email: email.trim().toLowerCase(),
      otp,
      newPassword,
    }),
  });
}

export async function logoutUser(): Promise<void> {
  const { auth } = getFirebaseServices();

  try {
    await requestApi("/api/auth/session", { method: "DELETE" });
  } catch (error) {
    throw new Error(
      `We couldn’t confirm that your secure session ended. You are still signed in; please try again. ${
        error instanceof Error ? error.message : ""
      }`.trim()
    );
  }

  await signOut(auth);
}

export function getAuthErrorMessage(error: unknown): string {
  if (error instanceof FirebaseError) {
    switch (error.code) {
      case "auth/invalid-email":
        return "Please enter a valid email address.";
      case "auth/user-not-found":
      case "auth/wrong-password":
      case "auth/invalid-credential":
        return "Invalid email or password.";
      case "auth/too-many-requests":
        return "Too many attempts. Please wait a while and try again.";
      case "auth/email-already-in-use":
        return "An account already exists for this email.";
      case "auth/weak-password":
        return "Password must be at least 6 characters.";
      case "auth/user-disabled":
        return "This account is unavailable. Please contact support.";
      case "auth/network-request-failed":
        return "Network error. Please check your internet connection.";
      default:
        return "Authentication failed. Please try again.";
    }
  }

  if (error instanceof Error) {
    return error.message;
  }

  return "Something went wrong. Please try again.";
}
