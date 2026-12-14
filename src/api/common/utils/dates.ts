import { format, parse, startOfDay } from 'date-fns';

const ISO_DATE = 'yyyy-MM-dd';

export function toIsoDateString(date: Date): string {
  return format(startOfDay(date), ISO_DATE);
}

export function parseIsoDateString(date: string): Date {
  return startOfDay(parse(date, ISO_DATE, new Date()));
}