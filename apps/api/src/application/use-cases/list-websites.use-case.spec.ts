import { ResourceNotFoundError } from '../../domain/shared/errors';
import { Website } from '../../domain/website/website';
import { Workspace } from '../../domain/workspace/workspace';
import {
  InMemoryWebsiteRepository,
  InMemoryWorkspaceRepository,
} from '../testing/test-doubles';
import { ListWebsitesUseCase } from './list-websites.use-case';

describe('ListWebsitesUseCase', () => {
  const makeSut = () => {
    const workspaces = new InMemoryWorkspaceRepository();
    const websites = new InMemoryWebsiteRepository();
    const sut = new ListWebsitesUseCase(workspaces, websites);
    return { sut, workspaces, websites };
  };

  const seedOwnedWorkspace = async (
    workspaces: InMemoryWorkspaceRepository,
  ) => {
    await workspaces.save(
      new Workspace(
        'ws-1',
        'My Agency',
        'my-agency',
        'free',
        'user-1',
        new Date(),
      ),
    );
  };

  it('returns the websites of the owner, newest first', async () => {
    const { sut, workspaces, websites } = makeSut();
    await seedOwnedWorkspace(workspaces);
    await websites.save(
      new Website(
        'site-1',
        'https://first.example.com',
        null,
        'ws-1',
        null,
        new Date('2026-01-01'),
      ),
    );
    await websites.save(
      new Website(
        'site-2',
        'https://second.example.com',
        null,
        'ws-1',
        null,
        new Date('2026-06-01'),
      ),
    );

    const result = await sut.execute('user-1', 'ws-1');

    expect(result.map((website) => website.id)).toEqual(['site-2', 'site-1']);
  });

  it('returns an empty list when the workspace has no websites', async () => {
    const { sut, workspaces } = makeSut();
    await seedOwnedWorkspace(workspaces);

    expect(await sut.execute('user-1', 'ws-1')).toEqual([]);
  });

  it('throws ResourceNotFoundError for a workspace owned by someone else', async () => {
    const { sut, workspaces } = makeSut();
    await seedOwnedWorkspace(workspaces);

    await expect(sut.execute('user-2', 'ws-1')).rejects.toThrow(
      ResourceNotFoundError,
    );
  });

  it('throws ResourceNotFoundError for an unknown workspace', async () => {
    const { sut } = makeSut();

    await expect(sut.execute('user-1', 'ws-404')).rejects.toThrow(
      ResourceNotFoundError,
    );
  });
});
