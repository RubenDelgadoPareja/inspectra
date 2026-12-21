import {
  EmailAlreadyRegisteredError,
  InvalidInputError,
  SlugAlreadyTakenError,
} from '../../domain/shared/errors';
import {
  FakePasswordHasher,
  FakeTokenService,
  InMemoryTransactionRunner,
  InMemoryUserRepository,
  InMemoryWorkspaceRepository,
} from '../testing/test-doubles';
import { RegisterUseCase } from './register.use-case';

describe('RegisterUseCase', () => {
  const makeSut = () => {
    const users = new InMemoryUserRepository();
    const workspaces = new InMemoryWorkspaceRepository();
    const runner = new InMemoryTransactionRunner(users, workspaces);
    const sut = new RegisterUseCase(
      users,
      workspaces,
      new FakePasswordHasher(),
      new FakeTokenService(),
      runner,
    );
    return { sut, users, workspaces, runner };
  };

  const validInput = {
    email: 'user@example.com',
    password: 'password123',
    workspaceName: 'My Agency',
  };

  it('creates the user with a hashed password', async () => {
    const { sut, users } = makeSut();

    await sut.execute(validInput);

    expect(users.users).toHaveLength(1);
    expect(users.users[0].email).toBe('user@example.com');
    expect(users.users[0].passwordHash).toBe('hashed:password123');
  });

  it('provisions a workspace owned by the user with a slug and plan free', async () => {
    const { sut, users, workspaces } = makeSut();

    await sut.execute(validInput);

    expect(workspaces.workspaces).toHaveLength(1);
    expect(workspaces.workspaces[0]).toMatchObject({
      name: 'My Agency',
      slug: 'my-agency',
      plan: 'free',
      userId: users.users[0].id,
    });
  });

  it('defaults the workspace name to the email local part', async () => {
    const { sut, workspaces } = makeSut();

    await sut.execute({
      email: 'someone@example.com',
      password: 'password123',
    });

    expect(workspaces.workspaces[0]).toMatchObject({
      name: 'someone',
      slug: 'someone',
    });
  });

  it('returns an access token for the new user', async () => {
    const { sut, users } = makeSut();

    const result = await sut.execute(validInput);

    expect(result.accessToken).toBe(
      `token:${users.users[0].id}:user@example.com`,
    );
  });

  it('lowercases and trims the email', async () => {
    const { sut, users } = makeSut();

    await sut.execute({ ...validInput, email: '  USER@Example.COM ' });

    expect(users.users[0].email).toBe('user@example.com');
  });

  it('rejects a duplicate email and persists nothing', async () => {
    const { sut, users, workspaces } = makeSut();

    await sut.execute(validInput);
    await expect(sut.execute(validInput)).rejects.toThrow(
      EmailAlreadyRegisteredError,
    );

    expect(users.users).toHaveLength(1);
    expect(workspaces.workspaces).toHaveLength(1);
  });

  it('accepts an email with a quoted local part', async () => {
    const { sut, users } = makeSut();

    await sut.execute({ ...validInput, email: '"a b"@example.com' });

    expect(users.users[0].email).toBe('"a b"@example.com');
  });

  it('rejects a malformed email', async () => {
    const { sut, users } = makeSut();

    await expect(
      sut.execute({ email: 'not-an-email', password: 'password123' }),
    ).rejects.toThrow(InvalidInputError);

    expect(users.users).toHaveLength(0);
  });

  it('rejects a password shorter than 8 characters', async () => {
    const { sut, users } = makeSut();

    await expect(
      sut.execute({ email: 'user@example.com', password: 'short' }),
    ).rejects.toThrow(InvalidInputError);

    expect(users.users).toHaveLength(0);
  });

  it('appends a suffix when the slug collides', async () => {
    const { sut, users, workspaces } = makeSut();
    await sut.execute({ ...validInput, email: 'first@example.com' });

    await sut.execute({ ...validInput, email: 'second@example.com' });

    expect(users.users).toHaveLength(2);
    expect(workspaces.workspaces[1].slug).toMatch(/^my-agency-[a-z0-9]{4}$/);
  });

  it('retries when a concurrent registration takes the slug', async () => {
    const { sut, users, workspaces, runner } = makeSut();
    const run = jest
      .spyOn(runner, 'run')
      .mockRejectedValueOnce(new SlugAlreadyTakenError());

    await sut.execute(validInput);

    expect(run).toHaveBeenCalledTimes(2);
    expect(users.users).toHaveLength(1);
    expect(workspaces.workspaces).toHaveLength(1);
  });

  it('gives up after repeated slug conflicts', async () => {
    const { sut, runner } = makeSut();
    const run = jest
      .spyOn(runner, 'run')
      .mockRejectedValue(new SlugAlreadyTakenError());

    await expect(sut.execute(validInput)).rejects.toThrow(
      SlugAlreadyTakenError,
    );
    expect(run).toHaveBeenCalledTimes(5);
  });
});
