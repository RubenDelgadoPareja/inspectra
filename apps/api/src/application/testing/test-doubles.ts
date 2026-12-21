/* eslint-disable @typescript-eslint/require-await --
   In-memory doubles are synchronous by nature; the async signatures only
   satisfy the domain ports. */
import { PasswordHasher, TokenService } from '../../domain/ports/security';
import {
  TransactionalRepositories,
  TransactionRunner,
} from '../../domain/ports/transaction';
import {
  UserRepository,
  WebsiteRepository,
  WorkspaceRepository,
} from '../../domain/ports/repositories';
import { User } from '../../domain/user/user';
import { Website } from '../../domain/website/website';
import { Workspace } from '../../domain/workspace/workspace';

/**
 * In-memory implementations of the domain ports for unit tests.
 * Clean Architecture makes the application layer fully testable
 * without a database.
 */

export class InMemoryUserRepository implements UserRepository {
  readonly users: User[] = [];

  async findByEmail(email: string): Promise<User | null> {
    return this.users.find((user) => user.email === email) ?? null;
  }

  async save(user: User): Promise<void> {
    const index = this.users.findIndex((existing) => existing.id === user.id);
    if (index >= 0) {
      this.users[index] = user;
    } else {
      this.users.push(user);
    }
  }
}

export class InMemoryWorkspaceRepository implements WorkspaceRepository {
  readonly workspaces: Workspace[] = [];

  async save(workspace: Workspace): Promise<void> {
    const index = this.workspaces.findIndex(
      (existing) => existing.id === workspace.id,
    );
    if (index >= 0) {
      this.workspaces[index] = workspace;
    } else {
      this.workspaces.push(workspace);
    }
  }

  async findById(id: string): Promise<Workspace | null> {
    return this.workspaces.find((workspace) => workspace.id === id) ?? null;
  }

  async findByUserId(userId: string): Promise<Workspace | null> {
    return (
      this.workspaces.find((workspace) => workspace.userId === userId) ?? null
    );
  }

  async existsBySlug(slug: string): Promise<boolean> {
    return this.workspaces.some((workspace) => workspace.slug === slug);
  }
}

export class InMemoryWebsiteRepository implements WebsiteRepository {
  readonly websites: Website[] = [];

  async save(website: Website): Promise<void> {
    const index = this.websites.findIndex(
      (existing) => existing.id === website.id,
    );
    if (index >= 0) {
      this.websites[index] = website;
    } else {
      this.websites.push(website);
    }
  }

  async findById(id: string): Promise<Website | null> {
    return this.websites.find((website) => website.id === id) ?? null;
  }

  async listByWorkspaceId(workspaceId: string): Promise<Website[]> {
    return this.websites
      .filter((website) => website.workspaceId === workspaceId)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  async deleteById(id: string): Promise<void> {
    const index = this.websites.findIndex((website) => website.id === id);
    if (index >= 0) {
      this.websites.splice(index, 1);
    }
  }
}

export class InMemoryTransactionRunner implements TransactionRunner {
  constructor(
    private readonly users: UserRepository,
    private readonly workspaces: WorkspaceRepository,
  ) {}

  async run<T>(
    work: (repos: TransactionalRepositories) => Promise<T>,
  ): Promise<T> {
    return work({
      users: { save: (user: User) => this.users.save(user) },
      workspaces: {
        save: (workspace: Workspace) => this.workspaces.save(workspace),
      },
    });
  }
}

export class FakePasswordHasher implements PasswordHasher {
  async hash(password: string): Promise<string> {
    return `hashed:${password}`;
  }

  async verify(passwordHash: string, password: string): Promise<boolean> {
    return passwordHash === `hashed:${password}`;
  }
}

export class FakeTokenService implements TokenService {
  issueAccessToken(userId: string, email: string): string {
    return `token:${userId}:${email}`;
  }
}
