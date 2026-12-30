import { useRouter } from "expo-router";
import { SymbolView } from "expo-symbols";
import { Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Chip, SectionTitle } from "@/components/game/parts";
import { useGame } from "@/lib/game/store";
import { readable } from "@/lib/layout";
import { symbolProps } from "@/lib/symbols";
import { hairline, useThemeColors } from "@/lib/theme";
import { mono } from "@/lib/type";

const WAITS: [string, number][] = [
  ["30 perc", 30],
  ["1 óra", 60],
  ["3 óra", 180],
  ["6 óra", 360],
];

export default function MapScreen() {
  const c = useThemeColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { view, dispatch } = useGame();
  if (!view) return null;
  const others = view.destinations.filter((d) => !d.current);

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{ ...readable, padding: 20, paddingBottom: insets.bottom + 20, gap: 32 }}
    >
      <View style={{ gap: 4 }}>
        <Text style={{ fontSize: 15, color: c.mutedForeground }}>Most itt vagy</Text>
        <Text style={{ fontSize: 22, lineHeight: 28, color: c.foreground }}>{view.location.name}</Text>
        <Text style={{ fontFamily: mono, fontSize: 13, color: c.accent }}>
          {view.day}. nap {view.clock} CCT
        </Text>
      </View>

      <View>
        <SectionTitle>Hová mész?</SectionTitle>
        <View style={{ marginTop: 4 }}>
          {others.map((d, i) => (
            <Pressable
              key={d.id}
              accessibilityRole="button"
              accessibilityLabel={`${d.name}, ${d.minutes} perc${d.open ? "" : ", zárva"}`}
              onPress={() => {
                dispatch({ type: "travel", to: d.id }, `Elindulsz: ${d.name}`);
                router.back();
              }}
              className="flex-row items-center active:opacity-60"
              style={{ minHeight: 56, gap: 12, borderTopWidth: i ? hairline : 0, borderColor: c.border }}
            >
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 17, color: d.open ? c.foreground : c.mutedForeground }}>{d.name}</Text>
                {!d.open ? <Text style={{ fontSize: 13, color: c.signal }}>Most zárva</Text> : null}
              </View>
              <Text style={{ fontSize: 15, color: c.mutedForeground, fontVariant: ["tabular-nums"] }}>{d.minutes} perc</Text>
              <SymbolView {...symbolProps("chevron.right")} size={18} tintColor={c.mutedForeground} />
            </Pressable>
          ))}
        </View>
      </View>

      <View style={{ gap: 12 }}>
        <SectionTitle>Várakozás</SectionTitle>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
          {WAITS.map(([label, minutes]) => (
            <Chip
              key={label}
              label={label}
              icon="clock"
              onPress={() => {
                dispatch({ type: "wait", minutes }, `Vársz: ${label}`);
                router.back();
              }}
            />
          ))}
        </View>
        <Text style={{ fontSize: 13, lineHeight: 18, color: c.mutedForeground }}>
          Az állomás órája közben is jár. Okafor a {view.deadlineLabel}-kor lezárja az ügyet; még {view.hoursLeft} óra van hátra.
        </Text>
      </View>
    </ScrollView>
  );
}
