// src/modules/project/application/use-cases/create-project.use-case.ts
import {
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { Project } from '../../domain/entities/project.entity';
import {
  PROJECT_REPOSITORY,
  type ProjectRepository,
} from '../../domain/repositories/project.repository';
import {
  WORKSPACE_REPOSITORY,
  type WorkspaceRepository,
} from '../../../workspace/domain/repositories/workspace.repository';
import {
  WORKSPACE_MEMBER_REPOSITORY,
  type WorkspaceMemberRepository,
} from '../../../workspace/domain/repositories/workspace-member.repository';
import { WorkspaceRole } from '../../../workspace/domain/enums/workspace-role.enum';
import { WorkspaceStatus } from '../../../workspace/domain/enums/workspace-status.enum';
import { ProjectMember } from '../../domain/entities/project-member.entity';
import { ProjectRole } from '../../domain/enums/project-role.enum';
import {
  ID_GENERATOR,
  type IdGenerator,
} from '../../../../shared/application/ports/id-generator.port';

import { ProjectKeyGeneratorService } from '../services/project-key-generator.service';
import type {
  DefaultAssignee,
  ProjectAccessLevel,
  ProjectStyle,
  ProjectTemplateKey,
  ProjectTypeKey,
} from '../../presentation/http/dtos/create-project.dto';
import {
  type BoardKind,
  DEFAULT_BOARD_COLUMNS,
} from '../../../../shared/constants/default-board-columns';
import {
  BOARD_REPOSITORY,
  type BoardRepository,
} from '../../../board/domain/repositories/board.repository';
import { Board } from '../../../board/domain/entities/board.entity';
import { BoardColumn } from '../../../board/domain/entities/board-column.entity';
import {
  WORKFLOW_STATUS_RESOLVER,
  type WorkflowStatusResolver,
} from '../../../board/application/ports/workflow-status-resolver.port';
import { BoardType } from '../../../board/domain/enums/board-type.enum';

export interface CreateProjectInput {
  workspaceId: string;
  key?: string;
  name: string;
  description?: string;
  projectTypeKey: ProjectTypeKey;
  style: ProjectStyle;
  templateKey: ProjectTemplateKey;
  accessLevel: ProjectAccessLevel;
  defaultAssignee: DefaultAssignee;
  leadId?: string;
  url?: string;
  avatarUrl?: string;
  creatorId: string;
}

export interface CreateProjectResult {
  project: Project;
  defaultBoardId: string;
}

@Injectable()
export class CreateProjectUseCase {
  constructor(
    @Inject(PROJECT_REPOSITORY)
    private readonly projectRepository: ProjectRepository,

    @Inject(WORKSPACE_REPOSITORY)
    private readonly workspaceRepository: WorkspaceRepository,

    @Inject(WORKSPACE_MEMBER_REPOSITORY)
    private readonly workspaceMemberRepository: WorkspaceMemberRepository,

    @Inject(BOARD_REPOSITORY)
    private readonly boardRepository: BoardRepository,

    @Inject(WORKFLOW_STATUS_RESOLVER)
    private readonly statusResolver: WorkflowStatusResolver,

    @Inject(ID_GENERATOR)
    private readonly idGenerator: IdGenerator,

    private readonly projectKeyGenerator: ProjectKeyGeneratorService,
  ) {}

  private toBoardType(kind: BoardKind): BoardType {
    return kind === 'SCRUM' ? BoardType.SCRUM : BoardType.KANBAN;
  }
  async execute(input: CreateProjectInput): Promise<CreateProjectResult> {
    const workspace = await this.workspaceRepository.findById(
      input.workspaceId,
    );
    if (!workspace || workspace.getStatus() !== WorkspaceStatus.ACTIVE) {
      throw new NotFoundException('Workspace not found.');
    }

    const workspaceMember =
      await this.workspaceMemberRepository.findByWorkspaceAndUser(
        input.workspaceId,
        input.creatorId,
      );
    if (!workspaceMember) {
      throw new ForbiddenException('You are not a member of this workspace.');
    }

    if (
      workspaceMember.getRole() !== WorkspaceRole.OWNER &&
      workspaceMember.getRole() !== WorkspaceRole.ADMIN
    ) {
      throw new ForbiddenException(
        'You do not have permission to create projects in this workspace.',
      );
    }

    if (input.leadId && input.leadId !== input.creatorId) {
      throw new ForbiddenException(
        'The project lead must be a project member. Add the member after creating the project.',
      );
    }

    const key = input.key?.trim()
      ? input.key.trim().toUpperCase()
      : await this.projectKeyGenerator.generate(input.name, input.workspaceId);

    if (
      await this.projectRepository.existsByWorkspaceAndKey(
        input.workspaceId,
        key,
      )
    ) {
      throw new ConflictException(
        'Project key already exists in this workspace.',
      );
    }

    const boardType = this.resolveBoardType(input.templateKey);

    const project = Project.create({
      id: this.idGenerator.generate(),
      workspaceId: input.workspaceId,
      key,
      name: input.name,
      description: input.description,
      projectTypeKey: input.projectTypeKey,
      style: input.style,
      templateKey: input.templateKey,
      accessLevel: input.accessLevel,
      defaultAssignee: input.defaultAssignee,
      leadId: input.leadId ?? input.creatorId,
      url: input.url,
      avatarUrl: input.avatarUrl,
    });

    const member = ProjectMember.create({
      id: this.idGenerator.generate(),
      projectId: project.getId(),
      userId: input.creatorId,
      role: ProjectRole.ADMIN,
    });

    let savedProject: Project;
    try {
      savedProject = await this.projectRepository.saveWithCreator(
        project,
        member,
      );
    } catch (error) {
      if (this.isPgUniqueViolation(error)) {
        throw new ConflictException(
          'Project key already exists in this workspace.',
        );
      }
      throw error;
    }

    const statusMap = await this.statusResolver.resolveProjectStatusIds({
      projectId: savedProject.getId(),
      templateKey: input.templateKey,
      boardType,
    });

    const boardId = this.idGenerator.generate();
    const board = Board.create({
      id: boardId,
      projectId: savedProject.getId(),
      name: `${savedProject.getName()} Board`,
      type: this.toBoardType(boardType),
      description: `Default ${boardType.toLowerCase()} board`,
      isDefault: true,
      createdBy: input.creatorId,
    });

    await this.boardRepository.saveBoard(board);

    for (const tpl of DEFAULT_BOARD_COLUMNS[boardType]) {
      const column = BoardColumn.create({
        id: this.idGenerator.generate(),
        boardId: board.getId(),
        name: tpl.name,
        statusId: statusMap[tpl.statusKey],
        position: tpl.position,
      });

      await this.boardRepository.saveColumn(column);
    }

    return { project: savedProject, defaultBoardId: boardId };
  }

  private resolveBoardType(templateKey: ProjectTemplateKey): BoardKind {
    const normalized = String(templateKey).toUpperCase();
    if (normalized.includes('SCRUM')) {
      return 'SCRUM';
    }
    return 'KANBAN';
  }

  private isPgUniqueViolation(error: unknown): boolean {
    return (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      error.code === '23505'
    );
  }
}
