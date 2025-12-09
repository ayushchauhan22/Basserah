// Use CommonJS exports to ensure PostCSS (run by Vite) can load this reliably
// ESM PostCSS config (project uses "type": "module") — point Tailwind to the TS config file.
export default {
  plugins: {
    tailwindcss: { config: './tailwind.config.ts' },
    autoprefixer: {},
  },
};
