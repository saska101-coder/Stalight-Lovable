import { Platform } from "react-native";

// Spectral is the paper notebook and the narration; the system face is the terminal's controls;
// the mono face is only for what the machine prints (the clock, codes, readings).
export const serif = {
  light: "Spectral_300Light",
  regular: "Spectral_400Regular",
  italic: "Spectral_400Regular_Italic",
  medium: "Spectral_500Medium",
  semibold: "Spectral_600SemiBold",
} as const;

export const mono = Platform.select({ ios: "Menlo", android: "monospace", default: "ui-monospace, Menlo, monospace" }) as string;

// The wide display face of the title lettering only.
export const display = "Michroma_400Regular";
