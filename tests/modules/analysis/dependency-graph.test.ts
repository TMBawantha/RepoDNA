import { describe, expect, it } from 'vitest';
import { analyzeImports } from '../../../src/modules/analysis/import-analysis';
import { buildDependencyGraph } from '../../../src/modules/analysis/dependency-graph';

describe('buildDependencyGraph', () => {
  it('preserves distinct path pairs containing pipes', () => {
    const relationships = analyzeImports([
      { path: 'a.ts', content: 'import "./b.ts|c.ts";' },
      { path: 'a.ts|b.ts', content: 'import "./c.ts";' },
      { path: 'b.ts|c.ts', content: '' },
      { path: 'c.ts', content: '' },
    ]);

    expect(buildDependencyGraph(relationships).edges).toEqual([
      { sourcePath: 'a.ts', targetPath: 'b.ts|c.ts' },
      { sourcePath: 'a.ts|b.ts', targetPath: 'c.ts' },
    ]);
  });

  it('creates one node per file and one edge per internal import', () => {
    const relationships = analyzeImports([
      {
        path: 'src/main.ts',
        content: 'import "./options"; import "external-package"; import "./missing";',
      },
      { path: 'src/options.ts', content: 'export interface Options {}' },
    ]);

    const graph = buildDependencyGraph(relationships, ['src/options.ts']);

    expect(graph.nodes).toEqual([{ path: 'src/main.ts' }, { path: 'src/options.ts' }]);
    expect(graph.edges).toEqual([{ sourcePath: 'src/main.ts', targetPath: 'src/options.ts' }]);
    expect(graph.externalCount).toBe(1);
    expect(graph.unresolvedCount).toBe(1);
  });

  it('deduplicates repeated imports and keeps circular pairs as two edges', () => {
    const relationships = analyzeImports([
      { path: 'src/a.ts', content: 'import "./b"; import "./b";' },
      { path: 'src/b.ts', content: 'import "./a";' },
      { path: 'src/lonely.ts', content: 'export const value = 1;' },
    ]);

    const graph = buildDependencyGraph(relationships, ['src/lonely.ts']);

    expect(graph.nodes).toEqual([
      { path: 'src/a.ts' },
      { path: 'src/b.ts' },
      { path: 'src/lonely.ts' },
    ]);
    expect(graph.edges).toEqual([
      { sourcePath: 'src/a.ts', targetPath: 'src/b.ts' },
      { sourcePath: 'src/b.ts', targetPath: 'src/a.ts' },
    ]);
  });

  it('returns an empty graph for empty input', () => {
    expect(buildDependencyGraph([])).toEqual({
      nodes: [],
      edges: [],
      externalCount: 0,
      unresolvedCount: 0,
    });
  });
});
