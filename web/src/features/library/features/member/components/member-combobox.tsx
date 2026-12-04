import {
  AsyncComboboxSingle,
  type AsyncComboboxSingleProps,
} from '@/components/shared/async-combobox';
import { MemberApi } from '../api/member.api';
import type { Member } from '../types/member.type';
import type { ApiParams } from '@/lib/axios/api.type';

type MemberComboboxItem = Pick<Member, 'id' | 'code' | 'name'>;

const load = async (s: string, params?: ApiParams) => {
  const res = await MemberApi.findMany({
    ...params,
    ...(s && { search: `name:${s};code:${s}` }),
    order: 'name:asc',
    limit: 10,
  });
  return res.data.data.items;
};

function MemberCombobox({
  ...props
}: Omit<
  AsyncComboboxSingleProps<MemberComboboxItem>,
  'queryKey' | 'loadItems' | 'getItemKey' | 'getItemLabel'
>) {
  return (
    <AsyncComboboxSingle<MemberComboboxItem>
      queryKey={['library', 'member', 'options']}
      loadItems={load}
      getItemKey={(member) => member.id}
      getItemLabel={(member) => member.name}
      {...props}
    />
  );
}

export { MemberCombobox };
export type { MemberComboboxItem };
