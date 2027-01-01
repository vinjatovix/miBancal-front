function twoDigits(value: number): string {
  return String(value).padStart(2, '0');
}

export function todayCalendarDate(now: Date = new Date()): string {
  return `${now.getFullYear()}-${twoDigits(now.getMonth() + 1)}-${twoDigits(now.getDate())}`;
}

export function shiftCalendarDate(date: string, days: number): string {
  const [year, month, day] = date.split('-').map(Number);
  const target = new Date(year, month - 1, day + days);
  return `${target.getFullYear()}-${twoDigits(target.getMonth() + 1)}-${twoDigits(target.getDate())}`;
}
