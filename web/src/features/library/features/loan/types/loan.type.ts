export type Loan = {
  id: string;
  memberId: string;
  bookId: string;
  member?: {
    id: string;
    code: string;
    name: string;
  };
  book?: {
    id: string;
    title: string;
  };
  borrowedAt: string;
  dueAt: string;
  returnedAt: string | null;
    fineAmount: number;
  status: 'active' | 'returned';
  cost: number | null;
  fineCharges: number | null;
  createdAt: string;
};