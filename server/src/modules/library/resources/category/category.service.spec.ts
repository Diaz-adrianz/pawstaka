import 'reflect-metadata';
import { ResourceQuery } from '../../../../shared/classes/resource-query.class';
import { CategoryInUseException } from '../../classes/exceptions/library.exception';
import { CategoryService } from './category.service';

const rq = () => new ResourceQuery([['id', 'eq', 'c1']]);

const category = { id: 'c1', name: 'Fiction', description: 'Stories' };

function setup(
  overrides: {
    categoryRepo?: Record<string, any>;
    bookRepo?: Record<string, any>;
    loanRepo?: Record<string, any>;
  } = {},
) {
  const categoryRepo = {
    create: jest.fn((v) => v),
    save: jest.fn((v) => v),
    findOneOrFail: jest.fn(),
    merge: jest.fn((v, patch) => Object.assign(v, patch)),
    softRemove: jest.fn((v) => v),
    recover: jest.fn((v) => v),
    remove: jest.fn((v) => v),
    ...overrides.categoryRepo,
  };
  const bookRepo = {
    count: jest.fn().mockResolvedValue(0),
    createQueryBuilder: jest.fn(),
    ...overrides.bookRepo,
  };
  const loanRepo = {
    createQueryBuilder: jest.fn(),
    ...overrides.loanRepo,
  };

  return {
    service: new CategoryService(
      categoryRepo as any,
      bookRepo as any,
      loanRepo as any,
    ),
    categoryRepo,
    bookRepo,
    loanRepo,
  };
}

const queryBuilder = (rawMany: unknown[]) => ({
  innerJoin: jest.fn().mockReturnThis(),
  select: jest.fn().mockReturnThis(),
  addSelect: jest.fn().mockReturnThis(),
  where: jest.fn().mockReturnThis(),
  andWhere: jest.fn().mockReturnThis(),
  groupBy: jest.fn().mockReturnThis(),
  addGroupBy: jest.fn().mockReturnThis(),
  orderBy: jest.fn().mockReturnThis(),
  addOrderBy: jest.fn().mockReturnThis(),
  limit: jest.fn().mockReturnThis(),
  getRawMany: jest.fn().mockResolvedValue(rawMany),
});

describe('CategoryService', () => {
  it('creates a category', async () => {
    const { service, categoryRepo } = setup();

    const result = await service.create({ name: 'History' });

    expect(result.name).toBe('History');
    expect(categoryRepo.save).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'History' }),
    );
  });

  it('rejects archiving a category that still has books', async () => {
    const { service, categoryRepo } = setup({
      categoryRepo: { findOneOrFail: jest.fn().mockResolvedValue(category) },
      bookRepo: { count: jest.fn().mockResolvedValue(1) },
    });

    await expect(service.archive(rq())).rejects.toBeInstanceOf(
      CategoryInUseException,
    );
    expect(categoryRepo.softRemove).not.toHaveBeenCalled();
  });

  it('archives an empty category', async () => {
    const { service, categoryRepo } = setup({
      categoryRepo: { findOneOrFail: jest.fn().mockResolvedValue(category) },
    });

    const result = await service.archive(rq());

    expect(result).toBe(category);
    expect(categoryRepo.softRemove).toHaveBeenCalledWith(category);
  });

  it('rejects hard delete when the category has a book', async () => {
    const { service, categoryRepo } = setup({
      categoryRepo: { findOneOrFail: jest.fn().mockResolvedValue(category) },
      bookRepo: { count: jest.fn().mockResolvedValue(1) },
    });

    await expect(service.delete(rq())).rejects.toBeInstanceOf(
      CategoryInUseException,
    );
    expect(categoryRepo.remove).not.toHaveBeenCalled();
  });

  it('rejects hard delete when the category has a trashed book', async () => {
    const { service, categoryRepo, bookRepo } = setup({
      categoryRepo: { findOneOrFail: jest.fn().mockResolvedValue(category) },
      bookRepo: { count: jest.fn().mockResolvedValue(1) },
    });

    await expect(service.delete(rq())).rejects.toBeInstanceOf(
      CategoryInUseException,
    );
    expect(bookRepo.count).toHaveBeenCalledWith(
      expect.objectContaining({ withDeleted: true }),
    );
    expect(categoryRepo.remove).not.toHaveBeenCalled();
  });

  it('hard deletes an empty category', async () => {
    const { service, categoryRepo } = setup({
      categoryRepo: { findOneOrFail: jest.fn().mockResolvedValue(category) },
    });

    const result = await service.delete(rq());

    expect(result).toBe(category);
    expect(categoryRepo.remove).toHaveBeenCalledWith(category);
  });

  it('restores a trashed category', async () => {
    const { service, categoryRepo } = setup({
      categoryRepo: { findOneOrFail: jest.fn().mockResolvedValue(category) },
    });

    const result = await service.restore(rq());

    expect(result).toBe(category);
    expect(categoryRepo.recover).toHaveBeenCalledWith(category);
  });

  it('updates a category', async () => {
    const { service } = setup({
      categoryRepo: { findOneOrFail: jest.fn().mockResolvedValue(category) },
    });

    const result = await service.update(rq(), { name: 'Novels' });

    expect(result.name).toBe('Novels');
  });

  it('returns popular categories with numeric loan and book counts', async () => {
    const loanQb = queryBuilder([
      { id: 'c1', name: 'Fiction', loanCount: '2' },
    ]);
    const bookQb = queryBuilder([{ categoryId: 'c1', bookCount: '3' }]);
    const { service } = setup({
      loanRepo: { createQueryBuilder: jest.fn().mockReturnValue(loanQb) },
      bookRepo: { createQueryBuilder: jest.fn().mockReturnValue(bookQb) },
    });

    const result = await service.findPopular(5);

    expect(result).toEqual([
      { id: 'c1', name: 'Fiction', loanCount: 2, bookCount: 3 },
    ]);
    expect(loanQb.limit).toHaveBeenCalledWith(5);
  });

  it('returns no popular categories when there are no loans', async () => {
    const loanQb = queryBuilder([]);
    const { service, bookRepo } = setup({
      loanRepo: { createQueryBuilder: jest.fn().mockReturnValue(loanQb) },
    });

    const result = await service.findPopular();

    expect(result).toEqual([]);
    expect(bookRepo.createQueryBuilder).not.toHaveBeenCalled();
  });
});
