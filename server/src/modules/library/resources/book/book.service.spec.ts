import 'reflect-metadata';
import { EntityNotFoundError, MoreThan } from 'typeorm';

jest.mock('file-type', () => ({ fileTypeFromStream: jest.fn() }));

import { ResourceQuery } from '../../../../shared/classes/resource-query.class';
import {
  BookHasActiveLoansException,
  BookStockBelowBorrowedException,
} from '../../classes/exceptions/library.exception';
import { BookService } from './book.service';

const dto = { title: 'T', author: 'A', categoryId: 'cat-1', stockTotal: 3 };

const rq = () => new ResourceQuery([['id', 'eq', 'b1']]);

const book = (stockTotal: number, stockAvailable: number) => ({
  id: 'b1',
  stockTotal,
  stockAvailable,
  cover: null as string | null,
});

function setup(
  overrides: {
    bookRepo?: Record<string, any>;
    categoryRepo?: Record<string, any>;
    loanRepo?: Record<string, any>;
    storage?: Record<string, any>;
  } = {},
) {
  const bookRepo = {
    create: jest.fn((v) => v),
    save: jest.fn((v) => v),
    findOneOrFail: jest.fn(),
    merge: jest.fn((v, patch) => Object.assign(v, patch)),
    softRemove: jest.fn((v) => v),
    recover: jest.fn((v) => v),
    remove: jest.fn((v) => v),
    find: jest.fn(),
    ...overrides.bookRepo,
  };
  const categoryRepo = {
    findOneByOrFail: jest.fn().mockResolvedValue({ id: 'cat-1' }),
    ...overrides.categoryRepo,
  };
  const loanRepo = {
    count: jest.fn().mockResolvedValue(0),
    createQueryBuilder: jest.fn(),
    ...overrides.loanRepo,
  };
  const storage = {
    move: jest.fn(),
    delete: jest.fn().mockResolvedValue(undefined),
    ...overrides.storage,
  };

  return {
    service: new BookService(
      bookRepo as any,
      categoryRepo as any,
      loanRepo as any,
      storage as any,
    ),
    bookRepo,
    categoryRepo,
    loanRepo,
    storage,
  };
}

const queryBuilder = (rawMany: unknown[]) => ({
  innerJoin: jest.fn().mockReturnThis(),
  select: jest.fn().mockReturnThis(),
  addSelect: jest.fn().mockReturnThis(),
  where: jest.fn().mockReturnThis(),
  groupBy: jest.fn().mockReturnThis(),
  orderBy: jest.fn().mockReturnThis(),
  addOrderBy: jest.fn().mockReturnThis(),
  limit: jest.fn().mockReturnThis(),
  getRawMany: jest.fn().mockResolvedValue(rawMany),
});

describe('BookService', () => {
  it('sets stockAvailable from stockTotal on create', async () => {
    const { service, bookRepo } = setup();

    const result = await service.create(dto);

    expect(result.stockAvailable).toBe(3);
    expect(bookRepo.save).toHaveBeenCalledWith(
      expect.objectContaining({ stockAvailable: 3 }),
    );
  });

  it('sets stockAvailable to zero when stockTotal is zero', async () => {
    const { service } = setup();

    const result = await service.create({ ...dto, stockTotal: 0 });

    expect(result.stockAvailable).toBe(0);
  });

  it('rejects create when the category does not exist', async () => {
    const { service, bookRepo } = setup({
      categoryRepo: {
        findOneByOrFail: jest
          .fn()
          .mockRejectedValue(new EntityNotFoundError('Category', {})),
      },
    });

    await expect(service.create(dto)).rejects.toBeInstanceOf(
      EntityNotFoundError,
    );
    expect(bookRepo.save).not.toHaveBeenCalled();
  });

  it('moves the uploaded cover and stores the permanent key on create', async () => {
    const { service, storage } = setup({
      storage: {
        move: jest.fn().mockResolvedValue({ key: 'public/cover.jpg' }),
      },
    });

    const result = await service.create({
      ...dto,
      cover: { key: 'temp/cover.jpg', etag: 'etag-1' },
    });

    expect(storage.move).toHaveBeenCalledWith(
      'temp/cover.jpg',
      expect.stringMatching(
        /^public\/library\/book-covers\/[0-9a-f-]+\/[0-9a-f-]+$/,
      ),
      expect.objectContaining({ etag: 'etag-1' }),
    );
    expect(result.cover).toBe('public/cover.jpg');
  });

  it('preserves borrowed copies when stock total increases', async () => {
    const data = book(10, 7);
    const { service } = setup({
      bookRepo: { findOneOrFail: jest.fn().mockResolvedValue(data) },
    });

    const result = await service.update(rq(), { stockTotal: 12 });

    expect(result.stockTotal).toBe(12);
    expect(result.stockAvailable).toBe(9);
  });

  it('allows stock total equal to the borrowed count', async () => {
    const data = book(10, 7);
    const { service } = setup({
      bookRepo: { findOneOrFail: jest.fn().mockResolvedValue(data) },
    });

    const result = await service.update(rq(), { stockTotal: 3 });

    expect(result.stockTotal).toBe(3);
    expect(result.stockAvailable).toBe(0);
  });

  it('rejects lowering stockTotal below borrowed copies', async () => {
    const { service, bookRepo } = setup({
      bookRepo: { findOneOrFail: jest.fn().mockResolvedValue(book(10, 7)) },
    });

    await expect(
      service.update(rq(), { stockTotal: 2 }),
    ).rejects.toBeInstanceOf(BookStockBelowBorrowedException);
    expect(bookRepo.save).not.toHaveBeenCalled();
  });

  it('leaves stock fields untouched when updating non-stock fields', async () => {
    const data = book(10, 7);
    const { service } = setup({
      bookRepo: { findOneOrFail: jest.fn().mockResolvedValue(data) },
    });

    const result = await service.update(rq(), { title: 'New title' });

    expect(result.title).toBe('New title');
    expect(result.stockTotal).toBe(10);
    expect(result.stockAvailable).toBe(7);
  });

  it('rejects archive while an active loan exists', async () => {
    const { service, bookRepo } = setup({
      bookRepo: { findOneOrFail: jest.fn().mockResolvedValue(book(2, 1)) },
      loanRepo: { count: jest.fn().mockResolvedValue(1) },
    });

    await expect(service.archive(rq())).rejects.toBeInstanceOf(
      BookHasActiveLoansException,
    );
    expect(bookRepo.softRemove).not.toHaveBeenCalled();
  });

  it('archives a book with no active loans', async () => {
    const data = book(2, 1);
    const { service, bookRepo } = setup({
      bookRepo: { findOneOrFail: jest.fn().mockResolvedValue(data) },
      loanRepo: { count: jest.fn().mockResolvedValue(0) },
    });

    const result = await service.archive(rq());

    expect(result).toBe(data);
    expect(bookRepo.softRemove).toHaveBeenCalledWith(data);
  });

  it('rejects hard delete when any loan history exists', async () => {
    const { service, bookRepo } = setup({
      bookRepo: { findOneOrFail: jest.fn().mockResolvedValue(book(2, 1)) },
      loanRepo: {
        count: jest.fn().mockResolvedValueOnce(0).mockResolvedValueOnce(1),
      },
    });

    await expect(service.delete(rq())).rejects.toBeInstanceOf(
      BookHasActiveLoansException,
    );
    expect(bookRepo.remove).not.toHaveBeenCalled();
  });

  it('hard deletes a book without loan history', async () => {
    const data = book(2, 1);
    const { service, bookRepo, storage } = setup({
      bookRepo: {
        findOneOrFail: jest.fn().mockResolvedValue(data),
        remove: jest.fn().mockResolvedValue({ ...data, cover: 'cover.jpg' }),
      },
      loanRepo: { count: jest.fn().mockResolvedValue(0) },
    });

    const result = await service.delete(rq());

    expect(result.id).toBe('b1');
    expect(bookRepo.remove).toHaveBeenCalledWith(data);
    expect(storage.delete).toHaveBeenCalledWith('cover.jpg');
  });

  it('restores a trashed book', async () => {
    const data = book(2, 1);
    const { service, bookRepo } = setup({
      bookRepo: { findOneOrFail: jest.fn().mockResolvedValue(data) },
    });

    const result = await service.restore(rq());

    expect(result).toBe(data);
    expect(bookRepo.recover).toHaveBeenCalledWith(data);
  });

  it('moves a new cover and deletes the previous cover after save', async () => {
    const data = { ...book(2, 1), cover: 'old.jpg' };
    const { service, storage } = setup({
      bookRepo: { findOneOrFail: jest.fn().mockResolvedValue(data) },
      storage: {
        move: jest.fn().mockResolvedValue({ key: 'new.jpg' }),
      },
    });

    const result = await service.update(rq(), {
      cover: { key: 'temp/key', etag: 'etag' },
    });

    expect(storage.move).toHaveBeenCalledWith(
      'temp/key',
      expect.stringMatching(/^public\/library\/book-covers\/b1\/[0-9a-f-]+$/),
      expect.objectContaining({ etag: 'etag' }),
    );
    expect(storage.delete).toHaveBeenCalledWith('old.jpg');
    expect(result.cover).toBe('new.jpg');
  });

  it('keeps the old cover and deletes the new one when save fails', async () => {
    const data = { ...book(2, 1), cover: 'old.jpg' };
    const { service, storage } = setup({
      bookRepo: {
        findOneOrFail: jest.fn().mockResolvedValue(data),
        save: jest.fn().mockRejectedValue(new Error('db down')),
      },
      storage: {
        move: jest.fn().mockResolvedValue({ key: 'new.jpg' }),
      },
    });

    await expect(
      service.update(rq(), { cover: { key: 'temp/key', etag: 'etag' } }),
    ).rejects.toThrow('db down');
    expect(storage.delete).toHaveBeenCalledWith('new.jpg');
    expect(storage.delete).not.toHaveBeenCalledWith('old.jpg');
  });

  it('clears the cover and deletes the old file', async () => {
    const data = { ...book(2, 1), cover: 'old.jpg' };
    const { service, storage, bookRepo } = setup({
      bookRepo: { findOneOrFail: jest.fn().mockResolvedValue(data) },
    });

    const result = await service.update(rq(), { cover: null });

    expect(storage.move).not.toHaveBeenCalled();
    expect(storage.delete).toHaveBeenCalledWith('old.jpg');
    expect(bookRepo.save).toHaveBeenCalledWith(
      expect.objectContaining({ cover: null }),
    );
    expect(result.cover).toBeNull();
  });

  it('returns only available books, newest first, up to the limit', async () => {
    const available = [book(2, 1)];
    const { service, bookRepo } = setup({
      bookRepo: { find: jest.fn().mockResolvedValue(available) },
    });

    const result = await service.findLatestAvailable(5);

    expect(result).toBe(available);
    expect(bookRepo.find).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { stockAvailable: MoreThan(0) },
        order: { createdAt: 'DESC' },
        take: 5,
      }),
    );
  });

  it('maps popular books with loan counts and drops missing books', async () => {
    const qb = queryBuilder([
      { bookId: 'b1', loanCount: '3' },
      { bookId: 'b2', loanCount: '1' },
      { bookId: 'deleted', loanCount: '9' },
    ]);
    const b1 = book(2, 1);
    const b2 = { ...book(1, 0), id: 'b2' };
    const { service } = setup({
      loanRepo: { createQueryBuilder: jest.fn().mockReturnValue(qb) },
      bookRepo: { find: jest.fn().mockResolvedValue([b2, b1]) },
    });

    const result = await service.findPopular();

    expect(result.map((row: any) => row.id)).toEqual(['b1', 'b2']);
    expect(result.map((row: any) => row.loanCount)).toEqual([3, 1]);
  });
});
