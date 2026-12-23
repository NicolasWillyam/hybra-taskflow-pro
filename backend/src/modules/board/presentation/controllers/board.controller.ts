import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../../auth/presentation/http/decorators/current-user.decorator';
import { JwtAuthGuard } from '../../../auth/presentation/http/guards/jwt-auth-guard';
import type { AuthenticatedUser } from '../../../auth/application/types/authenticated-user';
import { PermissionGuard } from '../../../authorization/presentation/guards/permission.guard';
import { RequirePermission } from '../../../authorization/presentation/decorators/require-permission.decorator';
import { PermissionCode } from '../../../../shared/constants/permission-codes';
import { BoardUseCase } from '../../application/use-cases/board.use-case';
import { BoardColumnUseCase } from '../../application/use-cases/board-column.use-case';
import { BoardFilterUseCase } from '../../application/use-cases/board-filter.use-case';
import {
  CreateBoardDto,
  UpdateBoardDto,
  CreateBoardColumnDto,
  UpdateBoardColumnDto,
  ReorderBoardColumnsDto,
  CreateBoardFilterDto,
  UpdateBoardFilterDto,
} from '../dto/board.dto';
import { BoardColumnResponseDto } from '../dto/board-column-response.dto';

@ApiTags('Boards')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionGuard)
@Controller()
export class BoardController {
  constructor(
    private readonly boards: BoardUseCase,
    private readonly columns: BoardColumnUseCase,
    private readonly filters: BoardFilterUseCase,
  ) {}

  @Post('projects/:projectId/boards')
  @RequirePermission(PermissionCode.BOARDS_CREATE)
  create(
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateBoardDto,
  ) {
    return this.boards.create({
      projectId,
      userId: user.userId,
      name: dto.name,
      type: dto.type,
      description: dto.description,
      isDefault: dto.isDefault,
    });
  }
  @Get('projects/:projectId/boards')
  @RequirePermission(PermissionCode.BOARDS_READ)
  list(
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.boards.list({ projectId, userId: user.userId });
  }
  @Get('boards/:boardId')
  @RequirePermission(PermissionCode.BOARDS_READ)
  get(
    @Param('boardId', ParseUUIDPipe) boardId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.boards.get({ boardId, userId: user.userId });
  }
  @Patch('boards/:boardId')
  @RequirePermission(PermissionCode.BOARDS_UPDATE)
  update(
    @Param('boardId', ParseUUIDPipe) boardId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: UpdateBoardDto,
  ) {
    return this.boards.update({
      boardId,
      userId: user.userId,
      name: dto.name,
      description: dto.description,
      isDefault: dto.isDefault,
    });
  }
  @Delete('boards/:boardId')
  @RequirePermission(PermissionCode.BOARDS_DELETE)
  async delete(
    @Param('boardId', ParseUUIDPipe) boardId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    await this.boards.delete({ boardId, userId: user.userId });
    return { message: 'Board deleted successfully.' };
  }
  @Post('boards/:boardId/columns')
  @RequirePermission(PermissionCode.BOARDS_UPDATE)
  createColumn(
    @Param('boardId', ParseUUIDPipe) boardId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateBoardColumnDto,
  ) {
    return this.columns.create({
      boardId,
      userId: user.userId,
      name: dto.name,
      statusId: dto.statusId,
      position: dto.position,
    });
  }
  @Get('boards/:boardId/columns')
  @RequirePermission(PermissionCode.BOARDS_READ)
  @ApiOkResponse({ type: BoardColumnResponseDto, isArray: true })
  listColumns(
    @Param('boardId', ParseUUIDPipe) boardId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.columns.list(boardId, user.userId);
  }
  @Patch('boards/:boardId/columns/reorder')
  @RequirePermission(PermissionCode.BOARDS_UPDATE)
  async reorderColumns(
    @Param('boardId', ParseUUIDPipe) boardId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: ReorderBoardColumnsDto,
  ) {
    await this.columns.reorder({ boardId, userId: user.userId, ids: dto.ids });
    return { message: 'Board columns reordered successfully.' };
  }
  @Patch('boards/:boardId/columns/:columnId')
  @RequirePermission(PermissionCode.BOARDS_UPDATE)
  updateColumn(
    @Param('boardId', ParseUUIDPipe) boardId: string,
    @Param('columnId', ParseUUIDPipe) columnId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: UpdateBoardColumnDto,
  ) {
    return this.columns.update({
      boardId,
      columnId,
      userId: user.userId,
      name: dto.name,
      statusId: dto.statusId,
    });
  }
  @Delete('boards/:boardId/columns/:columnId')
  @RequirePermission(PermissionCode.BOARDS_UPDATE)
  async deleteColumn(
    @Param('boardId', ParseUUIDPipe) boardId: string,
    @Param('columnId', ParseUUIDPipe) columnId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    await this.columns.delete({ boardId, columnId, userId: user.userId });
    return { message: 'Board column deleted successfully.' };
  }
  @Get('boards/:boardId/filters')
  @RequirePermission(PermissionCode.BOARDS_READ)
  listFilters(
    @Param('boardId', ParseUUIDPipe) boardId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.filters.list({ boardId, userId: user.userId });
  }
  @Post('boards/:boardId/filters')
  @RequirePermission(PermissionCode.BOARDS_UPDATE)
  createFilter(
    @Param('boardId', ParseUUIDPipe) boardId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateBoardFilterDto,
  ) {
    return this.filters.create({
      boardId,
      userId: user.userId,
      name: dto.name,
      query: dto.query,
      isDefault: dto.isDefault,
    });
  }
  @Patch('boards/:boardId/filters/:filterId')
  @RequirePermission(PermissionCode.BOARDS_UPDATE)
  updateFilter(
    @Param('boardId', ParseUUIDPipe) boardId: string,
    @Param('filterId', ParseUUIDPipe) filterId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: UpdateBoardFilterDto,
  ) {
    return this.filters.update({
      boardId,
      filterId,
      userId: user.userId,
      name: dto.name,
      query: dto.query,
      isDefault: dto.isDefault,
    });
  }
  @Delete('boards/:boardId/filters/:filterId')
  @RequirePermission(PermissionCode.BOARDS_UPDATE)
  async deleteFilter(
    @Param('boardId', ParseUUIDPipe) boardId: string,
    @Param('filterId', ParseUUIDPipe) filterId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    await this.filters.delete({ boardId, filterId, userId: user.userId });
    return { message: 'Board filter deleted successfully.' };
  }
}
