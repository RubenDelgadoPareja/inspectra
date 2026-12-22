import type { AnalysisFailureReason } from '../analysis/analysis';

export class InvalidUrlError extends Error {
  constructor(public readonly reasons: string[]) {
    super(`Invalid URL: ${reasons.join(', ')}`);
    this.name = 'InvalidUrlError';
  }
}

export class InvalidInputError extends Error {
  constructor(public readonly reason: string) {
    super(reason);
    this.name = 'InvalidInputError';
  }
}

export class EmailAlreadyRegisteredError extends Error {
  constructor() {
    super('Email is already registered');
    this.name = 'EmailAlreadyRegisteredError';
  }
}

/**
 * A concurrent registration claimed the slug first. Handled inside the
 * registration use case by retrying with a new suffix.
 */
export class SlugAlreadyTakenError extends Error {
  constructor() {
    super('Workspace slug is already taken');
    this.name = 'SlugAlreadyTakenError';
  }
}

export class InvalidCredentialsError extends Error {
  constructor() {
    super('Invalid email or password');
    this.name = 'InvalidCredentialsError';
  }
}

/**
 * Generic not-found error. Deliberately does not distinguish between
 * "does not exist" and "exists but belongs to another tenant" so the API
 * never leaks the existence of other users' resources.
 */
export class ResourceNotFoundError extends Error {
  constructor() {
    super('Resource not found');
    this.name = 'ResourceNotFoundError';
  }
}

export class AnalysisAlreadyActiveError extends Error {
  constructor() {
    super('This website already has an analysis in progress');
    this.name = 'AnalysisAlreadyActiveError';
  }
}

export class QueueUnavailableError extends Error {
  constructor() {
    super('Analyses cannot be started right now');
    this.name = 'QueueUnavailableError';
  }
}

/** The website could not be analyzed; `reason` is shown to its owner. */
export class SiteInspectionError extends Error {
  constructor(
    public readonly reason: AnalysisFailureReason,
    options?: ErrorOptions,
  ) {
    super(`Site inspection failed: ${reason}`, options);
    this.name = 'SiteInspectionError';
  }
}
