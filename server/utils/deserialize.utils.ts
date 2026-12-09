function decodeBase64File(base64: string) {
  return Buffer.from(base64, 'base64')
}

export async function deserializeData(value: unknown): Promise<unknown> {
  if (Array.isArray(value)) {
    return Promise.all(value.map(item => deserializeData(item)))
  }

  if (value && typeof value === 'object') {
    const fileLike = value as {
      __file?: boolean
      name?: string
      type?: string
      data?: string
    }

    if (fileLike.__file && fileLike.name && typeof fileLike.data === 'string') {
      return new File([decodeBase64File(fileLike.data)], fileLike.name, {
        type: fileLike.type || 'application/octet-stream',
      })
    }

    const entries = await Promise.all(
      Object.entries(value).map(async ([key, nestedValue]) => {
        return [key, await deserializeData(nestedValue)] as const
      })
    )

    return Object.fromEntries(entries)
  }

  return value
}
