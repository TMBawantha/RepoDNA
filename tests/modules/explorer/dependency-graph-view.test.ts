import { describe, expect, it } from 'vitest';
import { buildDependencyGraph } from '../../../src/modules/analysis/dependency-graph';
import { analyzeImports } from '../../../src/modules/analysis/import-analysis';
import {
  layoutDependencyGraph,
  neighborsOf,
} from '../../../src/modules/explorer/dependency-graph-view';

describe('layoutDependencyGraph', () => {
  it('places importers left of their dependencies in deterministic columns', () => {
    const relationships = analyzeImports([
      { path: 'src/a.ts', content: 'import "./b";' },
      { path: 'src/b.ts', content: 'import "./c";' },
      { path: 'src/c.ts', content: 'export const value = 1;' },
    ]);
    const view = layoutDependencyGraph(buildDependencyGraph(relationships));

    const byPath = new Map(view.nodes.map((node) => [node.path, node]));
    expect(byPath.get('src/a.ts')?.x).toBeLessThan(byPath.get('src/b.ts')?.x ?? 0);
    expect(byPath.get('src/b.ts')?.x).toBeLessThan(byPath.get('src/c.ts')?.x ?? 0);
    expect(view.nodes.map((node) => node.path)).toEqual(['src/a.ts', 'src/b.ts', 'src/c.ts']);
    for (const node of view.nodes) {
      expect(node.x).toBeGreaterThanOrEqual(0);
      expect(node.y).toBeGreaterThanOrEqual(0);
      expect(node.x).toBeLessThanOrEqual(view.width);
      expect(node.y).toBeLessThanOrEqual(view.height);
    }
  });

  it('flags cycle members and resolves neighborhoods', () => {
    const relationships = analyzeImports([
      { path: 'src/a.ts', content: 'import "./b";' },
      { path: 'src/b.ts', content: 'import "./a";' },
      { path: 'src/lonely.ts', content: 'export const value = 1;' },
    ]);
    const view = layoutDependencyGraph(buildDependencyGraph(relationships, ['src/lonely.ts']));

    const byPath = new Map(view.nodes.map((node) => [node.path, node]));
    expect(byPath.get('src/a.ts')?.inCycle).toBe(true);
    expect(byPath.get('src/b.ts')?.inCycle).toBe(true);
    expect(byPath.get('src/lonely.ts')?.inCycle).toBe(false);
    expect(neighborsOf(view, 'src/a.ts')).toEqual(new Set(['src/a.ts', 'src/b.ts']));
    expect(neighborsOf(view, 'src/lonely.ts')).toEqual(new Set(['src/lonely.ts']));
  });

  it('produces an empty view for an empty graph', () => {
    expect(layoutDependencyGraph(buildDependencyGraph([]))).toEqual({
      width: 200,
      height: 80,
      nodes: [],
      edges: [],
    });
  });
});
