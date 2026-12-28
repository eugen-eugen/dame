import stylistic from "@stylistic/eslint-plugin";

export default [
  {
    files: [ "**/*.js", "**/*.mjs", "**/*.cjs" ],
    plugins: {
      "@stylistic": stylistic,
    },
    rules: {
      "@stylistic/max-len": [ "error", { code: 120, tabWidth: 3 } ],
      "no-restricted-syntax": [
        "error",
        {
          selector: "IfStatement > :not(BlockStatement).consequent",
          message: "An if statement must have braces.",
        },
      ],
    },
  },
];
