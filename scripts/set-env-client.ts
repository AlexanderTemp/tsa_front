import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { readFile, writeFile } from 'node:fs/promises'
import { parseEnv, promisify } from 'node:util'
import { brotliCompress, constants, gzip } from 'node:zlib'
import { fail, highlightCommand, highlightPath, info, success } from './_shared/cli'

const brotliCompressAsync = promisify(brotliCompress)
const gzipAsync = promisify(gzip)

const htmlPath = 'dist/index.html'
const cliPath = 'node_modules/@import-meta-env/cli/bin/import-meta-env.js'

function runImportMetaEnv() {
  return new Promise<void>((resolve, reject) => {
    const child = spawn(process.execPath, [cliPath, '-x', '.env.frontend', '-p', htmlPath], {
      stdio: 'inherit',
    })

    child.on('error', reject)
    child.on('exit', code => {
      if (code === 0) {
        resolve()
        return
      }

      reject(new Error(`import-meta-env terminó con código ${code ?? 'desconocido'}.`))
    })
  })
}

async function writePrecompressedHtml() {
  const html = await readFile(htmlPath)
  const brotli = await brotliCompressAsync(html, {
    params: {
      [constants.BROTLI_PARAM_QUALITY]: 11,
    },
  })
  const gzipped = await gzipAsync(html, {
    level: 9,
  })

  await Promise.all([writeFile(`${htmlPath}.br`, brotli), writeFile(`${htmlPath}.gz`, gzipped)])
}

// Este script fija las variables del build de producción: omitir el login ahí deja una interfaz
// que aparenta sesión mientras el BFF rechaza cada acción protegida.
const fileEnv = existsSync('.env') ? parseEnv(await readFile('.env', 'utf8')) : {}
const skipAuth = process.env.VITE_SKIP_AUTH ?? fileEnv.VITE_SKIP_AUTH

if (skipAuth === 'true') {
  fail('VITE_SKIP_AUTH=true solo es válido en desarrollo. Definir VITE_SKIP_AUTH=false antes de inyectar las variables de producción.')
}

info(`Inyectando variables runtime con ${highlightCommand('import-meta-env')}`)
await runImportMetaEnv()

info(`Regenerando comprimidos de ${highlightPath(htmlPath)}`)
await writePrecompressedHtml()

success('Variables runtime aplicadas y HTML precomprimido actualizado.')
