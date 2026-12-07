export type Category = {
  id: string;
  name: string;
  description: string | null;
  createdAt: string;
  updatedAt: string;
};

export type PopularCategory = Pick<Category, 'id' | 'name'> & {
  loanCount: number;
  bookCount: number;
};