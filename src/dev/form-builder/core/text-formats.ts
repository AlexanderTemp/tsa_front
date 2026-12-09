import { EMAIL_INVALID_MESSAGE } from '../../../../shared/messages/common'
import type * as stringFormatValidators from '../../../../shared/schemas/core/string-formats'

export type StringFormatValidator = keyof typeof stringFormatValidators

type TextFormat = {
  autoComplete?: string
  check?: { message: string; validator: StringFormatValidator } | { message: string; pattern: string }
  hint?: string
  htmlType?: 'email' | 'tel' | 'url'
  inputMode?: 'numeric'
  label: string
}

export const textFormatIds = [
  'text',
  'email',
  'url',
  'tel',
  'mobileBo',
  'date',
  'digits',
  'alphanumeric',
  'ascii',
  'creditCard',
  'uuid',
  'ulid',
  'sha256',
  'dataUri',
] as const

export type TextFormatId = (typeof textFormatIds)[number]

export const textFormats: Record<TextFormatId, TextFormat> = {
  text: { label: 'Texto libre' },
  email: {
    autoComplete: 'email',
    check: { message: EMAIL_INVALID_MESSAGE, validator: 'isValidEmail' },
    hint: 'email',
    htmlType: 'email',
    label: 'Correo electrónico',
  },
  url: {
    autoComplete: 'url',
    check: { message: 'Ingresa una URL válida que empiece con http:// o https://.', validator: 'isValidHttpUrl' },
    hint: 'url',
    htmlType: 'url',
    label: 'URL',
  },
  tel: {
    autoComplete: 'tel',
    check: { message: 'Ingresa un teléfono válido.', pattern: '^\\+?[0-9 ()-]{6,20}$' },
    hint: 'tel',
    htmlType: 'tel',
    label: 'Teléfono',
  },
  mobileBo: {
    autoComplete: 'tel',
    check: {
      message: 'Ingresa un celular de 8 dígitos que empiece con 6 o 7, sin espacios y con o sin +591.',
      validator: 'isValidBoliviaMobile',
    },
    hint: 'celular',
    htmlType: 'tel',
    label: 'Celular de Bolivia',
  },
  date: {
    check: { message: 'Ingresa una fecha válida con el formato DD/MM/AAAA.', validator: 'isValidDate' },
    hint: 'fecha',
    label: 'Fecha (DD/MM/AAAA)',
  },
  digits: {
    check: { message: 'Usa solo números.', validator: 'isValidDigits' },
    hint: 'números',
    inputMode: 'numeric',
    label: 'Solo números',
  },
  alphanumeric: {
    check: { message: 'Usa solo letras y números, sin espacios ni símbolos.', validator: 'isValidAlphanumeric' },
    hint: 'alfanumérico',
    label: 'Letras y números',
  },
  ascii: {
    check: { message: 'Usa solo caracteres ASCII: sin tildes, ñ ni emojis.', validator: 'isValidAscii' },
    hint: 'ascii',
    label: 'Solo ASCII',
  },
  creditCard: {
    autoComplete: 'cc-number',
    check: { message: 'Ingresa un número de tarjeta válido.', validator: 'isValidCreditCard' },
    hint: 'tarjeta',
    inputMode: 'numeric',
    label: 'Tarjeta de crédito',
  },
  uuid: { check: { message: 'Ingresa un UUID válido.', validator: 'isValidUuid' }, hint: 'uuid', label: 'UUID' },
  ulid: { check: { message: 'Ingresa un ULID válido.', validator: 'isValidUlid' }, hint: 'ulid', label: 'ULID' },
  sha256: {
    check: { message: 'Ingresa un hash SHA-256 de 64 caracteres hexadecimales.', validator: 'isValidSha256' },
    hint: 'sha-256',
    label: 'Hash SHA-256',
  },
  dataUri: {
    check: { message: 'Ingresa un data URI válido, por ejemplo data:image/png;base64,…', validator: 'isValidDataUri' },
    hint: 'data uri',
    label: 'Data URI',
  },
}

const contractFormats: Partial<Record<string, TextFormatId>> = { email: 'email', uri: 'url', url: 'url', uuid: 'uuid' }

export function contractTextFormat(format: string | undefined): TextFormatId | null {
  return (format && contractFormats[format]) || null
}
