import config, { esmConfig } from '@iobroker/eslint-config';
import globals from 'globals';

export default [
    ...config,
    ...esmConfig,
    {
        rules: { 'prettier/prettier': 'off', curly: 'off', 'brace-style': 'off' },
    },
    {
        files: ['admin/webcomponents/**/*.js', 'widgets/snapmaker-u1/**/*.js'],
        languageOptions: { globals: globals.browser },
    },
    {
        // VIS 1 loads this bridge as a classic browser script; its dictionary is generated.
        files: ['widgets/snapmaker-u1/bridge.js'],
        languageOptions: { sourceType: 'script' },
        rules: { 'unicorn/prefer-module': 'off', 'quote-props': 'off', 'prefer-template': 'off' },
    },
    {
        files: ['test/**/*.{mjs,cjs}'],
        languageOptions: { globals: { ...globals.node, ...globals.mocha, ...globals.browser } },
    },
];
