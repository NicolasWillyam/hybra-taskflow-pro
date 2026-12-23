import {
  BadRequestException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  ID_GENERATOR,
  type IdGenerator,
} from '../../../../shared/application/ports/id-generator.port';
import { BoardColumn } from '../../domain/entities/board-column.entity';
import {
  BOARD_REPOSITORY,
  type BoardRepository,
} from '../../domain/repositories/board.repository';
import { BoardUseCase } from './board.use-case';

@Injectable()
export class BoardColumnUseCase {
  constructor(
    @Inject(BOARD_REPOSITORY) private readonly boards: BoardRepository,
    private readonly boardAccess: BoardUseCase,
    @Inject(ID_GENERATOR) private readonly ids: IdGenerator,
  ) {}
  async list(boardId: string, userId: string) {
    await this.boardAccess.assertBoardMember(boardId, userId);
    return this.boards.listColumns(boardId);
  }
  async create(input: {
    boardId: string;
    userId: string;
    name: string;
    statusId: string;
    position?: number;
  }) {
    const board = await this.boardAccess.assertBoardAdmin(
      input.boardId,
      input.userId,
    );
    if (
      !(await this.boards.statusBelongsToProject(
        input.statusId,
        board.getProjectId(),
      ))
    )
      throw new BadRequestException(
        'Issue status must belong to the board project',
      );
    const columns = await this.boards.listColumns(input.boardId);
    const position = input.position ?? columns.length;
    if (
      !Number.isInteger(position) ||
      position < 0 ||
      position > columns.length
    )
      throw new BadRequestException('Column position is out of range');
    const column = BoardColumn.create({
      id: this.ids.generate(),
      boardId: input.boardId,
      name: input.name.trim(),
      statusId: input.statusId,
      position: columns.length,
    });
    const saved = await this.boards.saveColumn(column);
    const ids = columns.map((x) => x.getId());
    ids.splice(position, 0, saved.getId());
    await this.boards.reorderColumns(input.boardId, ids);
    return (await this.boards.findColumn(input.boardId, saved.getId()))!;
  }
  async update(input: {
    boardId: string;
    columnId: string;
    userId: string;
    name?: string;
    statusId?: string;
  }) {
    const board = await this.boardAccess.assertBoardAdmin(
      input.boardId,
      input.userId,
    );
    const column = await this.boards.findColumn(input.boardId, input.columnId);
    if (!column) throw new NotFoundException('Board column not found');
    if (
      input.statusId &&
      !(await this.boards.statusBelongsToProject(
        input.statusId,
        board.getProjectId(),
      ))
    )
      throw new BadRequestException(
        'Issue status must belong to the board project',
      );
    column.update(input);
    return this.boards.saveColumn(column);
  }
  async delete(input: { boardId: string; columnId: string; userId: string }) {
    await this.boardAccess.assertBoardAdmin(input.boardId, input.userId);
    if (!(await this.boards.findColumn(input.boardId, input.columnId)))
      throw new NotFoundException('Board column not found');
    await this.boards.deleteColumn(input.boardId, input.columnId);
  }
  async reorder(input: { boardId: string; userId: string; ids: string[] }) {
    await this.boardAccess.assertBoardAdmin(input.boardId, input.userId);
    await this.boards.reorderColumns(input.boardId, input.ids);
  }
}
