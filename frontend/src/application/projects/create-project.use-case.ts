import type { Project } from "@/domain/entities/project.entity";
import type {
  CreateProjectInput,
  ProjectRepository,
} from "@/domain/repositories/project.repository";

export class CreateProjectUseCase {
  constructor(private readonly projectRepository: ProjectRepository) {}

  execute(input: CreateProjectInput): Promise<Project> {
    return this.projectRepository.createProject(input);
  }
}
