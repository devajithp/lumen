import { defineConfig, globalIgnores } from 'eslint/config';
import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTs from 'eslint-config-next/typescript';
import prettier from 'eslint-config-prettier';

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next:
  globalIgnores(['.next/**', 'out/**', 'build/**', 'next-env.d.ts']),
  // Must be last: turns off rules that clash with Prettier's formatting.
  prettier,
]);

export default eslintConfig;
