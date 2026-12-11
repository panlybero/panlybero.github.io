// @ts-check
import { defineConfig } from 'astro/config';
import tailwindcss from "@tailwindcss/vite";

import react from "@astrojs/react";

// https://astro.build/config
export default defineConfig({
  vite: {
      plugins: [tailwindcss()],
      server: {
        allowedHosts: ['.ts.net', '.local'],
      },
  },
  site: 'https://plympe.com',
  base: '/',
  devToolbar: { enabled: false },
  integrations: [react()]
});