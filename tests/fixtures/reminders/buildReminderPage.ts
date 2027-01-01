import { LOCATION_PERMISSIONS } from '../../../src/types/Location/Location';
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
    data: data.map((reminder) =>
      reminder.permission !== undefined
        ? reminder
        : { permission: LOCATION_PERMISSIONS.owner, ...reminder }
    ),
    pagination: {
      page: options.page ?? 1,
      limit: 50,
      totalPages: options.totalPages ?? 1,
      totalItems: options.totalItems ?? data.length
    }
  };
}
