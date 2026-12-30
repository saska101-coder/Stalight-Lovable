import { ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Insignia } from "@/components/game/Insignia";
import { readable } from "@/lib/layout";
import { useThemeColors } from "@/lib/theme";
import { serif } from "@/lib/type";

const CREDITS: [string, string][] = [
  ["Világ, történet, ügyek", "A STARLIGHT OBSCURA alkotói"],
  ["Látványterv", "NEX"],
  ["Betűtípus", "Spectral – Production Type (SIL Open Font License)"],
  ["Technológia", "Expo, React Native, TypeScript"],
];

export default function CreditsScreen() {
  const c = useThemeColors();
  const insets = useSafeAreaInsets();
  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{ ...readable, padding: 20, paddingBottom: insets.bottom + 32, gap: 32 }}
    >
      <View style={{ alignItems: "center", gap: 12, paddingTop: 16 }}>
        <Insignia size={72} />
        <Text style={{ fontFamily: serif.light, fontSize: 22, lineHeight: 28, letterSpacing: 6, color: c.foreground }}>STARLIGHT OBSCURA</Text>
        <Text style={{ fontFamily: serif.italic, fontSize: 15, color: c.mutedForeground }}>Per tenebras ad portum</Text>
      </View>
      <View style={{ gap: 20 }}>
        {CREDITS.map(([role, who]) => (
          <View key={role} style={{ gap: 2 }}>
            <Text style={{ fontSize: 13, color: c.mutedForeground }}>{role}</Text>
            <Text style={{ fontFamily: serif.regular, fontSize: 17, lineHeight: 26, color: c.foreground }}>{who}</Text>
          </View>
        ))}
      </View>
      <Text style={{ fontFamily: serif.regular, fontSize: 15, lineHeight: 22, color: c.mutedForeground }}>
        Játszható prototípus, első ügy: Halál a 4-es zsilipben. A helyszínképek és a portrék helykitöltők, a végleges látvány később készül.
      </Text>
    </ScrollView>
  );
}
