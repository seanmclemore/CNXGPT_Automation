import globals from "globals";
import pluginJs from "@eslint/js";
import prettier from "eslint-plugin-prettier";

const recommendedJsRules = pluginJs.configs.recommended.rules;

// Combine rules
const rules = {
  ...recommendedJsRules,
  "no-undef": "error",
  "no-unused-vars": "error",
  "no-unreachable": "error",
  semi: ["error", "always"],
  eqeqeq: ["error", "always"],
  curly: ["error", "all"],
  "prefer-const": "warn",
  "prettier/prettier": ["error", { singleQuote: false }],
};

export default {
  languageOptions: {
    globals: {
      ...globals.browser,
      __dirname: true,
      process: true,
      require: true,
      module: true,
      exports: true,
    },
    parserOptions: {
      ecmaVersion: 2021,
      sourceType: "module",
    },
  },

  rules,
  plugins: {
    prettier,
  },
  ignores: ["test-data/**", "html-report/**", "sessions/**", "test-results/**"],
};
