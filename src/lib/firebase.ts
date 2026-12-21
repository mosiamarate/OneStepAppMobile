import { FirebaseError, getApp, getApps, initializeApp } from "firebase/app";
import {
  getAuth,
  getReactNativePersistence,
  initializeAuth,
  type Auth,
} from "@firebase/auth";
import { getFirestore, type Firestore } from "firebase/firestore";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Platform } from "react-native";

import { getMobileEnvironment } from "@/lib/env";

interface FirebaseServices {
  auth: Auth;
  db: Firestore;
}

let services: FirebaseServices | undefined;

export function getFirebaseServices(): FirebaseServices {
  if (services) {
    return services;
  }

  const { firebase } = getMobileEnvironment();
  const app = getApps().length > 0 ? getApp() : initializeApp(firebase);
  let auth: Auth;

  if (Platform.OS === "web") {
    auth = getAuth(app);
  } else {
    try {
      auth = initializeAuth(app, {
        persistence: getReactNativePersistence(AsyncStorage),
      });
    } catch (error) {
      if (!(error instanceof FirebaseError) || error.code !== "auth/already-initialized") {
        throw error;
      }
      auth = getAuth(app);
    }
  }

  services = { auth, db: getFirestore(app) };
  return services;
}
