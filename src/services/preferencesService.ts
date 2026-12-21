import AsyncStorage from "@react-native-async-storage/async-storage";
import { Platform } from "react-native";

const completionSoundPreferenceKey = "onestep-completion-sound";

export async function loadCompletionSoundPreference(): Promise<boolean> {
  const value =
    Platform.OS === "web"
      ? typeof localStorage === "undefined"
        ? null
        : localStorage.getItem(completionSoundPreferenceKey)
      : await AsyncStorage.getItem(completionSoundPreferenceKey);
  return value !== "off";
}

export async function saveCompletionSoundPreference(
  enabled: boolean
): Promise<void> {
  const value = enabled ? "on" : "off";
  if (Platform.OS === "web") {
    if (typeof localStorage === "undefined") {
      throw new Error("Local storage is unavailable.");
    }
    localStorage.setItem(completionSoundPreferenceKey, value);
    return;
  }
  await AsyncStorage.setItem(completionSoundPreferenceKey, value);
}
