import { toCamelCase, toKebabCase, toPascalCase } from '../../../src/dev/form-builder/core/naming'

export { toCamelCase, toKebabCase, toPascalCase }

export function toTitleCase(value: string) {
  return toKebabCase(value)
    .split('-')
    .filter(Boolean)
    .map(part => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ')
}

export function singleQuoted(value: string) {
  return value.replaceAll('\\', '\\\\').replaceAll("'", "\\'").replaceAll('\n', '\\n').replaceAll('\r', '\\r')
}

export function toSentenceCase(value: string) {
  const words = toKebabCase(value).split('-').filter(Boolean).join(' ')
  return words.charAt(0).toUpperCase() + words.slice(1)
}

export function lowerFirst(value: string) {
  return /^\p{Lu}\p{Ll}/u.test(value) ? `${value.charAt(0).toLowerCase()}${value.slice(1)}` : value
}
