import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { MenuButton } from "@/components/game/MenuButton";
import { StarEmblem } from "@/components/game/StarEmblem";
import { useGame } from "@/lib/game/store";
import { readable } from "@/lib/layout";
import { useThemeColors } from "@/lib/theme";
import { display } from "@/lib/type";

// The Lieutenant on the station concourse; its top edge is already faded into the sky colour.
const ART = require("@/assets/menu-art.jpg");
const ART_ASPECT = 756 / 949;

export default function TitleScreen() {
  const c = useThemeColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { width, height } = useWindowDimensions();
  const { summary, ready } = useGame();
  const canContinue = ready && !!summary && !summary.ended;

  // The picture always reaches the bottom edge and fills the lower three quarters at least.
  const artHeight = Math.max(width / ART_ASPECT, height * 0.72);
  const titleSize = Math.min(40, Math.max(26, (Math.min(width, 640) - 40) / 10));
  const glowText = { textShadowColor: c.glow, textShadowRadius: 14, textShadowOffset: { width: 0, height: 0 } } as const;

  const newGame = <MenuButton key="new" label="Új játék" onPress={() => router.push("/new-game")} />;
  const resume = (
    <MenuButton
      key="continue"
      label="Folytatás"
      onPress={() => router.push("/game")}
      disabled={!canContinue}
      detail={
        canContinue && summary
          ? `${summary.playerName} hadnagy · ${summary.day}. nap ${summary.clock}`
          : ready
            ? "Még nincs mentett játék"
            : undefined
      }
    />
  );

  return (
    <View style={{ flex: 1, backgroundColor: c.sky }}>
      <LinearGradient colors={[c.sky, c.skyHaze]} style={{ position: "absolute", left: 0, right: 0, top: 0, height: height - artHeight + 2 }} />
      <Image
        source={ART}
        contentFit="cover"
        accessible={false}
        style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: artHeight }}
      />
      {/* Shade under the menu so the labels hold against the picture. */}
      <LinearGradient
        colors={[`${c.deep}00`, `${c.deep}b8`, `${c.deep}f2`]}
        locations={[0, 0.45, 1]}
        style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: height * 0.6 }}
      />
      <ScrollView
        style={StyleSheet.absoluteFill}
        contentContainerStyle={{
          ...readable,
          flexGrow: 1,
          paddingTop: insets.top + 12,
          paddingBottom: insets.bottom + 8,
          paddingHorizontal: 20,
        }}
      >
        <View style={{ alignItems: "center" }}>
          <StarEmblem size={Math.min(112, titleSize * 2.8)} />
          <View style={{ alignItems: "center", marginTop: -6 }} accessibilityRole="header" accessibilityLabel="Starlight Obscura">
            <Text
              style={{
                fontFamily: display,
                fontSize: titleSize,
                lineHeight: titleSize * 1.25,
                letterSpacing: titleSize * 0.08,
                // Room inside the text box for the glow, which is clipped at its edge.
                paddingLeft: 16 + titleSize * 0.08,
                paddingRight: 16,
                paddingTop: 10,
                color: c.primaryForeground,
                ...glowText,
              }}
            >
              STARLIGHT
            </Text>
            <Text
              style={{
                fontFamily: display,
                fontSize: titleSize * 0.56,
                lineHeight: titleSize * 0.8,
                letterSpacing: titleSize * 0.26,
                paddingLeft: 16 + titleSize * 0.26,
                paddingRight: 16,
                paddingBottom: 10,
                color: c.glowSoft,
                ...glowText,
              }}
            >
              OBSCURA
            </Text>
          </View>
        </View>

        <View style={{ flex: 1, minHeight: 96 }} />

        <View style={{ gap: 12 }}>
          {canContinue ? [resume, newGame] : [newGame, resume]}
          <MenuButton label="Beállítások" variant="steel" icon="gearshape" onPress={() => router.push("/settings")} />
          <MenuButton label="Stáblista" variant="plate" onPress={() => router.push("/credits")} />
        </View>
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push("/legal")}
          className="active:opacity-60"
          style={{ minHeight: 44, marginTop: 4, alignItems: "center", justifyContent: "center" }}
        >
          <Text style={{ fontSize: 13, lineHeight: 18, color: c.silver }}>Jogi információk és adatvédelem</Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}
