import { ProjectMember } from '../entities/project-member.entity';

export const PROJECT_MEMBER_REPOSITORY = Symbol('PROJECT_MEMBER_REPOSITORY');

export interface ProjectMemberRepository {
  findById(id: string): Promise<ProjectMember | null>;

  findByProjectAndUser(
    projectId: string,
    userId: string,
  ): Promise<ProjectMember | null>;

  findByProject(projectId: string): Promise<ProjectMember[]>;

  findPageByProject(input: { projectId: string; offset: number; limit: number }): Promise<{
    items: ProjectMember[];
    total: number;
  }>;

  findByUser(userId: string): Promise<ProjectMember[]>;

  save(member: ProjectMember): Promise<ProjectMember>;

  delete(id: string): Promise<void>;
}
