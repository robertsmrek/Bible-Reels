import js from '@eslint/js';
import globals from 'globals';

export default [
  { ignores: ['hlas/ort.wasm.min.js', 'build/'] },
  js.configs.recommended,
  {
    languageOptions: { ecmaVersion: 2023, sourceType: 'module', globals: globals.browser },
    rules: { eqeqeq: 'error', 'no-var': 'error', 'prefer-const': ['error', { destructuring: 'all' }] },
  },
  { files: ['sw.js'], languageOptions: { sourceType: 'script', globals: globals.serviceworker } },
  { files: ['hlas/worker.js'], languageOptions: { sourceType: 'script', globals: globals.worker } },
  { files: ['tests/**', 'tools/**', '*.config.js'], languageOptions: { globals: globals.node } },
];
