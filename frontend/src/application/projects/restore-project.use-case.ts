import type { ProjectRepository } from "@/domain/repositories/project.repository";

export class RestoreProjectUseCase {
  constructor(private readonly projectRepository: ProjectRepository) {}

  execute(id: string): Promise<void> {
    return this.projectRepository.restoreProject(id);
  }
}
