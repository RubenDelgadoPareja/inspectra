import {
  InvalidUrlError,
  ResourceNotFoundError,
} from '../../domain/shared/errors';
import { Workspace } from '../../domain/workspace/workspace';
import {
  InMemoryWebsiteRepository,
  InMemoryWorkspaceRepository,
} from '../testing/test-doubles';
import { CreateWebsiteUseCase } from './create-website.use-case';

describe('CreateWebsiteUseCase', () => {
  const makeSut = () => {
    const workspaces = new InMemoryWorkspaceRepository();
    const websites = new InMemoryWebsiteRepository();
    const sut = new CreateWebsiteUseCase(workspaces, websites);
    return { sut, workspaces, websites };
  };

  const seedWorkspace = async (
    workspaces: InMemoryWorkspaceRepository,
    userId = 'user-1',
  ) => {
    const workspace = new Workspace(
      'ws-1',
      'My Agency',
      'my-agency',
      'free',
      userId,
      new Date(),
    );
    await workspaces.save(workspace);
    return workspace;
  };

  it('validates, normalizes and saves the website', async () => {
    const { sut, workspaces, websites } = makeSut();
    await seedWorkspace(workspaces);

    const website = await sut.execute('user-1', {
      workspaceId: 'ws-1',
      url: 'https://Example.com/',
    });

    expect(website.url).toBe('https://example.com');
    expect(website.workspaceId).toBe('ws-1');
    expect(website.name).toBeNull();
    expect(website.lastAnalysisAt).toBeNull();
    expect(websites.websites).toHaveLength(1);
  });

  it('keeps an optional name when provided', async () => {
    const { sut, workspaces } = makeSut();
    await seedWorkspace(workspaces);

    const website = await sut.execute('user-1', {
      workspaceId: 'ws-1',
      url: 'https://example.com',
      name: '  Blog  ',
    });

    expect(website.name).toBe('Blog');
  });

  it('throws ResourceNotFoundError for a workspace owned by someone else', async () => {
    const { sut, workspaces, websites } = makeSut();
    await seedWorkspace(workspaces, 'user-1');

    await expect(
      sut.execute('user-2', {
        workspaceId: 'ws-1',
        url: 'https://example.com',
      }),
    ).rejects.toThrow(ResourceNotFoundError);
    expect(websites.websites).toHaveLength(0);
  });

  it('throws ResourceNotFoundError for an unknown workspace', async () => {
    const { sut, websites } = makeSut();

    await expect(
      sut.execute('user-1', {
        workspaceId: 'ws-404',
        url: 'https://example.com',
      }),
    ).rejects.toThrow(ResourceNotFoundError);
    expect(websites.websites).toHaveLength(0);
  });

  it('throws InvalidUrlError without persisting for a rejected URL', async () => {
    const { sut, workspaces, websites } = makeSut();
    await seedWorkspace(workspaces);

    await expect(
      sut.execute('user-1', {
        workspaceId: 'ws-1',
        url: 'http://localhost:3000',
      }),
    ).rejects.toThrow(InvalidUrlError);
    expect(websites.websites).toHaveLength(0);
  });
});
