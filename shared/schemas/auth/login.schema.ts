import { z } from 'zod'
import { FORM_REQUIRED_MESSAGE, maxLengthMessage } from '../../messages/common'
import { emailField } from '../core/fields'

export const loginSchema = z.object({
  email: emailField,
  password: z.string().min(1, FORM_REQUIRED_MESSAGE).max(128, maxLengthMessage(128)),
})

export type LoginInput = z.infer<typeof loginSchema>
