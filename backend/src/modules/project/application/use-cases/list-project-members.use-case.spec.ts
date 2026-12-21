import { ListProjectMembersUseCase } from './list-project-members.use-case';

describe('ListProjectMembersUseCase', () => {
  const members = { findPageByProject: jest.fn() };
  const users = { findById: jest.fn() };
  const access = { assertMember: jest.fn() };
  const useCase = new ListProjectMembersUseCase(members as never, users as never, access as never);

  beforeEach(() => {
    jest.clearAllMocks();
    members.findPageByProject.mockResolvedValue({
      items: [{ getUserId: () => 'user-1', getRole: () => 'DEVELOPER' }],
      total: 1,
    });
    users.findById.mockResolvedValue({ getUsername: () => 'hybra-user' });
  });

  it('requires Project membership and returns paginated public member fields', async () => {
    const result = await useCase.execute({
      projectId: 'project-1',
      userId: 'actor-1',
      offset: 0,
      limit: 20,
    });

    expect(access.assertMember).toHaveBeenCalledWith('project-1', 'actor-1');
    expect(members.findPageByProject).toHaveBeenCalledWith({ projectId: 'project-1', offset: 0, limit: 20 });
    expect(result).toEqual({
      items: [{ userId: 'user-1', username: 'hybra-user', projectRole: 'DEVELOPER' }],
      total: 1,
    });
    expect(JSON.stringify(result)).not.toContain('email');
  });

  it('does not query or expose members for a user without Project access', async () => {
    access.assertMember.mockRejectedValueOnce(new Error('forbidden'));

    await expect(useCase.execute({
      projectId: 'project-1',
      userId: 'outside-user',
      offset: 0,
      limit: 20,
    })).rejects.toThrow('forbidden');
    expect(members.findPageByProject).not.toHaveBeenCalled();
  });
});
