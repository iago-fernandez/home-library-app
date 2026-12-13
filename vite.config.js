import { defineConfig } from 'vite';
import adapter from '@sveltejs/adapter-static';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';
import { withPwa } from '@vite-pwa/sveltekit';

export default defineConfig({
  plugins: [
    ...withPwa(
      {
        preprocess: vitePreprocess(),
        adapter: adapter({
          fallback: 'index.html'
        })
      },
      {
        registerType: 'autoUpdate',
        injectRegister: 'script',
        manifest: {
          short_name: 'HomeLib',
          name: 'Home Library System',
          start_url: '/',
          display: 'standalone',
          theme_color: '#ffffff',
          background_color: '#ffffff',
          icons: [
            {
              src: '/favicon.svg',
              sizes: '192x192 512x512',
              type: 'image/svg+xml',
              purpose: 'any maskable'
            }
          ]
        }
      }
    )
  ]
});
