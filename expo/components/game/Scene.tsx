import { LinearGradient } from "expo-linear-gradient";
import { StyleSheet, Text, View } from "react-native";
import Svg, { Circle, G, Line, Rect } from "react-native-svg";

import { CharacterMedia } from "@/components/game/CharacterMedia";
import { useCast } from "@/lib/game/cast";
import { pickAsset } from "@/lib/game/characters/states";
import type { PlayerView } from "@/lib/game/engine/view";
import { hairline, radius, useThemeColors } from "@/lib/theme";
import { serif } from "@/lib/type";

const EXPRESSION: Record<string, string> = {
  neutral: "nyugodt",
  guarded: "óvatos",
  tense: "feszült",
  shaken: "megrendült",
  irritated: "ingerült",
  relieved: "megkönnyebbült",
  closed: "elzárkózik",
};

/** Line-drawn stand-in for a location's atmosphere image, until final artwork exists. */
function Motif({ motif, stroke }: { motif: string; stroke: string }) {
  const p = { stroke, strokeWidth: 1, fill: "none" } as const;
  const lines = (n: number, f: (i: number) => [number, number, number, number], opacity = 0.22) =>
    Array.from({ length: n }, (_, i) => {
      const [x1, y1, x2, y2] = f(i);
      return <Line key={i} x1={x1} y1={y1} x2={x2} y2={y2} {...p} strokeOpacity={opacity} />;
    });
  switch (motif) {
    case "airlock":
      return (
        <G>
          {[58, 46, 34, 12].map((r, i) => (
            <Circle key={r} cx={300} cy={66} r={r} {...p} strokeOpacity={0.14 + i * 0.07} />
          ))}
          {lines(12, (i) => {
            const a = (i * Math.PI) / 6;
            return [300 + 50 * Math.cos(a), 66 + 50 * Math.sin(a), 300 + 56 * Math.cos(a), 66 + 56 * Math.sin(a)];
          }, 0.4)}
          {lines(4, (i) => [0, 104 + i * 8, 220, 104 + i * 8], 0.12)}
        </G>
      );
    case "terminal":
      return (
        <G>
          <Rect x={236} y={22} width={120} height={78} rx={4} {...p} strokeOpacity={0.35} />
          {lines(7, (i) => [248, 36 + i * 9, 248 + [84, 52, 96, 40, 70, 88, 30][i], 36 + i * 9], 0.3)}
          {lines(3, (i) => [0, 30 + i * 36, 210, 30 + i * 36], 0.1)}
        </G>
      );
    case "office":
      return <G>{lines(22, (i) => [190 + i * 9, 10, 190 + i * 9, 122], 0.14)}</G>;
    case "bar":
      return (
        <G>
          {[230, 286, 342].map((x) => (
            <G key={x}>
              <Line x1={x} y1={0} x2={x} y2={40} {...p} strokeOpacity={0.25} />
              <Circle cx={x} cy={52} r={12} {...p} strokeOpacity={0.4} />
              <Circle cx={x} cy={52} r={26} {...p} strokeOpacity={0.1} />
            </G>
          ))}
          <Line x1={180} y1={108} x2={390} y2={108} {...p} strokeOpacity={0.3} />
        </G>
      );
    case "ship":
      return (
        <G>
          <Circle cx={304} cy={64} r={44} {...p} strokeOpacity={0.35} />
          <Circle cx={304} cy={64} r={38} {...p} strokeOpacity={0.15} />
          {[
            [290, 48],
            [318, 58],
            [300, 78],
            [326, 82],
            [282, 70],
          ].map(([x, y]) => (
            <Circle key={`${x}-${y}`} cx={x} cy={y} r={1.2} fill={stroke} fillOpacity={0.7} />
          ))}
        </G>
      );
    case "quarters":
      return (
        <G>
          <Rect x={230} y={70} width={130} height={30} rx={3} {...p} strokeOpacity={0.3} />
          <Rect x={236} y={60} width={34} height={12} rx={3} {...p} strokeOpacity={0.3} />
          <Rect x={300} y={18} width={44} height={30} {...p} strokeOpacity={0.16} />
        </G>
      );
    case "bay":
      return (
        <G>
          {Array.from({ length: 6 }, (_, i) => (
            <Rect key={i} x={206 + i * 29} y={44} width={22} height={50} rx={3} {...p} strokeOpacity={0.14 + (i % 3) * 0.08} />
          ))}
          <Line x1={196} y1={100} x2={390} y2={100} {...p} strokeOpacity={0.25} />
        </G>
      );
    case "records":
      return (
        <G>
          {Array.from({ length: 5 }, (_, i) => (
            <Rect key={i} x={230 + i * 6} y={26 + i * 14} width={110} height={18} rx={2} {...p} strokeOpacity={0.14 + i * 0.05} />
          ))}
        </G>
      );
    default:
      return (
        <G>
          <Rect x={220} y={46} width={62} height={52} {...p} strokeOpacity={0.3} />
          <Rect x={290} y={30} width={70} height={68} {...p} strokeOpacity={0.2} />
          {lines(9, (i) => [224 + i * 7, 50, 224 + i * 7, 94], 0.12)}
          <Line x1={180} y1={102} x2={390} y2={102} {...p} strokeOpacity={0.3} />
        </G>
      );
  }
}

export function Pips({ value, max, label }: { value: number; max: number; label: string }) {
  const c = useThemeColors();
  return (
    <View
      accessible
      accessibilityLabel={`${label}: ${value} / ${max}`}
      style={{ flexDirection: "row", alignItems: "center", gap: 3 }}
    >
      {Array.from({ length: max }, (_, i) => (
        <View
          key={i}
          style={{ width: 12, height: 5, borderRadius: 2.5, backgroundColor: i < value ? c.accent : c.border }}
        />
      ))}
    </View>
  );
}

export function Scene({ view }: { view: PlayerView }) {
  const c = useThemeColors();
  const { assetsFor } = useCast();
  const talk = view.interrogation;
  const alarmed = talk && ["tense", "shaken", "irritated"].includes(talk.expression);
  return (
    <View style={{ height: talk ? 128 : 104, overflow: "hidden", borderBottomWidth: hairline, borderColor: c.border }}>
      <LinearGradient
        colors={[c.petrol, c.background, c.deep]}
        start={{ x: 1, y: 0 }}
        end={{ x: 0, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <Svg style={[StyleSheet.absoluteFill, { opacity: talk ? 0.45 : 1 }]} viewBox="0 0 390 128" preserveAspectRatio="xMaxYMid slice">
        <Motif motif={view.location.motif} stroke={c.silver} />
      </Svg>
      {talk ? (
        <View style={{ flex: 1, flexDirection: "row", alignItems: "center", gap: 16, paddingHorizontal: 20 }}>
          <View
            accessibilityLabel={`${talk.npc.name} portréja, ${EXPRESSION[talk.expression]}`}
            style={{
              width: 72,
              height: 92,
              borderRadius: radius.control,
              borderWidth: 1,
              borderColor: alarmed ? c.signal : talk.expression === "closed" ? c.border : c.silver,
              backgroundColor: c.card,
              alignItems: "center",
              justifyContent: "center",
              overflow: "hidden",
            }}
          >
            {/* The uploaded portrait or loop for the character's current state; initials until one exists. */}
            <CharacterMedia
              shown={pickAsset(assetsFor(talk.npc.id), talk.state)}
              placeholder={
                <Text style={{ fontFamily: serif.light, fontSize: 30, lineHeight: 38, color: c.foreground, letterSpacing: 1 }}>
                  {talk.npc.initials}
                </Text>
              }
            />
          </View>
          <View style={{ flex: 1, gap: 4 }}>
            <Text numberOfLines={1} style={{ fontFamily: serif.medium, fontSize: 22, lineHeight: 28, color: c.foreground }}>
              {talk.npc.name}
            </Text>
            <Text numberOfLines={1} style={{ fontSize: 13, color: c.mutedForeground }}>
              {talk.npc.role}
            </Text>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 12, marginTop: 4 }}>
              <Pips value={talk.patience} max={talk.patienceMax} label="Türelem" />
              <Text style={{ fontSize: 13, color: alarmed ? c.signal : c.mutedForeground }}>{EXPRESSION[talk.expression]}</Text>
            </View>
          </View>
        </View>
      ) : (
        <View style={{ flex: 1, justifyContent: "flex-end", paddingHorizontal: 20, paddingBottom: 12 }}>
          <Text style={{ fontFamily: serif.regular, fontSize: 22, lineHeight: 28, color: c.foreground }} numberOfLines={2}>
            {view.location.name}
          </Text>
        </View>
      )}
    </View>
  );
}
