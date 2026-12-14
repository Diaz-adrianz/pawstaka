import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { ResourceQuery } from '../../../../shared/classes/resource-query.class';
import { MemberHasLoansException } from '../../classes/exceptions/library.exception';
import { UpdateMemberDto } from './dto/update-member.dto';
import { MemberService } from './member.service';

const rq = () => new ResourceQuery([['id', 'eq', 'm1']]);

const member = { id: 'm1', code: 'M-001', name: 'Ada', active: true };

function setup(
  overrides: {
    memberRepo?: Record<string, any>;
    loanRepo?: Record<string, any>;
  } = {},
) {
  const memberRepo = {
    create: jest.fn((v) => v),
    save: jest.fn((v) => v),
    findOneOrFail: jest.fn(),
    merge: jest.fn((v, patch) => Object.assign(v, patch)),
    softRemove: jest.fn((v) => v),
    recover: jest.fn((v) => v),
    remove: jest.fn((v) => v),
    ...overrides.memberRepo,
  };
  const loanRepo = {
    count: jest.fn().mockResolvedValue(0),
    ...overrides.loanRepo,
  };

  return {
    service: new MemberService(memberRepo as any, loanRepo as any),
    memberRepo,
    loanRepo,
  };
}

describe('MemberService', () => {
  it('creates a member', async () => {
    const { service, memberRepo } = setup();

    const result = await service.create({ code: 'M-001', name: 'Ada' });

    expect(result.code).toBe('M-001');
    expect(memberRepo.save).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'Ada' }),
    );
  });

  it('updates a member', async () => {
    const { service } = setup({
      memberRepo: { findOneOrFail: jest.fn().mockResolvedValue(member) },
    });

    const result = await service.update(rq(), { name: 'Grace' });

    expect(result.name).toBe('Grace');
  });

  it('archives a member', async () => {
    const { service, memberRepo } = setup({
      memberRepo: { findOneOrFail: jest.fn().mockResolvedValue(member) },
    });

    const result = await service.archive(rq());

    expect(result).toBe(member);
    expect(memberRepo.softRemove).toHaveBeenCalledWith(member);
  });

  it('restores a trashed member', async () => {
    const { service, memberRepo } = setup({
      memberRepo: { findOneOrFail: jest.fn().mockResolvedValue(member) },
    });

    const result = await service.restore(rq());

    expect(result).toBe(member);
    expect(memberRepo.recover).toHaveBeenCalledWith(member);
  });

  it('rejects hard delete when loan history exists', async () => {
    const { service, memberRepo } = setup({
      memberRepo: { findOneOrFail: jest.fn().mockResolvedValue(member) },
      loanRepo: { count: jest.fn().mockResolvedValue(1) },
    });

    await expect(service.delete(rq())).rejects.toBeInstanceOf(
      MemberHasLoansException,
    );
    expect(memberRepo.remove).not.toHaveBeenCalled();
  });

  it('hard deletes a member without loans', async () => {
    const { service, memberRepo } = setup({
      memberRepo: { findOneOrFail: jest.fn().mockResolvedValue(member) },
    });

    const result = await service.delete(rq());

    expect(result).toBe(member);
    expect(memberRepo.remove).toHaveBeenCalledWith(member);
  });

  it.each(['code', 'name', 'active'])(
    'rejects null for non-null update field %s',
    async (field) => {
      const errors = await validate(
        plainToInstance(UpdateMemberDto, { [field]: null }),
      );

      expect(errors.map((error) => error.property)).toContain(field);
    },
  );

  it('accepts an explicit false active flag', async () => {
    const errors = await validate(
      plainToInstance(UpdateMemberDto, { active: false }),
    );

    expect(errors).toHaveLength(0);
  });
});
