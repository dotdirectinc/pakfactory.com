import js from "@eslint/js";
import tseslint from "typescript-eslint";

export default tseslint.config(
  {
    ignores: [
      "**/node_modules/**",
      "**/.next/**",
      "**/dist/**",
      "**/.turbo/**",
      "**/.sanity/**",
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    rules: {
      "@typescript-eslint/no-unused-vars": [
        "warn",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_" },
      ],
    },
  },
  {
    files: ["apps/workspace/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["@pakfactory/supabase", "@pakfactory/supabase/*", "@supabase/*"],
              message:
                "apps/workspace must not import Supabase (PLAT-118 / PLAT-120). Use src/lib/auth/ and src/lib/api/ seams instead.",
            },
            {
              group: ["**/_components", "**/_components/*"],
              message:
                "ADR-005: app/ is routing-only. Place components under src/components/<feature>/ or src/components/ui/.",
            },
          ],
        },
      ],
    },
  }
);
