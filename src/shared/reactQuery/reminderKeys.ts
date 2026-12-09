export const reminderKeys = {
  all: (userId: string) => ['reminders', userId] as const,
  lists: (userId: string) => [...reminderKeys.all(userId), 'list'] as const,
  list: <TFilters extends object>(userId: string, filters: TFilters) =>
    [...reminderKeys.lists(userId), filters] as const,
  detail: (userId: string, id: string) =>
    [...reminderKeys.all(userId), 'detail', id] as const
};

export const reminderMutationKeys = {
  all: ['reminders', 'mutation'] as const
};
