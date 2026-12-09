import { jwtDecode } from 'jwt-decode'

export function getTokenExpiration(token: string) {
  try {
    const decoded = jwtDecode<{ exp?: number }>(token)
    return typeof decoded.exp === 'number' ? decoded.exp : undefined
  } catch {
    return undefined
  }
}
