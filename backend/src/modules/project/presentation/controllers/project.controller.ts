import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';

import { CurrentUser } from '../../../auth/presentation/http/decorators/current-user.decorator';
import { type AuthenticatedUser } from '../../../auth/application/types/authenticated-user';

import { PermissionGuard } from '../../../authorization/presentation/guards/permission.guard';
import { RequirePermission } from '../../../authorization/presentation/decorators/require-permission.decorator';

import { CreateProjectUseCase } from '../../application/use-cases/create-project.use-case';
import { ListProjectsUseCase } from '../../application/use-cases/list-projects.use-case';
import { GetProjectByIdUseCase } from '../../application/use-cases/get-project-by-id.use-case';
import { UpdateProjectUseCase } from '../../application/use-cases/update-project.use-case';
import { ArchiveProjectUseCase } from '../../application/use-cases/archive-project.use-case';
import { RestoreProjectUseCase } from '../../application/use-cases/restore-project.use-case';
import { AddProjectMemberUseCase } from '../../application/use-cases/add-project-member.use-case';
import { UpdateProjectMemberUseCase } from '../../application/use-cases/update-project-member.use-case';
import { RemoveProjectMemberUseCase } from '../../application/use-cases/remove-project-member.use-case';
import { ListProjectMembersUseCase } from '../../application/use-cases/list-project-members.use-case';

import { CreateProjectDto } from '../http/dtos/create-project.dto';
import { UpdateProjectDto } from '../http/dtos/update-project.dto';
import { ProjectResponse } from '../http/dtos/project-response.dto';
import {
  AddProjectMemberDto,
  UpdateProjectMemberDto,
} from '../http/dtos/project-member.dto';
import { JwtAuthGuard } from '../../../auth/presentation/http/guards/jwt-auth-guard';
import { ProjectAuthorizationService } from '../../application/services/project-authorization.service';

@Controller('projects')
@UseGuards(JwtAuthGuard, PermissionGuard)
@ApiTags('Projects')
@ApiBearerAuth()
export class ProjectController {
  constructor(
    private readonly createProjectUseCase: CreateProjectUseCase,
    private readonly listProjectsUseCase: ListProjectsUseCase,
    private readonly getProjectByIdUseCase: GetProjectByIdUseCase,
    private readonly updateProjectUseCase: UpdateProjectUseCase,
    private readonly archiveProjectUseCase: ArchiveProjectUseCase,
    private readonly restoreProjectUseCase: RestoreProjectUseCase,
    private readonly addProjectMemberUseCase: AddProjectMemberUseCase,
    private readonly updateProjectMemberUseCase: UpdateProjectMemberUseCase,
    private readonly removeProjectMemberUseCase: RemoveProjectMemberUseCase,
    private readonly listProjectMembersUseCase: ListProjectMembersUseCase,
    private readonly projectAuthorization: ProjectAuthorizationService,
  ) {}

  @Post()
  @RequirePermission('projects.create')
  async create(
    @Body() dto: CreateProjectDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    const result = await this.createProjectUseCase.execute({
      ...dto,
      creatorId: user.userId,
    });

    return ProjectResponse.fromDomain(result.project);
  }

  @Get()
  @RequirePermission('projects.read')
  async findMany(
    @Query('offset') offset = '0',
    @Query('limit') limit = '20',
    @CurrentUser() user: AuthenticatedUser,
    @Query('search') search?: string,
  ) {
    const result = await this.listProjectsUseCase.execute({
      offset: Math.max(0, Number(offset) || 0),
      limit: Math.min(100, Math.max(1, Number(limit) || 20)),
      search,
      userId: user?.userId,
    });

    return {
      items: result.items.map(ProjectResponse.fromDomain),
      total: result.total,
    };
  }

  @Get(':id')
  @RequirePermission('projects.read')
  async findById(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    await this.projectAuthorization.assertMember(id, user.userId);
    const { project } = await this.getProjectByIdUseCase.execute(id);

    return ProjectResponse.fromDomain(project);
  }

  @Get(':id/members')
  @RequirePermission('projects.read')
  async listMembers(
    @Param('id', ParseUUIDPipe) projectId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Query('offset') offset = '0',
    @Query('limit') limit = '20',
  ) {
    return this.listProjectMembersUseCase.execute({
      projectId,
      userId: user.userId,
      offset: Math.max(0, Number(offset) || 0),
      limit: Math.min(100, Math.max(1, Number(limit) || 20)),
    });
  }

  @Patch(':id')
  @RequirePermission('projects.update')
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateProjectDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    await this.projectAuthorization.assertAdmin(id, user.userId);
    const { project } = await this.updateProjectUseCase.execute(id, dto);

    return ProjectResponse.fromDomain(project);
  }

  @Post(':id/archive')
  @RequirePermission('projects.update')
  async archive(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    await this.projectAuthorization.assertAdmin(id, user.userId);
    await this.archiveProjectUseCase.execute(id);

    return { message: 'Project archived successfully.' };
  }

  @Post(':id/restore')
  @RequirePermission('projects.update')
  async restore(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    await this.projectAuthorization.assertAdmin(id, user.userId, true);
    const { project } = await this.restoreProjectUseCase.execute(id);

    return ProjectResponse.fromDomain(project);
  }

  @Post(':id/members')
  @RequirePermission('projects.manage_members')
  async addMember(
    @Param('id', ParseUUIDPipe) projectId: string,
    @Body() dto: AddProjectMemberDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    await this.projectAuthorization.assertAdmin(projectId, user.userId);
    const result = await this.addProjectMemberUseCase.execute({
      projectId,
      userId: dto.userId,
      role: dto.role,
    });

    return result.member;
  }

  @Patch(':id/members/:userId')
  @RequirePermission('projects.manage_members')
  async updateMember(
    @Param('id', ParseUUIDPipe) projectId: string,
    @Param('userId', ParseUUIDPipe) userId: string,
    @Body() dto: UpdateProjectMemberDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    await this.projectAuthorization.assertAdmin(projectId, user.userId);
    const result = await this.updateProjectMemberUseCase.execute({
      projectId,
      userId,
      role: dto.role,
    });

    return result.member;
  }

  @Delete(':id/members/:userId')
  @RequirePermission('projects.manage_members')
  async removeMember(
    @Param('id', ParseUUIDPipe) projectId: string,
    @Param('userId', ParseUUIDPipe) userId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    await this.projectAuthorization.assertAdmin(projectId, user.userId);
    await this.removeProjectMemberUseCase.execute(projectId, userId);

    return { message: 'Project member removed successfully.' };
  }
}
