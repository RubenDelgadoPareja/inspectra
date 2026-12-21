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
