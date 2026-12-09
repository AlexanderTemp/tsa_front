import chalk from 'chalk'

export function fail(message: string): never {
  console.error(`${chalk.red('✗')} ${message}`)
  process.exit(1)
}

export function info(message: string) {
  console.log(`${chalk.cyan('•')} ${message}`)
}

export function success(message: string) {
  console.log(`${chalk.green('✓')} ${message}`)
}

export function warn(message: string) {
  console.log(`${chalk.yellow('!')} ${message}`)
}

export function highlightCommand(command: string) {
  return chalk.green(command)
}

export function highlightPath(filePath: string) {
  return chalk.yellow(filePath)
}

export function highlightValue(value: string) {
  return chalk.cyan(value)
}

export function printUsage(usage: string) {
  console.log(chalk.cyan(usage))
}

export function printDryRun(paths: string[], title = 'Se crearían o actualizarían los archivos:') {
  warn(`[dry-run] ${title}`)

  for (const filePath of paths) {
    console.log(`${chalk.dim('  -')} ${highlightPath(filePath)}`)
  }
}
