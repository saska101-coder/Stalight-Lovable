import { useRouter } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useEffect, useState } from "react";
import { FlatList, Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { CharacterMedia } from "@/components/game/CharacterMedia";
import { PrimaryButton } from "@/components/game/parts";
import { StudioGate } from "@/components/game/StudioGate";
import { createCharacter, reorderCharacters } from "@/lib/api.gen";
import { useCast } from "@/lib/game/cast";
import { readable } from "@/lib/layout";
import { loadStudio, problemText, putCharacter, setCharacters, useStudio, type StudioCharacter } from "@/lib/studio/store";
import { symbolProps } from "@/lib/symbols";
import { hairline, radius, useThemeColors } from "@/lib/theme";
import { serif } from "@/lib/type";

const initialsOf = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");

function Row({
  character,
  first,
  last,
  onOpen,
  onMove,
}: {
  character: StudioCharacter;
  first: boolean;
  last: boolean;
  onOpen: () => void;
  onMove: (by: -1 | 1) => void;
}) {
  const c = useThemeColors();
  const portrait = character.assets.find((a) => a.state === "neutral" && a.kind === "portrait")?.url ?? null;
  const count = character.assets.length;
  const arrow = (by: -1 | 1, disabled: boolean) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${character.name} ${by < 0 ? "feljebb" : "lejjebb"}`}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={() => onMove(by)}
      className="items-center justify-center active:opacity-60"
      style={{ width: 44, height: 44, opacity: disabled ? 0.25 : 1 }}
    >
      <SymbolView {...symbolProps(by < 0 ? "arrow.up" : "arrow.down")} size={20} tintColor={c.silver} />
    </Pressable>
  );
  return (
    <View style={{ flexDirection: "row", alignItems: "center", paddingLeft: 20, paddingRight: 8 }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${character.name} szerkesztése`}
        onPress={onOpen}
        className="flex-1 flex-row items-center active:opacity-60"
        style={{ gap: 12, minHeight: 80, paddingVertical: 8, opacity: character.isActive ? 1 : 0.55 }}
      >
        <View
          style={{
            width: 48,
            height: 62,
            borderRadius: radius.control,
            borderWidth: hairline,
            borderColor: c.border,
            backgroundColor: c.card,
            overflow: "hidden",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <CharacterMedia
            shown={portrait ? { kind: "portrait", url: portrait, poster: null, state: "neutral" } : null}
            placeholder={<Text style={{ fontFamily: serif.light, fontSize: 20, lineHeight: 26, color: c.foreground }}>{initialsOf(character.name)}</Text>}
          />
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <Text numberOfLines={1} style={{ fontFamily: serif.medium, fontSize: 17, lineHeight: 24, color: c.foreground }}>
            {character.name}
          </Text>
          <Text numberOfLines={1} style={{ fontSize: 15, color: c.mutedForeground }}>
            {character.isActive ? character.rankJob || character.gameplayRole || "Nincs megadva foglalkozás" : "Kikapcsolva"}
          </Text>
          <Text numberOfLines={1} style={{ fontSize: 13, color: c.mutedForeground }}>
            {count === 0 ? "Még nincs kép" : `${count} kép vagy animáció`}
          </Text>
        </View>
      </Pressable>
      {arrow(-1, first)}
      {arrow(1, last)}
    </View>
  );
}

function StudioList() {
  const c = useThemeColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { status, characters, problem } = useStudio();
  const { refresh } = useCast();
  const [busy, setBusy] = useState(false);
  const [actionProblem, setActionProblem] = useState<string | null>(null);

  useEffect(() => {
    loadStudio();
    // What was changed here should show in the game without restarting it.
    return refresh;
  }, [refresh]);

  const move = (index: number, by: -1 | 1) => {
    const before = characters;
    const next = [...characters];
    const [item] = next.splice(index, 1);
    next.splice(index + by, 0, item);
    setCharacters(next);
    setActionProblem(null);
    reorderCharacters({ ids: next.map((ch) => ch.id) }).catch((error) => {
      setCharacters(before);
      setActionProblem(`A sorrendet nem sikerült menteni. ${problemText(error)}`);
    });
  };

  const add = async () => {
    setBusy(true);
    setActionProblem(null);
    try {
      const created = await createCharacter({ name: "Új karakter" });
      putCharacter(created);
      router.push({ pathname: "/studio/[id]", params: { id: created.id } });
    } catch (error) {
      setActionProblem(`A karaktert nem sikerült létrehozni. ${problemText(error)}`);
    } finally {
      setBusy(false);
    }
  };

  const loading = status === "idle" || status === "loading";
  const empty = loading ? (
    <View style={{ paddingHorizontal: 20, gap: 12 }}>
      {[0, 1, 2, 3].map((i) => (
        <View key={i} style={{ flexDirection: "row", gap: 12, alignItems: "center" }}>
          <View className="bg-muted" style={{ width: 48, height: 62, borderRadius: radius.control }} />
          <View style={{ flex: 1, gap: 8 }}>
            <View className="bg-muted" style={{ height: 16, width: "55%", borderRadius: 6 }} />
            <View className="bg-muted" style={{ height: 12, width: "35%", borderRadius: 6 }} />
          </View>
        </View>
      ))}
    </View>
  ) : status === "error" ? (
    <View style={{ paddingHorizontal: 20, gap: 12 }}>
      <Text style={{ fontSize: 17, lineHeight: 24, color: c.foreground }}>A karaktereket nem sikerült betölteni.</Text>
      <Text style={{ fontSize: 15, lineHeight: 22, color: c.mutedForeground }}>{problem}</Text>
      <PrimaryButton tone="plain" label="Újra" onPress={loadStudio} />
    </View>
  ) : (
    <View style={{ paddingHorizontal: 20, gap: 8 }}>
      <Text style={{ fontSize: 17, lineHeight: 24, color: c.foreground }}>Még nincs karakter.</Text>
      <Text style={{ fontSize: 15, lineHeight: 22, color: c.mutedForeground }}>Az itt felvett karakterek és képeik jelennek meg a játékban.</Text>
    </View>
  );

  return (
    <View style={{ flex: 1 }}>
      <FlatList
        data={characters}
        keyExtractor={(ch) => ch.id}
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{ ...readable, paddingTop: 12, paddingBottom: 24 }}
        ItemSeparatorComponent={() => <View style={{ height: hairline, backgroundColor: c.border, marginLeft: 80, marginRight: 20 }} />}
        ListEmptyComponent={empty}
        ListHeaderComponent={
          status === "error" && characters.length > 0 ? (
            <Text style={{ paddingHorizontal: 20, paddingBottom: 12, fontSize: 15, color: c.destructive }}>
              A lista nem frissült. {problem}
            </Text>
          ) : undefined
        }
        renderItem={({ item, index }) => (
          <Row
            character={item}
            first={index === 0}
            last={index === characters.length - 1}
            onOpen={() => router.push({ pathname: "/studio/[id]", params: { id: item.id } })}
            onMove={(by) => move(index, by)}
          />
        )}
      />
      <View style={{ ...readable, paddingHorizontal: 20, paddingTop: 12, paddingBottom: insets.bottom + 12, gap: 8 }}>
        {actionProblem ? (
          <Text accessibilityRole="alert" style={{ fontSize: 15, lineHeight: 22, color: c.destructive }}>
            {actionProblem}
          </Text>
        ) : null}
        <PrimaryButton label={busy ? "Létrehozás…" : "Új karakter"} disabled={busy || loading} onPress={add} />
      </View>
    </View>
  );
}

export default function StudioScreen() {
  return (
    <StudioGate>
      <StudioList />
    </StudioGate>
  );
}
