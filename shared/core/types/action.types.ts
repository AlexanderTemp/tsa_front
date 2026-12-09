export type ValidationIssue = {
  path: string
  message: string
}

export type ActionFile = {
  file: Blob
  fileName: string
}

export type SuccessState<T = Record<string, unknown>> = {
  status: 'success'
  message?: string
} & T

export type ErrorState<T = Record<string, unknown>> = {
  status: 'error'
  message?: string
  code?: number
  errors?: ValidationIssue[]
} & T

export type ActionResult<SuccessData = Record<string, unknown>, ErrorData = Record<string, unknown>> =
  | SuccessState<SuccessData>
  | ErrorState<ErrorData>
