import Svg, { Circle, Polygon } from "react-native-svg";

import { useThemeColors } from "@/lib/theme";

function star(cx: number, cy: number, points: number, outer: number, inner: number, rotation = -90): string {
  const out: string[] = [];
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = ((rotation + (i * 180) / points) * Math.PI) / 180;
    out.push(`${(cx + r * Math.cos(a)).toFixed(2)},${(cy + r * Math.sin(a)).toFixed(2)}`);
  }
  return out.join(" ");
}

/** Nine small stars on a ring around the eight-pointed navigation star of the state crest. */
export function Insignia({ size = 96 }: { size?: number }) {
  const c = useThemeColors();
  const ring = Array.from({ length: 9 }, (_, i) => {
    const a = ((-90 + i * 40) * Math.PI) / 180;
    return { x: 50 + 40 * Math.cos(a), y: 50 + 40 * Math.sin(a) };
  });
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100" accessibilityLabel="Kilenccsillagos jelvény">
      <Circle cx={50} cy={50} r={40} stroke={c.silver} strokeOpacity={0.28} strokeWidth={0.5} fill="none" />
      <Circle cx={50} cy={50} r={27} stroke={c.silver} strokeOpacity={0.18} strokeWidth={0.5} fill="none" />
      {/* Four long cardinal rays over four short diagonal ones. */}
      <Polygon points={star(50, 50, 4, 13, 3.2, -45)} fill={c.silver} fillOpacity={0.55} />
      <Polygon points={star(50, 50, 4, 23, 3.4)} fill={c.silver} />
      {ring.map((p, i) => (
        <Polygon key={i} points={star(p.x, p.y, 4, 3.6, 1.1)} fill={c.silver} />
      ))}
    </Svg>
  );
}
