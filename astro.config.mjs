import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import solid from '@astrojs/solid-js';

export default defineConfig({
  output: 'static',
  integrations: [mdx(), solid()],
  devToolbar: { enabled: false },
});
