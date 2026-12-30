import { SymbolView } from "expo-symbols";
import type { SFSymbol } from "expo-symbols";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from "react-native-reanimated";
import Svg, { Defs, LinearGradient, Path, Polygon, Stop } from "react-native-svg";

import { tick } from "@/lib/haptics";
import { tempo, useReduceMotion } from "@/lib/motion";
import { symbolProps } from "@/lib/symbols";
import { useThemeColors, type ThemeColors } from "@/lib/theme";

export type MenuButtonVariant = "primary" | "steel" | "plate";

type Props = {
  label: string;
  onPress: () => void;
  /** `primary` is the lit cyan frame, `steel` the bracketed gunmetal bar, `plate` the plain cut plate. */
  variant?: MenuButtonVariant;
  disabled?: boolean;
  /** A second, smaller line under the label, such as why the button is unavailable. */
  detail?: string;
  /** A symbol at the leading edge (steel and plate). */
  icon?: SFSymbol;
  accessibilityLabel?: string;
};

type Size = { w: number; h: number };

/** A box with all four corners cut, inset from the frame. */
function cut({ w, h }: Size, inset: number, c: number): string {
  const l = inset;
  const t = inset;
  const r = w - inset;
  const b = h - inset;
  return `${l + c},${t} ${r - c},${t} ${r},${t + c} ${r},${b - c} ${r - c},${b} ${l + c},${b} ${l},${b - c} ${l},${t + c}`;
}

/** The outer metal: one bracket wrapping each end, longer along the top on the left and along the bottom on the right. */
function brackets({ w, h }: Size, inset: number, c: number, long: number, short: number): string {
  const l = inset;
  const t = inset;
  const r = w - inset;
  const b = h - inset;
  return (
    `M${l + long},${t} L${l + c},${t} L${l},${t + c} L${l},${b - c} L${l + c},${b} L${l + short},${b} ` +
    `M${r - long},${b} L${r - c},${b} L${r},${b - c} L${r},${t + c} L${r - c},${t} L${r - short},${t}`
  );
}

function Frame({ size, variant, disabled, traces, c }: { size: Size; variant: MenuButtonVariant; disabled: boolean; traces: boolean; c: ThemeColors }) {
  const { w, h } = size;
  const cy = h / 2;
  const id = `${variant}${disabled ? "Off" : "On"}`;
  const metal = disabled ? c.steelLine : c.silver;

  if (variant === "primary") {
    const edge = disabled ? c.steelLine : c.glow;
    const panel = cut(size, 6.5, 11);
    const ax = w - 40;
    return (
      <Svg width={w} height={h} style={StyleSheet.absoluteFill}>
        <Defs>
          <LinearGradient id={`fill${id}`} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={disabled ? c.steel : c.glowPanel} stopOpacity={0.96} />
            <Stop offset="0.5" stopColor={disabled ? c.steelDeep : c.glowPanelDeep} stopOpacity={0.94} />
            <Stop offset="1" stopColor={disabled ? c.steel : c.glowPanel} stopOpacity={0.96} />
          </LinearGradient>
          <LinearGradient id={`metal${id}`} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={metal} />
            <Stop offset="0.5" stopColor={c.steelLine} />
            <Stop offset="1" stopColor={metal} />
          </LinearGradient>
        </Defs>
        {/* The light the edge throws: wide and faint, then tighter, under the crisp line. */}
        {disabled ? null : (
          <>
            <Polygon points={panel} fill="none" stroke={c.glow} strokeOpacity={0.1} strokeWidth={11} strokeLinejoin="round" />
            <Polygon points={panel} fill="none" stroke={c.glow} strokeOpacity={0.22} strokeWidth={6} strokeLinejoin="round" />
          </>
        )}
        <Polygon points={panel} fill={`url(#fill${id})`} />
        {/* Circuit traces inside the panel. */}
{!traces ? null : (
        <Path
          d={
            `M18,${cy - 9} h${w * 0.07} l7,7 h${w * 0.06} M18,${cy + 11} h${w * 0.05} l5,-5 h${w * 0.09} ` +
            `M${w - 62},${cy - 13} h-${w * 0.06} l-6,6 h-${w * 0.05} M${w - 62},${cy + 14} h-${w * 0.08} l-5,-5 h-${w * 0.04}`
          }
          stroke={edge}
          strokeOpacity={0.26}
          strokeWidth={1}
          fill="none"
        />
        )}
        <Polygon points={panel} fill="none" stroke={edge} strokeWidth={1.8} strokeLinejoin="round" />
        <Path d={`M22,9.5 H${w - 22}`} stroke={c.primaryForeground} strokeOpacity={disabled ? 0.06 : 0.3} strokeWidth={1} />
        <Polygon points={cut(size, 1.5, 14)} fill="none" stroke={metal} strokeOpacity={0.25} strokeWidth={1} />
        <Path
          d={brackets(size, 1.5, 14, w * 0.3, w * 0.2)}
          stroke={`url(#metal${id})`}
          strokeWidth={2.6}
          strokeLinejoin="round"
          strokeLinecap="square"
          fill="none"
        />
        {/* The forward mark. */}
        <Path
          d={`M${ax - 16},${cy} H${ax + 1} M${ax - 9},${cy - 4} V${cy + 4} M${ax + 1},${cy - 8} L${ax + 11},${cy} L${ax + 1},${cy + 8}`}
          stroke={edge}
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
      </Svg>
    );
  }

  if (variant === "steel") {
    return (
      <Svg width={w} height={h} style={StyleSheet.absoluteFill}>
        <Defs>
          <LinearGradient id={`fill${id}`} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={c.steel} stopOpacity={0.95} />
            <Stop offset="1" stopColor={c.steelDeep} stopOpacity={0.95} />
          </LinearGradient>
        </Defs>
        <Polygon points={cut(size, 5.5, 9)} fill={`url(#fill${id})`} stroke={c.steelLine} strokeWidth={1} />
        {/* Corner brackets standing off the bar. */}
        <Path
          d={
            `M22,1.5 H11 L1.5,11 V${cy - 6} M1.5,${cy + 6} V${h - 11} L11,${h - 1.5} H22 ` +
            `M${w - 22},1.5 H${w - 11} L${w - 1.5},11 V${cy - 6} M${w - 1.5},${cy + 6} V${h - 11} L${w - 11},${h - 1.5} H${w - 22}`
          }
          stroke={metal}
          strokeOpacity={0.85}
          strokeWidth={2}
          strokeLinejoin="round"
          fill="none"
        />
        {/* Hazard dashes on the top edge and a gauge at the trailing end. */}
        <Path
          d={`M34,5.5 l-3,4 M39,5.5 l-3,4 M44,5.5 l-3,4 M${w - 34},5.5 l-3,4 M${w - 39},5.5 l-3,4 M${w - 44},5.5 l-3,4`}
          stroke={metal}
          strokeOpacity={0.6}
          strokeWidth={1.2}
        />
        <Path
          d={`M${w - 20},${cy - 10} V${cy + 10} M${w - 20},${cy - 10} h-5 M${w - 20},${cy - 3} h-3 M${w - 20},${cy + 3} h-3 M${w - 20},${cy + 10} h-5`}
          stroke={c.steelLine}
          strokeWidth={1}
        />
      </Svg>
    );
  }

  // The plate: two opposite corners cut, a metal run along each, closed by a short lit dash.
  const k = 13;
  const accent = disabled ? c.steelLine : c.glow;
  return (
    <Svg width={w} height={h} style={StyleSheet.absoluteFill}>
      <Defs>
        <LinearGradient id={`fill${id}`} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={c.steel} stopOpacity={0.95} />
          <Stop offset="1" stopColor={c.steelDeep} stopOpacity={0.95} />
        </LinearGradient>
      </Defs>
      <Polygon
        points={`${3 + k},3 ${w - 3},3 ${w - 3},${h - 3 - k} ${w - 3 - k},${h - 3} 3,${h - 3} 3,${3 + k}`}
        fill={`url(#fill${id})`}
        stroke={c.steelLine}
        strokeWidth={1}
      />
      <Path
        d={`M3,${3 + k + 6} V${3 + k} L${3 + k},3 H${w * 0.2} M${w - 3},${h - 3 - k - 6} V${h - 3 - k} L${w - 3 - k},${h - 3} H${w * 0.8}`}
        stroke={metal}
        strokeWidth={2.6}
        strokeLinejoin="round"
        fill="none"
      />
      <Path d={`M${w * 0.2 + 6},3 h14 M${w * 0.8 - 6},${h - 3} h-14`} stroke={accent} strokeWidth={2.6} />
    </Svg>
  );
}

/**
 * A title-menu button drawn as a cut metal frame. The label is real text over a vector frame that
 * is redrawn to whatever size the label and the person's text size give the button.
 */
export function MenuButton({ label, onPress, variant = "primary", disabled = false, detail, icon, accessibilityLabel }: Props) {
  const c = useThemeColors();
  const reduceMotion = useReduceMotion();
  const [size, setSize] = useState<Size | null>(null);
  const scale = useSharedValue(1);
  const dip = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  const primary = variant === "primary";
  const ink = disabled ? c.mutedForeground : c.primaryForeground;

  const press = (to: number) => {
    if (reduceMotion) return;
    scale.value = withSpring(to, { dampingRatio: 1, duration: tempo.press });
  };

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityHint={detail}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPressIn={() => press(0.97)}
      onPressOut={() => press(1)}
      onPress={() => {
        tick();
        onPress();
      }}
      className="active:opacity-80"
    >
      <Animated.View style={dip}>
        <View
          onLayout={(e) => {
            const { width, height } = e.nativeEvent.layout;
            if (width > 0 && height > 0 && (size?.w !== width || size?.h !== height)) setSize({ w: width, h: height });
          }}
          style={{
            minHeight: primary ? 62 : 54,
            paddingVertical: 10,
            paddingHorizontal: 44,
            alignItems: "center",
            justifyContent: "center",
            opacity: disabled ? 0.62 : 1,
          }}
        >
          {size ? <Frame size={size} variant={variant} disabled={disabled} traces={!disabled && !detail} c={c} /> : null}
          {icon ? (
            <View pointerEvents="none" style={{ position: "absolute", left: 20, top: 0, bottom: 0, justifyContent: "center" }}>
              <SymbolView {...symbolProps(icon)} size={22} tintColor={disabled ? c.steelLine : c.silver} />
            </View>
          ) : null}
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.7}
            style={{
              fontSize: primary ? 20 : 17,
              lineHeight: primary ? 26 : 22,
              fontWeight: "800",
              letterSpacing: 1,
              textTransform: "uppercase",
              textAlign: "center",
              color: ink,
              // Room inside the text box for the glow, which is clipped at its edge.
              paddingHorizontal: 12,
              textShadowColor: primary && !disabled ? c.glow : "transparent",
              textShadowRadius: primary && !disabled ? 8 : 0,
              textShadowOffset: { width: 0, height: 0 },
            }}
          >
            {label}
          </Text>
          {detail ? (
            <Text numberOfLines={1} style={{ fontSize: 13, lineHeight: 18, textAlign: "center", color: disabled ? c.mutedForeground : c.glowSoft }}>
              {detail}
            </Text>
          ) : null}
        </View>
      </Animated.View>
    </Pressable>
  );
}
