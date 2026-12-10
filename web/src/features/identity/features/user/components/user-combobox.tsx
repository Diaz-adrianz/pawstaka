import {
  AsyncCombobox,
  AsyncComboboxSingle,
  type AsyncComboboxProps,
  type AsyncComboboxSingleProps,
} from '@/components/shared/async-combobox';
import type { User } from '../types/user.type';
import { UserApi } from '../api/user.api';
import { Item, ItemContent, ItemMedia, ItemTitle } from '@/components/ui/item';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { getInitials } from '@/utils/string';
import type { ApiParams } from '@/lib/axios/api.type';

type UserComboboxItem = Pick<User, 'id' | 'username' | 'avatarUrl'>;

const load = async (s: string, params?: ApiParams) => {
  const res = await UserApi.findMany({
    ...params,
    ...(s && { search: `username:${s};email:${s}` }),
    order: 'createdAt:desc',
    limit: 10,
  });
  return res.data.data.items;
};

const item = (item: UserComboboxItem) => {
  return (
    <Item size="xs" className="p-0">
      <ItemMedia>
        <Avatar size="sm">
          <AvatarImage src={item.avatarUrl ?? ''} alt="" />
          <AvatarFallback>{getInitials(item.username)}</AvatarFallback>
        </Avatar>
      </ItemMedia>
      <ItemContent>
        <ItemTitle>{item.username}</ItemTitle>
      </ItemContent>
    </Item>
  );
};

function UserCombobox({
  ...props
}: Omit<
  AsyncComboboxProps<UserComboboxItem>,
  'queryKey' | 'loadItems' | 'getItemKey' | 'getItemLabel'
>) {
  return (
    <AsyncCombobox<UserComboboxItem>
      queryKey={['users', 'options']}
      loadItems={load}
      getItemKey={(item) => item.id}
      getItemLabel={(item) => item.username}
      renderItem={item}
      {...props}
    />
  );
}

function UserComboboxSingle({
  ...props
}: Omit<
  AsyncComboboxSingleProps<UserComboboxItem>,
  'queryKey' | 'loadItems' | 'getItemKey' | 'getItemLabel'
>) {
  return (
    <AsyncComboboxSingle<UserComboboxItem>
      queryKey={['users', 'options']}
      loadItems={load}
      getItemKey={(item) => item.id}
      getItemLabel={(item) => item.username}
      renderItem={item}
      {...props}
    />
  );
}

export { UserCombobox, UserComboboxSingle };
export type { UserComboboxItem };
