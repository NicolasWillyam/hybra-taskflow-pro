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
import { Board } from '../../domain/entities/board.entity';
import {
  BOARD_REPOSITORY,
  type BoardRepository,
} from '../../domain/repositories/board.repository';
import { BoardType } from '../../domain/enums/board-type.enum';

@Injectable()
export class BoardUseCase {
  constructor(
    @Inject(BOARD_REPOSITORY) private readonly boards: BoardRepository,
    private readonly authorization: ProjectAuthorizationService,
    @Inject(ID_GENERATOR) private readonly ids: IdGenerator,
  ) {}

  async create(input: {
    projectId: string;
    userId: string;
    name: string;
    description?: string;
    type: BoardType;
    isDefault?: boolean;
  }) {
    await this.authorization.assertAdmin(input.projectId, input.userId);
    return this.boards.saveBoard(
      Board.create({
        id: this.ids.generate(),
        projectId: input.projectId,
        name: input.name.trim(),
        description: input.description,
        type: input.type,
        isDefault: input.isDefault ?? false,
        createdBy: input.userId,
      }),
    );
  }
  async list(input: { projectId: string; userId: string }) {
    await this.authorization.assertMember(input.projectId, input.userId);
    return this.boards.findBoardsByProject(input.projectId);
  }
  async get(input: { boardId: string; userId: string }) {
    const board = await this.getBoard(input.boardId);
    await this.authorization.assertMember(board.getProjectId(), input.userId);
    return board;
  }
  async update(input: {
    boardId: string;
    userId: string;
    name?: string;
    description?: string | null;
    isDefault?: boolean;
  }) {
    const board = await this.getBoard(input.boardId);
    await this.authorization.assertAdmin(board.getProjectId(), input.userId);
    board.update(input);
    return this.boards.saveBoard(board);
  }
  async delete(input: { boardId: string; userId: string }): Promise<void> {
    const board = await this.getBoard(input.boardId);
    await this.authorization.assertAdmin(board.getProjectId(), input.userId);
    try {
      await this.boards.deleteBoard(board.getId());
    } catch (error) {
      if (error instanceof ConflictException) throw error;
      throw error;
    }
  }
  async assertBoardAdmin(boardId: string, userId: string) {
    const board = await this.getBoard(boardId);
    await this.authorization.assertAdmin(board.getProjectId(), userId);
    return board;
  }
  async assertBoardMember(boardId: string, userId: string) {
    const board = await this.getBoard(boardId);
    await this.authorization.assertMember(board.getProjectId(), userId);
    return board;
  }
  private async getBoard(id: string) {
    const board = await this.boards.findBoard(id);
    if (!board) throw new NotFoundException('Board not found');
    return board;
  }
}
