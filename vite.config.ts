import { defineConfig } from 'vite-plus';

// Astro builds the site; Vite+ only provides formatting (oxfmt), linting (oxlint) and `vp check`.
// Vendored WordPress assets, the generated page HTML and the third-party agent skills are not
// ours to format or lint.
const vendoredAndGenerated = [
  'public/wp-content/**',
  'src/content/wp-pages/**',
  'src/vendor/**',
  'src/styles/vendor/**',
  '.agents/**',
  '.claude/**',
  'skills-lock.json',
];

export default defineConfig({
  fmt: {
    singleQuote: true,
    ignorePatterns: vendoredAndGenerated,
  },
  lint: {
    ignorePatterns: vendoredAndGenerated,
    jsPlugins: [{ name: 'vite-plus', specifier: 'vite-plus/oxlint-plugin' }],
    rules: { 'vite-plus/prefer-vite-plus-imports': 'error' },
    options: { typeAware: true, typeCheck: true },
  },
});
