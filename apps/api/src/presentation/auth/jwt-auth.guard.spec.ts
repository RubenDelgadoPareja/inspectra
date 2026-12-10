import { ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { IS_PUBLIC_KEY } from '../common/decorators/public.decorator';
import { JwtAuthGuard } from './jwt-auth.guard';

// @nestjs/passport ships ESM that Jest cannot parse; the passport seam is
// mocked here and exercised for real by the e2e suite (task 7.3).
jest.mock('@nestjs/passport', () => ({
  AuthGuard: () =>
    class MockAuthGuard {
      canActivate(): boolean {
        return false;
      }
    },
}));

describe('JwtAuthGuard', () => {
  const basePrototype = Object.getPrototypeOf(JwtAuthGuard.prototype) as {
    canActivate: () => boolean;
  };

  const makeContext = (): ExecutionContext =>
    ({
      getHandler: () => 'handler-key',
      getClass: () => 'class-key',
    }) as unknown as ExecutionContext;

  it('allows public routes without consulting passport', () => {
    const reflector = { getAllAndOverride: jest.fn().mockReturnValue(true) };
    const guard = new JwtAuthGuard(reflector as unknown as Reflector);
    const passportCheck = jest.spyOn(basePrototype, 'canActivate');

    expect(guard.canActivate(makeContext())).toBe(true);
    expect(passportCheck).not.toHaveBeenCalled();
    expect(reflector.getAllAndOverride).toHaveBeenCalledWith(IS_PUBLIC_KEY, [
      'handler-key',
      'class-key',
    ]);

    passportCheck.mockRestore();
  });

  it('defers to passport for protected routes', () => {
    const reflector = { getAllAndOverride: jest.fn().mockReturnValue(false) };
    const guard = new JwtAuthGuard(reflector as unknown as Reflector);
    const passportCheck = jest
      .spyOn(basePrototype, 'canActivate')
      .mockReturnValue(false);

    expect(guard.canActivate(makeContext())).toBe(false);
    expect(passportCheck).toHaveBeenCalled();

    passportCheck.mockRestore();
  });
});
