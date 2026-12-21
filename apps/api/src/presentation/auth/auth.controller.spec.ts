import { INestApplication, ValidationPipe } from '@nestjs/common';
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
    app.useGlobalPipes(new ValidationPipe({ whitelist: true }));
    await app.init();
  });

  afterAll(() => app.close());

  it('responds 201 on register', () =>
    request(app.getHttpServer())
      .post('/auth/register')
      .send(credentials)
      .expect(201, result));

  it.each([
    ['/auth/register', 201],
    ['/auth/login', 200],
  ])('%s accepts a padded email', (path, status) =>
    request(app.getHttpServer())
      .post(path)
      .send({ ...credentials, email: '  USER@Example.COM ' })
      .expect(status),
  );

  it.each(['/auth/register', '/auth/login'])(
    '%s rejects a malformed email',
    (path) =>
      request(app.getHttpServer())
        .post(path)
        .send({ ...credentials, email: 'not-an-email' })
        .expect(400),
  );

  it('responds 200 on login', () =>
    request(app.getHttpServer())
      .post('/auth/login')
      .send(credentials)
      .expect(200, result));
});
