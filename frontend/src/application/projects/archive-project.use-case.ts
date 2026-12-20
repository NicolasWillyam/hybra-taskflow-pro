import type { ProjectRepository } from "@/domain/repositories/project.repository";

export class ArchiveProjectUseCase {
  constructor(private readonly projectRepository: ProjectRepository) {}

  execute(id: string): Promise<void> {
    return this.projectRepository.archiveProject(id);
  }
}
