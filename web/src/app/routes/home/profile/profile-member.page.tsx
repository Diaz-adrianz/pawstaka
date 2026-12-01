import { IlusOnlineProfile } from '@/assets/images';
import { Page, PageHeader, PageSection } from '@/components/shared/page';
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty';
import {
  MemberCard,
  MemberCardSkeleton,
  useMembers,
} from '@/features/library';
import authStore from '@/stores/auth.store';

const ProfileMemberPage = () => {
  const authUser = authStore((s) => s.user);

  const { data, isLoading } = useMembers(
    {
      eq: `userId:${authUser?.id ?? ''}`,
      limit: 5,
      page: 1,
    },
    {
      enabled: !!authUser?.id,
    }
  );

  const member = data?.items?.[0];

  return (
    <Page className="not-md:pt-8">
      <PageHeader
        title="My Member"
        description="View your library membership status and details"
      />
      <PageSection>
        {isLoading ? (
          <MemberCardSkeleton />
        ) : member ? (
          <MemberCard member={member} />
        ) : (
          <Empty>
            <EmptyHeader>
              <EmptyMedia>
                <img src={IlusOnlineProfile} alt="" className="w-40" />
              </EmptyMedia>
              <EmptyTitle>No membership linked yet</EmptyTitle>
              <EmptyDescription>
                Your account is not linked to a library member record yet.
                Please contact a library officer to register or link your
                membership.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        )}
      </PageSection>
    </Page>
  );
};

export default ProfileMemberPage;