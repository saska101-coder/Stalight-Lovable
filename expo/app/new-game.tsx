import { useRouter } from "expo-router";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { PrimaryButton, SectionTitle } from "@/components/game/parts";
import { Input } from "@/components/ui/Input";
import { useGame } from "@/lib/game/store";
import { readable } from "@/lib/layout";
import { hairline, useThemeColors } from "@/lib/theme";
import { mono, serif } from "@/lib/type";

const DOSSIER: [string, string][] = [
  ["Rang", "Hadnagy, kirendelt nyomozó"],
  ["Szolgálat", "Birodalmi Rendfenntartó Szolgálat, Belügyi Magisztérium"],
  ["Jelvényszám", "H-7423"],
  ["Született", "B. É. 184, Ceres, Mélydokkok"],
];

export default function NewGameScreen() {
  const c = useThemeColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { newGame, summary } = useGame();
  const [name, setName] = useState("");
  const overwrite = !!summary && !summary.ended;

  const start = () => {
    newGame(name);
    router.replace("/game");
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ ...readable, padding: 20, paddingBottom: insets.bottom + 20, gap: 32 }}
      >
        <View style={{ gap: 12 }}>
          <Text style={{ fontFamily: serif.regular, fontSize: 28, lineHeight: 36, color: c.foreground }}>Halál a 4-es zsilipben</Text>
          <Text style={{ fontFamily: serif.regular, fontSize: 17, lineHeight: 26, color: c.foreground, opacity: 0.86 }}>
            Tethys-7 orbitális kikötő. Egy vámellenőr holtan fekszik a rakodózsilipben, az állomás balesetnek könyvelte el.
            Téged küldtek, hogy aláírd.
          </Text>
        </View>

        <View style={{ gap: 12 }}>
          <SectionTitle>A hadnagy neve</SectionTitle>
          <Input
            value={name}
            onChangeText={setName}
            placeholder="Vezetéknév"
            placeholderTextColor={c.mutedForeground}
            autoCapitalize="words"
            autoCorrect={false}
            maxLength={24}
            returnKeyType="done"
            onSubmitEditing={start}
            style={{ fontSize: 17 }}
            accessibilityLabel="A hadnagy neve"
          />
          <Text style={{ fontSize: 13, color: c.mutedForeground }}>Üresen hagyva egyszerűen „Hadnagy” leszel. Minden más adott.</Text>
        </View>

        <View>
          {DOSSIER.map(([k, v], i) => (
            <View
              key={k}
              style={{
                flexDirection: "row",
                gap: 12,
                paddingVertical: 12,
                borderTopWidth: i ? hairline : 0,
                borderColor: c.border,
              }}
            >
              <Text style={{ width: 104, fontSize: 15, color: c.mutedForeground }}>{k}</Text>
              <Text style={{ flex: 1, fontSize: 15, color: c.foreground, fontFamily: k === "Jelvényszám" ? mono : undefined }}>{v}</Text>
            </View>
          ))}
        </View>

        <View style={{ gap: 12 }}>
          <PrimaryButton label="Az ügy megnyitása" onPress={start} />
          {overwrite ? (
            <Text style={{ fontSize: 13, color: c.mutedForeground, textAlign: "center" }}>
              Az új játék felülírja a mentett nyomozást ({summary?.day}. nap {summary?.clock}).
            </Text>
          ) : null}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
