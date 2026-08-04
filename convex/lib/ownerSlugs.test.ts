import { describe, expect, it } from 'vitest';
import { ownerPublicSlug, slugifyOwnerName } from './ownerSlugs';

describe('slugifyOwnerName', () => {
  it('slugifies display names', () => {
    expect(slugifyOwnerName('Danilo Lopes')).toBe('danilo-lopes');
    expect(slugifyOwnerName('  Alice  ')).toBe('alice');
  });

  it('falls back when the name has no slug characters', () => {
    expect(slugifyOwnerName('!!!')).toBe('owner');
    expect(slugifyOwnerName('')).toBe('owner');
  });
});

describe('ownerPublicSlug', () => {
  it('prefers stored slug', () => {
    expect(ownerPublicSlug({ displayName: 'Alice', slug: 'alice-2' })).toBe('alice-2');
  });

  it('derives from display name when slug is missing', () => {
    expect(ownerPublicSlug({ displayName: 'Bob Smith', slug: undefined })).toBe('bob-smith');
  });
});
