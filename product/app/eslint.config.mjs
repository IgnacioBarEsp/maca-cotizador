// Lint mínimo de la app: solo la regla de hooks de React sobre TS/TSX (#584).
// Más reglas entran en su propio cambio, no aquí.
import tsParser from "@typescript-eslint/parser";
import reactHooks from "eslint-plugin-react-hooks";

export default [
  {
    ignores: ["node_modules/**", "dist/**", "web-build/**", ".expo/**", "android/**", "ios/**"],
  },
  {
    files: ["**/*.{ts,tsx}"],
    languageOptions: {
      parser: tsParser,
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
    // El código ya trae avisos «eslint-disable … exhaustive-deps» para cuando esa regla entre; no se marcan como sobrantes.
    linterOptions: { reportUnusedDisableDirectives: "off" },
    plugins: { "react-hooks": reactHooks },
    rules: {
      "react-hooks/rules-of-hooks": "error",
    },
  },
];
