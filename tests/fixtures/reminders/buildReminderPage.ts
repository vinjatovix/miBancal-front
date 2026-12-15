import type {
  Reminder,
  ReminderListPage
} from '../../../src/types/Reminder/Reminder';

export interface ReminderPageOptions {
  readonly page?: number;
  readonly totalPages?: number;
  readonly totalItems?: number;
}

export function buildReminderPage(
  data: readonly Reminder[],
  options: ReminderPageOptions = {}
): ReminderListPage {
  return {
    data: [...data],
    pagination: {
      page: options.page ?? 1,
      limit: 50,
      totalPages: options.totalPages ?? 1,
      totalItems: options.totalItems ?? data.length
    }
  };
}
