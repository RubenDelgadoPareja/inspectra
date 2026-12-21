import { User } from '../user/user';
import { Workspace } from '../workspace/workspace';

/**
 * Transaction-scoped write access, used by use cases that must persist
 * several aggregates atomically (e.g. user + workspace on registration).
 */
export interface TransactionalRepositories {
  readonly users: { save(user: User): Promise<void> };
  readonly workspaces: { save(workspace: Workspace): Promise<void> };
}

export interface TransactionRunner {
  run<T>(work: (repos: TransactionalRepositories) => Promise<T>): Promise<T>;
}
