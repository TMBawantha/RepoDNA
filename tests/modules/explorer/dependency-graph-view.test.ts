import { describe, expect, it } from 'vitest';
import { buildDependencyGraph } from '../../../src/modules/analysis/dependency-graph';
import { analyzeImports } from '../../../src/modules/analysis/import-analysis';
import {
  dependencyEdgePath,
  layoutDependencyGraph,
  neighborsOf,
} from '../../../src/modules/explorer/dependency-graph-view';

describe('dependencyEdgePath', () => {
  it('draws a loop above a self-importing file', () => {
    const imports = analyzeImports([{ path: 'self.ts', content: 'import "./self";' }]);
    const view = layoutDependencyGraph(buildDependencyGraph(imports));
    const [node] = view.nodes;
    expect(view.edges).toEqual([{ sourcePath: node.path, targetPath: node.path }]);
    expect(dependencyEdgePath(node, node)).toBe(`M ${node.x - 6} ${node.y - 5} a 10 10 0 1 1 12 0`);
  });

  it('keeps a straight line between different files in a cycle', () => {
    const from = { path: 'a.ts', x: 100, y: 40, inCycle: true };
    const to = { path: 'b.ts', x: 340, y: 40, inCycle: true };
    expect(dependencyEdgePath(from, to)).toBe('M 100 40 L 340 40');
  });
});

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
