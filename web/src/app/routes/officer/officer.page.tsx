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
  ReportCategoriesBadges,
  ReportLoanTrendsChart,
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

          <div className="mt-6 grid gap-6 lg:grid-cols-12">
            <div className="flex flex-col gap-6 lg:col-span-7">
              <Card>
                <CardHeader>
                  <CardTitle>Tren Peminjaman & Pengembalian</CardTitle>
                </CardHeader>
                <CardContent>
                  <ReportLoanTrendsChart
                    data={data?.loanTrends}
                    isLoading={isLoading}
                  />
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Daftar Kategori</CardTitle>
                </CardHeader>
                <CardContent>
                  <ReportCategoriesBadges
                    data={data?.categories}
                    isLoading={isLoading}
                  />
                </CardContent>
              </Card>
            </div>

            <Card className="lg:col-span-5">
              <CardHeader>
                <CardTitle>Daftar Buku Terpopuler</CardTitle>
              </CardHeader>
              <CardContent>
                <ReportTopBooks data={data?.topBooks} isLoading={isLoading} />
              </CardContent>
            </Card>
          </div>
        </PageSection>
      </Can>
    </Page>
  );
};

export default OfficerPage;
