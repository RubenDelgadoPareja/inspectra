import { Inject, Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import {
  PASSWORD_HASHER,
  TOKEN_SERVICE,
  TRANSACTION_RUNNER,
  USER_REPOSITORY,
  WORKSPACE_REPOSITORY,
} from '../../domain/ports/tokens';
import { PasswordHasher, TokenService } from '../../domain/ports/security';
import { TransactionRunner } from '../../domain/ports/transaction';
import {
  UserRepository,
  WorkspaceRepository,
} from '../../domain/ports/repositories';
import {
  EmailAlreadyRegisteredError,
  InvalidInputError,
} from '../../domain/shared/errors';
import { collisionSuffix, slugify } from '../../domain/shared/slug';
import { User } from '../../domain/user/user';
import { Workspace } from '../../domain/workspace/workspace';

export const MIN_PASSWORD_LENGTH = 8;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export interface RegisterInput {
  email: string;
  password: string;
  workspaceName?: string;
}

export interface AuthResult {
  accessToken: string;
}

@Injectable()
export class RegisterUseCase {
  constructor(
    @Inject(USER_REPOSITORY) private readonly users: UserRepository,
    @Inject(WORKSPACE_REPOSITORY)
    private readonly workspaces: WorkspaceRepository,
    @Inject(PASSWORD_HASHER) private readonly hasher: PasswordHasher,
    @Inject(TOKEN_SERVICE) private readonly tokens: TokenService,
    @Inject(TRANSACTION_RUNNER) private readonly runner: TransactionRunner,
  ) {}

  /**
   * Creates a user and provisions their workspace atomically,
   * then issues an access token.
   */
  async execute(input: RegisterInput): Promise<AuthResult> {
    const email = input.email.trim().toLowerCase();
    const workspaceName = input.workspaceName?.trim() || emailLocalPart(email);

    assertEmail(email);
    assertPassword(input.password);

    if (await this.users.findByEmail(email)) {
      throw new EmailAlreadyRegisteredError();
    }

    const passwordHash = await this.hasher.hash(input.password);
    const user = new User(randomUUID(), email, passwordHash, new Date());
    const slug = await this.uniqueSlugFor(workspaceName);

    await this.runner.run(async (tx) => {
      await tx.users.save(user);
      await tx.workspaces.save(
        new Workspace(
          randomUUID(),
          workspaceName,
          slug,
          'free',
          user.id,
          new Date(),
        ),
      );
    });

    return { accessToken: this.tokens.issueAccessToken(user.id, user.email) };
  }

  /**
   * DB unique index is the backstop; the pre-check keeps the common
   * path clean and derives a readable slug.
   */
  private async uniqueSlugFor(name: string): Promise<string> {
    const base = slugify(name);
    let slug = base;
    while (await this.workspaces.existsBySlug(slug)) {
      slug = `${base}-${collisionSuffix()}`;
    }
    return slug;
  }
}

function emailLocalPart(email: string): string {
  return email.split('@')[0] || 'workspace';
}

function assertEmail(email: string): void {
  if (!EMAIL_PATTERN.test(email)) {
    throw new InvalidInputError('email must be a valid address');
  }
}

function assertPassword(password: string): void {
  if (password.length < MIN_PASSWORD_LENGTH) {
    throw new InvalidInputError(
      `password must be at least ${MIN_PASSWORD_LENGTH} characters`,
    );
  }
}
