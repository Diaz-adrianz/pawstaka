import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import {
  Item,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemSeparator,
  ItemTitle,
} from '@/components/ui/item';
import { Skeleton } from '@/components/ui/skeleton';
import { formatDate } from '@/utils/date';
import type { ComponentProps } from 'react';
import type { Member } from '../types/member.type';

function MemberCard({
  className,
  member,
  ...props
}: ComponentProps<typeof Card> & {
  member: Pick<
    Member,
    | 'code'
    | 'name'
    | 'email'
    | 'phone'
    | 'address'
    | 'active'
    | 'createdAt'
    | 'updatedAt'
  >;
}) {
  return (
    <Card className={className} {...props}>
      <CardContent>
        <ItemGroup>
          <Item size={'xs'}>
            <ItemContent>
              <ItemTitle>Member code</ItemTitle>
            </ItemContent>
            <ItemContent>
              <ItemDescription className="font-mono font-medium">
                {member.code}
              </ItemDescription>
            </ItemContent>
          </Item>
          <ItemSeparator className="m-0" />
          <Item size={'xs'}>
            <ItemContent>
              <ItemTitle>Full name</ItemTitle>
            </ItemContent>
            <ItemContent>
              <ItemDescription>{member.name}</ItemDescription>
            </ItemContent>
          </Item>
          <ItemSeparator className="m-0" />
          <Item size={'xs'}>
            <ItemContent>
              <ItemTitle>Status</ItemTitle>
            </ItemContent>
            <ItemContent>
              <Badge variant={member.active ? 'default' : 'secondary'}>
                {member.active ? 'Active' : 'Inactive'}
              </Badge>
            </ItemContent>
          </Item>
          <ItemSeparator className="m-0" />
          <Item size={'xs'}>
            <ItemContent>
              <ItemTitle>Email</ItemTitle>
            </ItemContent>
            <ItemContent>
              <ItemDescription>{member.email || '-'}</ItemDescription>
            </ItemContent>
          </Item>
          <ItemSeparator className="m-0" />
          <Item size={'xs'}>
            <ItemContent>
              <ItemTitle>Phone</ItemTitle>
            </ItemContent>
            <ItemContent>
              <ItemDescription>{member.phone || '-'}</ItemDescription>
            </ItemContent>
          </Item>
          <ItemSeparator className="m-0" />
          <Item size={'xs'}>
            <ItemContent>
              <ItemTitle>Address</ItemTitle>
            </ItemContent>
            <ItemContent>
              <ItemDescription>{member.address || '-'}</ItemDescription>
            </ItemContent>
          </Item>
          <ItemSeparator className="m-0" />
          <Item size={'xs'}>
            <ItemContent>
              <ItemTitle>Registered</ItemTitle>
            </ItemContent>
            <ItemContent>
              <ItemDescription>
                {formatDate(member.createdAt, 'PP')}
              </ItemDescription>
            </ItemContent>
          </Item>
          <ItemSeparator className="m-0" />
          <Item size={'xs'}>
            <ItemContent>
              <ItemTitle>Updated</ItemTitle>
            </ItemContent>
            <ItemContent>
              <ItemDescription>
                {formatDate(member.updatedAt, 'PPp')}
              </ItemDescription>
            </ItemContent>
          </Item>
        </ItemGroup>
      </CardContent>
    </Card>
  );
}

function MemberCardSkeleton({
  className,
  ...props
}: ComponentProps<typeof Card>) {
  return (
    <Card className={className} {...props}>
      <CardContent>
        <ItemGroup>
          <Item size={'xs'}>
            <ItemContent>
              <ItemTitle>Member code</ItemTitle>
            </ItemContent>
            <ItemContent>
              <Skeleton className="h-5 w-24" />
            </ItemContent>
          </Item>
          <ItemSeparator className="m-0" />
          <Item size={'xs'}>
            <ItemContent>
              <ItemTitle>Full name</ItemTitle>
            </ItemContent>
            <ItemContent>
              <Skeleton className="h-5 w-36" />
            </ItemContent>
          </Item>
          <ItemSeparator className="m-0" />
          <Item size={'xs'}>
            <ItemContent>
              <ItemTitle>Status</ItemTitle>
            </ItemContent>
            <ItemContent>
              <Skeleton className="h-5 w-16" />
            </ItemContent>
          </Item>
          <ItemSeparator className="m-0" />
          <Item size={'xs'}>
            <ItemContent>
              <ItemTitle>Email</ItemTitle>
            </ItemContent>
            <ItemContent>
              <Skeleton className="h-5 w-40" />
            </ItemContent>
          </Item>
          <ItemSeparator className="m-0" />
          <Item size={'xs'}>
            <ItemContent>
              <ItemTitle>Phone</ItemTitle>
            </ItemContent>
            <ItemContent>
              <Skeleton className="h-5 w-28" />
            </ItemContent>
          </Item>
          <ItemSeparator className="m-0" />
          <Item size={'xs'}>
            <ItemContent>
              <ItemTitle>Address</ItemTitle>
            </ItemContent>
            <ItemContent>
              <Skeleton className="h-5 w-48" />
            </ItemContent>
          </Item>
          <ItemSeparator className="m-0" />
          <Item size={'xs'}>
            <ItemContent>
              <ItemTitle>Registered</ItemTitle>
            </ItemContent>
            <ItemContent>
              <Skeleton className="h-5 w-24" />
            </ItemContent>
          </Item>
          <ItemSeparator className="m-0" />
          <Item size={'xs'}>
            <ItemContent>
              <ItemTitle>Updated</ItemTitle>
            </ItemContent>
            <ItemContent>
              <Skeleton className="h-5 w-32" />
            </ItemContent>
          </Item>
        </ItemGroup>
      </CardContent>
    </Card>
  );
}

export { MemberCard, MemberCardSkeleton };