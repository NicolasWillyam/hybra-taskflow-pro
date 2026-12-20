import type {
  AddProjectMemberInput,
  ProjectRepository,
} from "@/domain/repositories/project.repository";

export class AddProjectMemberUseCase {
  constructor(private readonly projectRepository: ProjectRepository) {}

  execute(projectId: string, input: AddProjectMemberInput): Promise<void> {
    return this.projectRepository.addProjectMember(projectId, input);
  }
}
