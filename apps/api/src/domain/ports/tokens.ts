/**
 * Injection tokens for the application/domain ports.
 * Infrastructure modules bind concrete implementations against these.
 */
export const USER_REPOSITORY = Symbol('USER_REPOSITORY');
export const WORKSPACE_REPOSITORY = Symbol('WORKSPACE_REPOSITORY');
export const WEBSITE_REPOSITORY = Symbol('WEBSITE_REPOSITORY');
export const PASSWORD_HASHER = Symbol('PASSWORD_HASHER');
export const TOKEN_SERVICE = Symbol('TOKEN_SERVICE');
export const TRANSACTION_RUNNER = Symbol('TRANSACTION_RUNNER');
export const ANALYSIS_REPOSITORY = Symbol('ANALYSIS_REPOSITORY');
export const ANALYSIS_QUEUE = Symbol('ANALYSIS_QUEUE');
export const SITE_INSPECTOR = Symbol('SITE_INSPECTOR');
