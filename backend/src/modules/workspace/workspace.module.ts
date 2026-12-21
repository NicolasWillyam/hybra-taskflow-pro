import { forwardRef, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { SharedModule } from '../../shared/shared.module';
import { AuthModule } from '../auth/auth.module';

import { WorkspaceController } from './presentation/controllers/workspace.controller';

import { WorkspaceOrmEntity } from './infrastructure/persistence/entities/workspace.orm-entity';
import { WorkspaceMemberOrmEntity } from './infrastructure/persistence/entities/workspace-member.orm-entity';

import { WorkspaceRepositoryImpl } from './infrastructure/persistence/repositories/workspace.repository.impl';
import { WorkspaceMemberRepositoryImpl } from './infrastructure/persistence/repositories/workspace-member.repository.impl';

import { WORKSPACE_REPOSITORY } from './domain/repositories/workspace.repository';
import { WORKSPACE_MEMBER_REPOSITORY } from './domain/repositories/workspace-member.repository';

import { CreateWorkspaceUseCase } from './application/use-cases/create-workspace.use-case';
import { ListMyWorkspacesUseCase } from './application/use-cases/list-my-workspaces.use-case';
import { GetWorkspaceByIdUseCase } from './application/use-cases/get-workspace-by-id.use-case';
import { UpdateWorkspaceUseCase } from './application/use-cases/update-workspace.use-case';
import { ArchiveWorkspaceUseCase } from './application/use-cases/archive-workspace.use-case';
import { ListWorkspaceMembersUseCase } from './application/use-cases/list-workspace-members.use-case';
import { AddWorkspaceMemberUseCase } from './application/use-cases/add-workspace-member.use-case';
import { UpdateWorkspaceMemberUseCase } from './application/use-cases/update-workspace-member.use-case';
import { RemoveWorkspaceMemberUseCase } from './application/use-cases/remove-workspace-member.use-case';

@Module({
  imports: [
    TypeOrmModule.forFeature([WorkspaceOrmEntity, WorkspaceMemberOrmEntity]),
    forwardRef(() => AuthModule),
    SharedModule,
  ],
  controllers: [WorkspaceController],
  providers: [
    CreateWorkspaceUseCase,
    ListMyWorkspacesUseCase,
    GetWorkspaceByIdUseCase,
    UpdateWorkspaceUseCase,
    ArchiveWorkspaceUseCase,
    ListWorkspaceMembersUseCase,
    AddWorkspaceMemberUseCase,
    UpdateWorkspaceMemberUseCase,
    RemoveWorkspaceMemberUseCase,
    {
      provide: WORKSPACE_REPOSITORY,
      inject: [DataSource],
      useFactory: (dataSource: DataSource) =>
        new WorkspaceRepositoryImpl(
          dataSource.getRepository(WorkspaceOrmEntity),
        ),
    },
    {
      provide: WORKSPACE_MEMBER_REPOSITORY,
      inject: [DataSource],
      useFactory: (dataSource: DataSource) =>
        new WorkspaceMemberRepositoryImpl(
          dataSource.getRepository(WorkspaceMemberOrmEntity),
        ),
    },
  ],
  exports: [
    WORKSPACE_REPOSITORY,
    WORKSPACE_MEMBER_REPOSITORY,
    CreateWorkspaceUseCase,
  ],
})
export class WorkspaceModule {}
