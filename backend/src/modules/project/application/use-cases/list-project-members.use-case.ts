import { Inject, Injectable } from '@nestjs/common';
import {
  PROJECT_MEMBER_REPOSITORY,
  type ProjectMemberRepository,
} from '../../domain/repositories/project-member.repository';
import {
  USER_REPOSITORY,
  type UserRepository,
} from '../../../user/domain/repositories/user.repository';
import { ProjectAuthorizationService } from '../services/project-authorization.service';

@Injectable()
export class ListProjectMembersUseCase {
  constructor(
    @Inject(PROJECT_MEMBER_REPOSITORY)
    private readonly members: ProjectMemberRepository,
    @Inject(USER_REPOSITORY)
    private readonly users: UserRepository,
    private readonly access: ProjectAuthorizationService,
  ) {}

  async execute(input: { projectId: string; userId: string; offset: number; limit: number }) {
    await this.access.assertMember(input.projectId, input.userId);
    const page = await this.members.findPageByProject({
      projectId: input.projectId,
      offset: input.offset,
      limit: input.limit,
    });

    const items = await Promise.all(page.items.map(async (member) => {
      const user = await this.users.findById(member.getUserId());
      return {
        userId: member.getUserId(),
        username: user?.getUsername() ?? null,
        projectRole: member.getRole(),
      };
    }));

    return { items, total: page.total };
  }
}
