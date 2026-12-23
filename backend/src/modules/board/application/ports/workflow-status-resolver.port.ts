// src/modules/board/application/ports/workflow-status-resolver.port.ts
import type { ProjectTemplateKey } from '../../../project/presentation/http/dtos/create-project.dto';

export const WORKFLOW_STATUS_RESOLVER = Symbol('WORKFLOW_STATUS_RESOLVER');

export type WorkflowStatusKey = 'TODO' | 'IN_PROGRESS' | 'CODE_REVIEW' | 'DONE';

export interface WorkflowStatusResolver {
  resolveProjectStatusIds(input: {
    projectId: string;
    templateKey: ProjectTemplateKey;
    boardType: 'KANBAN' | 'SCRUM';
  }): Promise<Record<WorkflowStatusKey, string>>;
}
