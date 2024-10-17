import globals from "globals";
import pluginJs from "@eslint/js";

export default [
  {
    languageOptions: {
      globals: {
        ...globals.browser,
        __dirname: true,
        process: true,
        require: true,
      },
      parserOptions: {
        ecmaVersion: 2021,
        sourceType: "module"
      },
    },
    
    rules: {
      "no-undef": "warn",
      "no-unused-vars": "warn",
      "no-unreachable": "warn", // Treat unreachable code as a warning
    },
  },
  pluginJs.configs.recommended,
];