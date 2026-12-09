export function sanitizeActionFileName(value: string): string | undefined {
  const baseName = value.split(/[\\/]/).at(-1) ?? ''
  const name = [...baseName.normalize('NFC')]
    .filter(character => {
      const code = character.codePointAt(0) ?? 0
      return code >= 32 && !(code >= 127 && code <= 159) && !(code >= 0xd800 && code <= 0xdfff)
    })
    .slice(0, 180)
    .join('')
    .replace(/[<>:"|?*]/g, '_')
    .trim()
    .replace(/^\.+|[. ]+$/g, '')
  return name || undefined
}

export function fileContentDisposition(fileName: string): string {
  const fallback = fileName.replace(/[^\x20-\x7e]/g, '_')
  const encoded = encodeURIComponent(fileName).replace(/[!'()*]/g, character => `%${character.charCodeAt(0).toString(16).toUpperCase()}`)
  return `attachment; filename="${fallback}"; filename*=UTF-8''${encoded}`
}

export function readActionFileName(disposition: string | null): string | undefined {
  if (!disposition || !/^attachment(?:\s*;|\s*$)/i.test(disposition)) return undefined

  const extended = /;\s*filename\*=UTF-8''([^;]*)/i.exec(disposition)?.[1]
  if (extended !== undefined) {
    try {
      return sanitizeActionFileName(decodeURIComponent(extended.trim()))
    } catch {
      return undefined
    }
  }

  const plain = /;\s*filename=(?:"([^"]*)"|([^;\s]*))/i.exec(disposition)
  const name = plain?.[1] ?? plain?.[2]
  return name === undefined ? undefined : sanitizeActionFileName(name)
}
