# STARLIGHT OBSCURA

Native iPhone and Android detective game (Expo, React Native, TypeScript) under `expo/`. In-game text is Hungarian.

## Architecture rules

- **The engine decides, the narrator narrates.** `expo/lib/game/engine/` is pure TypeScript with no React, React Native, storage or network imports, so a web client can reuse it. Why: the design document requires a deterministic, portable engine.
- **Case data is a structured file per case** in `expo/lib/game/cases/<case>/case.ts` (type `CaseFile`). A new case is a new file registered in `expo/lib/game/session.ts`; no engine change. Why: cases must be editable without touching logic.
- **Screens never import a case file.** They go through `expo/lib/game/session.ts` and render only `PlayerView` (`engine/view.ts`), which carries no gate, undiscovered clue or answer. Why: this is the boundary a server enforces once a backend exists; the case file then moves server-side unchanged.
- **Narration goes through `NarratorProvider`** (`expo/lib/game/narrator/provider.ts`). The default prints the engine's own wording; an AI narrator is a new provider passed to `GameProvider` and must be called from a server. It only receives engine-approved beats. Why: no external AI call or key in the app.
- **Every game rule has a test** in `expo/lib/game/engine/engine.test.ts`; run `bun test` from `expo/`. Why: the rules (gates, patience, Crosscheck, accusation) are the product.
- **No randomness in the engine.** Why: identical input must give identical outcomes.
- The app is dark in both appearances (`userInterfaceStyle: "dark"`); extra palette roles (`accent`, `silver`, `signal`, `deep`, `petrol`) live in `expo/lib/theme.ts`. `signal` (amber) is only for the temple module's stress readings.
