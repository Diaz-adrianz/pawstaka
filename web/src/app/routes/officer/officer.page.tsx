import { useState } from 'react';
import {
  Page,
  PageHeader,
  PageNav,
  PageSection,
} from '@/components/shared/page';
import {
  DatePickerRange,
  type DateRangeValue,
} from '@/components/shared/date-picker';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  ReportSummaryCards,
  ReportTopBooks,
  useReportSummary,
} from '@/features/library';
import { Can } from '@casl/react';

const OfficerPage = () => {
  const [date, setDate] = useState<DateRangeValue>({ from: null, to: null });

  const { data, isLoading } = useReportSummary({
    from: date.from ?? undefined,
    to: date.to ?? undefined,
  });

  return (
    <Page className="min-h-svh">
      <PageNav
        items={[
          { label: 'Dashboard', path: '/officer' },
          { label: 'Library' },
          { label: 'Reports' },
        ]}
      />
      <Can I={'read'} a={'library:report'}>
        <PageHeader
          title="Library Reports"
          action={
            <DatePickerRange
              placeholder="Date range"
              min={1}
              value={date}
              onValueChange={setDate}
            />
          }
        />
        <PageSection>
          <ReportSummaryCards data={data} isLoading={isLoading} />

          <Card className="mt-6">
            <CardHeader>
              <CardTitle>Top 5 Most Borrowed Books</CardTitle>
            </CardHeader>
            <CardContent>
              <ReportTopBooks data={data?.topBooks} isLoading={isLoading} />
            </CardContent>
          </Card>
        </PageSection>
      </Can>
    </Page>
  );
};

export default OfficerPage;
