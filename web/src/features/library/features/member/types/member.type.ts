export type Member = {
  id: string;
  code: string;
  name: string;
  email: string | null;
  phone: string | null;
  address: string | null;
  userId: string | null;
  active: boolean;
  createdAt: string;
  updatedAt: string;
};

// api
export type CreateData = {
  code: string;
  name: string;
  email?: string | null;
  phone?: string | null;
  address?: string | null;
  userId?: string | null;
  active?: boolean;
};

export type UpdateData = {
  code?: string;
  name?: string;
  email?: string | null;
  phone?: string | null;
  address?: string | null;
  userId?: string | null;
  active?: boolean;
};
