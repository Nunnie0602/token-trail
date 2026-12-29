import js from "@eslint/js";
import reactHooks from "eslint-plugin-react-hooks";
import tseslint from "typescript-eslint";

export default tseslint.config(
  {
    ignores: ["**/dist/", "**/node_modules/", "**/.wrangler/", "pipeline/", "backend/", "local_doc/"],
  },
  js.configs.recommended,
  tseslint.configs.recommended,
  {
    files: ["game/src/**/*.{ts,tsx}"],
    ...reactHooks.configs.flat["recommended-latest"],
  },
);
