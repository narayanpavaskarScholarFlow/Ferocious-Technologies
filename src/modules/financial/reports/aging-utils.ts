
import { differenceInDays, parseISO, isValid, startOfDay } from 'date-fns';

export type AgingBucket = 'Not Due' | '1-30 Days' | '31-60 Days' | '61-90 Days' | 'Above 90 Days';

/**
 * Categorizes an invoice into standard industrial aging buckets.
 * @param dueDateStr ISO Date string of the document deadline.
 * @param balance The outstanding amount.
 */
export function calculateAgingBucket(dueDateStr?: string, balance: number = 0): AgingBucket {
  if (!dueDateStr || balance <= 0) return 'Not Due';
  
  const dueDate = parseISO(dueDateStr);
  const today = startOfDay(new Date());
  
  if (!isValid(dueDate)) return 'Not Due';
  if (isAfter(dueDate, today)) return 'Not Due';

  const overdueDays = differenceInDays(today, dueDate);

  if (overdueDays <= 0) return 'Not Due';
  if (overdueDays <= 30) return '1-30 Days';
  if (overdueDays <= 60) return '31-60 Days';
  if (overdueDays <= 90) return '61-90 Days';
  return 'Above 90 Days';
}

function isAfter(d1: Date, d2: Date): boolean {
  return d1.getTime() > d2.getTime();
}
