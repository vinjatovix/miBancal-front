import { keyedByContent } from '../../../src/shared/utils/keyedByContent';

describe('keyedByContent', () => {
  it('derives keys from the serialized content of each item', () => {
    const keyed = keyedByContent([{ value: 'a' }, { value: 'b' }]);

    expect(keyed).toEqual([
      { key: '{"value":"a"}#0', item: { value: 'a' } },
      { key: '{"value":"b"}#0', item: { value: 'b' } }
    ]);
  });

  it('disambiguates repeated items by occurrence', () => {
    const keys = keyedByContent(['x', 'y', 'x']).map(({ key }) => key);

    expect(keys).toEqual(['"x"#0', '"y"#0', '"x"#1']);
  });

  it('keeps keys stable for items that do not change when others are inserted', () => {
    const before = keyedByContent(['a', 'b'], (item) => item);
    const after = keyedByContent(['new', 'a', 'b'], (item) => item);

    expect(after.slice(1)).toEqual(before);
  });

  it('returns an empty list for no items', () => {
    expect(keyedByContent([])).toEqual([]);
  });
});
