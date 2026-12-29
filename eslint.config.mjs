import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  globalIgnores([
    ".next/**",
    "next-env.d.ts",
    "docs/design/src/build/**",
    // vendored Liquid Glass UI (copied verbatim, customised only through props)
    "src/components/liquid-glass/**",
  ]),
  {
    // The rules of the game stay pure: no framework, no database
    files: ["src/domain/**/*.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: ["next*", "react*", "firebase*", "@/server/*", "@/client/*", "@/components/*"],
        },
      ],
    },
  },
]);
