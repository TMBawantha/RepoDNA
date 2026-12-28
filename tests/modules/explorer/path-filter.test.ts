import { expect, it } from 'vitest';
import { pathMatcher } from '../../../src/modules/explorer/path-filter';

it('matches literal path fragments regardless of case or surrounding spaces', () => {
  const paths = ['src/[id].ts', 'src/id.ts', 'tests/id.ts'];
  expect(paths.filter(pathMatcher(' SRC/[I '))).toEqual(['src/[id].ts']);
  expect(paths.filter(pathMatcher('missing'))).toEqual([]);
  expect(paths.filter(pathMatcher('  '))).toEqual(paths);
});
