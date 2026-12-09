// Con el almacenamiento bloqueado (cookies deshabilitadas para el sitio) el acceso a localStorage lanza SecurityError;
// el valor queda solo en memoria durante la sesión.
export function readStorage(key: string) {
  try {
    return window.localStorage.getItem(key)
  } catch {
    return null
  }
}

export function writeStorage(key: string, value: string) {
  try {
    window.localStorage.setItem(key, value)
  } catch {}
}

export function removeStorage(key: string) {
  try {
    window.localStorage.removeItem(key)
  } catch {}
}
