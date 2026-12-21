import { Repository } from 'typeorm';

import { ProjectMember } from '../../../domain/entities/project-member.entity';
import { ProjectMemberRepository } from '../../../domain/repositories/project-member.repository';
import { ProjectMemberOrmEntity } from '../entities/project-member.orm-entity';
import { ProjectMemberMapper } from '../mappers/project-member.mapper';

export class ProjectMemberRepositoryImpl implements ProjectMemberRepository {
  constructor(
    private readonly repository: Repository<ProjectMemberOrmEntity>,
  ) {}

  async findById(id: string): Promise<ProjectMember | null> {
    const entity = await this.repository.findOne({ where: { id } });
    return entity ? ProjectMemberMapper.toDomain(entity) : null;
  }

  async findByProjectAndUser(
    projectId: string,
    userId: string,
  ): Promise<ProjectMember | null> {
    const entity = await this.repository.findOne({
      where: { projectId, userId },
    });

    return entity ? ProjectMemberMapper.toDomain(entity) : null;
  }

  async findByProject(projectId: string): Promise<ProjectMember[]> {
    const entities = await this.repository.find({
      where: { projectId },
      order: { createdAt: 'ASC' },
    });

    return entities.map(ProjectMemberMapper.toDomain);
  }

  async findPageByProject(input: { projectId: string; offset: number; limit: number }): Promise<{
    items: ProjectMember[];
    total: number;
  }> {
    const [entities, total] = await this.repository.findAndCount({
      where: { projectId: input.projectId },
      order: { createdAt: 'ASC' },
      skip: input.offset,
      take: input.limit,
    });
    return { items: entities.map(ProjectMemberMapper.toDomain), total };
  }

  async findByUser(userId: string): Promise<ProjectMember[]> {
    const entities = await this.repository.find({
      where: { userId },
      order: { createdAt: 'DESC' },
    });

    return entities.map(ProjectMemberMapper.toDomain);
  }

  async save(member: ProjectMember): Promise<ProjectMember> {
    const entity = ProjectMemberMapper.toOrm(member);
    const saved = await this.repository.save(entity);

    return ProjectMemberMapper.toDomain(saved);
  }

  async delete(id: string): Promise<void> {
    await this.repository.delete(id);
  }
}
