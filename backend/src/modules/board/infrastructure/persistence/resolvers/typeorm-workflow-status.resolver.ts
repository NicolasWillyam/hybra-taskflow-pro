import { randomUUID } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import {
  WorkflowStatusKey,
  WorkflowStatusResolver,
} from '../../../application/ports/workflow-status-resolver.port';

interface IssueStatusRow {
  id: string;
  project_id: string;
  name: string;
  category: string;
  color: string | null;
  position: number;
  is_initial: boolean;
  is_final: boolean;
}

@Injectable()
export class TypeOrmWorkflowStatusResolver implements WorkflowStatusResolver {
  constructor(private readonly dataSource: DataSource) {}

  async resolveProjectStatusIds(input: {
    projectId: string;
    boardType?: 'KANBAN' | 'SCRUM';
  }): Promise<Record<WorkflowStatusKey, string>> {
    let rows: IssueStatusRow[] = await this.dataSource.query(
      `
      SELECT id, project_id, name, category, color, position, is_initial, is_final
      FROM public.issue_statuses
      WHERE project_id = $1
      ORDER BY position ASC
      `,
      [input.projectId],
    );

    // Nếu project mới tạo chưa có status nào thì seed bộ mặc định theo boardType
    if (rows.length === 0) {
      rows = await this.seedDefaultStatuses(
        input.projectId,
        input.boardType ?? 'KANBAN',
      );
    }

    const byName = new Map<string, string>();
    const byCategory = new Map<string, string[]>();

    for (const row of rows) {
      const normalizedName = this.normalize(row.name);
      const normalizedCat = this.normalize(row.category);

      if (normalizedName && !byName.has(normalizedName)) {
        byName.set(normalizedName, row.id);
      }

      const list = byCategory.get(normalizedCat) ?? [];
      list.push(row.id);
      byCategory.set(normalizedCat, list);
    }

    const initialRow = rows.find((r) => r.is_initial);
    const finalRow = [...rows].reverse().find((r) => r.is_final);

    const todo =
      byName.get('TO_DO') ??
      byName.get('TODO') ??
      initialRow?.id ??
      byCategory.get('TODO')?.[0] ??
      byCategory.get('TO_DO')?.[0];

    const done =
      byName.get('DONE') ?? finalRow?.id ?? byCategory.get('DONE')?.[0];

    const inProgress =
      byName.get('IN_PROGRESS') ??
      byCategory.get('IN_PROGRESS')?.[0] ??
      byCategory.get('INDETERMINATE')?.[0];

    const codeReview =
      byName.get('CODE_REVIEW') ??
      byName.get('IN_REVIEW') ??
      byName.get('REVIEW') ??
      inProgress;

    if (!todo || !inProgress || !done || !codeReview) {
      throw new Error(
        `Missing required issue_statuses for project ${input.projectId}`,
      );
    }

    return {
      TODO: todo,
      IN_PROGRESS: inProgress,
      CODE_REVIEW: codeReview,
      DONE: done,
    };
  }

  private async seedDefaultStatuses(
    projectId: string,
    boardType: 'KANBAN' | 'SCRUM',
  ): Promise<IssueStatusRow[]> {
    const definitions =
      boardType === 'SCRUM'
        ? [
            {
              name: 'To Do',
              category: 'TO_DO',
              color: '#64748B',
              position: 0,
              isInitial: true,
              isFinal: false,
            },
            {
              name: 'In Progress',
              category: 'IN_PROGRESS',
              color: '#2563EB',
              position: 1,
              isInitial: false,
              isFinal: false,
            },
            {
              name: 'Code Review',
              category: 'IN_PROGRESS',
              color: '#7C3AED',
              position: 2,
              isInitial: false,
              isFinal: false,
            },
            {
              name: 'Done',
              category: 'DONE',
              color: '#16A34A',
              position: 3,
              isInitial: false,
              isFinal: true,
            },
          ]
        : [
            {
              name: 'To Do',
              category: 'TO_DO',
              color: '#64748B',
              position: 0,
              isInitial: true,
              isFinal: false,
            },
            {
              name: 'In Progress',
              category: 'IN_PROGRESS',
              color: '#2563EB',
              position: 1,
              isInitial: false,
              isFinal: false,
            },
            {
              name: 'Done',
              category: 'DONE',
              color: '#16A34A',
              position: 2,
              isInitial: false,
              isFinal: true,
            },
          ];

    const inserted: IssueStatusRow[] = [];

    for (const def of definitions) {
      const id = randomUUID();
      await this.dataSource.query(
        `
      INSERT INTO public.issue_statuses
        (id, project_id, name, category, color, position, is_initial, is_final)
      VALUES
        ($1, $2, $3, $4, $5, $6, $7, $8)
      `,
        [
          id,
          projectId,
          def.name,
          def.category,
          def.color,
          def.position,
          def.isInitial,
          def.isFinal,
        ],
      );

      inserted.push({
        id,
        project_id: projectId,
        name: def.name,
        category: def.category,
        color: def.color,
        position: def.position,
        is_initial: def.isInitial,
        is_final: def.isFinal,
      });
    }

    return inserted;
  }

  private normalize(value?: string | null): string {
    return (value ?? '')
      .trim()
      .toUpperCase()
      .replace(/[\s-]+/g, '_');
  }
}
