import { ConfigService } from '@nestjs/config';
import { AuthenticatedUser } from '../common/decorators/current-user.decorator';
import { JwtStrategy } from './jwt.strategy';

// The passport and config seams are mocked to keep this a unit test; the
// real wiring is loaded by the e2e suite.
jest.mock('@nestjs/config', () => ({
  ConfigService: class MockConfigService {},
}));
jest.mock('passport-jwt', () => ({
  ExtractJwt: { fromAuthHeaderAsBearerToken: () => 'bearer' },
  Strategy: class MockJwtStrategy {},
}));
jest.mock('@nestjs/passport', () => ({
  PassportStrategy: () =>
    class MockPassportStrategy {
      constructor(_options?: unknown) {}
    },
}));

describe('JwtStrategy', () => {
  it('maps the payload to the authenticated user', () => {
    const config = {
      getOrThrow: () => 'test-secret',
    } as unknown as ConfigService;
    const strategy = new JwtStrategy(config);

    const result: AuthenticatedUser = strategy.validate({
      sub: 'user-1',
      email: 'user@example.com',
    });

    expect(result).toEqual({ userId: 'user-1', email: 'user@example.com' });
  });
});
