import type {
  ProjectRepository,
  UpdateProjectMemberRoleInput,
} from "@/domain/repositories/project.repository";

export class UpdateProjectMemberRoleUseCase {
  constructor(private readonly projectRepository: ProjectRepository) {}

  execute(
    projectId: string,
    userId: string,
    input: UpdateProjectMemberRoleInput,
  ): Promise<void> {
    return this.projectRepository.updateProjectMemberRole(
      projectId,
      userId,
      input,
    );
  }
}
