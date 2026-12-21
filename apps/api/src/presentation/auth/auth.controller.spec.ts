import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { LoginUseCase } from '../../application/use-cases/login.use-case';
import { RegisterUseCase } from '../../application/use-cases/register.use-case';
import { AuthController } from './auth.controller';

describe('AuthController', () => {
  let app: INestApplication<App>;
  const result = { accessToken: 'token' };
  const credentials = { email: 'user@example.com', password: 'password123' };

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [
        {
          provide: RegisterUseCase,
          useValue: { execute: () => Promise.resolve(result) },
        },
        {
          provide: LoginUseCase,
          useValue: { execute: () => Promise.resolve(result) },
        },
      ],
    }).compile();
    app = module.createNestApplication();
    await app.init();
  });

  afterAll(() => app.close());

  it('responds 201 on register', () =>
    request(app.getHttpServer())
      .post('/auth/register')
      .send(credentials)
      .expect(201, result));

  it('responds 200 on login', () =>
    request(app.getHttpServer())
      .post('/auth/login')
      .send(credentials)
      .expect(200, result));
});
