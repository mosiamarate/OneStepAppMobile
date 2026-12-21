import type { Persistence } from "@firebase/auth";

// Firebase exposes this adapter in its React Native entry point, but omits it from shared root typings.
declare module "@firebase/auth" {
  export function getReactNativePersistence(storage: {
    getItem(key: string): Promise<string | null>;
    setItem(key: string, value: string): Promise<void>;
    removeItem(key: string): Promise<void>;
  }): Persistence;
}
