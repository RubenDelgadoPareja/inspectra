import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { TypeOrmModule } from '@nestjs/typeorm';
import { RegisterUseCase } from '../../application/use-cases/register.use-case';
import { LoginUseCase } from '../../application/use-cases/login.use-case';
import {
  PASSWORD_HASHER,
  TOKEN_SERVICE,
  TRANSACTION_RUNNER,
  USER_REPOSITORY,
  WORKSPACE_REPOSITORY,
} from '../../domain/ports/tokens';
import { UserEntity } from '../../infrastructure/database/entities/user.entity';
import { WorkspaceEntity } from '../../infrastructure/database/entities/workspace.entity';
import { TypeOrmUserRepository } from '../../infrastructure/database/repositories/user.repository';
import { TypeOrmWorkspaceRepository } from '../../infrastructure/database/repositories/workspace.repository';
import { TypeOrmTransactionRunner } from '../../infrastructure/database/transaction.runner';
import { Argon2PasswordHasher } from '../../infrastructure/security/argon2-password.hasher';
import { JwtTokenService } from '../../infrastructure/security/jwt.token-service';
import { AuthController } from './auth.controller';
import { JwtStrategy } from './jwt.strategy';

@Module({
  imports: [
    TypeOrmModule.forFeature([UserEntity, WorkspaceEntity]),
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.getOrThrow<string>('JWT_SECRET'),
        signOptions: { expiresIn: '7d' },
      }),
    }),
  ],
  controllers: [AuthController],
  providers: [
    { provide: USER_REPOSITORY, useClass: TypeOrmUserRepository },
    { provide: WORKSPACE_REPOSITORY, useClass: TypeOrmWorkspaceRepository },
    { provide: PASSWORD_HASHER, useClass: Argon2PasswordHasher },
    { provide: TOKEN_SERVICE, useClass: JwtTokenService },
    { provide: TRANSACTION_RUNNER, useClass: TypeOrmTransactionRunner },
    RegisterUseCase,
    LoginUseCase,
    JwtStrategy,
  ],
})
export class AuthModule {}
