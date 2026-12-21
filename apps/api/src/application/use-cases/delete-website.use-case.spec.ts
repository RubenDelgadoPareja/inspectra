import { ResourceNotFoundError } from '../../domain/shared/errors';
import { Website } from '../../domain/website/website';
import { Workspace } from '../../domain/workspace/workspace';
import {
  InMemoryWebsiteRepository,
  InMemoryWorkspaceRepository,
} from '../testing/test-doubles';
import { DeleteWebsiteUseCase } from './delete-website.use-case';

describe('DeleteWebsiteUseCase', () => {
  const makeSut = () => {
    const workspaces = new InMemoryWorkspaceRepository();
    const websites = new InMemoryWebsiteRepository();
    const sut = new DeleteWebsiteUseCase(workspaces, websites);
    return { sut, workspaces, websites };
  };

  const seed = async (
    workspaces: InMemoryWorkspaceRepository,
    websites: InMemoryWebsiteRepository,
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
    await websites.save(
      new Website(
        'site-1',
        'https://example.com',
        null,
        'ws-1',
        null,
        new Date(),
      ),
    );
  };

  it('deletes the website for its owner', async () => {
    const { sut, workspaces, websites } = makeSut();
    await seed(workspaces, websites);

    await sut.execute('user-1', 'site-1');

    expect(websites.websites).toHaveLength(0);
  });

  it('refuses to delete for a user who does not own the workspace', async () => {
    const { sut, workspaces, websites } = makeSut();
    await seed(workspaces, websites);

    await expect(sut.execute('user-2', 'site-1')).rejects.toThrow(
      ResourceNotFoundError,
    );
    expect(websites.websites).toHaveLength(1);
  });

  it('throws ResourceNotFoundError for an unknown website', async () => {
    const { sut, workspaces } = makeSut();
    await seed(workspaces, new InMemoryWebsiteRepository());

    await expect(sut.execute('user-1', 'site-404')).rejects.toThrow(
      ResourceNotFoundError,
    );
  });
});
