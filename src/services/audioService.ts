import { setAudioModeAsync, type AudioPlayer } from "expo-audio";

import { loadCompletionSoundPreference } from "@/services/preferencesService";

export async function playCompletionChime(player: AudioPlayer): Promise<void> {
  if (!(await loadCompletionSoundPreference())) return;
  await setAudioModeAsync({ playsInSilentMode: true });
  await player.seekTo(0);
  player.volume = 0.35;
  player.play();
}
