import { formatDate } from '@/utils/date';
import type { Loan } from '../types/loan.type';

// Today as yyyy-MM-dd. The API stores a due date as UTC midnight of the
// chosen day and filters accept date-only values (no ":" allowed in values).
const getToday = () => formatDate(new Date(), 'yyyy-MM-dd');

// A loan becomes overdue the day after its due date.
const isLoanOverdue = (loan: Pick<Loan, 'status' | 'dueAt'>) =>
  loan.status === 'active' && loan.dueAt.slice(0, 10) < getToday();

export { getToday, isLoanOverdue };
