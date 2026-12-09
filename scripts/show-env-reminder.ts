import chalk from 'chalk'
import { highlightCommand, highlightPath, info } from './_shared/cli'

console.log()
console.log(chalk.bgYellow.black.bold(' RECORDATORIO '), chalk.yellow('Asignar variables de entorno del cliente antes de desplegar'))
console.log()
info(`Archivo plantilla: ${highlightPath('.env.frontend')}`)
console.log(`  ${highlightCommand('bun run set-env')}`)
console.log(chalk.dim('  Este comando también actualiza dist/index.html.br y dist/index.html.gz.'))
console.log()
