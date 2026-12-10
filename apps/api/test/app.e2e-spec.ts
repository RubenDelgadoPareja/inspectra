import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/presentation/app.module';

/**
 * Manual e2e — requires a running Postgres and a valid apps/api/.env
 * (see docker-compose.yml). Not part of CI: run with
 *   pnpm --filter @inspectra/api test:e2e
 *
 * Note: the module is booted directly, so the `/api` global prefix from
 * main.ts does not apply here — routes are at their bare paths.
 */
describe('App (e2e)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('/health (GET) is public', () => {
    return request(app.getHttpServer())
      .get('/health')
      .expect(200)
      .expect({ status: 'ok' });
  });

  it('protected endpoints reject requests without a JWT', () => {
    return request(app.getHttpServer()).get('/workspaces').expect(401);
  });
});
