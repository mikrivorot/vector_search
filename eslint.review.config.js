const sonarjs = require("eslint-plugin-sonarjs");

module.exports = [
  { ignores: ["node_modules/", "data/"] },
  {
    files: ["**/*.js"],
    languageOptions: {
      ecmaVersion: "latest",
      sourceType: "commonjs",
    },
    plugins: { sonarjs },
    rules: {
      "sonarjs/no-identical-expressions": "error",
      "sonarjs/no-identical-conditions": "error",
      "sonarjs/no-all-duplicated-branches": "error",
      "sonarjs/no-element-overwrite": "error",
    },
  },
];
