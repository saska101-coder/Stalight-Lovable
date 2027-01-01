import { requireOptionalNativeModule, useEventListener } from "expo";
import { Image } from "expo-image";
import { useEffect, useState, type ReactNode } from "react";
import { Platform, StyleSheet, View } from "react-native";

import type { ShownAsset } from "@/lib/game/characters/states";

// The video player is native code; a shell built before it was added does not have it, and must not crash.
const video =
  Platform.OS === "web" || requireOptionalNativeModule("ExpoVideo") ? (require("expo-video") as typeof import("expo-video")) : null;

/** False on a phone whose installed app predates the video player; loops then show their still instead. */
export const canPlayLoops = !!video;

function Loop({ url, onError }: { url: string; onError: () => void }) {
  const v = video as NonNullable<typeof video>;
  const player = v.useVideoPlayer(url, (p) => {
    p.loop = true;
    p.muted = true;
    p.play();
  });
  useEventListener(player, "statusChange", ({ status }) => {
    if (status === "error") onError();
    // A play() issued before the view exists is dropped in some players, so it is repeated once the file is ready.
    if (status === "readyToPlay" && !player.playing) player.play();
  });
  useEffect(() => {
    player.play();
  }, [player]);
  return (
    <v.VideoView
      player={player}
      nativeControls={false}
      allowsPictureInPicture={false}
      contentFit="cover"
      style={StyleSheet.absoluteFill}
    />
  );
}

/**
 * Fills its parent with a character's portrait or silent loop. Anything that cannot be shown (no asset,
 * a broken file, an expired link, no video player) falls back: loop → still → the caller's placeholder.
 */
export function CharacterMedia({ shown, placeholder }: { shown: ShownAsset | null; placeholder: ReactNode }) {
  const [failed, setFailed] = useState<string[]>([]);
  const fail = (url: string) => setFailed((f) => (f.includes(url) ? f : [...f, url]));
  if (!shown) return <>{placeholder}</>;
  const still = shown.kind === "portrait" ? shown.url : shown.poster;
  const showStill = !!still && !failed.includes(still);
  const playLoop = shown.kind === "loop" && canPlayLoops && !failed.includes(shown.url);
  if (!showStill && !playLoop) return <>{placeholder}</>;
  return (
    <View style={StyleSheet.absoluteFill}>
      {showStill ? (
        <Image source={{ uri: still }} contentFit="cover" style={StyleSheet.absoluteFill} onError={() => fail(still)} />
      ) : null}
      {playLoop ? <Loop key={shown.url} url={shown.url} onError={() => fail(shown.url)} /> : null}
    </View>
  );
}
