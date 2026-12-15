function twoDigits(value: number): string {
  return String(value).padStart(2, '0');
}

export function todayCalendarDate(now: Date = new Date()): string {
  return `${now.getFullYear()}-${twoDigits(now.getMonth() + 1)}-${twoDigits(now.getDate())}`;
}
