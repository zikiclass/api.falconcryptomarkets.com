import type { Config } from 'tailwindcss';
const config: Config = { content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'], theme: { extend: { colors: { canvas: '#05080b', mint: '#4cbd98', accent: '#29abf3' } } }, plugins: [] };
export default config;
