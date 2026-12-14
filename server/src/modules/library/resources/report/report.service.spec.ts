import 'reflect-metadata';
import { ReportRangeException } from '../../classes/exceptions/library.exception';
import { ReportService } from './report.service';

type Raw = Record<string, any>;

const queryBuilder = (rawOne: Raw = {}, rawMany: unknown[] = []) => ({
  select: jest.fn().mockReturnThis(),
  addSelect: jest.fn().mockReturnThis(),
  where: jest.fn().mockReturnThis(),
  andWhere: jest.fn().mockReturnThis(),
  innerJoin: jest.fn().mockReturnThis(),
  leftJoin: jest.fn().mockReturnThis(),
  groupBy: jest.fn().mockReturnThis(),
  addGroupBy: jest.fn().mockReturnThis(),
  orderBy: jest.fn().mockReturnThis(),
  addOrderBy: jest.fn().mockReturnThis(),
  setParameters: jest.fn().mockReturnThis(),
  limit: jest.fn().mockReturnThis(),
  getRawOne: jest.fn().mockResolvedValue(rawOne),
  getRawMany: jest.fn().mockResolvedValue(rawMany),
});

function setup(
  overrides: {
    books?: Raw;
    members?: Raw;
    loans?: Raw;
    topBooks?: unknown[];
    categories?: unknown[];
    borrowed?: unknown[];
    returned?: unknown[];
  } = {},
) {
  const booksQb = queryBuilder(overrides.books);
  const membersQb = queryBuilder(overrides.members);
  const loansQb = queryBuilder(overrides.loans);
  const topBooksQb = queryBuilder({}, overrides.topBooks);
  const categoriesQb = queryBuilder({}, overrides.categories);
  const borrowedQb = queryBuilder({}, overrides.borrowed);
  const returnedQb = queryBuilder({}, overrides.returned);

  const service = new ReportService(
    { createQueryBuilder: jest.fn().mockReturnValue(booksQb) } as any,
    { createQueryBuilder: jest.fn().mockReturnValue(membersQb) } as any,
    {
      createQueryBuilder: jest
        .fn()
        .mockReturnValueOnce(loansQb)
        .mockReturnValueOnce(topBooksQb)
        .mockReturnValueOnce(borrowedQb)
        .mockReturnValueOnce(returnedQb),
    } as any,
    { createQueryBuilder: jest.fn().mockReturnValue(categoriesQb) } as any,
  );

  return { service, topBooksQb };
}

describe('ReportService', () => {
  it('rejects a reversed date range', async () => {
    const { service } = setup();

    await expect(
      service.summary({ from: '2026-02-01', to: '2026-01-01' }),
    ).rejects.toBeInstanceOf(ReportRangeException);
  });

  it('allows an equal from and to date', async () => {
    const { service } = setup();

    const result = await service.summary({
      from: '2026-12-01',
      to: '2026-12-01',
    });

    expect(result.books.totalTitles).toBe(0);
  });

  it('coerces raw count strings to numbers', async () => {
    const { service } = setup({
      books: {
        totalTitles: '2',
        totalStock: '10',
        availableStock: '4',
      },
      members: { total: '3', active: '2' },
      loans: { total: '5', active: '2', returned: '3', overdue: '1' },
    });

    const result = await service.summary({});

    expect(result.books).toEqual({
      totalTitles: 2,
      totalStock: 10,
      availableStock: 4,
    });
    expect(result.members).toEqual({ total: 3, active: 2 });
    expect(result.loans).toEqual({
      total: 5,
      active: 2,
      returned: 3,
      overdue: 1,
    });
  });

  it('merges borrowed and returned dates, filling missing sides with zero', async () => {
    const { service } = setup({
      borrowed: [{ date: '2026-12-01', total: '2' }],
      returned: [
        { date: '2026-12-01', total: '1' },
        { date: '2026-12-02', total: '3' },
      ],
    });

    const result = await service.summary({});

    expect(result.loanTrends).toEqual([
      { date: '2026-12-01', borrowed: 2, returned: 1 },
      { date: '2026-12-02', borrowed: 0, returned: 3 },
    ]);
  });

  it('sorts loan trends by date ascending', async () => {
    const { service } = setup({
      borrowed: [
        { date: '2026-12-02', total: '1' },
        { date: '2026-12-01', total: '2' },
      ],
    });

    const result = await service.summary({});

    expect(result.loanTrends.map((row) => row.date)).toEqual([
      '2026-12-01',
      '2026-12-02',
    ]);
  });

  it('maps the top five books with numeric totals', async () => {
    const { service, topBooksQb } = setup({
      topBooks: [
        { bookId: 'b1', title: 'A', total: '4' },
        { bookId: 'b2', title: 'B', total: '2' },
      ],
    });

    const result = await service.summary({});

    expect(result.topBooks).toEqual([
      { bookId: 'b1', title: 'A', total: 4 },
      { bookId: 'b2', title: 'B', total: 2 },
    ]);
    expect(topBooksQb.limit).toHaveBeenCalledWith(5);
  });

  it('maps category book totals as numbers', async () => {
    const { service } = setup({
      categories: [
        { categoryId: 'c1', name: 'Fiction', totalBooks: '2' },
      ],
    });

    const result = await service.summary({});

    expect(result.categories).toEqual([
      { categoryId: 'c1', name: 'Fiction', totalBooks: 2 },
    ]);
  });
});
