import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { ResourceService } from '../../../../common/services/resource.service';
import { DatabaseKeys } from '../../../../database/database-keys.constant';
import { ResourceQuery } from '../../../../shared/classes/resource-query.class';
import {
  BookOutOfStockException,
  BookStockConflictException,
  LoanAlreadyReturnedException,
  LoanDueDateException,
  LoanNotFoundException,
  MemberInactiveException,
} from '../../classes/exceptions/library.exception';
import { Book } from '../../entities/book.entity';
import { Loan } from '../../entities/loan.entity';
import { Member } from '../../entities/member.entity';
import { LoanStatus } from '../../enums/loan-status.enum';
import { CreateLoanDto } from './dto/create-loan.dto';

const DAY_MS = 24 * 60 * 60 * 1000;

@Injectable()
export class LoanService extends ResourceService<Loan> {
  constructor(
    @InjectRepository(Loan, DatabaseKeys.DEFAULT)
    private loanRepo: Repository<Loan>,
    @InjectDataSource(DatabaseKeys.DEFAULT)
    private dataSource: DataSource,
  ) {
    super(loanRepo);
  }

  async borrow(dto: CreateLoanDto, handledBy: string) {
    const borrowedAt = new Date();
    const dueAt = new Date(dto.dueAt);
    if (dueAt.getTime() <= borrowedAt.getTime())
      throw new LoanDueDateException();

    return this.dataSource.transaction(async (manager) => {
      const book = await manager.findOne(Book, {
        where: { id: dto.bookId },
        lock: { mode: 'pessimistic_write' },
      });
      if (!book) throw new NotFoundException('Book not found.');
      if (book.stockAvailable < 1) throw new BookOutOfStockException();

      const member = await manager.findOne(Member, {
        where: { id: dto.memberId },
      });
      if (!member) throw new NotFoundException('Member not found.');
      if (!member.active) throw new MemberInactiveException();

      // Cost = book price x days borrowed (at least 1 day). No price = free.
      const days = Math.max(
        1,
        Math.ceil((dueAt.getTime() - borrowedAt.getTime()) / DAY_MS),
      );
      const cost = typeof book.price === 'number' ? book.price * days : null;

      book.stockAvailable -= 1;
      await manager.save(book);

      const loan = manager.create(Loan, {
        memberId: dto.memberId,
        bookId: dto.bookId,
        borrowedAt,
        dueAt,
        cost,
        status: LoanStatus.ACTIVE,
        handledBy,
      });

      return manager.save(loan);
    });
  }

  async returnLoan(id: string) {
    return this.dataSource.transaction(async (manager) => {
      const loan = await manager.findOne(Loan, {
        where: { id },
        lock: { mode: 'pessimistic_write' },
      });
      if (!loan) throw new LoanNotFoundException();
      if (loan.returnedAt) throw new LoanAlreadyReturnedException();

      const book = await manager.findOne(Book, {
        where: { id: loan.bookId },
        lock: { mode: 'pessimistic_write' },
      });
      if (!book) throw new NotFoundException('Book not found.');
      if (book.stockAvailable >= book.stockTotal) {
        throw new BookStockConflictException();
      }

      const returnedAt = new Date();
      const dueDate = new Date(loan.dueAt).toISOString().slice(0, 10);

      const returnedDate = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Jakarta',
      }).format(returnedAt);

      const dueDateMs = new Date(`${dueDate}T00:00:00.000Z`).getTime();
      const returnedDateMs = new Date(
        `${returnedDate}T00:00:00.000Z`,
      ).getTime();

      const lateDays = Math.max(
        0,
        Math.round((returnedDateMs - dueDateMs) / DAY_MS),
      );

      loan.returnedAt = returnedAt;
      loan.fineCharges =
        book.finePrice !== null ? lateDays * book.finePrice : null;
      loan.status = LoanStatus.RETURNED;
      book.stockAvailable += 1;

      await manager.save(book);
      return manager.save(loan);
    });
  }

  async findMany(rq: ResourceQuery) {
    return this.loanRepo.findAndCount({
      ...rq.toFindOptions(),
      relations: { member: true, book: true },
      select: {
        ...this.select([
          'id',
          'borrowedAt',
          'dueAt',
          'returnedAt',
          'status',
          'handledBy',
          'cost',
          'fineCharges',
          'createdAt',
          'updatedAt',
        ]),
        member: { id: true, name: true, code: true },
        book: { id: true, title: true },
      },
    });
  }

  async findOne(rq: ResourceQuery) {
    return this.loanRepo.findOneOrFail({
      ...rq.toFindOptions(),
      relations: { member: true, book: true },
      select: {
        ...this.select('*'),
        member: { id: true, name: true, code: true },
        book: { id: true, title: true },
      },
    });
  }
}
