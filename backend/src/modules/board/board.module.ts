import { forwardRef, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { SharedModule } from '../../shared/shared.module';

import { ProjectModule } from '../project/project.module';
import { AuthorizationModule } from '../authorization/infrastructure/authorization.module';

import { BoardController } from './presentation/controllers/board.controller';
import { BoardUseCase } from './application/use-cases/board.use-case';
import { BoardColumnUseCase } from './application/use-cases/board-column.use-case';
import { BoardFilterUseCase } from './application/use-cases/board-filter.use-case';
import { BoardOrmEntity } from './infrastructure/persistence/entities/board.orm-entity';
import { BoardColumnOrmEntity } from './infrastructure/persistence/entities/board-column.orm-entity';
import { BoardFilterOrmEntity } from './infrastructure/persistence/entities/board-filter.orm-entity';
import { BoardRepositoryImpl } from './infrastructure/persistence/repositories/board.repository.impl';
import { BOARD_REPOSITORY } from './domain/repositories/board.repository';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      BoardOrmEntity,
      BoardColumnOrmEntity,
      BoardFilterOrmEntity,
    ]),
    forwardRef(() => ProjectModule),
    SharedModule,
    AuthModule,
    // ProjectModule,
    AuthorizationModule,
  ],
  controllers: [BoardController],
  providers: [
    BoardUseCase,
    BoardColumnUseCase,
    BoardFilterUseCase,
    {
      provide: BOARD_REPOSITORY,
      inject: [DataSource],
      useFactory: (source: DataSource) => new BoardRepositoryImpl(source),
    },
  ],
  exports: [BOARD_REPOSITORY, BoardUseCase],
})
export class BoardModule {}
