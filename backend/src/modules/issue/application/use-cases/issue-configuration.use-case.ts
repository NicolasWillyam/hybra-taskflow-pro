import {
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  ID_GENERATOR,
  type IdGenerator,
} from '../../../../shared/application/ports/id-generator.port';
import { ProjectAuthorizationService } from '../../../project/application/services/project-authorization.service';
import {
  ISSUE_REPOSITORY,
  type IssueRepository,
} from '../../domain/repositories/issue.repository';
import { IssueTypeCategory } from '../../domain/enums/issue-type-category.enum';
import { IssueStatusCategory } from '../../domain/enums/issue-status-category.enum';

@Injectable()
export class IssueConfigurationUseCase {
  constructor(
    @Inject(ISSUE_REPOSITORY) private readonly issues: IssueRepository,
    private readonly access: ProjectAuthorizationService,
    @Inject(ID_GENERATOR) private readonly ids: IdGenerator,
  ) {}
  async listTypes(projectId: string, userId: string) {
    await this.access.assertMember(projectId, userId);
    await this.issues.ensureDefaults(projectId);
    return this.issues.listTypes(projectId);
  }
  async listStatuses(projectId: string, userId: string) {
    await this.access.assertMember(projectId, userId);
    await this.issues.ensureDefaults(projectId);
    return this.issues.listStatuses(projectId);
  }
  async listPriorities(projectId: string, userId: string) {
    await this.access.assertMember(projectId, userId);
    await this.issues.ensureDefaults(projectId);
    return this.issues.listPriorities(projectId);
  }
  async saveType(input: {
    projectId: string;
    userId: string;
    id?: string;
    name: string;
    category: IssueTypeCategory;
    description?: string | null;
    icon?: string | null;
    color?: string | null;
    position?: number;
    isSubtask?: boolean;
  }) {
    await this.access.assertAdmin(input.projectId, input.userId);
    await this.issues.ensureDefaults(input.projectId);
    if (input.id && !(await this.issues.findType(input.projectId, input.id)))
      throw new NotFoundException('Issue type not found');
    return this.issues.saveType({
      id: input.id ?? this.ids.generate(),
      projectId: input.projectId,
      name: input.name.trim(),
      category: input.category,
      description: input.description,
      icon: input.icon,
      color: input.color,
      position: input.position ?? 0,
      isSubtask:
        input.category === IssueTypeCategory.SUBTASK ||
        Boolean(input.isSubtask),
    });
  }
  async saveStatus(input: {
    projectId: string;
    userId: string;
    id?: string;
    name: string;
    category: IssueStatusCategory;
    color?: string | null;
    position?: number;
    isInitial?: boolean;
    isFinal?: boolean;
  }) {
    await this.access.assertAdmin(input.projectId, input.userId);
    await this.issues.ensureDefaults(input.projectId);
    if (input.id && !(await this.issues.findStatus(input.projectId, input.id)))
      throw new NotFoundException('Issue status not found');
    return this.issues.saveStatus({
      id: input.id ?? this.ids.generate(),
      projectId: input.projectId,
      name: input.name.trim(),
      category: input.category,
      color: input.color,
      position: input.position ?? 0,
      isInitial: input.isInitial ?? false,
      isFinal: input.isFinal ?? false,
    });
  }
  async savePriority(input: {
    projectId: string;
    userId: string;
    id?: string;
    name: string;
    level: number;
    color?: string | null;
    position?: number;
  }) {
    await this.access.assertAdmin(input.projectId, input.userId);
    await this.issues.ensureDefaults(input.projectId);
    if (
      input.id &&
      !(await this.issues.findPriority(input.projectId, input.id))
    )
      throw new NotFoundException('Issue priority not found');
    return this.issues.savePriority({
      id: input.id ?? this.ids.generate(),
      projectId: input.projectId,
      name: input.name.trim(),
      level: input.level,
      color: input.color,
      position: input.position ?? 0,
    });
  }
  async deleteType(projectId: string, id: string, userId: string) {
    await this.access.assertAdmin(projectId, userId);
    if (!(await this.issues.findType(projectId, id)))
      throw new NotFoundException('Issue type not found');
    if ((await this.issues.listTypes(projectId)).length <= 1)
      throw new ConflictException(
        'A project must retain at least one issue type',
      );
    await this.issues.deleteType(projectId, id);
  }
  async deleteStatus(projectId: string, id: string, userId: string) {
    await this.access.assertAdmin(projectId, userId);
    const status = await this.issues.findStatus(projectId, id);
    if (!status) throw new NotFoundException('Issue status not found');
    if (status.isInitial)
      throw new NotFoundException('The initial issue status cannot be deleted');
    await this.issues.deleteStatus(projectId, id);
  }
  async deletePriority(projectId: string, id: string, userId: string) {
    await this.access.assertAdmin(projectId, userId);
    if (!(await this.issues.findPriority(projectId, id)))
      throw new NotFoundException('Issue priority not found');
    if ((await this.issues.listPriorities(projectId)).length <= 1)
      throw new ConflictException(
        'A project must retain at least one issue priority',
      );
    await this.issues.deletePriority(projectId, id);
  }
  async updateType(
    id: string,
    userId: string,
    input: {
      name: string;
      category: IssueTypeCategory;
      description?: string;
      color?: string;
      icon?: string;
      position?: number;
      isSubtask?: boolean;
    },
  ) {
    const row = await this.issues.findTypeById(id);
    if (!row) throw new NotFoundException('Issue type not found');
    return this.saveType({ projectId: row.projectId, userId, id, ...input });
  }
  async updateStatus(
    id: string,
    userId: string,
    input: {
      name: string;
      category: IssueStatusCategory;
      color?: string;
      position?: number;
      isInitial?: boolean;
      isFinal?: boolean;
    },
  ) {
    const row = await this.issues.findStatusById(id);
    if (!row) throw new NotFoundException('Issue status not found');
    return this.saveStatus({
      projectId: row.projectId,
      userId,
      id,
      ...input,
      isInitial: input.isInitial ?? row.isInitial,
      isFinal: input.isFinal ?? row.isFinal,
      position: input.position ?? row.position,
      color: input.color ?? row.color,
    });
  }
  async updatePriority(
    id: string,
    userId: string,
    input: { name: string; level: number; color?: string; position?: number },
  ) {
    const row = await this.issues.findPriorityById(id);
    if (!row) throw new NotFoundException('Issue priority not found');
    return this.savePriority({
      projectId: row.projectId,
      userId,
      id,
      ...input,
    });
  }
  async deleteTypeById(id: string, userId: string) {
    const row = await this.issues.findTypeById(id);
    if (!row) throw new NotFoundException('Issue type not found');
    await this.deleteType(row.projectId, id, userId);
  }
  async deleteStatusById(id: string, userId: string) {
    const row = await this.issues.findStatusById(id);
    if (!row) throw new NotFoundException('Issue status not found');
    await this.deleteStatus(row.projectId, id, userId);
  }
  async deletePriorityById(id: string, userId: string) {
    const row = await this.issues.findPriorityById(id);
    if (!row) throw new NotFoundException('Issue priority not found');
    await this.deletePriority(row.projectId, id, userId);
  }
}
