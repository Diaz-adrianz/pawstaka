import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import type { ReportSummary } from '../types/report.type';

function ReportTopBooks({
  data,
  isLoading,
}: {
  data?: ReportSummary['topBooks'];
  isLoading?: boolean;
}) {
  const maxLoans = data?.length ? Math.max(...data.map((b) => b.total), 1) : 1;

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="w-12">No</TableHead>
          <TableHead>Judul Buku</TableHead>
          <TableHead className="w-24">Popularitas</TableHead>
          <TableHead className="w-20 text-right">Dipinjam</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {isLoading ? (
          <TableRow>
            <TableCell colSpan={4} className="text-muted-foreground">
              Loading report data...
            </TableCell>
          </TableRow>
        ) : data?.length ? (
          data.map((book, index) => {
            const percentage = Math.round((book.total / maxLoans) * 100);
            return (
              <TableRow key={book.bookId}>
                <TableCell className="font-medium">#{index + 1}</TableCell>
                <TableCell className="max-w-[160px] truncate font-medium">
                  {book.title}
                </TableCell>
                <TableCell>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-primary transition-all"
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                </TableCell>
                <TableCell className="text-right font-semibold">
                  {book.total}
                </TableCell>
              </TableRow>
            );
          })
        ) : (
          <TableRow>
            <TableCell colSpan={4} className="text-muted-foreground">
              No loans recorded in this date range.
            </TableCell>
          </TableRow>
        )}
      </TableBody>
    </Table>
  );
}

export { ReportTopBooks };
