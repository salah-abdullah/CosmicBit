import js from '@eslint/js'
import vue from 'eslint-plugin-vue'
import prettier from 'eslint-config-prettier'
import globals from 'globals'
import tseslint from 'typescript-eslint'

export default [
  { ignores: ['dist/**', 'node_modules/**', 'test-results/**', 'playwright-report/**'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  ...vue.configs['flat/recommended'],
  { files: ['**/*.vue'], languageOptions: { parserOptions: { parser: tseslint.parser } } },
  {
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      globals: {
        ...globals.browser,
        // Injected by Vite's `define` in vite.config.js
        CESIUM_BASE_URL: 'readonly'
      }
    },
    rules: {
      // Route views are single words by design (Home, Globe, Settings)
      'vue/multi-word-component-names': 'off',
      'no-console': ['warn', { allow: ['warn', 'error'] }],
      'no-unused-vars': 'off',
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', caughtErrors: 'none' }]
    }
  },
  {
    files: ['src/workers/**'],
    languageOptions: { globals: globals.worker }
  },
  {
    files: ['*.config.{js,ts}'],
    languageOptions: { globals: globals.node }
  },
  {
    files: ['e2e/**'],
    languageOptions: { globals: globals.node }
  },
  {
    files: ['scripts/**'],
    languageOptions: { globals: globals.node },
    rules: { 'no-console': 'off' }
  },
  // Must stay last: turns off rules that conflict with Prettier
  prettier
]
