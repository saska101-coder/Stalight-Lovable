import Svg, { Circle, Defs, Ellipse, G, Polygon, RadialGradient, Stop } from "react-native-svg";

import { useThemeColors } from "@/lib/theme";

const C = 60;

/** One ray of the compass star as two facets, so the metal reads lit from one side. */
function ray(angle: number, length: number, half: number) {
  const a = (angle * Math.PI) / 180;
  const tip = `${(C + length * Math.cos(a)).toFixed(2)},${(C + length * Math.sin(a)).toFixed(2)}`;
  const side = (sign: number) => {
    const b = a + (sign * Math.PI) / 4;
    return `${(C + half * Math.cos(b)).toFixed(2)},${(C + half * Math.sin(b)).toFixed(2)}`;
  };
  return { lit: `${C},${C} ${side(-1)} ${tip}`, shade: `${C},${C} ${side(1)} ${tip}` };
}

function sparkle(x: number, y: number, r: number) {
  const k = r * 0.24;
  return `${x},${y - r} ${x + k},${y - k} ${x + r},${y} ${x + k},${y + k} ${x},${y + r} ${x - k},${y + k} ${x - r},${y} ${x - k},${y - k}`;
}

const LONG = [
  ray(-90, 50, 7),
  ray(0, 38, 7),
  ray(90, 54, 7),
  ray(180, 38, 7),
];
const SHORT = [-45, 45, 135, 225].map((a) => ray(a, 21, 6));
const SPARKLES = [-45, 45, 135, 225].map((a) => {
  const r = (a * Math.PI) / 180;
  return sparkle(C + 33 * Math.cos(r), C + 33 * Math.sin(r), 3.4);
});

/** The title emblem: a faceted compass star inside instrument rings, crossed by one orbit. */
export function StarEmblem({ size = 96 }: { size?: number }) {
  const c = useThemeColors();
  return (
    <Svg width={size} height={size} viewBox="0 0 120 120" accessibilityLabel="Starlight Obscura embléma">
      <Defs>
        <RadialGradient id="emblemHalo" cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor={c.glow} stopOpacity={0.34} />
          <Stop offset="0.55" stopColor={c.glow} stopOpacity={0.08} />
          <Stop offset="1" stopColor={c.glow} stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Circle cx={C} cy={C} r={58} fill="url(#emblemHalo)" />
      <Circle cx={C} cy={C} r={37} stroke={c.glowSoft} strokeOpacity={0.55} strokeWidth={0.9} strokeDasharray="13 5" fill="none" />
      <Circle cx={C} cy={C} r={30} stroke={c.glowSoft} strokeOpacity={0.3} strokeWidth={0.6} fill="none" />
      <Circle cx={C} cy={C} r={42} stroke={c.glowSoft} strokeOpacity={0.28} strokeWidth={0.6} strokeDasharray="22 44" fill="none" />
      <G rotation={-16} origin={`${C}, ${C}`}>
        <Ellipse cx={C} cy={C} rx={50} ry={15} stroke={c.glow} strokeOpacity={0.22} strokeWidth={3} fill="none" />
        <Ellipse cx={C} cy={C} rx={50} ry={15} stroke={c.glowSoft} strokeOpacity={0.85} strokeWidth={0.9} fill="none" />
        <Circle cx={C + 50} cy={C} r={1.8} fill={c.primaryForeground} />
      </G>
      {SHORT.map((r, i) => (
        <G key={`s${i}`}>
          <Polygon points={r.lit} fill={c.glowSoft} fillOpacity={0.85} />
          <Polygon points={r.shade} fill={c.steelLine} />
        </G>
      ))}
      {LONG.map((r, i) => (
        <G key={`l${i}`}>
          <Polygon points={r.lit} fill={c.primaryForeground} />
          <Polygon points={r.shade} fill={c.silver} fillOpacity={0.72} />
        </G>
      ))}
      {SPARKLES.map((p, i) => (
        <Polygon key={`k${i}`} points={p} fill={c.glowSoft} fillOpacity={0.9} />
      ))}
      <Circle cx={C} cy={C} r={5} fill={c.glow} fillOpacity={0.35} />
      <Circle cx={C} cy={C} r={2.2} fill={c.primaryForeground} />
    </Svg>
  );
}
