import isAlphanumericModule from 'validator/lib/isAlphanumeric.js'
import isAscii from 'validator/lib/isAscii.js'
import isCreditCard from 'validator/lib/isCreditCard.js'
import isDataURI from 'validator/lib/isDataURI.js'
import isDate from 'validator/lib/isDate.js'
import isEmail from 'validator/lib/isEmail.js'
import isHash from 'validator/lib/isHash.js'
import isMobilePhoneModule from 'validator/lib/isMobilePhone.js'
import isNumeric from 'validator/lib/isNumeric.js'
import isStrongPassword from 'validator/lib/isStrongPassword.js'
import isULID from 'validator/lib/isULID.js'
import isURL from 'validator/lib/isURL.js'
import isUUID from 'validator/lib/isUUID.js'

// Estos módulos también exportan `locales`: en Node y en Vite la importación por defecto entrega el objeto del módulo.
const fromCommonJs = <T>(module: T) => ((module as { default?: T }).default ?? module) as T
const isAlphanumeric = fromCommonJs(isAlphanumericModule)
const isMobilePhone = fromCommonJs(isMobilePhoneModule)

export const isValidEmail = (value: string) => isEmail(value)

export const isValidHttpUrl = (value: string) =>
  // biome-ignore lint/style/useNamingConvention: validator.js requiere esta clave.
  isURL(value, { protocols: ['http', 'https'], require_protocol: true })

export const isValidBoliviaMobile = (value: string) => isMobilePhone(value, 'es-BO')

export const isValidUuid = (value: string) => isUUID(value)

// biome-ignore lint/style/useNamingConvention: validator.js requiere esta clave.
export const isValidDigits = (value: string) => isNumeric(value, { no_symbols: true })

export const isValidAlphanumeric = (value: string) => isAlphanumeric(value, 'es-ES')

export const isValidAscii = (value: string) => isAscii(value)

export const isValidDate = (value: string) => isDate(value, { delimiters: ['/'], format: 'DD/MM/YYYY', strictMode: true })

export const isValidCreditCard = (value: string) => isCreditCard(value)

export const isValidUlid = (value: string) => isULID(value)

export const isValidSha256 = (value: string) => isHash(value, 'sha256')

export const isValidDataUri = (value: string) => isDataURI(value)

export const isValidStrongPassword = (value: string) => isStrongPassword(value)
