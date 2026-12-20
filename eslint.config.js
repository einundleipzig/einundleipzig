const js = require('@eslint/js');
const globals = require('globals');

module.exports = [
  {ignores: ['_site/**', 'node_modules/**', 'vendor/**', '.jekyll-cache/**']},
  js.configs.recommended,
  {
    files: ['_assets/js/**/*.js'],
    languageOptions: {
      ecmaVersion: 2015,
      sourceType: 'script',
      globals: {
        ...globals.browser,
        // loaded from a CDN, see _includes/head.html, d3.html and the visualization includes
        $: 'readonly',
        jQuery: 'readonly',
        d3: 'readonly',
        colorbrewer: 'readonly',
        L: 'readonly'
      }
    },
    rules: {
      // scripts must not leak variables into the global scope
      'no-implicit-globals': 'error'
    }
  }
];
