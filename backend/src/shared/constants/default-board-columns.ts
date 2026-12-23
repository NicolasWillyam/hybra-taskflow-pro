export type BoardKind = 'KANBAN' | 'SCRUM';

export interface DefaultColumnTemplate {
  name: string;
  position: number;
  statusKey: 'TODO' | 'IN_PROGRESS' | 'CODE_REVIEW' | 'DONE';
}

export const DEFAULT_BOARD_COLUMNS: Record<BoardKind, DefaultColumnTemplate[]> =
  {
    KANBAN: [
      { name: 'To Do', position: 0, statusKey: 'TODO' },
      { name: 'In Progress', position: 1, statusKey: 'IN_PROGRESS' },
      { name: 'Done', position: 2, statusKey: 'DONE' },
    ],
    SCRUM: [
      { name: 'To Do', position: 0, statusKey: 'TODO' },
      { name: 'In Progress', position: 1, statusKey: 'IN_PROGRESS' },
      { name: 'Code Review', position: 2, statusKey: 'CODE_REVIEW' },
      { name: 'Done', position: 3, statusKey: 'DONE' },
    ],
  };
