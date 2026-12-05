import { Badge } from '@/components/ui/badge';
import type { ReportSummary } from '../types/report.type';

function ReportCategoriesBadges({
  data,
  isLoading,
}: {
  data?: ReportSummary['categories'];
  isLoading?: boolean;
}) {
  if (isLoading) {
    return (
      <p className="text-sm text-muted-foreground">Loading categories...</p>
    );
  }

  if (!data?.length) {
    return (
      <p className="text-sm text-muted-foreground">No categories found.</p>
    );
  }

  return (
    <div className="flex flex-wrap gap-2">
      {data.map((category) => (
        <Badge
          key={category.categoryId}
          variant="secondary"
          className="gap-1.5 px-3 py-1 text-xs font-medium"
        >
          <span>{category.name}</span>
          <span className="rounded-full bg-background px-1.5 py-0.5 text-[11px] font-semibold text-foreground">
            {category.totalBooks}
          </span>
        </Badge>
      ))}
    </div>
  );
}

export { ReportCategoriesBadges };
