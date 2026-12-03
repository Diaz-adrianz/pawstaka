import * as y from 'yup';
import { getToday } from '../utils/loan.util';

const loanSchema = y.object({
  memberId: y.string().required('Member is required'),
  bookId: y.string().required('Book is required'),
  dueAt: y
    .string()
    .required('Due date is required')
    .test(
      'after-today',
      'Due date must be after today',
      (value) => !value || value > getToday()
    ),
});

type LoanValues = y.InferType<typeof loanSchema>;

export { loanSchema };
export type { LoanValues };
