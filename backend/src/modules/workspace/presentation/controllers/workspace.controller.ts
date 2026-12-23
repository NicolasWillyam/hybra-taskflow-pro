import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Delete,
  Patch,
  Post,
  Query,
  UseGuards,
  HttpException,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../../auth/presentation/http/guards/jwt-auth-guard';
import { CreateWorkspaceUseCase } from '../../application/use-cases/create-workspace.use-case';
import { ListMyWorkspacesUseCase } from '../../application/use-cases/list-my-workspaces.use-case';
import { GetWorkspaceByIdUseCase } from '../../application/use-cases/get-workspace-by-id.use-case';
import { UpdateWorkspaceUseCase } from '../../application/use-cases/update-workspace.use-case';
import { ArchiveWorkspaceUseCase } from '../../application/use-cases/archive-workspace.use-case';
import { CurrentUser } from '../../../auth/presentation/http/decorators/current-user.decorator';
import { CreateWorkspaceDto } from '../dto/create-workspace.dto';
import { type AuthenticatedUser } from '../../../auth/application/types/authenticated-user';
import { UpdateWorkspaceDto } from '../dto/update-workspace.dto';
import { AddWorkspaceMemberDto } from '../dto/add-workspace-member.dto';
import { UpdateWorkspaceMemberDto } from '../dto/update-workspace-member.dto';
import { ListWorkspaceMembersUseCase } from '../../application/use-cases/list-workspace-members.use-case';
import { AddWorkspaceMemberUseCase } from '../../application/use-cases/add-workspace-member.use-case';
import { UpdateWorkspaceMemberUseCase } from '../../application/use-cases/update-workspace-member.use-case';
import { RemoveWorkspaceMemberUseCase } from '../../application/use-cases/remove-workspace-member.use-case';
import { WorkspaceResponseDto } from '../dto/workspace-response.dto';

@Controller('workspaces')
@UseGuards(JwtAuthGuard)
@ApiTags('Workspaces')
@ApiBearerAuth()
export class WorkspaceController {
  private readonly logger = new Logger(WorkspaceController.name);
  constructor(
    private readonly createWorkspace: CreateWorkspaceUseCase,
    private readonly listMyWorkspaces: ListMyWorkspacesUseCase,
    private readonly getWorkspaceById: GetWorkspaceByIdUseCase,
    private readonly updateWorkspace: UpdateWorkspaceUseCase,
    private readonly archiveWorkspace: ArchiveWorkspaceUseCase,
    private readonly listWorkspaceMembers: ListWorkspaceMembersUseCase,
    private readonly addWorkspaceMember: AddWorkspaceMemberUseCase,
    private readonly updateWorkspaceMember: UpdateWorkspaceMemberUseCase,
    private readonly removeWorkspaceMember: RemoveWorkspaceMemberUseCase,
  ) {}

  @Post()
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateWorkspaceDto,
  ) {
    return this.createWorkspace
      .execute({
        userId: user.userId,
        name: dto.name,
      })
      .then(WorkspaceResponseDto.fromDomain);
  }

  @Get()
  list(
    @CurrentUser() user: AuthenticatedUser,
    @Query('offset') offset = '0',
    @Query('limit') limit = '20',
  ) {
    return this.listMyWorkspaces
      .execute({
        userId: user.userId,
        offset: Math.max(0, Number(offset) || 0),
        limit: Math.min(100, Math.max(1, Number(limit) || 20)),
      })
      .then((result) => ({
        ...result,
        items: result.items.map(WorkspaceResponseDto.fromDomain),
      }));
  }

  @Get(':id')
  getById(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') workspaceId: string,
  ) {
    return this.getWorkspaceById
      .execute({
        workspaceId,
        userId: user.userId,
      })
      .then(WorkspaceResponseDto.fromDomain);
  }

  @Patch(':id')
  async update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') workspaceId: string,
    @Body() dto: UpdateWorkspaceDto,
  ) {
    console.log('HIT PATCH /workspaces/:id', { workspaceId, dto });
    try {
      const workspace = await this.updateWorkspace.execute({
        workspaceId,
        userId: user.userId,
        name: dto.name,
        slug: dto.slug,
        // billingCountry: dto.billingCountry,
        // logoUrl: dto.logoUrl,
      });
      return WorkspaceResponseDto.fromDomain(workspace);
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }

      this.logger.error(
        `PATCH /workspaces/${workspaceId} failed`,
        error instanceof Error ? error.stack : String(error),
      );
      throw new InternalServerErrorException('Failed to update workspace');
    }
  }

  @Post(':id/archive')
  archive(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') workspaceId: string,
  ) {
    return this.archiveWorkspace
      .execute({
        workspaceId,
        userId: user.userId,
      })
      .then(WorkspaceResponseDto.fromDomain);
  }

  @Get(':id/members')
  async listMembers(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) workspaceId: string,
    @Query('offset') offset = '0',
    @Query('limit') limit = '20',
  ) {
    const result = await this.listWorkspaceMembers.execute({
      workspaceId,
      userId: user.userId,
      offset: Math.max(0, Number(offset) || 0),
      limit: Math.min(100, Math.max(1, Number(limit) || 20)),
    });
    return {
      items: result.items.map((member) => ({
        id: member.getId(),
        workspaceId: member.getWorkspaceId(),
        userId: member.getUserId(),
        role: member.getRole(),
        joinedAt: member.getJoinedAt(),
      })),
      total: result.total,
    };
  }

  @Post(':id/members')
  async addMember(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) workspaceId: string,
    @Body() dto: AddWorkspaceMemberDto,
  ) {
    const member = await this.addWorkspaceMember.execute({
      workspaceId,
      actorId: user.userId,
      userId: dto.userId,
      role: dto.role,
    });
    return {
      id: member.getId(),
      workspaceId: member.getWorkspaceId(),
      userId: member.getUserId(),
      role: member.getRole(),
      joinedAt: member.getJoinedAt(),
    };
  }

  @Patch(':id/members/:userId')
  async updateMember(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) workspaceId: string,
    @Param('userId', ParseUUIDPipe) userId: string,
    @Body() dto: UpdateWorkspaceMemberDto,
  ) {
    const member = await this.updateWorkspaceMember.execute({
      workspaceId,
      actorId: user.userId,
      userId,
      role: dto.role,
    });
    return {
      id: member.getId(),
      workspaceId: member.getWorkspaceId(),
      userId: member.getUserId(),
      role: member.getRole(),
      joinedAt: member.getJoinedAt(),
    };
  }

  @Delete(':id/members/:userId')
  async removeMember(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) workspaceId: string,
    @Param('userId', ParseUUIDPipe) userId: string,
  ) {
    await this.removeWorkspaceMember.execute({
      workspaceId,
      actorId: user.userId,
      userId,
    });
    return { message: 'Workspace member removed successfully.' };
  }
}
