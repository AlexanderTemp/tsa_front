import { describe, expect, test } from 'bun:test'
import { createFileSchema, defaultFilesSchema } from '../shared/schemas/core/file.schema'

const pngSignature = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])

describe('file schema', () => {
  test('accepts a file whose content matches the declared type', async () => {
    const file = new File([pngSignature], 'image.png', { type: 'image/png' })

    expect(await defaultFilesSchema.parseAsync([file])).toEqual([file])
  })

  test('rejects a spoofed MIME type', async () => {
    const file = new File(['not a png'], 'image.png', { type: 'image/png' })

    expect(defaultFilesSchema.parseAsync([file])).rejects.toThrow('El contenido del archivo no coincide')
  })

  test('rejects files over the configured size', async () => {
    const schema = createFileSchema({ accept: ['image/png'], maxSize: pngSignature.length - 1 })
    const file = new File([pngSignature], 'image.png', { type: 'image/png' })

    expect(schema.parseAsync(file)).rejects.toThrow('El archivo supera el límite')
  })

  test('reports a clear message when a required file value is empty', () => {
    const schema = createFileSchema()

    for (const value of [null, undefined]) {
      expect(() => schema.parse(value)).toThrow('Selecciona un archivo.')
    }
  })
})
