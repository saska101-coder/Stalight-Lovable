import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, Switch, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { canPlayLoops, CharacterMedia } from "@/components/game/CharacterMedia";
import { Chip, PrimaryButton, SectionTitle } from "@/components/game/parts";
import { StudioGate } from "@/components/game/StudioGate";
import { Toggle } from "@/components/native";
import { Input } from "@/components/ui/Input";
import { useToast } from "@/components/ui/Toast";
import {
  createCharacterRelationship,
  deleteCharacter,
  deleteCharacterAsset,
  deleteCharacterRelationship,
  updateCharacter,
  updateCharacterAsset,
  updateCharacterRelationship,
} from "@/lib/api.gen";
import { useCast } from "@/lib/game/cast";
import { CHARACTER_STATES, pickAsset, STATE_LABEL } from "@/lib/game/characters/states";
import type { CharacterState } from "@/lib/game/engine/types";
import { readable } from "@/lib/layout";
import { dropCharacter, loadStudio, problemText, putCharacter, useStudio, type StudioAsset, type StudioCharacter } from "@/lib/studio/store";
import { ASSET_RULES, canPickFiles, pickAndUpload, UploadProblem, type AssetKind } from "@/lib/studio/upload";
import { hairline, radius, useThemeColors } from "@/lib/theme";
import { serif } from "@/lib/type";

const ROLE_IDEAS = ["Gyanúsított", "Tanú", "Áldozat", "Megbízó", "Informátor"];
const RELATION_IDEAS = ["Kolléga", "Felettes", "Beosztott", "Rokon", "Barát", "Ellenfél", "Üzlettárs"];
const megabytes = (bytes: number) =>
  bytes < 100 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / (1024 * 1024)).toFixed(1).replace(".", ",")} MB`;

function Field({
  label,
  hint,
  value,
  onChange,
  multiline,
  placeholder,
  plain,
}: {
  label: string;
  hint?: string;
  value: string;
  onChange: (text: string) => void;
  multiline?: boolean;
  placeholder?: string;
  plain?: boolean;
}) {
  const c = useThemeColors();
  return (
    <View style={{ gap: 8 }}>
      <Text style={{ fontSize: 13, fontWeight: "600", color: c.mutedForeground }}>{label}</Text>
      <Input
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor={c.mutedForeground}
        multiline={multiline}
        accessibilityLabel={label}
        autoCapitalize={plain ? "none" : "sentences"}
        autoCorrect={!plain}
        textAlignVertical={multiline ? "top" : "center"}
        style={{ fontSize: 17, lineHeight: 24, minHeight: multiline ? 112 : 48 }}
      />
      {hint ? <Text style={{ fontSize: 13, lineHeight: 18, color: c.mutedForeground }}>{hint}</Text> : null}
    </View>
  );
}

/** A small text button of full touch height, for the actions under an asset. */
function Action({ label, onPress, tone, disabled }: { label: string; onPress: () => void; tone?: "danger"; disabled?: boolean }) {
  const c = useThemeColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      className="items-center justify-center bg-secondary active:opacity-60"
      style={{ minHeight: 44, paddingHorizontal: 12, borderRadius: radius.control, opacity: disabled ? 0.4 : 1 }}
    >
      <Text style={{ fontSize: 15, fontWeight: "600", color: tone === "danger" ? c.destructive : c.foreground }}>{label}</Text>
    </Pressable>
  );
}

function AssetSlot({
  character,
  state,
  kind,
  asset,
  onChanged,
}: {
  character: StudioCharacter;
  state: CharacterState;
  kind: AssetKind;
  asset: StudioAsset | undefined;
  onChanged: (next: StudioCharacter) => void;
}) {
  const c = useThemeColors();
  const [busy, setBusy] = useState<"upload" | "delete" | "toggle" | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const noun = kind === "portrait" ? "portré" : "animáció";
  const name = `${STATE_LABEL[state]} ${noun}`;

  const run = async (what: "upload" | "delete" | "toggle", job: () => Promise<StudioCharacter | null>, failure: string) => {
    setBusy(what);
    setProblem(null);
    setConfirming(false);
    try {
      const next = await job();
      if (next) onChanged(next);
    } catch (error) {
      setProblem(error instanceof UploadProblem ? error.message : `${failure} ${problemText(error)}`);
    } finally {
      setBusy(null);
    }
  };

  const placeholder = (
    <Text style={{ fontSize: 13, lineHeight: 18, color: c.mutedForeground, textAlign: "center", paddingHorizontal: 8 }}>
      {asset ? (asset.kind === "loop" && !canPlayLoops ? "Az előnézet ezen az eszközön nem játszható le" : "Az előnézet nem tölthető be") : `Nincs ${noun}`}
    </Text>
  );

  return (
    <View style={{ flex: 1, gap: 8 }}>
      <View
        accessibilityLabel={asset ? `${name} előnézete` : `${name}: nincs feltöltve`}
        style={{
          aspectRatio: 72 / 92,
          borderRadius: radius.control,
          borderWidth: hairline,
          borderColor: c.border,
          backgroundColor: c.card,
          overflow: "hidden",
          alignItems: "center",
          justifyContent: "center",
          opacity: asset && !asset.isActive ? 0.45 : 1,
        }}
      >
        <CharacterMedia
          key={asset?.url ?? "none"}
          shown={asset?.url ? { kind: asset.kind === "loop" ? "loop" : "portrait", url: asset.url, poster: null, state } : null}
          placeholder={placeholder}
        />
        {busy === "upload" ? (
          <View style={{ position: "absolute", top: 0, right: 0, bottom: 0, left: 0, alignItems: "center", justifyContent: "center", gap: 8, backgroundColor: c.card }}>
            <ActivityIndicator color={c.accent} />
            <Text style={{ fontSize: 13, color: c.mutedForeground }}>Feltöltés…</Text>
          </View>
        ) : null}
      </View>
      <View style={{ gap: 2 }}>
        <Text style={{ fontSize: 15, fontWeight: "600", color: c.foreground }}>{kind === "portrait" ? "Portré" : "Animáció"}</Text>
        <Text style={{ fontSize: 13, lineHeight: 18, color: c.mutedForeground }}>
          {asset ? `${megabytes(asset.sizeBytes)}${asset.isActive ? "" : " · kikapcsolva"}` : `${ASSET_RULES[kind].formats}, max. ${ASSET_RULES[kind].limit}`}
        </Text>
      </View>
      {problem ? (
        <Text accessibilityRole="alert" style={{ fontSize: 13, lineHeight: 18, color: c.destructive }}>
          {problem}
        </Text>
      ) : null}
      <Action
        label={busy === "upload" ? "Feltöltés…" : asset ? `${name}: csere` : `${name}: feltöltés`}
        disabled={!!busy || !canPickFiles}
        onPress={() => run("upload", () => pickAndUpload(character.id, state, kind), "A feltöltés nem sikerült.")}
      />
      {!canPickFiles ? (
        <Text style={{ fontSize: 13, lineHeight: 18, color: c.mutedForeground }}>A feltöltéshez frissíteni kell az alkalmazást.</Text>
      ) : null}
      {asset ? (
        <>
          <View style={{ flexDirection: "row", alignItems: "center", minHeight: 44, gap: 8 }}>
            <Text style={{ flex: 1, fontSize: 15, color: c.foreground }}>Használható</Text>
            <Switch
              accessibilityLabel={`${name} használható a játékban`}
              value={asset.isActive}
              disabled={!!busy}
              trackColor={{ true: c.primary }}
              onValueChange={(isActive) => run("toggle", () => updateCharacterAsset({ id: asset.id, isActive }), "A váltás nem sikerült.")}
            />
          </View>
          {confirming ? (
            <View style={{ gap: 8 }}>
              <Action
                tone="danger"
                label={busy === "delete" ? "Törlés…" : "Végleg törlöm"}
                disabled={!!busy}
                onPress={() => run("delete", () => deleteCharacterAsset({ id: asset.id }), "A törlés nem sikerült.")}
              />
              <Action label="Mégsem" disabled={!!busy} onPress={() => setConfirming(false)} />
            </View>
          ) : (
            <Action tone="danger" label={`${name}: törlés`} disabled={!!busy} onPress={() => setConfirming(true)} />
          )}
        </>
      ) : null}
    </View>
  );
}

function Relationships({ character, others, onChanged }: { character: StudioCharacter; others: StudioCharacter[]; onChanged: (next: StudioCharacter) => void }) {
  const c = useThemeColors();
  const [target, setTarget] = useState<string | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [kind, setKind] = useState("");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const nameOf = (id: string) => others.find((o) => o.id === id)?.name ?? "Ismeretlen karakter";
  const incoming = others.flatMap((o) => o.relationships.filter((r) => r.toCharacterId === character.id).map((r) => ({ ...r, from: o.name })));

  const clear = () => {
    setTarget(null);
    setEditing(null);
    setKind("");
    setNotes("");
  };
  const run = async (job: () => Promise<StudioCharacter>, failure: string) => {
    setBusy(true);
    setProblem(null);
    try {
      onChanged(await job());
      clear();
    } catch (error) {
      setProblem(`${failure} ${problemText(error)}`);
    } finally {
      setBusy(false);
    }
  };
  const save = () => {
    if (!kind.trim()) return setProblem("Írd be, milyen kapcsolat ez.");
    if (editing) return run(() => updateCharacterRelationship({ id: editing, kind, notes }), "A kapcsolatot nem sikerült menteni.");
    if (!target) return setProblem("Válaszd ki, kivel áll kapcsolatban.");
    return run(
      () => createCharacterRelationship({ fromCharacterId: character.id, toCharacterId: target, kind, notes }),
      "A kapcsolatot nem sikerült felvenni.",
    );
  };

  return (
    <View style={{ gap: 12 }}>
      <SectionTitle>Kapcsolatok</SectionTitle>
      {character.relationships.length === 0 ? (
        <Text style={{ fontSize: 15, lineHeight: 22, color: c.mutedForeground }}>Ennek a karakternek még nincs felvett kapcsolata.</Text>
      ) : (
        character.relationships.map((r) => (
          <View key={r.id} style={{ gap: 8, paddingBottom: 12, borderBottomWidth: hairline, borderColor: c.border }}>
            <Text style={{ fontSize: 17, lineHeight: 24, color: c.foreground }}>
              {nameOf(r.toCharacterId)}: {r.kind}
            </Text>
            {r.notes ? <Text style={{ fontSize: 15, lineHeight: 22, color: c.mutedForeground }}>{r.notes}</Text> : null}
            <View style={{ flexDirection: "row", gap: 8 }}>
              <Action
                label="Szerkesztés"
                disabled={busy}
                onPress={() => {
                  setEditing(r.id);
                  setTarget(r.toCharacterId);
                  setKind(r.kind);
                  setNotes(r.notes);
                  setProblem(null);
                }}
              />
              <Action
                tone="danger"
                label="Törlés"
                disabled={busy}
                onPress={() => run(() => deleteCharacterRelationship({ id: r.id }), "A kapcsolatot nem sikerült törölni.")}
              />
            </View>
          </View>
        ))
      )}
      {incoming.length > 0 ? (
        <View style={{ gap: 4 }}>
          <Text style={{ fontSize: 13, fontWeight: "600", color: c.mutedForeground }}>Mások kapcsolata vele</Text>
          {incoming.map((r) => (
            <Text key={r.id} style={{ fontSize: 15, lineHeight: 22, color: c.mutedForeground }}>
              {r.from}: {r.kind}
            </Text>
          ))}
        </View>
      ) : null}

      <Text style={{ fontSize: 13, fontWeight: "600", color: c.mutedForeground, marginTop: 8 }}>
        {editing ? `Kapcsolat szerkesztése: ${nameOf(target ?? "")}` : "Új kapcsolat"}
      </Text>
      {others.length === 0 ? (
        <Text style={{ fontSize: 15, lineHeight: 22, color: c.mutedForeground }}>Kapcsolathoz legalább két karakter kell.</Text>
      ) : (
        <>
          {editing ? null : (
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
              {others.map((o) => (
                <Chip key={o.id} label={o.name} tone={target === o.id ? "primary" : "default"} onPress={() => setTarget(o.id)} />
              ))}
            </View>
          )}
          <Field label="A kapcsolat jellege" value={kind} onChange={setKind} placeholder="pl. Felettes" />
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {RELATION_IDEAS.map((idea) => (
              <Chip key={idea} label={idea} tone="quiet" onPress={() => setKind(idea)} />
            ))}
          </View>
          <Field label="Megjegyzés" value={notes} onChange={setNotes} multiline placeholder="Mit kell tudni erről a kapcsolatról?" />
          {problem ? (
            <Text accessibilityRole="alert" style={{ fontSize: 15, lineHeight: 22, color: c.destructive }}>
              {problem}
            </Text>
          ) : null}
          <PrimaryButton tone="plain" label={busy ? "Mentés…" : editing ? "Kapcsolat mentése" : "Kapcsolat felvétele"} disabled={busy} onPress={save} />
          {editing ? <PrimaryButton tone="plain" label="Mégsem" disabled={busy} onPress={clear} /> : null}
        </>
      )}
    </View>
  );
}

function Editor({ character, others }: { character: StudioCharacter; others: StudioCharacter[] }) {
  const c = useThemeColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const toast = useToast();
  const { refresh } = useCast();
  const [form, setForm] = useState({
    name: character.name,
    rankJob: character.rankJob,
    gameplayRole: character.gameplayRole,
    description: character.description,
    storyNotes: character.storyNotes,
    gameKey: character.gameKey ?? "",
  });
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [preview, setPreview] = useState<CharacterState>("neutral");
  const set = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }));
  const dirty =
    form.name !== character.name ||
    form.rankJob !== character.rankJob ||
    form.gameplayRole !== character.gameplayRole ||
    form.description !== character.description ||
    form.storyNotes !== character.storyNotes ||
    form.gameKey !== (character.gameKey ?? "");

  const changed = (next: StudioCharacter) => {
    putCharacter(next);
    refresh();
  };

  const save = async () => {
    const gameKey = form.gameKey.trim().toLowerCase();
    if (!form.name.trim()) return setProblem("A karakternek kell név.");
    if (gameKey && !/^[a-z0-9_-]{1,40}$/.test(gameKey)) {
      return setProblem("A játékbeli azonosító csak ékezet nélküli kisbetűt, számot, kötőjelet és aláhúzást tartalmazhat.");
    }
    setSaving(true);
    setProblem(null);
    try {
      const next = await updateCharacter({ id: character.id, ...form, gameKey: gameKey || null });
      changed(next);
      setForm({
        name: next.name,
        rankJob: next.rankJob,
        gameplayRole: next.gameplayRole,
        description: next.description,
        storyNotes: next.storyNotes,
        gameKey: next.gameKey ?? "",
      });
      toast.show({ message: "Mentve." });
    } catch (error) {
      setProblem(`A változásokat nem sikerült menteni. ${problemText(error)}`);
    } finally {
      setSaving(false);
    }
  };

  const setActive = async (isActive: boolean) => {
    const before = character;
    putCharacter({ ...character, isActive });
    try {
      changed(await updateCharacter({ id: character.id, isActive }));
    } catch (error) {
      putCharacter(before);
      setProblem(`A váltás nem sikerült. ${problemText(error)}`);
    }
  };

  const remove = async () => {
    setDeleting(true);
    try {
      await deleteCharacter({ id: character.id });
      router.back();
      dropCharacter(character.id);
      refresh();
      toast.show({ message: `${character.name} törölve.` });
    } catch (error) {
      setDeleting(false);
      setProblem(`A karaktert nem sikerült törölni. ${problemText(error)}`);
    }
  };

  const usable = character.assets.flatMap((a) => (a.isActive && a.url ? [{ state: a.state, kind: a.kind, url: a.url }] : []));
  const shown = pickAsset(usable, preview);

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ ...readable, padding: 20, paddingBottom: insets.bottom + 32, gap: 32 }}
      >
        <View style={{ gap: 16 }}>
          <SectionTitle>Azonosság</SectionTitle>
          <Field label="Név" value={form.name} onChange={(name) => set({ name })} />
          <Field label="Rang vagy foglalkozás" value={form.rankJob} onChange={(rankJob) => set({ rankJob })} placeholder="pl. dokkmérnök" />
          <Field
            label="Szerep a játékban és a kihallgatásban"
            value={form.gameplayRole}
            onChange={(gameplayRole) => set({ gameplayRole })}
            placeholder="pl. Tanú"
            hint="A szerep minden ügyben ugyanaz."
          />
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {ROLE_IDEAS.map((idea) => (
              <Chip key={idea} label={idea} tone="quiet" onPress={() => set({ gameplayRole: idea })} />
            ))}
          </View>
          <Field label="Leírás" value={form.description} onChange={(description) => set({ description })} multiline />
          <Field
            label="Történeti jegyzetek"
            value={form.storyNotes}
            onChange={(storyNotes) => set({ storyNotes })}
            multiline
            hint="Csak itt, a Studióban látszik."
          />
          <Field
            label="Játékbeli azonosító"
            value={form.gameKey}
            onChange={(gameKey) => set({ gameKey })}
            plain
            placeholder="pl. mara"
            hint="Ez köti a képeket az ügy szereplőjéhez. Üresen hagyva a karakter nem jelenik meg a játékban."
          />
          {problem ? (
            <Text accessibilityRole="alert" style={{ fontSize: 15, lineHeight: 22, color: c.destructive }}>
              {problem}
            </Text>
          ) : null}
          <PrimaryButton label={saving ? "Mentés…" : dirty ? "Változások mentése" : "Nincs mentetlen változás"} disabled={saving || !dirty} onPress={save} />
          <Toggle
            label="Aktív"
            detail={character.isActive ? "Megjelenhet a játékban." : "Kikapcsolva: a játék a helyőrzőt mutatja."}
            value={character.isActive}
            onChange={setActive}
          />
        </View>

        <View style={{ gap: 16 }}>
          <SectionTitle>Képek és animációk állapotonként</SectionTitle>
          <Text style={{ fontSize: 15, lineHeight: 22, color: c.mutedForeground }}>
            Ha egy állapothoz nincs használható kép, a játék a semleges portrét mutatja. Az animáció hang nélkül, ismétlődve megy.
          </Text>
          {CHARACTER_STATES.map((state) => (
            <View key={state} style={{ gap: 12, paddingTop: 16, borderTopWidth: hairline, borderColor: c.border }}>
              <View style={{ gap: 2 }}>
                <Text style={{ fontFamily: serif.medium, fontSize: 22, lineHeight: 28, color: c.foreground }}>{STATE_LABEL[state]}</Text>
                {state === "neutral" ? (
                  <Text style={{ fontSize: 13, lineHeight: 18, color: c.mutedForeground }}>Alapértelmezett portré és nem kötelező üresjárati animáció.</Text>
                ) : null}
              </View>
              <View style={{ flexDirection: "row", gap: 12, alignItems: "flex-start" }}>
                {(["portrait", "loop"] as const).map((kind) => (
                  <AssetSlot
                    key={kind}
                    character={character}
                    state={state}
                    kind={kind}
                    asset={character.assets.find((a) => a.state === state && a.kind === kind)}
                    onChanged={changed}
                  />
                ))}
              </View>
            </View>
          ))}
        </View>

        <View style={{ gap: 12 }}>
          <SectionTitle>Mit mutat a játék</SectionTitle>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {CHARACTER_STATES.map((state) => (
              <Chip key={state} label={STATE_LABEL[state]} tone={preview === state ? "primary" : "default"} onPress={() => setPreview(state)} />
            ))}
          </View>
          <View style={{ flexDirection: "row", gap: 16, alignItems: "center" }}>
            <View
              style={{
                width: 72,
                height: 92,
                borderRadius: radius.control,
                borderWidth: hairline,
                borderColor: c.silver,
                backgroundColor: c.card,
                overflow: "hidden",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <CharacterMedia
                key={shown?.url ?? "none"}
                shown={character.isActive ? shown : null}
                placeholder={<Text style={{ fontSize: 13, color: c.mutedForeground }}>Helyőrző</Text>}
              />
            </View>
            <Text accessibilityLabel="A játékban látható" style={{ flex: 1, fontSize: 15, lineHeight: 22, color: c.foreground }}>
              {!character.isActive
                ? "A karakter ki van kapcsolva: a játék a monogramos helyőrzőt mutatja."
                : !shown
                  ? "Nincs használható kép: a játék a monogramos helyőrzőt mutatja."
                  : shown.state === preview
                    ? `${STATE_LABEL[preview]} ${shown.kind === "loop" ? "animáció" : "portré"}.`
                    : `Ehhez az állapothoz nincs kép: a semleges ${shown.kind === "loop" ? "animáció" : "portré"} látszik.`}
            </Text>
          </View>
        </View>

        <Relationships character={character} others={others} onChanged={changed} />

        <View style={{ gap: 12 }}>
          <SectionTitle>Törlés</SectionTitle>
          {confirmDelete ? (
            <>
              <Text style={{ fontSize: 15, lineHeight: 22, color: c.foreground }}>
                {character.name} minden adata, kapcsolata, képe és animációja véglegesen törlődik. Biztos?
              </Text>
              <PrimaryButton tone="danger" label={deleting ? "Törlés…" : "Igen, törlöm a karaktert"} disabled={deleting} onPress={remove} />
              <PrimaryButton tone="plain" label="Mégsem" disabled={deleting} onPress={() => setConfirmDelete(false)} />
            </>
          ) : (
            <PrimaryButton tone="danger" label="Karakter törlése" onPress={() => setConfirmDelete(true)} />
          )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function Loader() {
  const c = useThemeColors();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { status, characters, problem } = useStudio();
  const character = characters.find((ch) => ch.id === id);

  useEffect(() => {
    if (status === "idle") loadStudio();
  }, [status]);

  if (character) return <Editor key={character.id} character={character} others={characters.filter((ch) => ch.id !== character.id)} />;
  return (
    <View style={{ ...readable, flex: 1, padding: 20, gap: 12 }}>
      {status === "idle" || status === "loading" ? (
        <>
          <View className="bg-muted" style={{ height: 48, borderRadius: 12 }} />
          <View className="bg-muted" style={{ height: 48, borderRadius: 12 }} />
          <View className="bg-muted" style={{ height: 112, borderRadius: 12 }} />
        </>
      ) : (
        <>
          <Text style={{ fontSize: 17, lineHeight: 24, color: c.foreground }}>
            {status === "error" ? "A karaktert nem sikerült betölteni." : "Ez a karakter már nem létezik."}
          </Text>
          {status === "error" ? (
            <>
              <Text style={{ fontSize: 15, lineHeight: 22, color: c.mutedForeground }}>{problem}</Text>
              <PrimaryButton tone="plain" label="Újra" onPress={loadStudio} />
            </>
          ) : null}
        </>
      )}
    </View>
  );
}

export default function CharacterScreen() {
  return (
    <StudioGate>
      <Loader />
    </StudioGate>
  );
}
