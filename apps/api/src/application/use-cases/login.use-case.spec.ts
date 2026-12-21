import { InvalidCredentialsError } from '../../domain/shared/errors';
import { User } from '../../domain/user/user';
import {
  FakePasswordHasher,
  FakeTokenService,
  InMemoryUserRepository,
} from '../testing/test-doubles';
import { LoginUseCase } from './login.use-case';

describe('LoginUseCase', () => {
  const makeSut = async () => {
    const users = new InMemoryUserRepository();
    await users.save(
      new User('user-1', 'user@example.com', 'hashed:password123', new Date()),
    );
    const sut = new LoginUseCase(
      users,
      new FakePasswordHasher(),
      new FakeTokenService(),
    );
    return { sut, users };
  };

  it('returns an access token for valid credentials', async () => {
    const { sut } = await makeSut();

    const result = await sut.execute({
      email: 'user@example.com',
      password: 'password123',
    });

    expect(result.accessToken).toBe('token:user-1:user@example.com');
  });

  it('trims and lowercases the email', async () => {
    const { sut } = await makeSut();

    const result = await sut.execute({
      email: '  USER@EXAMPLE.COM ',
      password: 'password123',
    });

    expect(result.accessToken).toBe('token:user-1:user@example.com');
  });

  it('rejects an unknown email without hints', async () => {
    const { sut } = await makeSut();

    await expect(
      sut.execute({ email: 'other@example.com', password: 'password123' }),
    ).rejects.toThrow(InvalidCredentialsError);
  });

  it('rejects a wrong password without hints', async () => {
    const { sut } = await makeSut();

    await expect(
      sut.execute({ email: 'user@example.com', password: 'wrong-password' }),
    ).rejects.toThrow(InvalidCredentialsError);
  });
});
