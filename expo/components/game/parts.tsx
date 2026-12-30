import { SymbolView } from "expo-symbols";
import type { SFSymbol } from "expo-symbols";
import { Pressable, Text, View } from "react-native";

import type { LogLine } from "@/lib/game/store";
import { tick } from "@/lib/haptics";
import { symbolProps } from "@/lib/symbols";
import { radius, useThemeColors } from "@/lib/theme";
import { mono, serif } from "@/lib/type";
import { cn } from "@/lib/utils";

type ChipProps = {
  label: string;
  onPress: () => void;
  icon?: SFSymbol;
  tone?: "default" | "primary" | "quiet" | "signal";
  disabled?: boolean;
};

/** A contextual action: what the Lieutenant can do right now without typing. */
export function Chip({ label, onPress, icon, tone = "default", disabled }: ChipProps) {
  const c = useThemeColors();
  const color = tone === "primary" ? c.primaryForeground : tone === "signal" ? c.signal : tone === "quiet" ? c.mutedForeground : c.foreground;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={() => {
        tick();
        onPress();
      }}
      className={cn("flex-row items-center active:opacity-60", tone === "primary" ? "bg-primary" : "bg-secondary")}
      style={{ minHeight: 44, paddingHorizontal: 14, gap: 8, borderRadius: radius.control, opacity: disabled ? 0.4 : 1 }}
    >
      {icon ? <SymbolView {...symbolProps(icon)} size={18} tintColor={color} /> : null}
      <Text style={{ fontSize: 15, color, fontWeight: tone === "primary" ? "600" : "400" }}>{label}</Text>
    </Pressable>
  );
}

/** One line of the story. Narration is the notebook's serif; what a character says carries their name. */
export function LogLineView({ line }: { line: LogLine }) {
  const c = useThemeColors();
  const body = { fontFamily: serif.regular, fontSize: 17, lineHeight: 26 } as const;
  switch (line.kind) {
    case "speech":
      return (
        <View style={{ gap: 2 }}>
          <Text style={{ fontSize: 13, fontWeight: "600", letterSpacing: 0.6, color: c.accent }}>{line.speakerName}</Text>
          <Text style={{ ...body, color: c.foreground }}>{line.text}</Text>
        </View>
      );
    case "player":
      return (
        <View style={{ flexDirection: "row", gap: 8, paddingTop: 8 }}>
          <Text style={{ fontSize: 15, lineHeight: 22, color: c.accent }}>›</Text>
          <Text style={{ flex: 1, fontSize: 15, lineHeight: 22, color: c.mutedForeground }}>{line.text}</Text>
        </View>
      );
    case "thought":
      return <Text style={{ ...body, fontFamily: serif.italic, color: c.silver }}>{line.text}</Text>;
    case "clarify":
      return <Text style={{ fontSize: 15, lineHeight: 22, color: c.mutedForeground }}>{line.text}</Text>;
    case "system":
      return <Text style={{ fontFamily: mono, fontSize: 13, lineHeight: 20, color: c.mutedForeground }}>{line.text}</Text>;
    case "stress":
      return (
        <View style={{ flexDirection: "row", gap: 8, alignItems: "flex-start" }}>
          <SymbolView {...symbolProps("waveform")} size={18} tintColor={c.signal} />
          <Text style={{ flex: 1, fontFamily: mono, fontSize: 13, lineHeight: 20, color: c.signal }}>{line.text}</Text>
        </View>
      );
    case "evidence":
    case "deduction":
      return (
        <View
          style={{
            flexDirection: "row",
            gap: 10,
            alignItems: "flex-start",
            backgroundColor: c.card,
            borderRadius: radius.control,
            padding: 12,
          }}
        >
          <SymbolView {...symbolProps(line.kind === "evidence" ? "doc.text" : "lightbulb")} size={18} tintColor={c.silver} />
          <Text style={{ flex: 1, fontFamily: serif.medium, fontSize: 15, lineHeight: 22, color: c.foreground }}>
            {line.kind === "deduction" ? `Következtetés: ${line.text}` : line.text}
          </Text>
        </View>
      );
    default:
      return <Text style={{ ...body, color: c.foreground, opacity: 0.86 }}>{line.text}</Text>;
  }
}

export function SectionTitle({ children }: { children: string }) {
  const c = useThemeColors();
  return <Text style={{ fontSize: 13, fontWeight: "600", letterSpacing: 0.4, color: c.mutedForeground }}>{children}</Text>;
}

/** The screen's main action. */
export function PrimaryButton({ label, onPress, disabled, tone = "primary" }: { label: string; onPress: () => void; disabled?: boolean; tone?: "primary" | "plain" | "danger" }) {
  const c = useThemeColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      className={cn("items-center justify-center active:opacity-70", tone === "primary" ? "bg-primary" : "bg-secondary")}
      style={{ minHeight: 52, borderRadius: radius.control, paddingHorizontal: 20, opacity: disabled ? 0.4 : 1 }}
    >
      <Text
        style={{
          fontSize: 17,
          fontWeight: "600",
          color: tone === "primary" ? c.primaryForeground : tone === "danger" ? c.destructive : c.foreground,
        }}
      >
        {label}
      </Text>
    </Pressable>
  );
}
