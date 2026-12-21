import { Inject, Injectable } from '@nestjs/common';
import {
  PASSWORD_HASHER,
  TOKEN_SERVICE,
  USER_REPOSITORY,
} from '../../domain/ports/tokens';
import { PasswordHasher, TokenService } from '../../domain/ports/security';
import { UserRepository } from '../../domain/ports/repositories';
import { InvalidCredentialsError } from '../../domain/shared/errors';
import { AuthResult } from './register.use-case';

export { AuthResult } from './register.use-case';

export interface LoginInput {
  email: string;
  password: string;
}

@Injectable()
export class LoginUseCase {
  constructor(
    @Inject(USER_REPOSITORY) private readonly users: UserRepository,
    @Inject(PASSWORD_HASHER) private readonly hasher: PasswordHasher,
    @Inject(TOKEN_SERVICE) private readonly tokens: TokenService,
  ) {}

  async execute(input: LoginInput): Promise<AuthResult> {
    const user = await this.users.findByEmail(input.email.trim().toLowerCase());
    if (!user) {
      throw new InvalidCredentialsError();
    }

    const valid = await this.hasher.verify(user.passwordHash, input.password);
    if (!valid) {
      throw new InvalidCredentialsError();
    }

    return { accessToken: this.tokens.issueAccessToken(user.id, user.email) };
  }
}
