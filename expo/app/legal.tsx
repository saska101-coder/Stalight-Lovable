import { ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { readable } from "@/lib/layout";
import { useThemeColors } from "@/lib/theme";
import { serif } from "@/lib/type";

const SECTIONS: [string, string[]][] = [
  [
    "Adatvédelem",
    [
      "A játék ebben a változatban nem gyűjt személyes adatot. Nincs fiók, nincs bejelentkezés, nincs hirdetés, nincs vásárlás és nincs követés.",
      "A hadnagynak adott név, a nyomozás állása és a beállítások kizárólag ezen a készüléken tárolódnak. A játék ezeket nem küldi el sehová.",
      "A mentést bármikor törölheted a Beállítások képernyőn, vagy az alkalmazás eltávolításával.",
    ],
  ],
  [
    "Jogi információk",
    [
      "A STARLIGHT OBSCURA világa, szereplői, története és megnevezései az alkotók szellemi tulajdonát képezik. Minden jog fenntartva.",
      "A történet kitalált. Valós személyekkel, szervezetekkel vagy eseményekkel való bármilyen egyezés a véletlen műve.",
      "Ez egy fejlesztés alatt álló prototípus. A tartalom és a működés a megjelenésig változhat.",
    ],
  ],
  ["Tartalom", ["A játék felnőtteknek szóló bűnügyi történet: halálesetet, bűncselekményt és alkoholfogyasztást említ."]],
];

export default function LegalScreen() {
  const c = useThemeColors();
  const insets = useSafeAreaInsets();
  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{ ...readable, padding: 20, paddingBottom: insets.bottom + 32, gap: 32 }}
    >
      {SECTIONS.map(([title, paragraphs]) => (
        <View key={title} style={{ gap: 12 }}>
          <Text style={{ fontFamily: serif.medium, fontSize: 22, lineHeight: 28, color: c.foreground }}>{title}</Text>
          {paragraphs.map((p, i) => (
            <Text key={i} style={{ fontFamily: serif.regular, fontSize: 17, lineHeight: 26, color: c.foreground, opacity: 0.88 }}>
              {p}
            </Text>
          ))}
        </View>
      ))}
    </ScrollView>
  );
}
