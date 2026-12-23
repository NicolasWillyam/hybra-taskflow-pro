import { forwardRef, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { SharedModule } from '../../shared/shared.module';

import { ProjectController } from './presentation/controllers/project.controller';

import { ProjectOrmEntity } from './infrastructure/persistence/entities/project.orm-entity';
import { ProjectMemberOrmEntity } from './infrastructure/persistence/entities/project-member.orm-entity';

import { ProjectRepositoryImpl } from './infrastructure/persistence/repositories/project.repository.impl';
import { ProjectMemberRepositoryImpl } from './infrastructure/persistence/repositories/project-member.repository.impl';

import { PROJECT_REPOSITORY } from './domain/repositories/project.repository';
import { PROJECT_MEMBER_REPOSITORY } from './domain/repositories/project-member.repository';

import { CreateProjectUseCase } from './application/use-cases/create-project.use-case';
import { ListProjectsUseCase } from './application/use-cases/list-projects.use-case';
import { GetProjectByIdUseCase } from './application/use-cases/get-project-by-id.use-case';
import { UpdateProjectUseCase } from './application/use-cases/update-project.use-case';
import { ArchiveProjectUseCase } from './application/use-cases/archive-project.use-case';
import { RestoreProjectUseCase } from './application/use-cases/restore-project.use-case';
import { AddProjectMemberUseCase } from './application/use-cases/add-project-member.use-case';
import { UpdateProjectMemberUseCase } from './application/use-cases/update-project-member.use-case';
import { RemoveProjectMemberUseCase } from './application/use-cases/remove-project-member.use-case';
import { ListProjectMembersUseCase } from './application/use-cases/list-project-members.use-case';

import { ProjectAuthorizationService } from './application/services/project-authorization.service';
import { UsersModule } from '../user/infrastructure/persistence/users.module';
import { AuthModule } from '../auth/auth.module';
import { AuthorizationModule } from '../authorization/infrastructure/authorization.module';
import { ProjectKeyGeneratorService } from './application/services/project-key-generator.service';
import { WorkspaceModule } from '../workspace/workspace.module';
import { BoardModule } from '../board/board.module';
import { WORKFLOW_STATUS_RESOLVER } from '../board/application/ports/workflow-status-resolver.port';
import { TypeOrmWorkflowStatusResolver } from '../board/infrastructure/persistence/resolvers/typeorm-workflow-status.resolver';

@Module({
  imports: [
    TypeOrmModule.forFeature([ProjectOrmEntity, ProjectMemberOrmEntity]),
    forwardRef(() => AuthModule),
    forwardRef(() => AuthorizationModule),
    forwardRef(() => BoardModule),
    UsersModule,
    WorkspaceModule,
    SharedModule,
  ],
  controllers: [ProjectController],
  providers: [
    CreateProjectUseCase,
    ListProjectsUseCase,
    GetProjectByIdUseCase,
    UpdateProjectUseCase,
    ArchiveProjectUseCase,
    RestoreProjectUseCase,
    AddProjectMemberUseCase,
    UpdateProjectMemberUseCase,
    RemoveProjectMemberUseCase,
    ListProjectMembersUseCase,
    ProjectAuthorizationService,
    ProjectKeyGeneratorService,
    {
      provide: PROJECT_REPOSITORY,
      inject: [DataSource],
      useFactory: (dataSource: DataSource) =>
        new ProjectRepositoryImpl(dataSource.getRepository(ProjectOrmEntity)),
    },
    {
      provide: PROJECT_MEMBER_REPOSITORY,
      inject: [DataSource],
      useFactory: (dataSource: DataSource) =>
        new ProjectMemberRepositoryImpl(
          dataSource.getRepository(ProjectMemberOrmEntity),
        ),
    },
    {
      provide: WORKFLOW_STATUS_RESOLVER,
      inject: [DataSource],
      useFactory: (dataSource: DataSource) =>
        new TypeOrmWorkflowStatusResolver(dataSource),
    },
  ],
  exports: [
    PROJECT_REPOSITORY,
    PROJECT_MEMBER_REPOSITORY,
    ProjectAuthorizationService,
  ],
})
export class ProjectModule {}
