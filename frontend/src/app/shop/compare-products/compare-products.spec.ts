import { idsDoLink } from './compare-products';

describe('idsDoLink', () => {
  it('reads the ids of the comparison link', () => {
    expect(idsDoLink('a,b,c')).toEqual(['a', 'b', 'c']);
  });

  it('ignores empty values and repeats', () => {
    expect(idsDoLink(' a, ,b,a,')).toEqual(['a', 'b']);
    expect(idsDoLink('')).toEqual([]);
    expect(idsDoLink(null)).toEqual([]);
  });
});
