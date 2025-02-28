import globals from "globals";
import pluginJs from "@eslint/js";
import prettier from "eslint-plugin-prettier";
import importPlugin from "eslint-plugin-import";

// Combine rules
const rules = {
  ...pluginJs.configs.recommended.rules, // Directly importing recommended rules
  "no-undef": "error",
  "no-unused-vars": "error",
  "no-unreachable": "error",
  semi: ["error", "always"],
  eqeqeq: ["error", "always"],
  curly: ["error", "all"],
  "prefer-const": "warn",
  "prettier/prettier": ["error", { singleQuote: false }],
  "import/no-unresolved": ["error", { commonjs: true, amd: true }],
  "import/named": "error",
  "import/namespace": "error",
  "import/default": "error",
  "import/export": "error",
};

export default [
  {
    // Directly include the recommended configuration from @eslint/js plugin
    plugins: {
      prettier,
      import: importPlugin,
    },
    languageOptions: {
      globals: {
        ...globals.browser,
        __VU: "readonly",
        __ITER: "readonly",
        __ENV: "readonly",
        __dirname: true,
        process: true,
        require: true,
        module: true,
        exports: true,
      },
      ecmaVersion: 2021,
      sourceType: "module",
    },
    rules,
    ignores: ["test-data/**", "html-report/**", "sessions/**", "test-results/**"],
  },
];
