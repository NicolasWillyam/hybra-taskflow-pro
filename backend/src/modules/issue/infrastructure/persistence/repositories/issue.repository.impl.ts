import { ConflictException, NotFoundException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { Issue } from '../../../domain/entities/issue.entity';
import {
  IssueCommentRecord,
  IssueLabelRecord,
  IssueLinkRecord,
  IssueWorklogRecord,
} from '../../../domain/entities/issue-child-records';
import {
  IssuePriorityRecord,
  IssueStatusRecord,
  IssueTypeRecord,
} from '../../../domain/entities/issue-configuration.entity';
import { IssueStatusCategory } from '../../../domain/enums/issue-status-category.enum';
import type {
  BoardFilterCondition,
  BoardFilterQuery,
} from '../../../../board/domain/entities/board-filter.entity';
import { IssueRepository } from '../../../domain/repositories/issue.repository';
import {
  IssueCommentOrmEntity,
  IssueLabelAssignmentOrmEntity,
  IssueLabelOrmEntity,
  IssueLinkOrmEntity,
  IssueOrmEntity,
  IssuePriorityOrmEntity,
  IssueStatusOrmEntity,
  IssueTypeOrmEntity,
  IssueWorklogOrmEntity,
} from '../entities/issue.orm-entity';
import { IssueMapper } from '../mappers/issue.mapper';

export class IssueRepositoryImpl implements IssueRepository {
  constructor(private readonly dataSource: DataSource) {}

  async ensureDefaults(projectId: string): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      await manager.query(
        'INSERT INTO issue_number_counters(project_id,last_number) VALUES ($1,0) ON CONFLICT (project_id) DO NOTHING',
        [projectId],
      );
      await manager.query(
        "INSERT INTO issue_types(project_id,name,category,position,is_subtask) SELECT $1,v.name,v.category,v.position,v.is_subtask FROM (VALUES ('Epic','EPIC',0,false),('Story','STORY',1,false),('Task','TASK',2,false),('Bug','BUG',3,false),('Sub-task','SUBTASK',4,true)) v(name,category,position,is_subtask) WHERE NOT EXISTS(SELECT 1 FROM issue_types WHERE project_id=$1) ON CONFLICT (project_id,name) DO NOTHING",
        [projectId],
      );
      await manager.query(
        "INSERT INTO issue_statuses(project_id,name,category,color,position,is_initial,is_final) SELECT $1,v.name,v.category,v.color,v.position,v.is_initial,v.is_final FROM (VALUES ('To Do','TO_DO','#42526E',0,true,false),('In Progress','IN_PROGRESS','#0052CC',1,false,false),('Done','DONE','#00875A',2,false,true)) v(name,category,color,position,is_initial,is_final) WHERE NOT EXISTS(SELECT 1 FROM issue_statuses WHERE project_id=$1) ON CONFLICT (project_id,name) DO NOTHING",
        [projectId],
      );
      await manager.query(
        "INSERT INTO issue_priorities(project_id,name,level,color,position) SELECT $1,v.name,v.level,v.color,v.position FROM (VALUES ('Highest',5,'#DE350B',0),('High',4,'#FF5630',1),('Medium',3,'#FFAB00',2),('Low',2,'#36B37E',3),('Lowest',1,'#0065FF',4)) v(name,level,color,position) WHERE NOT EXISTS(SELECT 1 FROM issue_priorities WHERE project_id=$1) ON CONFLICT (project_id,name) DO NOTHING",
        [projectId],
      );
    });
  }
  async listTypes(projectId: string): Promise<IssueTypeRecord[]> {
    return this.dataSource
      .getRepository(IssueTypeOrmEntity)
      .find({ where: { projectId }, order: { position: 'ASC' } });
  }
  async listStatuses(projectId: string): Promise<IssueStatusRecord[]> {
    return this.dataSource
      .getRepository(IssueStatusOrmEntity)
      .find({ where: { projectId }, order: { position: 'ASC' } });
  }
  async listPriorities(projectId: string): Promise<IssuePriorityRecord[]> {
    return this.dataSource
      .getRepository(IssuePriorityOrmEntity)
      .find({ where: { projectId }, order: { position: 'ASC' } });
  }
  async findType(
    projectId: string,
    id: string,
  ): Promise<IssueTypeRecord | null> {
    return this.dataSource
      .getRepository(IssueTypeOrmEntity)
      .findOneBy({ projectId, id });
  }
  async findStatus(
    projectId: string,
    id: string,
  ): Promise<IssueStatusRecord | null> {
    return this.dataSource
      .getRepository(IssueStatusOrmEntity)
      .findOneBy({ projectId, id });
  }
  async findPriority(
    projectId: string,
    id: string,
  ): Promise<IssuePriorityRecord | null> {
    return this.dataSource
      .getRepository(IssuePriorityOrmEntity)
      .findOneBy({ projectId, id });
  }
  async findTypeById(id: string): Promise<IssueTypeRecord | null> {
    return this.dataSource.getRepository(IssueTypeOrmEntity).findOneBy({ id });
  }
  async findStatusById(id: string): Promise<IssueStatusRecord | null> {
    return this.dataSource
      .getRepository(IssueStatusOrmEntity)
      .findOneBy({ id });
  }
  async findPriorityById(id: string): Promise<IssuePriorityRecord | null> {
    return this.dataSource
      .getRepository(IssuePriorityOrmEntity)
      .findOneBy({ id });
  }
  async saveType(
    value: Partial<IssueTypeRecord> &
      Pick<IssueTypeRecord, 'projectId' | 'name' | 'category'>,
  ): Promise<IssueTypeRecord> {
    return this.saveConfig(IssueTypeOrmEntity, value);
  }
  async saveStatus(
    value: Partial<IssueStatusRecord> &
      Pick<IssueStatusRecord, 'projectId' | 'name' | 'category'>,
  ): Promise<IssueStatusRecord> {
    try {
      return await this.dataSource.transaction(async (manager) => {
        await manager.query('SELECT id FROM projects WHERE id=$1 FOR UPDATE', [
          value.projectId,
        ]);
        const repo = manager.getRepository(IssueStatusOrmEntity);
        if (value.isInitial) {
          await repo
            .createQueryBuilder()
            .update()
            .set({ isInitial: false })
            .where('project_id=:projectId AND is_initial=true AND id<>:id', {
              projectId: value.projectId,
              id: value.id ?? '',
            })
            .execute();
        } else if (value.id) {
          const current = await repo.findOneBy({
            projectId: value.projectId,
            id: value.id,
          });
          if (
            current?.isInitial &&
            !(await repo
              .createQueryBuilder('status')
              .where(
                'status.project_id=:projectId AND status.is_initial=true AND status.id<>:id',
                { projectId: value.projectId, id: value.id },
              )
              .getCount())
          )
            throw new ConflictException(
              'A project must retain an initial issue status',
            );
        }
        return await repo.save(
          Object.assign(new IssueStatusOrmEntity(), value),
        );
      });
    } catch (error) {
      if (this.isUnique(error))
        throw new ConflictException(
          'Issue status conflicts with the existing project workflow',
        );
      throw error;
    }
  }
  async savePriority(
    value: Partial<IssuePriorityRecord> &
      Pick<IssuePriorityRecord, 'projectId' | 'name' | 'level'>,
  ): Promise<IssuePriorityRecord> {
    return this.saveConfig(IssuePriorityOrmEntity, value);
  }
  private async saveConfig<T extends object>(
    entity: new () => T,
    value: Partial<T>,
  ): Promise<T> {
    try {
      const row = await this.dataSource
        .getRepository(entity)
        .save(Object.assign(new entity(), value) as T);
      return row as T;
    } catch (error) {
      if (this.isUnique(error))
        throw new ConflictException(
          'Configuration value conflicts with an existing project value',
        );
      throw error;
    }
  }
  async deleteType(projectId: string, id: string): Promise<void> {
    await this.deleteConfig(IssueTypeOrmEntity, projectId, id);
  }
  async deleteStatus(projectId: string, id: string): Promise<void> {
    await this.deleteConfig(IssueStatusOrmEntity, projectId, id);
  }
  async deletePriority(projectId: string, id: string): Promise<void> {
    await this.deleteConfig(IssuePriorityOrmEntity, projectId, id);
  }
  private async deleteConfig(
    entity: new () => object,
    projectId: string,
    id: string,
  ): Promise<void> {
    try {
      await this.dataSource.getRepository(entity).delete({ projectId, id });
    } catch (error) {
      if (this.isForeignKey(error))
        throw new ConflictException(
          'Configuration is still used by issues or board columns',
        );
      throw error;
    }
  }

  async createIssue(input: {
    id: string;
    projectId: string;
    projectKey: string;
    summary: string;
    description?: string | null;
    issueTypeId: string;
    statusId: string;
    statusCategory: IssueStatusCategory;
    priorityId: string;
    assigneeId?: string | null;
    reporterId: string;
    parentIssueId?: string | null;
    dueDate?: string | null;
    storyPoints?: number | null;
    estimateSeconds?: number | null;
    createdBy: string;
    updatedBy: string;
  }): Promise<Issue> {
    return this.dataSource.transaction(async (manager) => {
      const rows: Array<{ last_number: number }> = await manager.query(
        'INSERT INTO issue_number_counters(project_id,last_number) VALUES ($1,1) ON CONFLICT (project_id) DO UPDATE SET last_number=issue_number_counters.last_number+1 RETURNING last_number',
        [input.projectId],
      );
      const issue = Issue.create({
        ...input,
        issueNumber: Number(rows[0].last_number),
        issueKey: `${input.projectKey}-${rows[0].last_number}`,
      });
      const saved = await manager
        .getRepository(IssueOrmEntity)
        .save(IssueMapper.toOrm(issue));
      return IssueMapper.toDomain(saved, input.statusCategory);
    });
  }
  async getIssue(id: string): Promise<Issue | null> {
    const result = await this.dataSource
      .getRepository(IssueOrmEntity)
      .createQueryBuilder('issue')
      .leftJoin(IssueStatusOrmEntity, 'status', 'status.id = issue.status_id')
      .addSelect('status.category', 'status_category')
      .where('issue.id = :id', { id })
      .getRawAndEntities();
    const row = result.entities[0];
    return row
      ? IssueMapper.toDomain(
          row,
          result.raw[0].status_category as IssueStatusCategory,
        )
      : null;
  }
  async listIssues(input: {
    projectId: string;
    offset: number;
    limit: number;
    search?: string;
    statusId?: string;
    assigneeId?: string;
    reporterId?: string;
    filterId?: string;
    sort?: 'createdAt' | 'updatedAt' | 'issueNumber';
    direction?: 'ASC' | 'DESC';
  }): Promise<{ items: Issue[]; total: number }> {
    const query = this.dataSource
      .getRepository(IssueOrmEntity)
      .createQueryBuilder('issue')
      .leftJoin(IssueStatusOrmEntity, 'status', 'status.id = issue.status_id')
      .addSelect('status.category', 'status_category')
      .where('issue.project_id = :projectId', { projectId: input.projectId })
      .orderBy(`issue.${input.sort ?? 'createdAt'}`, input.direction ?? 'DESC')
      .skip(input.offset)
      .take(input.limit);
    if (input.search)
      query.andWhere(
        '(issue.issueKey ILIKE :search OR issue.summary ILIKE :search)',
        { search: `%${input.search}%` },
      );
    if (input.statusId)
      query.andWhere('issue.statusId = :statusId', {
        statusId: input.statusId,
      });
    if (input.assigneeId)
      query.andWhere('issue.assigneeId = :assigneeId', {
        assigneeId: input.assigneeId,
      });
    if (input.reporterId)
      query.andWhere('issue.reporterId = :reporterId', {
        reporterId: input.reporterId,
      });
    if (input.filterId) {
      const rows: Array<{ query: BoardFilterQuery }> =
        await this.dataSource.query(
          'SELECT f.query FROM board_filters f JOIN boards b ON b.id=f.board_id WHERE f.id=$1 AND b.project_id=$2',
          [input.filterId, input.projectId],
        );
      if (!rows[0])
        throw new NotFoundException('Board filter not found for this project');
      const conditions = rows[0].query.conditions.map((condition, index) => {
        const key = `boardFilter${index}`;
        const built = this.buildFilterCondition(condition, key);
        if (built.value !== undefined) query.setParameter(key, built.value);
        return built.sql;
      });
      if (conditions.length)
        query.andWhere(
          `(${conditions.join(rows[0].query.match === 'ALL' ? ' AND ' : ' OR ')})`,
        );
    }
    const result = await query.getRawAndEntities();
    return {
      items: result.entities.map((row, index) =>
        IssueMapper.toDomain(
          row,
          result.raw[index].status_category as IssueStatusCategory,
        ),
      ),
      total: await query.getCount(),
    };
  }
  async saveIssue(issue: Issue): Promise<Issue> {
    const row = await this.dataSource
      .getRepository(IssueOrmEntity)
      .save(IssueMapper.toOrm(issue));
    return IssueMapper.toDomain(row, issue.getStatusCategory());
  }
  async softDeleteIssue(id: string): Promise<void> {
    await this.dataSource.getRepository(IssueOrmEntity).softDelete({ id });
  }
  async hasParentPath(parentId: string, childId: string): Promise<boolean> {
    const rows = await this.dataSource.query(
      'WITH RECURSIVE parents(id,parent_issue_id) AS (SELECT id,parent_issue_id FROM issues WHERE id=$1 UNION ALL SELECT i.id,i.parent_issue_id FROM issues i JOIN parents p ON i.id=p.parent_issue_id WHERE i.deleted_at IS NULL) SELECT 1 FROM parents WHERE id=$2 LIMIT 1',
      [parentId, childId],
    );
    return rows.length > 0;
  }

  async listComments(issueId: string): Promise<IssueCommentRecord[]> {
    return this.dataSource
      .getRepository(IssueCommentOrmEntity)
      .find({ where: { issueId }, order: { createdAt: 'ASC' } });
  }
  async findComment(id: string): Promise<IssueCommentRecord | null> {
    return this.dataSource
      .getRepository(IssueCommentOrmEntity)
      .findOneBy({ id });
  }
  async saveComment(
    value: Partial<IssueCommentRecord> &
      Pick<IssueCommentRecord, 'issueId' | 'authorId' | 'content'>,
  ): Promise<IssueCommentRecord> {
    return this.dataSource
      .getRepository(IssueCommentOrmEntity)
      .save(Object.assign(new IssueCommentOrmEntity(), value));
  }
  async deleteComment(id: string): Promise<void> {
    await this.dataSource.getRepository(IssueCommentOrmEntity).delete({ id });
  }
  async listLabels(projectId: string): Promise<IssueLabelRecord[]> {
    return this.dataSource
      .getRepository(IssueLabelOrmEntity)
      .find({ where: { projectId }, order: { name: 'ASC' } });
  }
  async listIssueLabels(issueId: string): Promise<IssueLabelRecord[]> {
    return this.dataSource
      .getRepository(IssueLabelOrmEntity)
      .createQueryBuilder('label')
      .innerJoin(
        IssueLabelAssignmentOrmEntity,
        'assignment',
        'assignment.label_id = label.id AND assignment.project_id = label.project_id',
      )
      .where('assignment.issue_id = :issueId', { issueId })
      .orderBy('label.name', 'ASC')
      .getMany();
  }
  async findLabel(id: string): Promise<IssueLabelRecord | null> {
    return this.dataSource.getRepository(IssueLabelOrmEntity).findOneBy({ id });
  }
  async saveLabel(
    value: Partial<IssueLabelRecord> &
      Pick<IssueLabelRecord, 'projectId' | 'name'>,
  ): Promise<IssueLabelRecord> {
    const name = value.name.trim();
    try {
      return await this.dataSource.getRepository(IssueLabelOrmEntity).save(
        Object.assign(new IssueLabelOrmEntity(), value, {
          name,
          normalizedName: name.toLocaleLowerCase('en-US'),
        }),
      );
    } catch (error) {
      if (this.isUnique(error))
        throw new ConflictException('Label already exists in the project');
      throw error;
    }
  }
  async deleteLabel(projectId: string, id: string): Promise<void> {
    try {
      await this.dataSource
        .getRepository(IssueLabelOrmEntity)
        .delete({ projectId, id });
    } catch (error) {
      if (this.isForeignKey(error))
        throw new ConflictException('Label is still assigned to issues');
      throw error;
    }
  }
  async assignLabel(
    projectId: string,
    issueId: string,
    labelId: string,
  ): Promise<void> {
    try {
      await this.dataSource
        .getRepository(IssueLabelAssignmentOrmEntity)
        .insert({ projectId, issueId, labelId });
    } catch (error) {
      if (this.isUnique(error))
        throw new ConflictException('Label is already assigned to this issue');
      throw error;
    }
  }
  async unassignLabel(issueId: string, labelId: string): Promise<void> {
    await this.dataSource
      .getRepository(IssueLabelAssignmentOrmEntity)
      .delete({ issueId, labelId });
  }
  async listLinks(issueId: string): Promise<IssueLinkRecord[]> {
    return this.dataSource.getRepository(IssueLinkOrmEntity).find({
      where: [{ sourceIssueId: issueId }, { targetIssueId: issueId }],
      order: { createdAt: 'ASC' },
    });
  }
  async findLink(id: string): Promise<IssueLinkRecord | null> {
    return this.dataSource.getRepository(IssueLinkOrmEntity).findOneBy({ id });
  }
  async saveLink(
    value: Partial<IssueLinkRecord> &
      Pick<
        IssueLinkRecord,
        | 'projectId'
        | 'sourceIssueId'
        | 'targetIssueId'
        | 'linkType'
        | 'createdBy'
      >,
  ): Promise<IssueLinkRecord> {
    try {
      return await this.dataSource
        .getRepository(IssueLinkOrmEntity)
        .save(
          Object.assign(new IssueLinkOrmEntity(), value) as IssueLinkOrmEntity,
        );
    } catch (error) {
      if (this.isUnique(error))
        throw new ConflictException('Issue link already exists');
      throw error;
    }
  }
  async deleteLink(id: string): Promise<void> {
    await this.dataSource.getRepository(IssueLinkOrmEntity).delete({ id });
  }
  async listWorklogs(
    issueId: string,
    offset: number,
    limit: number,
  ): Promise<{ items: IssueWorklogRecord[]; total: number }> {
    const [items, total] = await this.dataSource
      .getRepository(IssueWorklogOrmEntity)
      .findAndCount({
        where: { issueId },
        order: { startedAt: 'DESC' },
        skip: offset,
        take: limit,
      });
    return { items, total };
  }
  async findWorklog(id: string): Promise<IssueWorklogRecord | null> {
    return this.dataSource
      .getRepository(IssueWorklogOrmEntity)
      .findOneBy({ id });
  }
  async saveWorklog(
    value: Partial<IssueWorklogRecord> &
      Pick<
        IssueWorklogRecord,
        'issueId' | 'userId' | 'timeSpentSeconds' | 'startedAt'
      >,
  ): Promise<IssueWorklogRecord> {
    return this.dataSource
      .getRepository(IssueWorklogOrmEntity)
      .save(Object.assign(new IssueWorklogOrmEntity(), value));
  }
  async deleteWorklog(id: string): Promise<void> {
    await this.dataSource.getRepository(IssueWorklogOrmEntity).delete({ id });
  }
  private isUnique(error: unknown): boolean {
    return (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      error.code === '23505'
    );
  }
  private isForeignKey(error: unknown): boolean {
    return (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      error.code === '23503'
    );
  }
  private buildFilterCondition(
    condition: BoardFilterCondition,
    key: string,
  ): { sql: string; value?: string | string[] } {
    const columns: Record<string, string> = {
      issueTypeId: 'issue.issue_type_id',
      statusId: 'issue.status_id',
      priorityId: 'issue.priority_id',
      assigneeId: 'issue.assignee_id',
      reporterId: 'issue.reporter_id',
    };
    if (condition.field === 'label' || condition.field === 'sprintId') {
      const labels = condition.field === 'label';
      const table = labels
        ? 'issue_label_assignments ila JOIN issue_labels il ON il.id=ila.label_id'
        : 'sprint_issues si';
      const row = labels ? 'ila.issue_id' : 'si.issue_id';
      const value = labels ? 'lower(il.normalized_name)' : 'si.sprint_id';
      if (condition.operator === 'IS_EMPTY')
        return {
          sql: `NOT EXISTS(SELECT 1 FROM ${table} WHERE ${row}=issue.id)`,
        };
      if (condition.operator === 'NOT_EMPTY')
        return { sql: `EXISTS(SELECT 1 FROM ${table} WHERE ${row}=issue.id)` };
      if (condition.operator === 'IN' || condition.operator === 'NOT_IN')
        return {
          sql: `${condition.operator === 'NOT_IN' ? 'NOT ' : ''}EXISTS(SELECT 1 FROM ${table} WHERE ${row}=issue.id AND ${value}=ANY(:${key}))`,
          value: Array.isArray(condition.value)
            ? condition.value.map((v) => (labels ? v.toLowerCase() : v))
            : [],
        };
      if (condition.operator === 'CONTAINS' && labels)
        return {
          sql: `EXISTS(SELECT 1 FROM ${table} WHERE ${row}=issue.id AND ${value} LIKE :${key})`,
          value: `%${String(condition.value).toLowerCase()}%`,
        };
      return {
        sql: `EXISTS(SELECT 1 FROM ${table} WHERE ${row}=issue.id AND ${value} ${condition.operator === 'NE' ? '<>' : '='} :${key})`,
        value: labels
          ? String(condition.value).toLowerCase()
          : String(condition.value),
      };
    }
    const column = columns[condition.field];
    if (condition.operator === 'IS_EMPTY') return { sql: `${column} IS NULL` };
    if (condition.operator === 'NOT_EMPTY')
      return { sql: `${column} IS NOT NULL` };
    if (condition.operator === 'IN' || condition.operator === 'NOT_IN')
      return {
        sql: `${column} ${condition.operator === 'NOT_IN' ? 'NOT IN' : 'IN'} (:...${key})`,
        value: Array.isArray(condition.value) ? condition.value : [],
      };
    if (condition.operator === 'CONTAINS')
      return {
        sql: `${column}::text ILIKE :${key}`,
        value: `%${String(condition.value)}%`,
      };
    return {
      sql: `${column} ${condition.operator === 'NE' ? '<>' : '='} :${key}`,
      value: String(condition.value),
    };
  }
}
