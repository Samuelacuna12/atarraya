import { readFileSync, readdirSync } from 'node:fs'
import { createHash } from 'node:crypto'
export function appCache() {
  return {
    name: 'atarraya-offline',
    apply: 'build',
    enforce: 'post',
    generateBundle: {
      order: 'post',
      handler(_, bundle) {
        const names = new Set(['demo/index.html'])
        function add(name) {
          if (names.has(name)) return
          names.add(name)
          const chunk = bundle[name]
          if (chunk?.type === 'chunk') {
            for (const dependency of [
              ...chunk.imports,
              ...chunk.dynamicImports,
              ...chunk.viteMetadata.importedCss,
              ...chunk.viteMetadata.importedAssets,
            ])
              add(dependency)
          }
        }
        const entry = Object.values(bundle).find(
          (f) => f.type === 'chunk' && f.facadeModuleId?.endsWith('/demo/index.html'),
        )
        if (!entry) throw Error('No se encontró la entrada de Atarraya')
        add(entry.fileName)
        for (const name in bundle) if (name.endsWith('.woff2') && name.includes('urbanist')) add(name)
        const fixed = [
          ...readdirSync('public/demo').map((x) => 'demo/' + x),
          'img/marino-chat.webp',
          'img/marino-celebra.webp',
          'marca/atarraya-horizontal-cobalto.svg',
          'marca/atarraya-simbolo-cobalto.svg',
          'marca/atarraya-icono-app.svg',
        ]
        const worker = readFileSync('demo/worker.js', 'utf8')
        const hash = createHash('sha256').update(worker)
        for (const file of fixed) hash.update(readFileSync('public/' + file))
        for (const file of names) {
          const output = bundle[file]
          hash.update(file).update(output.type === 'asset' ? output.source : output.code)
        }
        const assets = [
          './',
          ...[...fixed, ...names].filter((n) => n !== 'demo/index.html').map((n) => '../' + n),
        ]
        this.emitFile({
          type: 'asset',
          fileName: 'demo/sw.js',
          source:
            'const VERSION=' +
            JSON.stringify(hash.digest('hex').slice(0, 16)) +
            ',ASSETS=' +
            JSON.stringify(assets) +
            ';\n' +
            worker,
        })
      },
    },
  }
}
