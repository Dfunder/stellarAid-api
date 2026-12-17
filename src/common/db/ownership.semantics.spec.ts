import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { assertOwner, isOwner, OWNER_ONLY_SELECT } from './ownership';

function errorFrom(run: () => void): unknown {
  try {
    run();
  } catch (error) {
    return error;
  }
  return undefined;
}

describe('ownership semantics', () => {
  it('selects only the owner column', () => {
    expect(OWNER_ONLY_SELECT).toEqual({ ownerId: true });
  });

  it.each([null, undefined])('treats a %p row as not owned', (row) => {
    expect(isOwner(row, 'u1')).toBe(false);
  });

  it('compares ids exactly', () => {
    expect(isOwner({ ownerId: 'u1' }, 'U1')).toBe(false);
    expect(isOwner({ ownerId: 'u1' }, '')).toBe(false);
  });

  it('answers a foreign row and a missing row identically, never 403', () => {
    const missing = errorFrom(() => assertOwner(null, 'u1'));
    const foreign = errorFrom(() => assertOwner({ ownerId: 'u2' }, 'u1'));

    for (const error of [missing, foreign]) {
      expect(error).toBeInstanceOf(NotFoundException);
      expect(error).not.toBeInstanceOf(ForbiddenException);
      expect((error as NotFoundException).message).toBe('Resource not found');
    }
  });
});
