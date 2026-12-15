export function reminderCardId(reminderId: string): string {
  return `reminder-${reminderId}`;
}

export function focusReminderCard(reminderId: string): boolean {
  const card = document.getElementById(reminderCardId(reminderId));
  if (!card) return false;
  card.focus();
  return true;
}
