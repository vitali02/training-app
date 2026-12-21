// Catches names used but never defined (the v0.17.0 crash). Needs eslint@8 + eslint-plugin-react in /tmp/lint:
//   (cd /tmp/lint && npm i eslint@8 eslint-plugin-react@7)  →  node scripts/lint-undef.cjs
const { ESLint } = require('/tmp/lint/node_modules/eslint');
(async () => {
  const e = new ESLint({ cwd: process.cwd(), useEslintrc: false, resolvePluginsRelativeTo: '/tmp/lint', overrideConfig: { plugins: ['react'], parserOptions: { ecmaVersion: 2022, sourceType: 'module', ecmaFeatures: { jsx: true } }, env: { browser: true, es2022: true, node: true }, rules: { 'no-undef': 'error', 'react/jsx-no-undef': 'error' } } });
  const r = await e.lintFiles(['src/**/*.jsx', 'src/**/*.js']);
  let n = 0;
  for (const f of r) for (const m of f.messages) { n++; console.log(f.filePath.split('src/')[1], m.line, m.message); }
  console.log(n ? `${n} problem(s)` : `ok – ${r.length} files`); process.exit(n ? 1 : 0);
})();
