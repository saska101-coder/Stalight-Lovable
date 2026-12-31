import { useRouter } from "expo-router";
import type { ReactNode } from "react";
import { Text, View } from "react-native";

import { PrimaryButton } from "@/components/game/parts";
import { useAccount } from "@/lib/account";
import { readable } from "@/lib/layout";
import { useThemeColors } from "@/lib/theme";
import { serif } from "@/lib/type";

/**
 * Keeps the Studio's screens to the admin. This only decides what is drawn: the records and the files
 * themselves are refused by the server to anyone else.
 */
export function StudioGate({ children }: { children: ReactNode }) {
  const c = useThemeColors();
  const router = useRouter();
  const account = useAccount();
  if (account.isAdmin) return <>{children}</>;
  const waiting = account.loading || account.checkingRole;
  return (
    <View style={{ ...readable, flex: 1, padding: 20, gap: 12 }}>
      {waiting ? (
        <>
          <View className="bg-muted" style={{ height: 28, width: "60%", borderRadius: 8 }} />
          <View className="bg-muted" style={{ height: 52, borderRadius: 12 }} />
        </>
      ) : (
        <>
          <Text style={{ fontFamily: serif.regular, fontSize: 22, lineHeight: 28, color: c.foreground }}>
            {account.userId ? "Ehhez admin jogosultság kell" : "A Character Studio az adminé"}
          </Text>
          <Text style={{ fontSize: 15, lineHeight: 22, color: c.mutedForeground }}>
            {account.userId
              ? "Ez a fiók nem nyithatja meg a szerkesztői felületet."
              : "Jelentkezz be az admin fiókkal a karakterek szerkesztéséhez."}
          </Text>
          <PrimaryButton label={account.userId ? "Fiók" : "Bejelentkezés"} onPress={() => router.push("/account")} />
        </>
      )}
    </View>
  );
}
