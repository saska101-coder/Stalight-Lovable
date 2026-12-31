import { useRouter } from "expo-router";
import { useState } from "react";
import { ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { PrimaryButton, SectionTitle } from "@/components/game/parts";
import { Stepper } from "@/components/native";
import { useToast } from "@/components/ui/Toast";
import { useAccount } from "@/lib/account";
import { useGame } from "@/lib/game/store";
import { readable } from "@/lib/layout";
import { hairline, useThemeColors } from "@/lib/theme";

export default function SettingsScreen() {
  const c = useThemeColors();
  const insets = useSafeAreaInsets();
  const { settings, setSettings, summary, deleteSave } = useGame();
  const toast = useToast();
  const router = useRouter();
  const account = useAccount();
  const [confirm, setConfirm] = useState(false);
  const rule = <View style={{ height: hairline, backgroundColor: c.border }} />;
  const row = (label: string, value: string, detail?: string) => (
    <View style={{ paddingVertical: 12, gap: 2 }}>
      <View style={{ flexDirection: "row", gap: 12 }}>
        <Text style={{ flex: 1, fontSize: 17, color: c.foreground }}>{label}</Text>
        <Text style={{ fontSize: 17, color: c.mutedForeground }}>{value}</Text>
      </View>
      {detail ? <Text style={{ fontSize: 13, lineHeight: 18, color: c.mutedForeground }}>{detail}</Text> : null}
    </View>
  );

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{ ...readable, padding: 20, paddingBottom: insets.bottom + 32, gap: 32 }}
    >
      <View style={{ gap: 12 }}>
        <SectionTitle>Hang</SectionTitle>
        <Stepper label="Zene" value={settings.music} min={0} max={10} onChange={(music) => setSettings({ music })} />
        {rule}
        <Stepper label="Hangeffektek" value={settings.sfx} min={0} max={10} onChange={(sfx) => setSettings({ sfx })} />
        <Text style={{ fontSize: 13, lineHeight: 18, color: c.mutedForeground }}>
          A prototípusban még nincs zene és hangeffekt. A beállítás megmarad, és érvényes lesz, amint a hanganyag elkészül.
        </Text>
      </View>

      <View>
        <SectionTitle>Nyelv</SectionTitle>
        {row("A játék nyelve", "Magyar", "További nyelvek később választhatók.")}
      </View>

      <View>
        <SectionTitle>Fiók és mentés</SectionTitle>
        {row(
          "Játékmód",
          account.userId ? "Bejelentkezve" : "Vendég",
          account.userId
            ? `${account.email ?? ""} · A nyomozás ezen a készüléken mentődik, minden lépés után.`
            : "A nyomozás ezen a készüléken mentődik, minden lépés után. Bejelentkezni nem kell: fiók csak a szerkesztői felülethez szükséges.",
        )}
        <View style={{ gap: 12, marginBottom: 12 }}>
          <PrimaryButton tone="plain" label={account.userId ? "Fiók" : "Bejelentkezés"} onPress={() => router.push("/account")} />
          {account.isAdmin ? <PrimaryButton tone="plain" label="Character Studio" onPress={() => router.push("/studio")} /> : null}
        </View>
        {rule}
        {row(
          "Mentett játék",
          summary ? `${summary.day}. nap ${summary.clock}` : "Nincs",
          summary ? `${summary.playerName} hadnagy · ${summary.location}` : undefined,
        )}
        {summary ? (
          <View style={{ gap: 12, marginTop: 12 }}>
            {confirm ? (
              <>
                <Text style={{ fontSize: 15, lineHeight: 22, color: c.foreground }}>A mentett nyomozás véglegesen törlődik. Biztos?</Text>
                <PrimaryButton
                  tone="danger"
                  label="Igen, törlöm a mentést"
                  onPress={() => {
                    deleteSave();
                    setConfirm(false);
                    toast.show({ message: "A mentés törölve." });
                  }}
                />
                <PrimaryButton tone="plain" label="Mégsem" onPress={() => setConfirm(false)} />
              </>
            ) : (
              <PrimaryButton tone="danger" label="Mentés törlése" onPress={() => setConfirm(true)} />
            )}
          </View>
        ) : null}
      </View>
    </ScrollView>
  );
}
