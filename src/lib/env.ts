const firebaseEnvironment = [
  ["EXPO_PUBLIC_FIREBASE_API_KEY", process.env.EXPO_PUBLIC_FIREBASE_API_KEY],
  ["EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN", process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN],
  ["EXPO_PUBLIC_FIREBASE_PROJECT_ID", process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID],
  ["EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET", process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET],
  ["EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID", process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID],
  ["EXPO_PUBLIC_FIREBASE_APP_ID", process.env.EXPO_PUBLIC_FIREBASE_APP_ID],
] as const;

export type MobileFirebaseConfig = {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
};

export interface MobileEnvironment {
  apiBaseUrl: string;
  firebase: MobileFirebaseConfig;
}

export function getMobileConfigErrors(): string[] {
  const errors = firebaseEnvironment
    .filter(([, value]) => !value?.trim())
    .map(([key]) => `Set ${key}.`);
  const apiBaseUrl = process.env.EXPO_PUBLIC_API_BASE_URL?.trim();

  if (!apiBaseUrl) {
    errors.push("Set EXPO_PUBLIC_API_BASE_URL.");
  } else {
    try {
      const parsedUrl = new URL(apiBaseUrl);
      if (
        !["http:", "https:"].includes(parsedUrl.protocol) ||
        parsedUrl.username ||
        parsedUrl.password ||
        parsedUrl.search ||
        parsedUrl.hash
      ) {
        errors.push("EXPO_PUBLIC_API_BASE_URL must be a valid HTTP(S) URL without credentials or query values.");
      }
      if (process.env.NODE_ENV === "production" && parsedUrl.protocol !== "https:") {
        errors.push("EXPO_PUBLIC_API_BASE_URL must use HTTPS in production.");
      }
    } catch {
      errors.push("EXPO_PUBLIC_API_BASE_URL must be a valid HTTP(S) URL.");
    }
  }

  return errors;
}

export function getMobileEnvironment(): MobileEnvironment {
  const errors = getMobileConfigErrors();
  if (errors.length > 0) {
    throw new Error(errors.join(" "));
  }

  const apiBaseUrl = process.env.EXPO_PUBLIC_API_BASE_URL!.trim();
  return {
    apiBaseUrl: apiBaseUrl.replace(/\/+$/, ""),
    firebase: {
      apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY!.trim(),
      authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN!.trim(),
      projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID!.trim(),
      storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET!.trim(),
      messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID!.trim(),
      appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID!.trim(),
    },
  };
}
