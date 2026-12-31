import { expect, it, vi } from 'vitest';
import { attachPathFilter, pathMatcher } from '../../../src/modules/explorer/path-filter';

it('matches literal path fragments regardless of case or surrounding spaces', () => {
  const paths = ['src/[id].ts', 'src/id.ts', 'tests/id.ts'];
  expect(paths.filter(pathMatcher(' SRC/[I '))).toEqual(['src/[id].ts']);
  expect(paths.filter(pathMatcher('missing'))).toEqual([]);
  expect(paths.filter(pathMatcher('  '))).toEqual(paths);
});

it('keeps one set of controls when the path filter is attached twice', () => {
  const controls: { tag: string; dataset: Record<string, string> }[] = [];
  const container = {
    querySelectorAll: () => [{ dataset: { path: 'src/index.ts' } }],
    querySelector: (selector: string) =>
      selector === ':scope > [data-path-filter]' &&
      controls.find((control) => 'pathFilter' in control.dataset),
    prepend: (...items: typeof controls) => controls.unshift(...items),
  } as unknown as Element;
  vi.stubGlobal('document', {
    createElement: (tag: string) => ({
      tag,
      dataset: {},
      value: '',
      append: vi.fn(),
      addEventListener: vi.fn(),
    }),
  });
  try {
    attachPathFilter(container);
    attachPathFilter(container);
    expect(controls.map(({ tag }) => tag)).toEqual(['label', 'output', 'button']);
  } finally {
    vi.unstubAllGlobals();
  }
});
