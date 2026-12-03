import { useState } from 'react';
import {
  Page,
  PageHeader,
  PageNav,
  PageSection,
} from '@/components/shared/page';
import { DatePickerSingle } from '@/components/shared/date-picker';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Field, FieldLabel } from '@/components/ui/field';
import {
  ReportSummaryCards,
  ReportTopBooks,
  useReportSummary,
} from '@/features/library';
import { Can } from '@casl/react';
import { RiRefreshLine } from '@remixicon/react';

const OfficerPage = () => {
  const [from, setFrom] = useState<string | null>(null);
  const [to, setTo] = useState<string | null>(null);

  const isInvalidRange =
    Boolean(from && to) &&
    new Date(from as string).getTime() > new Date(to as string).getTime();

  const { data, isLoading } = useReportSummary({
    from: !isInvalidRange ? (from ?? undefined) : undefined,
    to: !isInvalidRange ? (to ?? undefined) : undefined,
  });

  const handleResetFilter = () => {
    setFrom(null);
    setTo(null);
  };

  return (
    <Page className="min-h-svh">
      <PageNav
        items={[
          { label: 'Dashboard', path: '/officer' },
          { label: 'Library' },
          { label: 'Reports' },
        ]}
      />
      <PageHeader title="Library Reports" />
      <PageSection>
        <Can I={'read'} a={'library:report'}>
          <div className="mb-6 flex flex-wrap items-end gap-4">
            <Field className="w-48">
              <FieldLabel htmlFor="report-from">From</FieldLabel>
              <DatePickerSingle
                id="report-from"
                value={from}
                onValueChange={setFrom}
                placeholder="From date"
              />
            </Field>
            <Field className="w-48">
              <FieldLabel htmlFor="report-to">To</FieldLabel>
              <DatePickerSingle
                id="report-to"
                value={to}
                onValueChange={setTo}
                placeholder="To date"
              />
            </Field>
            {(from || to) && (
              <Button
                type="button"
                variant="outline"
                onClick={handleResetFilter}
              >
                <RiRefreshLine className="mr-2 size-4" />
                Reset
              </Button>
            )}
          </div>

          {isInvalidRange && (
            <p className="mb-4 text-sm text-destructive">
              &quot;From&quot; date must be before or equal to &quot;To&quot;
              date.
            </p>
          )}

          <ReportSummaryCards data={data} isLoading={isLoading} />

          <Card className="mt-6">
            <CardHeader>
              <CardTitle>Top 5 Most Borrowed Books</CardTitle>
            </CardHeader>
            <CardContent>
              <ReportTopBooks data={data?.topBooks} isLoading={isLoading} />
            </CardContent>
          </Card>
        </Can>
      </PageSection>
    </Page>
  );
};

export default OfficerPage;