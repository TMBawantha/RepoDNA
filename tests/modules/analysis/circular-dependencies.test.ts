import { describe, expect, it } from 'vitest';
import { buildDependencyGraph } from '../../../src/modules/analysis/dependency-graph';
import { findCircularDependencies } from '../../../src/modules/analysis/circular-dependencies';
import { analyzeImports } from '../../../src/modules/analysis/import-analysis';

describe('findCircularDependencies', () => {
  it('reports each dependency cycle as a sorted group', () => {
    const relationships = analyzeImports([
      { path: 'src/a.ts', content: 'import "./b";' },
      { path: 'src/b.ts', content: 'import "./a"; import "./c";' },
      { path: 'src/c.ts', content: 'import "./b";' },
      { path: 'src/clean.ts', content: 'import "./a";' },
    ]);
    const graph = buildDependencyGraph(relationships);

    expect(findCircularDependencies(graph)).toEqual([['src/a.ts', 'src/b.ts', 'src/c.ts']]);
  });

  it('reports files that import themselves', () => {
    const graph = buildDependencyGraph([
      {
        sourcePath: 'src/self.ts',
        specifier: './self',
        syntax: 'import',
        kind: 'internal',
        targetPath: 'src/self.ts',
      },
    ]);

    expect(findCircularDependencies(graph)).toEqual([['src/self.ts']]);
  });

  it('returns no cycles for acyclic and empty graphs', () => {
    const relationships = analyzeImports([
      { path: 'src/a.ts', content: 'import "./b";' },
      { path: 'src/b.ts', content: 'export const value = 1;' },
    ]);

    expect(findCircularDependencies(buildDependencyGraph(relationships))).toEqual([]);
    expect(findCircularDependencies(buildDependencyGraph([]))).toEqual([]);
  });
});
