import { Badge } from '@/components/ui/badge';
import type { Loan } from '../types/loan.type';
import { isLoanOverdue } from '../utils/loan.util';

function LoanStatusBadge({ loan }: { loan: Pick<Loan, 'status' | 'dueAt'> }) {
  if (loan.status === 'returned')
    return <Badge variant="secondary">Returned</Badge>;
  if (isLoanOverdue(loan)) return <Badge variant="destructive">Overdue</Badge>;
  return <Badge variant="default">Active</Badge>;
}

export { LoanStatusBadge };
