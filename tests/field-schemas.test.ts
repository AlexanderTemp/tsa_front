import { describe, expect, test } from 'bun:test'
import { optionalPasswordField, passwordField, requiredText } from '../shared/schemas/core/fields'

const newPasswordIssues = (newPassword: string) => (passwordField.safeParse(newPassword).error?.issues ?? []).map(issue => issue.message)

describe('validadores de campo', () => {
  test('la contraseña nueva exige mayúscula, minúscula, número y símbolo, como el backend', () => {
    expect(newPasswordIssues('Segura1!')).toEqual([])
    expect(newPasswordIssues('SEGURA1!')).toEqual(['La contraseña debe incluir al menos una letra minúscula'])
    expect(newPasswordIssues('Segura12')).toEqual(['La contraseña debe incluir al menos un carácter especial'])
    expect(newPasswordIssues('')).toEqual(['Completa este campo.'])
  })

  test('la contraseña opcional acepta vacía, pero no una débil', () => {
    expect(optionalPasswordField.safeParse('').success).toBe(true)
    expect(optionalPasswordField.safeParse('debil').success).toBe(false)
  })

  test('el texto obligatorio recorta espacios y limita el largo', () => {
    expect(requiredText(5).parse('  Hola ')).toBe('Hola')
    expect(requiredText(5).safeParse('   ').error?.issues[0]?.message).toBe('Completa este campo.')
    expect(requiredText(5).safeParse('Demasiado').error?.issues[0]?.message).toBe('Usa como máximo 5 caracteres.')
  })
})
