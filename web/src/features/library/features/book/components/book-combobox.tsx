import {
  AsyncComboboxSingle,
  type AsyncComboboxSingleProps,
} from '@/components/shared/async-combobox';
import { BookApi } from '../api/book.api';
import type { Book } from '../types/book.type';
import type { ApiParams } from '@/lib/axios/api.type';

type BookComboboxItem = Pick<
  Book,
  'id' | 'title' | 'stockAvailable' | 'price' | 'finePrice'
>;

const load = async (s: string, params?: ApiParams) => {
  const res = await BookApi.findMany({
    ...params,
    ...(s && { search: `title:${s}` }),
    order: 'createdAt:desc',
    limit: 10,
  });
  return res.data.data.items;
};

function BookCombobox({
  ...props
}: Omit<
  AsyncComboboxSingleProps<BookComboboxItem>,
  'queryKey' | 'loadItems' | 'getItemKey' | 'getItemLabel'
>) {
  return (
    <AsyncComboboxSingle<BookComboboxItem>
      queryKey={['library', 'book', 'options']}
      loadItems={load}
      getItemKey={(book) => book.id}
      getItemLabel={(book) => book.title}
      {...props}
    />
  );
}

export { BookCombobox };
export type { BookComboboxItem };