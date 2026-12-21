import { ResourceNotFoundError } from '../../domain/shared/errors';
import { Workspace } from '../../domain/workspace/workspace';
import { InMemoryWorkspaceRepository } from '../testing/test-doubles';
import { GetWorkspaceUseCase } from './get-workspace.use-case';

describe('GetWorkspaceUseCase', () => {
  it('returns the workspace owned by the user', async () => {
    const workspaces = new InMemoryWorkspaceRepository();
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
    const sut = new GetWorkspaceUseCase(workspaces);

    const workspace = await sut.execute('user-1');

    expect(workspace.id).toBe('ws-1');
  });

  it('throws ResourceNotFoundError when the user owns no workspace', async () => {
    const sut = new GetWorkspaceUseCase(new InMemoryWorkspaceRepository());

    await expect(sut.execute('ghost')).rejects.toThrow(ResourceNotFoundError);
  });
});
