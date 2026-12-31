import { useRouter } from "expo-router";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { PrimaryButton, SectionTitle } from "@/components/game/parts";
import { Input } from "@/components/ui/Input";
import { useAccount } from "@/lib/account";
import { readable } from "@/lib/layout";
import { isBackendAvailable } from "@/lib/lovable-api";
import { resetStudio } from "@/lib/studio/store";
import { signIn, signOut, signUp } from "@/lib/supabase-auth";
import { useThemeColors } from "@/lib/theme";
import { serif } from "@/lib/type";

function signInProblem(error: unknown, creating: boolean): string {
  const text = error instanceof Error ? error.message.toLowerCase() : "";
  if (text.includes("not confirmed")) return "Az e-mail-címed még nincs megerősítve. Kattints a levélben kapott hivatkozásra, majd jelentkezz be.";
  if (text.includes("invalid login")) return "Hibás e-mail-cím vagy jelszó.";
  if (text.includes("already registered")) return "Ezzel az e-mail-címmel már van fiók. Jelentkezz be.";
  if (text.includes("password")) return "Ez a jelszó nem elég erős. Válassz hosszabbat, kevésbé gyakorit.";
  if (text.includes("rate") || text.includes("seconds")) return "Túl sok próbálkozás. Várj egy percet, és próbáld újra.";
  return creating ? "A fiókot nem sikerült létrehozni. Ellenőrizd a kapcsolatot, és próbáld újra." : "A bejelentkezés nem sikerült. Ellenőrizd a kapcsolatot, és próbáld újra.";
}

export default function AccountScreen() {
  const c = useThemeColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const account = useAccount();
  const [creating, setCreating] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const body = { fontSize: 15, lineHeight: 22, color: c.mutedForeground } as const;

  const submit = async () => {
    const address = email.trim();
    if (!address.includes("@")) return setProblem("Írd be az e-mail-címed.");
    if (password.length < 8) return setProblem(creating ? "A jelszó legalább 8 karakter legyen." : "Írd be a jelszavad.");
    setBusy(true);
    setProblem(null);
    try {
      if (creating) {
        await signUp(address, password);
        setSentTo(address);
        setCreating(false);
        setPassword("");
      } else {
        await signIn(address, password);
        setPassword("");
      }
    } catch (error) {
      setProblem(signInProblem(error, creating));
    } finally {
      setBusy(false);
    }
  };

  let content;
  if (account.loading) {
    content = <View className="bg-muted" style={{ height: 52, borderRadius: 12 }} />;
  } else if (account.userId) {
    content = (
      <>
        <View style={{ gap: 4 }}>
          <SectionTitle>Bejelentkezve</SectionTitle>
          <Text style={{ fontFamily: serif.regular, fontSize: 22, lineHeight: 28, color: c.foreground }}>{account.email}</Text>
          <Text style={body}>
            {account.checkingRole
              ? "Jogosultság ellenőrzése…"
              : account.isAdmin
                ? "Admin. A Character Studio elérhető."
                : "Ennek a fióknak nincs admin jogosultsága. A játékot ugyanúgy játszhatod; a Character Studiót csak a projekt tulajdonosa nyithatja meg."}
          </Text>
        </View>
        <View style={{ gap: 12 }}>
          {account.isAdmin ? <PrimaryButton label="Character Studio megnyitása" onPress={() => router.push("/studio")} /> : null}
          {!account.isAdmin && !account.checkingRole ? (
            <PrimaryButton tone="plain" label="Jogosultság újraellenőrzése" onPress={account.recheck} />
          ) : null}
          <PrimaryButton
            tone="plain"
            label="Kijelentkezés"
            onPress={() => {
              resetStudio();
              signOut().catch(() => {});
            }}
          />
        </View>
      </>
    );
  } else if (!isBackendAvailable()) {
    content = <Text style={body}>A bejelentkezés ebben a nézetben nem érhető el. A játék vendégként ugyanúgy játszható.</Text>;
  } else {
    content = (
      <>
        <View style={{ gap: 8 }}>
          <Text style={{ fontFamily: serif.regular, fontSize: 28, lineHeight: 36, color: c.foreground }}>
            {creating ? "Fiók létrehozása" : "Bejelentkezés"}
          </Text>
          <Text style={body}>A játékhoz nem kell fiók. Bejelentkezni csak a szerkesztői felülethez szükséges.</Text>
        </View>
        {sentTo ? (
          <Text accessibilityRole="alert" style={{ fontSize: 15, lineHeight: 22, color: c.foreground }}>
            Megerősítő levelet küldtünk ide: {sentTo}. Kattints a benne lévő hivatkozásra, utána itt bejelentkezhetsz.
          </Text>
        ) : null}
        <View style={{ gap: 12 }}>
          <Input
            value={email}
            onChangeText={setEmail}
            placeholder="E-mail-cím"
            placeholderTextColor={c.mutedForeground}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="email-address"
            textContentType="emailAddress"
            autoComplete="email"
            accessibilityLabel="E-mail-cím"
            style={{ fontSize: 17 }}
          />
          <Input
            value={password}
            onChangeText={setPassword}
            placeholder="Jelszó"
            placeholderTextColor={c.mutedForeground}
            secureTextEntry
            textContentType={creating ? "newPassword" : "password"}
            autoComplete={creating ? "new-password" : "current-password"}
            accessibilityLabel="Jelszó"
            onSubmitEditing={submit}
            returnKeyType="go"
            style={{ fontSize: 17 }}
          />
          {problem ? (
            <Text accessibilityRole="alert" style={{ fontSize: 15, lineHeight: 22, color: c.destructive }}>
              {problem}
            </Text>
          ) : null}
        </View>
        <View style={{ gap: 12 }}>
          <PrimaryButton
            label={busy ? "Egy pillanat…" : creating ? "Fiók létrehozása" : "Bejelentkezés"}
            disabled={busy}
            onPress={submit}
          />
          <PrimaryButton
            tone="plain"
            label={creating ? "Már van fiókom" : "Új fiók létrehozása"}
            disabled={busy}
            onPress={() => {
              setCreating((v) => !v);
              setProblem(null);
            }}
          />
        </View>
      </>
    );
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ ...readable, padding: 20, paddingBottom: insets.bottom + 32, gap: 32 }}
      >
        {content}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
