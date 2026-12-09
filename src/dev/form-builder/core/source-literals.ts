/** Literal de cadena seguro para código generado; Biome ajusta después el tipo de comillas. */
export function stringLiteral(value: string) {
  return JSON.stringify(value)
}

export function jsxTextAttribute(name: string, value: string) {
  return /["&\\{}<>\r\n\u2028\u2029]/.test(value) ? `${name}={${stringLiteral(value)}}` : `${name}="${value}"`
}

export function regexLiteral(source: string) {
  let escaped = ''
  let isEscaping = false

  for (const character of source) {
    if (character === '/' && !isEscaping) {
      escaped += '\\/'
    } else {
      escaped += character
    }

    isEscaping = character === '\\' && !isEscaping
  }

  return `/${escaped}/`
}
