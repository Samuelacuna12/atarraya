import { appCache } from './demo/pwa.js'
import { sections } from './src/markup.js'

export default {
  base: './',
  server: { port: 5211, strictPort: true },
  build: { rollupOptions: { input: ['index.html', 'demo/index.html'] } },
  plugins: [
    appCache(),
    {
      name: 'atarraya-html',
      transformIndexHtml: {
        order: 'pre',
        handler: (html) => html.replace(/<!-- (\w+) -->/g, (tag, key) => sections[key] ?? tag),
      },
    },
  ],
}
