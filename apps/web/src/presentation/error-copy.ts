import {
  EmailTakenError,
  InvalidCredentialsError,
  InvalidWebsiteUrlError,
  ValidationError,
} from '@/domain/errors'

const UNAVAILABLE = 'Something went wrong on our side. Please try again in a moment.'

/** User-facing copy for a failed action. Unexpected errors are logged. */
export function errorCopy(error: unknown): string {
  if (error instanceof InvalidCredentialsError) return 'Incorrect email or password.'
  if (error instanceof EmailTakenError) return 'This email is already registered.'
  if (error instanceof InvalidWebsiteUrlError) return error.reason || 'This URL is not valid.'
  if (error instanceof ValidationError) {
    return error.messages.length > 0
      ? `Please check the form: ${error.messages.join('; ')}.`
      : 'Please check the form and try again.'
  }
  console.error(error)
  return UNAVAILABLE
}
