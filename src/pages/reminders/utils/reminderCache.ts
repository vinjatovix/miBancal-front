import type { InfiniteData } from '@tanstack/react-query';

import type {
  Reminder,
  ReminderListPage
} from '../../../types/Reminder/Reminder';

type ReminderPages = InfiniteData<ReminderListPage> | undefined;

function mapPages(
  data: ReminderPages,
  change: (page: ReminderListPage) => ReminderListPage
): ReminderPages {
  if (!data) return data;
  let changed = false;
  const pages = data.pages.map((page) => {
    const next = change(page);
    if (next !== page) changed = true;
    return next;
  });
  return changed ? { ...data, pages } : data;
}

export function replaceReminderInPages(
  data: ReminderPages,
  reminder: Reminder
): ReminderPages {
  return mapPages(data, (page) =>
    page.data.some((item) => item.id === reminder.id)
      ? {
          ...page,
          data: page.data.map((item) => {
            if (item.id !== reminder.id) return item;
            const permission = reminder.permission ?? item.permission;
            const locationId = reminder.locationId ?? item.locationId;
            return {
              ...reminder,
              ...(permission !== undefined ? { permission } : {}),
              ...(locationId !== undefined ? { locationId } : {})
            };
          })
        }
      : page
  );
}

export function removeReminderFromPages(
  data: ReminderPages,
  reminderId: string
): ReminderPages {
  return mapPages(data, (page) =>
    page.data.some((item) => item.id === reminderId)
      ? { ...page, data: page.data.filter((item) => item.id !== reminderId) }
      : page
  );
}
