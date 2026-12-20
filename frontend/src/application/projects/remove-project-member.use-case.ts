import type { ProjectRepository } from "@/domain/repositories/project.repository";

export class RemoveProjectMemberUseCase {
  constructor(private readonly projectRepository: ProjectRepository) {}

  execute(projectId: string, userId: string): Promise<void> {
    return this.projectRepository.removeProjectMember(projectId, userId);
  }
}
