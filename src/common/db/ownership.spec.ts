import { NotFoundException } from '@nestjs/common';
import { assertOwner, isOwner } from './ownership';

describe('ownership', () => {
  it('accepts the owner', () => {
    expect(isOwner({ ownerId: 'u1' }, 'u1')).toBe(true);
    expect(() => assertOwner({ ownerId: 'u1' }, 'u1')).not.toThrow();
  });

  it.each([null, undefined, { ownerId: 'other' }])(
    'throws a 404 for %p',
    (row) => {
      expect(() => assertOwner(row, 'u1')).toThrow(NotFoundException);
    },
  );
});
