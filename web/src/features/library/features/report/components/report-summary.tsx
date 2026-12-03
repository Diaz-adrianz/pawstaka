import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  RiBook2Line,
  RiBookOpenLine,
  RiCheckboxCircleLine,
  RiErrorWarningLine,
  RiExchangeLine,
  RiStackLine,
  RiTeamLine,
  RiUserFollowLine,
} from '@remixicon/react';
import type { ReportSummary } from '../types/report.type';

function ReportSummaryCards({
  data,
  isLoading,
}: {
  data?: ReportSummary;
  isLoading?: boolean;
}) {
  const items = [
    {
      label: 'Total titles',
      value: data?.books.totalTitles,
      description: 'Unique book titles in catalog',
      icon: RiBook2Line,
    },
    {
      label: 'Total stock',
      value: data?.books.totalStock,
      description: 'Total physical copies owned',
      icon: RiStackLine,
    },
    {
      label: 'Available stock',
      value: data?.books.availableStock,
      description: 'Copies ready to borrow',
      icon: RiBookOpenLine,
    },
    {
      label: 'Total members',
      value: data?.members.total,
      description: `${data?.members.active ?? 0} active members`,
      icon: RiTeamLine,
    },
    {
      label: 'Total loans',
      value: data?.loans.total,
      description: 'Loans recorded in selected period',
      icon: RiExchangeLine,
    },
    {
      label: 'Active loans',
      value: data?.loans.active,
      description: 'Currently borrowed books',
      icon: RiUserFollowLine,
    },
    {
      label: 'Returned loans',
      value: data?.loans.returned,
      description: 'Completed and returned loans',
      icon: RiCheckboxCircleLine,
    },
    {
      label: 'Overdue loans',
      value: data?.loans.overdue,
      description: 'Past due date and unreturned',
      icon: RiErrorWarningLine,
      highlightDanger: (data?.loans.overdue ?? 0) > 0,
    },
  ];

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <Card key={item.label}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                {item.label}
              </CardTitle>
              <Icon
                className={`size-4 ${
                  item.highlightDanger
                    ? 'text-destructive'
                    : 'text-muted-foreground'
                }`}
              />
            </CardHeader>
            <CardContent>
              <p
                className={`text-2xl font-semibold ${
                  item.highlightDanger ? 'text-destructive' : ''
                }`}
              >
                {isLoading ? '...' : (item.value ?? 0)}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                {item.description}
              </p>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}

export { ReportSummaryCards };