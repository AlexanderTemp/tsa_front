const jacobitusUrl = 'https://localhost:9000/api/token/firmar_modo_seguro'

type JacobitusResponse = {
  finalizado?: boolean
  mensaje?: string
  // biome-ignore lint/style/useNamingConvention: campos de la API de Jacobitus.
  datos?: { pdfs_firmados?: { id: string; pdf_firmado: string }[] }
}

export function blobToBase64(blob: Blob) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result).split(',')[1] ?? '')
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(blob)
  })
}

/** Firma un PDF en el modo seguro de Jacobitus: el PIN se pide en la ventana de Jacobitus, nunca en el navegador. */
export async function signPdfWithJacobitus(pdfBase64: string, documentNumber?: string) {
  const response = await fetch(jacobitusUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ci: documentNumber, pdfs: [{ id: 'contrato', pdf: pdfBase64, bloquear: false }] }),
  }).catch(() => {
    throw new Error('No se pudo conectar con Jacobitus. Verifica que esté abierto en este equipo.')
  })
  const result = (await response.json().catch(() => null)) as JacobitusResponse | null
  const signed = result?.datos?.pdfs_firmados?.[0]?.pdf_firmado
  if (!response.ok || !result?.finalizado || !signed) {
    throw new Error(result?.mensaje || 'Jacobitus no devolvió el contrato firmado.')
  }
  return signed
}
