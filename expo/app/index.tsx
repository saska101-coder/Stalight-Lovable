import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Circle } from "react-native-svg";

import { Insignia } from "@/components/game/Insignia";
import { PrimaryButton } from "@/components/game/parts";
import { useGame } from "@/lib/game/store";
import { readable } from "@/lib/layout";
import { hairline, useThemeColors } from "@/lib/theme";
import { serif } from "@/lib/type";

// A fixed star field: the same sky every launch, no randomness at render.
const STARS = Array.from({ length: 70 }, (_, i) => {
  const a = Math.sin(i * 12.9898) * 43758.5453;
  const b = Math.sin(i * 78.233) * 12543.1337;
  return { x: (a - Math.floor(a)) * 100, y: (b - Math.floor(b)) * 100, r: 0.08 + ((i * 7) % 5) * 0.045, o: 0.25 + ((i * 3) % 6) * 0.11 };
});

function Row({ label, detail, onPress, disabled }: { label: string; detail?: string; onPress: () => void; disabled?: boolean }) {
  const c = useThemeColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      className="active:opacity-60"
      style={{ minHeight: 52, justifyContent: "center", opacity: disabled ? 0.4 : 1 }}
    >
      <Text style={{ fontSize: 17, color: c.foreground }}>{label}</Text>
      {detail ? <Text style={{ fontSize: 13, color: c.mutedForeground }}>{detail}</Text> : null}
    </Pressable>
  );
}

export default function TitleScreen() {
  const c = useThemeColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { summary, ready } = useGame();
  const canContinue = ready && !!summary && !summary.ended;
  const rule = <View style={{ height: hairline, backgroundColor: c.border }} />;

  return (
    <View style={{ flex: 1, backgroundColor: c.deep }}>
      <LinearGradient colors={[c.deep, c.background, c.petrol]} locations={[0, 0.55, 1]} style={StyleSheet.absoluteFill} />
      <Svg style={StyleSheet.absoluteFill} viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice">
        {STARS.map((s, i) => (
          <Circle key={i} cx={s.x} cy={s.y} r={s.r} fill={c.silver} fillOpacity={s.o} />
        ))}
      </Svg>
      <ScrollView
        contentContainerStyle={{
          ...readable,
          flexGrow: 1,
          paddingTop: insets.top + 48,
          paddingBottom: insets.bottom + 20,
          paddingHorizontal: 20,
        }}
      >
        <View style={{ alignItems: "center", gap: 20 }}>
          <Insignia size={104} />
          <View style={{ alignItems: "center" }} accessibilityRole="header" accessibilityLabel="Starlight Obscura">
            <Text style={{ fontFamily: serif.light, fontSize: 40, lineHeight: 50, letterSpacing: 9, color: c.foreground, paddingLeft: 9 }}>
              STARLIGHT
            </Text>
            <Text style={{ fontFamily: serif.light, fontSize: 40, lineHeight: 50, letterSpacing: 13, color: c.silver, paddingLeft: 13 }}>
              OBSCURA
            </Text>
          </View>
          <Text style={{ fontFamily: serif.italic, fontSize: 15, lineHeight: 22, color: c.mutedForeground, textAlign: "center" }}>
            A sötéten át a kikötőig.
          </Text>
        </View>

        <View style={{ flex: 1, minHeight: 48 }} />

        <View style={{ gap: 12 }}>
          {canContinue && summary ? (
            <PrimaryButton label="Folytatás" onPress={() => router.push("/game")} />
          ) : (
            <PrimaryButton label="Új játék" onPress={() => router.push("/new-game")} />
          )}
          {canContinue && summary ? (
            <Text style={{ fontSize: 13, color: c.mutedForeground, textAlign: "center" }}>
              {summary.playerName} hadnagy · {summary.day}. nap {summary.clock} · {summary.location}
            </Text>
          ) : null}
        </View>

        <View style={{ marginTop: 32 }}>
          {canContinue ? (
            <>
              <Row label="Új játék" onPress={() => router.push("/new-game")} />
              {rule}
            </>
          ) : (
            <>
              <Row label="Folytatás" detail="Még nincs mentett játék" onPress={() => {}} disabled />
              {rule}
            </>
          )}
          <Row label="Beállítások" onPress={() => router.push("/settings")} />
          {rule}
          <Row label="Stáblista" onPress={() => router.push("/credits")} />
          {rule}
          <Row label="Jogi információk és adatvédelem" onPress={() => router.push("/legal")} />
        </View>
      </ScrollView>
    </View>
  );
}
