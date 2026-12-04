
import { NumberingCell } from '@/components/shared/data-table';
import {
  Page,
  PageHeader,
  PageNav,
  PageSection,
} from '@/components/shared/page';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  LoanActions,
  LoanBorrowDialog,
  LoanList,
  LoanListTable,
  LoanStatusBadge,
  getToday,
  useLoanMutations,
} from '@/features/library';
import { useDialogState } from '@/hooks/use-dialog';
import { usePortalBase } from '@/hooks/use-portal-base';
import { useResourceQuery } from '@/lib/resource-query/hooks/use-resource-query';
import { formatPrice } from '@/utils/currency';
import { formatDate } from '@/utils/date';
import { Can } from '@casl/react';
import { RiAddLine } from '@remixicon/react';

const LoansPage = () => {
  const portalBase = usePortalBase();

  const borrowDialog = useDialogState();

  const query = useResourceQuery({
      page: 1,
      limit: 10,
      order: { borrowedAt: 'desc' },
    }),
    mutations = useLoanMutations();

  const status = query.state.eq?.status;
  const tab = query.state.lt?.dueAt
    ? 'overdue'
    : status
      ? String(status)
      : 'all';

  const selectTab = (next: string) =>
    query.batch([
      {
        type: 'set',
        key: 'eq',
        value:
          next === 'all'
            ? undefined
            : { status: next === 'overdue' ? 'active' : next },
      },
      {
        type: 'set',
        key: 'lt',
        value: next === 'overdue' ? { dueAt: getToday() } : undefined,
      },
    ]);

  return (
    <Page className="min-h-svh">
      <LoanBorrowDialog {...borrowDialog} />

      <PageNav
        items={[
          { label: 'Dashboard', path: portalBase },
          { label: 'Library' },
          { label: 'Loans' },
        ]}
      />
      <PageHeader
        title="Loans"
        action={
          <Can I={'create'} a={'library:loan'}>
            <Button onClick={() => borrowDialog.show()}>
              <RiAddLine /> Borrow book
            </Button>
          </Can>
        }
      />
      <PageSection>
        <Card>
          <CardContent>
            <LoanList query={query}>
              <div className="mb-8">
                <Tabs value={tab} onValueChange={selectTab}>
                  <TabsList>
                    <TabsTrigger value="all">All</TabsTrigger>
                    <TabsTrigger value="active">Active</TabsTrigger>
                    <TabsTrigger value="overdue">Overdue</TabsTrigger>
                    <TabsTrigger value="returned">Returned</TabsTrigger>
                  </TabsList>
                </Tabs>
              </div>
              <LoanListTable
                columnDef={[
                  {
                    id: 'no',
                    header: '#',
                    cell: NumberingCell,
                    enableSorting: false,
                  },
                  {
                    id: 'book',
                    header: 'Book',
                    cell: ({ row }) => row.original.book?.title,
                    enableSorting: false,
                  },
                  {
                    id: 'member',
                    header: 'Member',
                    cell: ({ row }) => row.original.member?.name,
                    enableSorting: false,
                  },
                  {
                    accessorKey: 'borrowedAt',
                    header: 'Borrowed',
                    cell: ({ row }) =>
                      formatDate(row.original.borrowedAt, 'PP'),
                    enableSorting: false,
                  },
                  {
                    accessorKey: 'dueAt',
                    header: 'Due',
                    cell: ({ row }) => formatDate(row.original.dueAt, 'PP'),
                    enableSorting: false,
                  },
                  {
                    accessorKey: 'returnedAt',
                    header: 'Returned',
                    cell: ({ row }) =>
                      row.original.returnedAt
                        ? formatDate(row.original.returnedAt, 'PP')
                        : '-',
                    enableSorting: false,
                  },
                  {
                    accessorKey: 'fineAmount',
                    header: 'Fine',
                    cell: ({ row }) =>
                      new Intl.NumberFormat('id-ID', {
                        style: 'currency',
                        currency: 'IDR',
                        maximumFractionDigits: 0,
                      }).format(row.original.fineAmount ?? 0),
                    enableSorting: false,
                  },
                  {
                    accessorKey: 'cost',
                    header: 'Cost',
                    cell: ({ row }) => formatPrice(row.original.cost),
                    enableSorting: false,
                  },
                  {
                    accessorKey: 'status',
                    header: 'Status',
                    cell: ({ row }) => <LoanStatusBadge loan={row.original} />,
                    enableSorting: false,
                  },
                  {
                    id: 'action',
                    header: '',
                    cell: ({ row: { original: loan } }) => (
                      <LoanActions
                        handlers={
                          loan.status === 'active'
                            ? { return: () => mutations.returnLoan(loan) }
                            : {}
                        }
                      />
                    ),
                    enableSorting: false,
                  },
                ]}
              />
            </LoanList>
          </CardContent>
        </Card>
      </PageSection>
    </Page>
  );
};

export default LoansPage;
