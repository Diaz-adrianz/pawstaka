import 'reflect-metadata';
import {
  BookOutOfStockException,
  BookStockConflictException,
  LoanAlreadyReturnedException,
  LoanDueDateException,
  MemberInactiveException,
} from '../../classes/exceptions/library.exception';
import { Book } from '../../entities/book.entity';
import { Loan } from '../../entities/loan.entity';
import { LoanStatus } from '../../enums/loan-status.enum';
import { LoanService } from './loan.service';

const book = (
  stockTotal: number,
  stockAvailable: number,
  price: number | null = null,
  finePrice: number | null = null,
) => ({
  id: 'b1',
  stockTotal,
  stockAvailable,
  price,
  finePrice,
});
const member = { id: 'm1', userId: 'u1', active: true };
const daysFromNow = (days: number) =>
  new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();
const futureDue = () => daysFromNow(7);

function setup() {
  const manager = {
    findOne: jest.fn(),
    create: jest.fn((_, v) => v),
    save: jest.fn(async (v) => v),
  };
  const dataSource = { transaction: jest.fn(async (cb) => cb(manager)) };
  const service = new LoanService({} as any, dataSource as any);
  return { manager, dataSource, service };
}

describe('LoanService', () => {
  it('rejects borrow when stock is empty', async () => {
    const { manager, service } = setup();
    manager.findOne.mockResolvedValueOnce(book(1, 0));

    await expect(
      service.borrow(
        {
          memberId: 'm1',
          bookId: 'b1',
          dueAt: futureDue(),
        },
        'staff-1',
      ),
    ).rejects.toBeInstanceOf(BookOutOfStockException);
    expect(manager.save).not.toHaveBeenCalled();
  });

  it('decrements stock and locks the book row on borrow', async () => {
    const { manager, service } = setup();
    const b = book(2, 2);
    manager.findOne.mockResolvedValueOnce(b).mockResolvedValueOnce(member);

    const loan = await service.borrow(
      {
        memberId: 'm1',
        bookId: 'b1',
        dueAt: futureDue(),
      },
      'staff-1',
    );

    expect(b.stockAvailable).toBe(1);
    expect(loan.status).toBe(LoanStatus.ACTIVE);
    expect(manager.findOne).toHaveBeenCalledWith(
      Book,
      expect.objectContaining({ lock: { mode: 'pessimistic_write' } }),
    );
  });

  it('rejects borrow for an inactive member and does not touch stock', async () => {
    const { manager, service } = setup();
    const b = book(2, 2);
    manager.findOne
      .mockResolvedValueOnce(b)
      .mockResolvedValueOnce({ ...member, active: false });

    await expect(
      service.borrow(
        { memberId: 'm1', bookId: 'b1', dueAt: futureDue() },
        'staff-1',
      ),
    ).rejects.toBeInstanceOf(MemberInactiveException);
    expect(b.stockAvailable).toBe(2);
    expect(manager.save).not.toHaveBeenCalled();
  });

  it('rejects a due date in the past before opening a transaction', async () => {
    const { dataSource, service } = setup();

    await expect(
      service.borrow(
        {
          memberId: 'm1',
          bookId: 'b1',
          dueAt: new Date(Date.now() - 1000).toISOString(),
        },
        'staff-1',
      ),
    ).rejects.toBeInstanceOf(LoanDueDateException);
    expect(dataSource.transaction).not.toHaveBeenCalled();
  });

  it('stores cost as book price x days borrowed', async () => {
    const { manager, service } = setup();
    manager.findOne
      .mockResolvedValueOnce(book(2, 2, 1500))
      .mockResolvedValueOnce(member);

    const loan = await service.borrow(
      { memberId: 'm1', bookId: 'b1', dueAt: daysFromNow(3) },
      'staff-1',
    );

    expect(loan.cost).toBe(4500);
  });

  it('charges at least one day', async () => {
    const { manager, service } = setup();
    manager.findOne
      .mockResolvedValueOnce(book(2, 2, 1500))
      .mockResolvedValueOnce(member);

    const loan = await service.borrow(
      {
        memberId: 'm1',
        bookId: 'b1',
        dueAt: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
      },
      'staff-1',
    );

    expect(loan.cost).toBe(1500);
  });

  it('leaves cost null when the book has no price (free)', async () => {
    const { manager, service } = setup();
    manager.findOne
      .mockResolvedValueOnce(book(2, 2))
      .mockResolvedValueOnce(member);

    const loan = await service.borrow(
      { memberId: 'm1', bookId: 'b1', dueAt: futureDue() },
      'staff-1',
    );

    expect(loan.cost).toBeNull();
  });

  it('rejects a second return and does not touch stock', async () => {
    const { manager, service } = setup();
    manager.findOne.mockResolvedValueOnce({
      id: 'l1',
      bookId: 'b1',
      returnedAt: new Date(),
      status: LoanStatus.RETURNED,
    });

    await expect(service.returnLoan('l1')).rejects.toBeInstanceOf(
      LoanAlreadyReturnedException,
    );
    expect(manager.save).not.toHaveBeenCalled();
    expect(manager.findOne).toHaveBeenCalledWith(
      Loan,
      expect.objectContaining({
        where: { id: 'l1' },
        lock: { mode: 'pessimistic_write' },
      }),
    );
  });

  it('rejects return when available stock already equals total', async () => {
    const { manager, service } = setup();
    manager.findOne
      .mockResolvedValueOnce({
        id: 'l1',
        bookId: 'b1',
        returnedAt: null,
        status: LoanStatus.ACTIVE,
      })
      .mockResolvedValueOnce(book(2, 2));

    await expect(service.returnLoan('l1')).rejects.toBeInstanceOf(
      BookStockConflictException,
    );
    expect(manager.save).not.toHaveBeenCalled();
  });

  it('increments stock and marks the loan returned', async () => {
    const { manager, service } = setup();
    const loan = {
      id: 'l1',
      bookId: 'b1',
      dueAt: new Date('2026-12-02T00:00:00.000Z'),
      returnedAt: null,
      status: LoanStatus.ACTIVE,
    };
    const b = book(2, 1);
    manager
      .findOne
      .mockResolvedValueOnce(loan)
      .mockResolvedValueOnce(b);

    const result = await service.returnLoan('l1');

    expect(b.stockAvailable).toBe(2);
    expect(result.status).toBe(LoanStatus.RETURNED);
    expect(manager.save).toHaveBeenCalledWith(b);
    expect(manager.findOne).toHaveBeenCalledWith(
      Book,
      expect.objectContaining({ lock: { mode: 'pessimistic_write' } }),
    );
  });

  it('sets fine to zero when the book is returned on time', async () => {
    const { manager, service } = setup();

    jest.useFakeTimers();
    jest.setSystemTime(new Date('2026-12-02T03:00:00.000Z'));

    const loan = {
      id: 'l2',
      bookId: 'b1',
      dueAt: new Date('2026-12-02T00:00:00.000Z'),
      returnedAt: null,
      status: LoanStatus.ACTIVE,
    };

    const b = book(2, 1, null, 1000);
    manager.findOne
      .mockResolvedValueOnce(loan)
      .mockResolvedValueOnce(b);

    try {
      const result = await service.returnLoan('l2');

      expect(result.fineCharges).toBe(0);
      expect(result.status).toBe(LoanStatus.RETURNED);
    } finally {
      jest.useRealTimers();
    }
  });

  it('calculates fine of Rp1000 per late day', async () => {
    const { manager, service } = setup();

    jest.useFakeTimers();
    jest.setSystemTime(new Date('2026-12-02T03:00:00.000Z'));

    const loan = {
      id: 'l3',
      bookId: 'b1',
      dueAt: new Date('2026-11-30T00:00:00.000Z'),
      returnedAt: null,
      status: LoanStatus.ACTIVE,
    };

    const b = book(2, 1, null, 1000);
    manager.findOne
      .mockResolvedValueOnce(loan)
      .mockResolvedValueOnce(b);

    try {
      const result = await service.returnLoan('l3');

      expect(result.fineCharges).toBe(2000);
      expect(result.status).toBe(LoanStatus.RETURNED);
    } finally {
      jest.useRealTimers();
    }
  });
  it('calculates fine of Rp1000 for one late day', async () => {
    const { manager, service } = setup();

    jest.useFakeTimers();
    jest.setSystemTime(new Date('2026-12-02T03:00:00.000Z'));

    const loan = {
      id: 'l4',
      bookId: 'b1',
      dueAt: new Date('2026-12-01T00:00:00.000Z'),
      returnedAt: null,
      status: LoanStatus.ACTIVE,
    };

    const b = book(2, 1, null, 1000);
    manager.findOne
      .mockResolvedValueOnce(loan)
      .mockResolvedValueOnce(b);

    try {
      const result = await service.returnLoan('l4');

      expect(result.fineCharges).toBe(1000);
      expect(result.status).toBe(LoanStatus.RETURNED);
    } finally {
      jest.useRealTimers();
    }
  });
});



