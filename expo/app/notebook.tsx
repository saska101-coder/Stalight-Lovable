import { useLocalSearchParams, useRouter } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { LogLineView, PrimaryButton, SectionTitle } from "@/components/game/parts";
import { Pips } from "@/components/game/Scene";
import { SegmentedControl } from "@/components/native";
import type { EvidenceView, OptionView, PlayerView } from "@/lib/game/engine/view";
import { useGame } from "@/lib/game/store";
import { success, tick } from "@/lib/haptics";
import { readable } from "@/lib/layout";
import { symbolProps } from "@/lib/symbols";
import { hairline, radius, useThemeColors } from "@/lib/theme";
import { mono, serif } from "@/lib/type";

type Tab = "evidence" | "cross" | "accuse";
type ClaimKey = "who" | "how" | "why";

function Check({ on, round }: { on: boolean; round?: boolean }) {
  const c = useThemeColors();
  return (
    <View
      style={{
        width: 22,
        height: 22,
        borderRadius: round ? 11 : 6,
        borderWidth: on ? 0 : 1.5,
        borderColor: c.mutedForeground,
        backgroundColor: on ? c.primary : "transparent",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      {on ? <SymbolView {...symbolProps("checkmark")} size={16} tintColor={c.primaryForeground} /> : null}
    </View>
  );
}

function SelectRow({ label, detail, on, onPress, round, first }: { label: string; detail?: string; on: boolean; onPress: () => void; round?: boolean; first?: boolean }) {
  const c = useThemeColors();
  return (
    <Pressable
      accessibilityRole={round ? "radio" : "checkbox"}
      accessibilityState={{ checked: on }}
      onPress={() => {
        tick();
        onPress();
      }}
      className="flex-row items-center active:opacity-60"
      style={{ minHeight: 52, gap: 12, paddingVertical: 8, borderTopWidth: first ? 0 : hairline, borderColor: c.border }}
    >
      <Check on={on} round={round} />
      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: 17, lineHeight: 22, color: c.foreground }}>{label}</Text>
        {detail ? <Text style={{ fontSize: 13, lineHeight: 18, color: c.mutedForeground }}>{detail}</Text> : null}
      </View>
    </Pressable>
  );
}

function EvidenceTab({ view, onPresent }: { view: PlayerView; onPresent: (e: EvidenceView) => void }) {
  const c = useThemeColors();
  const talk = view.interrogation;
  const card = (e: EvidenceView) => (
    <View key={e.id} style={{ backgroundColor: c.card, borderRadius: radius.card, padding: 16, gap: 8 }}>
      <View style={{ flexDirection: "row", alignItems: "baseline", gap: 8 }}>
        <Text style={{ fontFamily: mono, fontSize: 13, color: c.accent }}>{e.id}</Text>
        <Text style={{ flex: 1, fontSize: 13, color: c.mutedForeground }}>
          {e.isDeduction ? `következtetés · ${e.sources?.join(" + ")}` : e.kind}
        </Text>
      </View>
      {!e.isDeduction ? <Text style={{ fontFamily: serif.medium, fontSize: 22, lineHeight: 28, color: c.foreground }}>{e.title}</Text> : null}
      <Text style={{ fontFamily: e.isDeduction ? serif.italic : serif.regular, fontSize: 17, lineHeight: 26, color: c.foreground, opacity: 0.9 }}>
        {e.description}
      </Text>
      {talk && !talk.closing ? (
        <Pressable
          accessibilityRole="button"
          onPress={() => onPresent(e)}
          className="items-center justify-center bg-secondary active:opacity-60"
          style={{ minHeight: 44, borderRadius: radius.control, marginTop: 4 }}
        >
          <Text style={{ fontSize: 15, fontWeight: "600", color: c.accent }}>Bemutatod: {talk.npc.name}</Text>
        </Pressable>
      ) : null}
    </View>
  );
  if (view.evidence.length === 0 && view.notes.length === 0) {
    return (
      <View style={{ gap: 8, paddingTop: 32 }}>
        <Text style={{ fontFamily: serif.regular, fontSize: 22, lineHeight: 28, color: c.foreground }}>A füzet még üres.</Text>
        <Text style={{ fontFamily: serif.regular, fontSize: 17, lineHeight: 26, color: c.mutedForeground }}>
          Ide kerül minden, amit találsz: adat, tárgy, irat, vallomás. Nézz körül a helyszíneken, és kérdezz.
        </Text>
      </View>
    );
  }
  return (
    <View style={{ gap: 32 }}>
      {view.evidence.length ? (
        <View style={{ gap: 12 }}>
          <SectionTitle>Nyomok</SectionTitle>
          {view.evidence.map(card)}
        </View>
      ) : null}
      {view.deductions.length ? (
        <View style={{ gap: 12 }}>
          <SectionTitle>Következtetések</SectionTitle>
          {view.deductions.map(card)}
        </View>
      ) : null}
      {view.notes.length ? (
        <View style={{ gap: 12 }}>
          <SectionTitle>Feljegyzések</SectionTitle>
          {view.notes.map((n, i) => (
            <Text key={i} style={{ fontFamily: serif.regular, fontSize: 17, lineHeight: 26, color: c.foreground, opacity: 0.86 }}>
              {n}
            </Text>
          ))}
        </View>
      ) : null}
    </View>
  );
}

function CrossTab({ view }: { view: PlayerView }) {
  const c = useThemeColors();
  const { dispatch, log } = useGame();
  const [picked, setPicked] = useState<string[]>([]);
  const [ran, setRan] = useState(false);
  const items = [...view.evidence, ...view.deductions];
  const toggle = (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : p.length < 3 ? [...p, id] : p));
  const lastEcho = log.map((l) => l.kind).lastIndexOf("player");
  const result = ran && lastEcho >= 0 && log[lastEcho].text.startsWith("Crosscheck") ? log.slice(lastEcho + 1) : [];
  const ok = picked.length >= 2;

  return (
    <View style={{ gap: 32 }}>
      <View style={{ gap: 12 }}>
        <Text style={{ fontFamily: serif.regular, fontSize: 17, lineHeight: 26, color: c.foreground, opacity: 0.9 }}>
          Tegyél egymás mellé két vagy három bejegyzést. Ha összetartoznak, új következtetés születik. Minden próba egy alkalom és 20 perc.
        </Text>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
          <Pips value={view.crosscheck.attempts} max={view.crosscheck.max} label="Crosscheck-alkalmak" />
          <Text style={{ fontSize: 13, color: c.mutedForeground }}>
            {view.crosscheck.attempts} alkalom maradt · alvás után visszatölt
          </Text>
        </View>
      </View>

      {items.length < 2 ? (
        <Text style={{ fontFamily: serif.regular, fontSize: 17, lineHeight: 26, color: c.mutedForeground }}>
          Legalább két nyom kell ahhoz, hogy legyen mit összevetni.
        </Text>
      ) : (
        <View>
          {items.map((e, i) => (
            <SelectRow
              key={e.id}
              first={i === 0}
              on={picked.includes(e.id)}
              label={e.isDeduction ? e.description : e.title}
              detail={e.isDeduction ? `${e.id} · következtetés` : `${e.id} · ${e.kind}`}
              onPress={() => {
                setRan(false);
                toggle(e.id);
              }}
            />
          ))}
        </View>
      )}

      {result.length ? (
        <View style={{ gap: 12 }}>
          {result.map((l) => (
            <LogLineView key={l.id} line={l} />
          ))}
        </View>
      ) : null}

      <PrimaryButton
        label={ok ? `Crosscheck: ${picked.length} bejegyzés` : "Válassz 2 vagy 3 bejegyzést"}
        disabled={!ok}
        onPress={() => {
          success();
          dispatch({ type: "crosscheck", ids: picked }, `Crosscheck: ${[...picked].sort().join(" + ")}`);
          setRan(true);
        }}
      />
    </View>
  );
}

const CLAIMS: { key: ClaimKey; title: string }[] = [
  { key: "who", title: "Ki tette?" },
  { key: "how", title: "Hogyan?" },
  { key: "why", title: "Miért?" },
];

function AccuseTab({ view, onDone }: { view: PlayerView; onDone: () => void }) {
  const c = useThemeColors();
  const { dispatch } = useGame();
  const [claims, setClaims] = useState<Record<ClaimKey, string | null>>({ who: null, how: null, why: null });
  const [evidence, setEvidence] = useState<Record<ClaimKey, string[]>>({ who: [], how: [], why: [] });
  const [confirm, setConfirm] = useState(false);
  const items = [...view.evidence, ...view.deductions];
  const complete = CLAIMS.every(({ key }) => claims[key] && evidence[key].length > 0);
  const options: Record<ClaimKey, OptionView[]> = view.accusation;

  return (
    <View style={{ gap: 32 }}>
      <View style={{ gap: 8 }}>
        <Text style={{ fontFamily: serif.regular, fontSize: 17, lineHeight: 26, color: c.foreground, opacity: 0.9 }}>
          A vád három állítás, mindegyik mellett bizonyítékkal a füzetből. A hármat együtt bírálják el: vagy minden stimmel, vagy valami nem áll össze.
        </Text>
        <Text style={{ fontSize: 13, color: view.accusation.left === 1 ? c.signal : c.mutedForeground }}>
          {view.accusation.left === 1 ? "Ez az utolsó lehetőséged." : `${view.accusation.left} lehetőséged van.`}
        </Text>
      </View>

      {CLAIMS.map(({ key, title }) => (
        <View key={key} style={{ gap: 8 }}>
          <Text style={{ fontFamily: serif.medium, fontSize: 22, lineHeight: 28, color: c.foreground }}>{title}</Text>
          <View>
            {options[key].map((o, i) => (
              <SelectRow
                key={o.id}
                round
                first={i === 0}
                on={claims[key] === o.id}
                label={o.label}
                onPress={() => {
                  setConfirm(false);
                  setClaims((s) => ({ ...s, [key]: o.id }));
                }}
              />
            ))}
          </View>
          <SectionTitle>Ezt bizonyítja</SectionTitle>
          {items.length === 0 ? (
            <Text style={{ fontSize: 15, color: c.mutedForeground }}>Még nincs nyom a füzetben.</Text>
          ) : (
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
              {items.map((e) => {
                const on = evidence[key].includes(e.id);
                return (
                  <Pressable
                    key={e.id}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: on }}
                    accessibilityLabel={e.isDeduction ? e.description : e.title}
                    onPress={() => {
                      tick();
                      setConfirm(false);
                      setEvidence((s) => ({ ...s, [key]: on ? s[key].filter((x) => x !== e.id) : [...s[key], e.id] }));
                    }}
                    className={on ? "bg-primary active:opacity-70" : "bg-secondary active:opacity-70"}
                    style={{ minHeight: 44, paddingHorizontal: 12, borderRadius: radius.control, justifyContent: "center" }}
                  >
                    <Text style={{ fontSize: 15, color: on ? c.primaryForeground : c.foreground }}>
                      {e.id} · {e.isDeduction ? "következtetés" : e.title}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          )}
        </View>
      ))}

      <View style={{ gap: 12 }}>
        {confirm ? (
          <>
            <Text style={{ fontSize: 15, lineHeight: 22, color: c.foreground }}>
              A vádat nem lehet visszavonni. {view.accusation.left === 1 ? "Ha téves, Okafor elveszi az ügyet." : "Ha téves, a megvádolt ügyvédet hív, és egy lehetőséged marad."}
            </Text>
            <PrimaryButton
              label="Vádat emelek"
              onPress={() => {
                if (!claims.who || !claims.how || !claims.why) return;
                dispatch({ type: "accuse", claims: { who: claims.who, how: claims.how, why: claims.why }, evidence }, "Vádat emelsz.");
                onDone();
              }}
            />
            <PrimaryButton tone="plain" label="Még gondolkodom" onPress={() => setConfirm(false)} />
          </>
        ) : (
          <PrimaryButton
            label={complete ? "Vádemelés" : "Mindhárom állításhoz kell válasz és bizonyíték"}
            disabled={!complete}
            onPress={() => setConfirm(true)}
          />
        )}
      </View>
    </View>
  );
}

export default function NotebookScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const params = useLocalSearchParams<{ tab?: string }>();
  const { view, dispatch } = useGame();
  const [tab, setTab] = useState<Tab>(params.tab === "cross" ? "cross" : params.tab === "accuse" ? "accuse" : "evidence");
  if (!view) return null;

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{ ...readable, padding: 20, paddingBottom: insets.bottom + 32, gap: 20 }}
    >
      <SegmentedControl<Tab>
        options={[
          { value: "evidence", label: "Nyomok" },
          { value: "cross", label: "Crosscheck" },
          { value: "accuse", label: "Vád" },
        ]}
        value={tab}
        onChange={setTab}
      />
      {tab === "evidence" ? (
        <EvidenceTab
          view={view}
          onPresent={(e) => {
            dispatch({ type: "present", ids: [e.id] }, `Elé teszed: ${e.isDeduction ? e.description : e.title}`);
            router.back();
          }}
        />
      ) : tab === "cross" ? (
        <CrossTab view={view} />
      ) : (
        <AccuseTab view={view} onDone={() => router.back()} />
      )}
    </ScrollView>
  );
}
