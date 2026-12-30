import { LinearGradient } from "expo-linear-gradient";
import { Redirect, useRouter } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useEffect, useMemo, useRef, useState } from "react";
import { FlatList, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Insignia } from "@/components/game/Insignia";
import { Chip, LogLineView, PrimaryButton, SectionTitle } from "@/components/game/parts";
import { Scene } from "@/components/game/Scene";
import type { PlayerView } from "@/lib/game/engine/view";
import { useGame, type LogLine } from "@/lib/game/store";
import { impact, tick } from "@/lib/haptics";
import { readable } from "@/lib/layout";
import { symbolProps } from "@/lib/symbols";
import { hairline, radius, useThemeColors } from "@/lib/theme";
import { mono, serif } from "@/lib/type";

function StatusBarArea({ view, onMenu }: { view: PlayerView; onMenu: () => void }) {
  const c = useThemeColors();
  const insets = useSafeAreaInsets();
  return (
    <View style={{ paddingTop: insets.top + 4, paddingLeft: 20, paddingRight: 8, paddingBottom: 8, backgroundColor: c.background }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
        <View style={{ flex: 1 }}>
          <View style={{ flexDirection: "row", alignItems: "baseline", gap: 8 }}>
            <Text
              accessibilityLabel={`Ceresi központi idő: ${view.clock}`}
              style={{ fontFamily: mono, fontSize: 22, lineHeight: 28, color: c.foreground, fontVariant: ["tabular-nums"] }}
            >
              {view.clock}
            </Text>
            <Text style={{ fontFamily: mono, fontSize: 13, color: c.accent }}>CCT</Text>
          </View>
          <Text numberOfLines={1} style={{ fontSize: 13, color: c.mutedForeground }}>
            {view.day}. nap · {view.dateLabel} · {view.place}
          </Text>
        </View>
        <View accessible accessibilityLabel={`Fáradtság: ${view.fatigue} százalék`} style={{ alignItems: "flex-end", gap: 4 }}>
          <Text style={{ fontSize: 13, color: view.tired ? c.signal : c.mutedForeground }}>Fáradtság {view.fatigue}%</Text>
          <View style={{ width: 84, height: 4, borderRadius: 2, backgroundColor: c.border, overflow: "hidden" }}>
            <View style={{ width: `${view.fatigue}%`, height: 4, backgroundColor: view.tired ? c.signal : c.accent }} />
          </View>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Játékmenü"
          onPress={onMenu}
          className="items-center justify-center active:opacity-60"
          style={{ width: 44, height: 44 }}
        >
          <SymbolView {...symbolProps("ellipsis")} size={22} tintColor={c.foreground} />
        </Pressable>
      </View>
    </View>
  );
}

function TempleModule({
  view,
  open,
  onToggle,
  armed,
  onArm,
  onCrosscheck,
}: {
  view: PlayerView;
  open: boolean;
  onToggle: () => void;
  armed: boolean;
  onArm: () => void;
  onCrosscheck: () => void;
}) {
  const c = useThemeColors();
  const latest = view.stress[0];
  const talk = view.interrogation;
  const status: [string, string][] = [
    ["Nyomok a füzetben", String(view.evidence.length)],
    ["Következtetések", String(view.deductions.length)],
    ["Crosscheck-alkalmak", `${view.crosscheck.attempts} / ${view.crosscheck.max}`],
    ["Vádemelési lehetőség", `${view.accusation.left} / ${view.accusation.max}`],
    ["Okafor lezárja", `${view.deadlineLabel} (${view.hoursLeft} óra)`],
  ];
  return (
    <View style={{ borderTopWidth: hairline, borderColor: c.border, backgroundColor: c.background }}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel="Halántékmodul"
        onPress={onToggle}
        className="flex-row items-center active:opacity-60"
        style={{ minHeight: 44, paddingHorizontal: 20, gap: 10 }}
      >
        <SymbolView {...symbolProps("waveform")} size={18} tintColor={latest ? c.signal : c.mutedForeground} />
        <Text numberOfLines={1} style={{ flex: 1, fontFamily: mono, fontSize: 13, color: latest ? c.signal : c.mutedForeground }}>
          {latest ? latest.text : "Halántékmodul · nincs stresszjel"}
        </Text>
        <SymbolView {...symbolProps(open ? "chevron.down" : "chevron.up")} size={18} tintColor={c.mutedForeground} />
      </Pressable>
      {open ? (
        <ScrollView style={{ maxHeight: 280 }} contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 16, gap: 16 }}>
          <View style={{ gap: 8 }}>
            <SectionTitle>Képességek</SectionTitle>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
              <Chip
                label={armed ? "Még egy kérdés: válassz témát" : "Még egy kérdés"}
                icon="bubble"
                tone={armed ? "primary" : "default"}
                disabled={!talk || !talk.canOneMore}
                onPress={onArm}
              />
              <Chip label={`Crosscheck (${view.crosscheck.attempts})`} icon="lightbulb" onPress={onCrosscheck} />
            </View>
            <Text style={{ fontSize: 13, lineHeight: 18, color: c.mutedForeground }}>
              {!talk
                ? "A Még egy kérdés kihallgatás közben használható, egyszer. Nem fogyaszt türelmet, utána a beszélgetés véget ér."
                : talk.canOneMore
                  ? "Egy utolsó kérdés, türelem nélkül. Utána a beszélgetés véget ér."
                  : "Ebben a beszélgetésben már feltetted az utolsó kérdést."}
            </Text>
          </View>
          <View style={{ gap: 8 }}>
            <SectionTitle>Stresszjelek</SectionTitle>
            {view.stress.length === 0 ? (
              <Text style={{ fontSize: 15, color: c.mutedForeground }}>
                A modul kihallgatás közben figyel. A jelet mutatja, az okát soha.
              </Text>
            ) : (
              view.stress.slice(0, 6).map((s, i) => (
                <View key={i}>
                  <Text style={{ fontFamily: mono, fontSize: 13, lineHeight: 20, color: c.signal }}>{s.text}</Text>
                  <Text style={{ fontSize: 13, color: c.mutedForeground }}>
                    {s.npcName} · {s.clock}
                  </Text>
                </View>
              ))
            )}
          </View>
          <View style={{ gap: 8 }}>
            <SectionTitle>A nyomozás állása</SectionTitle>
            {status.map(([k, v]) => (
              <View key={k} style={{ flexDirection: "row", gap: 12 }}>
                <Text style={{ flex: 1, fontSize: 15, color: c.mutedForeground }}>{k}</Text>
                <Text style={{ fontSize: 15, color: c.foreground, fontVariant: ["tabular-nums"] }}>{v}</Text>
              </View>
            ))}
          </View>
        </ScrollView>
      ) : null}
    </View>
  );
}

function Ending({ view, onTitle }: { view: PlayerView; onTitle: () => void }) {
  const c = useThemeColors();
  const insets = useSafeAreaInsets();
  if (!view.ending) return null;
  return (
    <View style={{ flex: 1, backgroundColor: c.deep }}>
      <LinearGradient colors={[c.deep, c.background, c.petrol]} locations={[0, 0.6, 1]} style={StyleSheet.absoluteFill} />
      <ScrollView
        contentContainerStyle={{ ...readable, flexGrow: 1, paddingTop: insets.top + 48, paddingBottom: insets.bottom + 20, paddingHorizontal: 20, gap: 32 }}
      >
        <View style={{ alignItems: "center", gap: 16 }}>
          <Insignia size={72} />
          <Text style={{ fontFamily: mono, fontSize: 13, color: c.mutedForeground }}>
            {view.caseTitle} · {view.day}. nap {view.clock}
          </Text>
          <Text style={{ fontFamily: serif.regular, fontSize: 34, lineHeight: 42, color: c.foreground, textAlign: "center" }}>
            {view.ending.title}
          </Text>
        </View>
        <View style={{ gap: 16 }}>
          {view.ending.text.map((t, i) => (
            <Text key={i} style={{ fontFamily: serif.regular, fontSize: 17, lineHeight: 26, color: c.foreground, opacity: 0.9 }}>
              {t}
            </Text>
          ))}
        </View>
        <View style={{ flex: 1 }} />
        <View style={{ gap: 12 }}>
          <Text style={{ fontFamily: serif.light, fontSize: 15, letterSpacing: 5, color: c.silver, textAlign: "center" }}>STARLIGHT OBSCURA</Text>
          <PrimaryButton label="Vissza a címképernyőre" onPress={onTitle} />
        </View>
      </ScrollView>
    </View>
  );
}

export default function GameScreen() {
  const c = useThemeColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { view, log, dispatch, say, ready, deleteSave } = useGame();
  const [text, setText] = useState("");
  const [moduleOpen, setModuleOpen] = useState(false);
  const [menu, setMenu] = useState(false);
  const [armed, setArmed] = useState(false);
  const [oneMoreTopic, setOneMoreTopic] = useState<{ id: string; label: string } | null>(null);
  const list = useRef<FlatList<LogLine>>(null);
  const talk = view?.interrogation ?? null;
  const reversed = useMemo(() => [...log].reverse(), [log]);

  useEffect(() => {
    list.current?.scrollToOffset({ offset: 0, animated: true });
  }, [log.length]);

  useEffect(() => {
    if (!talk?.canOneMore) setArmed(false);
  }, [talk?.canOneMore]);

  if (!ready) return <View style={{ flex: 1, backgroundColor: c.background }} />;
  if (!view) return <Redirect href="/" />;
  if (view.ending) {
    return (
      <Ending
        view={view}
        onTitle={() => {
          deleteSave();
          router.replace("/");
        }}
      />
    );
  }

  const send = () => {
    if (!text.trim()) return;
    impact();
    say(text);
    setText("");
  };

  const askTopic = (topic: { id: string; label: string }) => {
    if (!armed) return dispatch({ type: "ask", topic: topic.id }, topic.label);
    setArmed(false);
    if (view.evidence.length + view.deductions.length === 0) {
      return dispatch({ type: "oneMore", topic: topic.id }, `Még egy kérdés: ${topic.label}`);
    }
    setOneMoreTopic(topic);
  };

  const finishOneMore = (evidence?: { id: string; title: string }) => {
    if (!oneMoreTopic) return;
    dispatch(
      { type: "oneMore", topic: oneMoreTopic.id, evidence: evidence?.id },
      `Még egy kérdés: ${oneMoreTopic.label}${evidence ? ` (${evidence.title})` : ""}`,
    );
    setOneMoreTopic(null);
  };

  const chips = talk ? (
    <>
      {!talk.closing
        ? talk.topics.map((t) => (
            <Chip key={t.id} label={t.label} tone={armed ? "primary" : t.asked ? "quiet" : "default"} onPress={() => askTopic(t)} />
          ))
        : null}
      {!talk.closing && !armed ? (
        <>
          <Chip label="Bizonyíték bemutatása" icon="doc.text" onPress={() => router.push("/notebook")} disabled={view.evidence.length === 0} />
          {talk.empathyLabel ? (
            <Chip label={talk.empathyLabel} onPress={() => dispatch({ type: "empathy" }, talk.empathyLabel ?? "")} />
          ) : null}
          <Chip label="Nyomást gyakorolsz" tone="quiet" onPress={() => dispatch({ type: "pressure" }, "Nyomást gyakorolsz rá.")} />
        </>
      ) : null}
      {talk.canOneMore && !armed ? <Chip label="Még egy kérdés" icon="bubble" tone="signal" onPress={() => setArmed(true)} /> : null}
      {armed ? <Chip label="Mégsem" tone="quiet" onPress={() => setArmed(false)} /> : null}
      {!armed ? <Chip label="Elköszönsz" tone="quiet" onPress={() => dispatch({ type: "leave" }, "Elköszönsz.")} /> : null}
    </>
  ) : (
    <>
      {view.present.map((n) => (
        <Chip key={n.id} label={n.name} icon="person" onPress={() => dispatch({ type: "talk", npc: n.id }, `Megszólítod: ${n.name}`)} />
      ))}
      {view.actions.map((a) => (
        <Chip key={a.id} label={a.label} onPress={() => dispatch({ type: "action", id: a.id }, a.label)} />
      ))}
      <Chip label="Utazás" icon="map" onPress={() => router.push("/map")} />
      <Chip label="Körülnézel" tone="quiet" onPress={() => dispatch({ type: "look" }, "Körülnézel.")} />
    </>
  );

  const sheet = { backgroundColor: c.card, borderTopLeftRadius: radius.hero, borderTopRightRadius: radius.hero, padding: 20, paddingBottom: insets.bottom + 20, gap: 12 } as const;

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: c.background }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <StatusBarArea view={view} onMenu={() => setMenu(true)} />
      <Scene view={view} />
      {/* Newest line at the bottom, chat-style: an inverted list needs no scrolling to stay at the end. */}
      <FlatList
        ref={list}
        style={{ flex: 1 }}
        inverted
        data={reversed}
        keyExtractor={(l) => l.id}
        renderItem={({ item }) => <LogLineView line={item} />}
        contentContainerStyle={{ ...readable, flexGrow: 1, justifyContent: "flex-end", paddingHorizontal: 20, paddingVertical: 16, gap: 12 }}
        keyboardShouldPersistTaps="handled"
      />
      <TempleModule
        view={view}
        open={moduleOpen}
        onToggle={() => {
          tick();
          setModuleOpen((o) => !o);
        }}
        armed={armed}
        onArm={() => {
          setArmed((a) => !a);
          setModuleOpen(false);
        }}
        onCrosscheck={() => router.push({ pathname: "/notebook", params: { tab: "cross" } })}
      />
      <View>
        <ScrollView
          key={talk ? `${talk.npc.id}-${armed}-${talk.closing}` : view.location.id}
          horizontal
          showsHorizontalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingHorizontal: 20, gap: 8, paddingBottom: 8 }}
        >
          {chips}
        </ScrollView>
      </View>
      <View style={{ flexDirection: "row", alignItems: "flex-end", gap: 8, paddingHorizontal: 12, paddingBottom: insets.bottom + 8 }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Jegyzetfüzet"
          onPress={() => router.push("/notebook")}
          className="items-center justify-center bg-secondary active:opacity-60"
          style={{ width: 48, height: 48, borderRadius: radius.control }}
        >
          <SymbolView {...symbolProps("book")} size={22} tintColor={c.silver} />
        </Pressable>
        <TextInput
          value={text}
          onChangeText={setText}
          placeholder={talk ? "Mit kérdezel?" : "Mit teszel?"}
          placeholderTextColor={c.mutedForeground}
          multiline
          rows={1}
          submitBehavior="submit"
          returnKeyType="send"
          onSubmitEditing={send}
          accessibilityLabel="A hadnagy következő lépése"
          className="flex-1 bg-input text-foreground"
          style={{ minHeight: 48, maxHeight: 120, borderRadius: radius.control, paddingHorizontal: 14, paddingTop: 13, paddingBottom: 13, fontSize: 17 }}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Küldés"
          accessibilityState={{ disabled: !text.trim() }}
          onPress={send}
          className="flex-row items-center justify-center bg-primary active:opacity-70"
          style={{ height: 48, paddingHorizontal: 16, gap: 8, borderRadius: radius.control, opacity: text.trim() ? 1 : 0.5 }}
        >
          <Text style={{ fontSize: 15, fontWeight: "600", color: c.primaryForeground }}>Küldés</Text>
          <SymbolView {...symbolProps("paperplane.fill")} size={18} tintColor={c.primaryForeground} />
        </Pressable>
      </View>

      <Modal visible={menu} transparent animationType="slide" onRequestClose={() => setMenu(false)}>
        <Pressable accessibilityLabel="Menü bezárása" style={{ flex: 1 }} onPress={() => setMenu(false)} />
        <View style={sheet}>
          <Text style={{ fontFamily: serif.regular, fontSize: 22, lineHeight: 28, color: c.foreground }}>{view.caseTitle}</Text>
          <Text style={{ fontSize: 15, color: c.mutedForeground }}>
            {view.playerName} hadnagy · H-7423 · A játék minden lépés után ment.
          </Text>
          <PrimaryButton label="Vissza a nyomozáshoz" onPress={() => setMenu(false)} />
          <PrimaryButton
            tone="plain"
            label="Beállítások"
            onPress={() => {
              setMenu(false);
              router.push("/settings");
            }}
          />
          <PrimaryButton
            tone="plain"
            label="Kilépés a címképernyőre"
            onPress={() => {
              setMenu(false);
              router.replace("/");
            }}
          />
        </View>
      </Modal>

      <Modal visible={!!oneMoreTopic} transparent animationType="slide" onRequestClose={() => setOneMoreTopic(null)}>
        <Pressable accessibilityLabel="Mégsem" style={{ flex: 1 }} onPress={() => setOneMoreTopic(null)} />
        <View style={[sheet, { maxHeight: "70%" }]}>
          <Text style={{ fontFamily: serif.regular, fontSize: 22, lineHeight: 28, color: c.foreground }}>– Ja, és csak még egy kérdés…</Text>
          <Text style={{ fontSize: 15, color: c.mutedForeground }}>{oneMoreTopic?.label} Teszel mellé valamit a füzetből?</Text>
          <ScrollView contentContainerStyle={{ gap: 8 }}>
            {[...view.evidence, ...view.deductions].map((e) => (
              <Chip key={e.id} label={e.isDeduction ? e.description : e.title} icon={e.isDeduction ? "lightbulb" : "doc.text"} onPress={() => finishOneMore({ id: e.id, title: e.isDeduction ? "következtetés" : e.title })} />
            ))}
          </ScrollView>
          <PrimaryButton label="Csak a kérdés" tone="plain" onPress={() => finishOneMore()} />
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}
