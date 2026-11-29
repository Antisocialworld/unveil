# Fonts

Bundled in the app. Never loaded from another host. Both families are SIL Open Font License 1.1.

| Key (expo-font) | File | Status |
|---|---|---|
| `Inter-Medium` | `Inter-Medium.otf` | Present. Inter 4.0, weight 500. |
| `RedHatDisplay-Medium` | `RedHatDisplay-Medium.ttf` | Present. Fetched from the official Red Hat Font repository; checked as TrueType, family “Red Hat Display Medium”, SIL OFL 1.1. |
| `RedHatDisplay-SemiBold` | `RedHatDisplay-SemiBold.ttf` | Present. Fetched from the official Red Hat Font repository; checked as TrueType, family “Red Hat Display SemiBold”, SIL OFL 1.1. |

F9 re-fetch check (29 Nov 2026): both static TTFs were fetched to a temporary folder and byte-compared with the bundled files. Both matched; no files were replaced. The temporary folder was deleted. The published OS/2 weight classes are 596 (Medium) and 707 (SemiBold); the app keeps the registered names above.

Rules for the agent:
- Register with `useFonts` from `expo-font`, using the keys above and `require('./Inter-Medium.otf')` style paths.
- Do not substitute another font for a missing file. Until a file is added, `typography.ts` uses `fallbackFontFamily` ('System') for that style.
- Do not download fonts at run time.
- Weights used: Red Hat Display 500 and 600, Inter 500. No other weights.
