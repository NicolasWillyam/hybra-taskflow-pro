import type { Project } from "@/domain/entities/project.entity";
import type {
  ProjectRepository,
  UpdateProjectInput,
} from "@/domain/repositories/project.repository";

export class UpdateProjectUseCase {
  constructor(private readonly projectRepository: ProjectRepository) {}

  execute(id: string, input: UpdateProjectInput): Promise<Project> {
    return this.projectRepository.updateProject(id, input);
  }
}
