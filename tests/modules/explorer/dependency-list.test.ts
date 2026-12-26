import { describe, expect, it } from 'vitest';
import { buildDependencyGraph } from '../../../src/modules/analysis/dependency-graph';
import {
  indirectImporters,
  summarizeFileDependencies,
} from '../../../src/modules/explorer/dependency-list';
import { analyzeImports } from '../../../src/modules/analysis/import-analysis';

describe('summarizeFileDependencies', () => {
  it('lists outgoing imports and incoming dependents per file, including isolated files', () => {
    const relationships = analyzeImports([
      { path: 'src/a.ts', content: 'import "./b";' },
      { path: 'src/b.ts', content: 'import "./a";' },
      { path: 'src/lonely.ts', content: 'export const value = 1;' },
    ]);
    const summaries = summarizeFileDependencies(
      buildDependencyGraph(relationships, ['src/lonely.ts']),
    );

    expect(summaries).toEqual([
      { path: 'src/a.ts', imports: ['src/b.ts'], importedBy: ['src/b.ts'] },
      { path: 'src/b.ts', imports: ['src/a.ts'], importedBy: ['src/a.ts'] },
      { path: 'src/lonely.ts', imports: [], importedBy: [] },
    ]);
  });

  it('returns an empty list for an empty graph', () => {
    expect(summarizeFileDependencies(buildDependencyGraph([]))).toEqual([]);
  });
});

it('lists indirect importers once, excluding direct imports and cycles back to self', () => {
  const incoming = new Map([
    ['a', ['b', 'c']],
    ['b', ['a', 'c', 'z']],
    ['c', ['z']],
    ['z', ['d']],
  ]);
  expect(indirectImporters('a', incoming)).toEqual(['d', 'z']);
  expect(indirectImporters('d', incoming)).toEqual([]);
});
