import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpStatus,
} from '@nestjs/common';
import {
  AnalysisAlreadyActiveError,
  EmailAlreadyRegisteredError,
  InvalidCredentialsError,
  InvalidInputError,
  InvalidUrlError,
  QueueUnavailableError,
  ResourceNotFoundError,
} from '../../../domain/shared/errors';

type DomainHttpError =
  | InvalidUrlError
  | InvalidInputError
  | EmailAlreadyRegisteredError
  | AnalysisAlreadyActiveError
  | QueueUnavailableError
  | InvalidCredentialsError
  | ResourceNotFoundError;

/**
 * Maps domain errors to HTTP responses. Nest applies the most specific
 * filter first, so non-domain errors fall through to the default handler.
 */
@Catch(
  AnalysisAlreadyActiveError,
  QueueUnavailableError,
  InvalidUrlError,
  InvalidInputError,
  EmailAlreadyRegisteredError,
  InvalidCredentialsError,
  ResourceNotFoundError,
)
export class DomainExceptionFilter implements ExceptionFilter {
  catch(exception: DomainHttpError, host: ArgumentsHost): void {
    const response = host
      .switchToHttp()
      .getResponse<{ status(code: number): { json(body: unknown): void } }>();
    const status = statusFor(exception);
    response.status(status).json({
      statusCode: status,
      error: exception.name,
      message: exception.message,
    });
  }
}

function statusFor(exception: DomainHttpError): HttpStatus {
  if (
    exception instanceof InvalidUrlError ||
    exception instanceof InvalidInputError
  ) {
    return HttpStatus.BAD_REQUEST;
  }
  if (
    exception instanceof EmailAlreadyRegisteredError ||
    exception instanceof AnalysisAlreadyActiveError
  ) {
    return HttpStatus.CONFLICT;
  }
  if (exception instanceof QueueUnavailableError) {
    return HttpStatus.SERVICE_UNAVAILABLE;
  }
  if (exception instanceof InvalidCredentialsError) {
    return HttpStatus.UNAUTHORIZED;
  }
  return HttpStatus.NOT_FOUND;
}
