import { sections } from './src/markup.js'

export default {
  base: './',
  plugins: [
    {
      name: 'atarraya-html',
      transformIndexHtml: {
        order: 'pre',
        handler: (html) => html.replace(/<!-- (\w+) -->/g, (tag, key) => sections[key] ?? tag),
      },
    },
  ],
}
