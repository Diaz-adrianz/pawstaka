import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ResourceService } from '../../../../common/services/resource.service';
import { DatabaseKeys } from '../../../../database/database-keys.constant';
import { ResourceQuery } from '../../../../shared/classes/resource-query.class';
import { CategoryInUseException } from '../../classes/exceptions/library.exception';
import { Book } from '../../entities/book.entity';
import { Category } from '../../entities/category.entity';
import { Loan } from '../../entities/loan.entity';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';

@Injectable()
export class CategoryService extends ResourceService<Category> {
  constructor(
    @InjectRepository(Category, DatabaseKeys.DEFAULT)
    private categoryRepo: Repository<Category>,
    @InjectRepository(Book, DatabaseKeys.DEFAULT)
    private bookRepo: Repository<Book>,
    @InjectRepository(Loan, DatabaseKeys.DEFAULT)
    private loanRepo: Repository<Loan>,
  ) {
    super(categoryRepo);
  }

  async create(dto: CreateCategoryDto) {
    const data = this.categoryRepo.create(dto);
    return this.categoryRepo.save(data);
  }

  async findMany(rq: ResourceQuery) {
    return this.categoryRepo.findAndCount(rq.toFindOptions());
  }

  async findOne(rq: ResourceQuery) {
    return this.categoryRepo.findOneOrFail(rq.toFindOptions());
  }

  /**
   * Categories with the most loans (all time).
   * `loanCount` = loans of books in the category, `bookCount` = books in it.
   */
  async findPopular(limit = 10) {
    const top = await this.loanRepo
      .createQueryBuilder('loan')
      .innerJoin('loan.book', 'book')
      .innerJoin('book.category', 'category')
      .select('category.id', 'id')
      .addSelect('category.name', 'name')
      .addSelect('COUNT(loan.id)', 'loanCount')
      .where('book.deletedAt IS NULL')
      .andWhere('category.deletedAt IS NULL')
      .groupBy('category.id')
      .addGroupBy('category.name')
      .orderBy('COUNT(loan.id)', 'DESC')
      .addOrderBy('category.name', 'ASC')
      .limit(limit)
      .getRawMany<{ id: string; name: string; loanCount: string }>();

    if (!top.length) return [];

    const counts = await this.bookRepo
      .createQueryBuilder('book')
      .select('book.categoryId', 'categoryId')
      .addSelect('COUNT(book.id)', 'bookCount')
      .where('book.categoryId IN (:...ids)', {
        ids: top.map((row) => row.id),
      })
      .groupBy('book.categoryId')
      .getRawMany<{ categoryId: string; bookCount: string }>();
    const bookCount = new Map(
      counts.map((row) => [row.categoryId, Number(row.bookCount)]),
    );

    return top.map((row) => ({
      id: row.id,
      name: row.name,
      loanCount: Number(row.loanCount),
      bookCount: bookCount.get(row.id) ?? 0,
    }));
  }

  async update(rq: ResourceQuery, dto: UpdateCategoryDto) {
    const data = await this.load(rq.toFindOptions());
    this.categoryRepo.merge(data, dto);
    return this.categoryRepo.save(data);
  }

  async archive(rq: ResourceQuery) {
    const data = await this.load(rq.toFindOptions());

    const books = await this.bookRepo.count({
      where: { categoryId: data.id },
    });
    if (books) throw new CategoryInUseException();

    return this.categoryRepo.softRemove(data);
  }

  async restore(rq: ResourceQuery) {
    rq.setTrash(true);
    const data = await this.load(rq.toFindOptions());
    return this.categoryRepo.recover(data);
  }

  async delete(rq: ResourceQuery) {
    rq.setTrash(true);
    const data = await this.load(rq.toFindOptions());

    const books = await this.bookRepo.count({
      where: { categoryId: data.id },
      withDeleted: true,
    });
    if (books) throw new CategoryInUseException();

    return this.categoryRepo.remove(data);
  }
}