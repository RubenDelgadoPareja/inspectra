/** The API rejected the access token: the session is over. */
export class UnauthorizedError extends Error {
  override name = 'UnauthorizedError'
}

export class InvalidCredentialsError extends Error {
  override name = 'InvalidCredentialsError'
}

export class EmailTakenError extends Error {
  override name = 'EmailTakenError'
}

export class AnalysisAlreadyActiveError extends Error {
  override name = 'AnalysisAlreadyActiveError'
}

export class NotFoundError extends Error {
  override name = 'NotFoundError'
}

/** The submitted website URL was rejected; `reason` can be shown to the user. */
export class InvalidWebsiteUrlError extends Error {
  override name = 'InvalidWebsiteUrlError'

  constructor(readonly reason: string) {
    super(reason)
  }
}

export class ValidationError extends Error {
  override name = 'ValidationError'

  constructor(readonly messages: string[]) {
    super(messages.join('; '))
  }
}

/** The API could not be reached or answered something unexpected. */
export class ApiUnavailableError extends Error {
  override name = 'ApiUnavailableError'
}
