import type { DependencyGraph } from '../analysis/dependency-graph';
import { findCircularDependencies } from '../analysis/circular-dependencies';

export interface GraphViewNode {
  path: string;
  x: number;
  y: number;
  inCycle: boolean;
}

export interface GraphViewEdge {
  sourcePath: string;
  targetPath: string;
}

export interface DependencyGraphView {
  width: number;
  height: number;
  nodes: GraphViewNode[];
  edges: GraphViewEdge[];
}

const COLUMN_WIDTH = 240;
const ROW_HEIGHT = 64;
const MARGIN_X = 100;
const MARGIN_Y = 40;

function comparePaths(a: string, b: string): number {
  if (a < b) return -1;
  if (a > b) return 1;
  return 0;
}

function depthOf(
  path: string,
  importedBy: ReadonlyMap<string, string[]>,
  memo: Map<string, number>,
  visiting: Set<string>,
): number {
  const cached = memo.get(path);
  if (cached !== undefined) return cached;
  if (visiting.has(path)) return 0;
  visiting.add(path);
  let depth = 0;
  for (const importer of importedBy.get(path) ?? []) {
    depth = Math.max(depth, depthOf(importer, importedBy, memo, visiting) + 1);
  }
  visiting.delete(path);
  memo.set(path, depth);
  return depth;
}

export function layoutDependencyGraph(graph: DependencyGraph): DependencyGraphView {
  const importedBy = new Map<string, string[]>();
  for (const { path } of graph.nodes) importedBy.set(path, []);
  for (const edge of graph.edges) importedBy.get(edge.targetPath)?.push(edge.sourcePath);

  const cycles = new Set(findCircularDependencies(graph).flat());
  const memo = new Map<string, number>();
  const depths = new Map<string, number>();
  for (const { path } of graph.nodes) {
    depths.set(path, depthOf(path, importedBy, memo, new Set()));
  }

  const columns = new Map<number, string[]>();
  for (const { path } of graph.nodes) {
    const depth = depths.get(path) ?? 0;
    const column = columns.get(depth) ?? [];
    column.push(path);
    columns.set(depth, column);
  }

  const maxDepth = Math.max(0, ...columns.keys());
  const columnCount = maxDepth + 1;
  const tallest = Math.max(1, ...[...columns.values()].map((column) => column.length));
  const width = MARGIN_X * 2 + Math.max(0, columnCount - 1) * COLUMN_WIDTH;
  const height = MARGIN_Y * 2 + Math.max(0, tallest - 1) * ROW_HEIGHT;

  const positions = new Map<string, { x: number; y: number }>();
  for (const [depth, paths] of [...columns.entries()].sort(([a], [b]) => a - b)) {
    const ordered = [...paths].sort(comparePaths);
    const top = (height - (ordered.length - 1) * ROW_HEIGHT) / 2;
    ordered.forEach((path, row) => {
      positions.set(path, { x: MARGIN_X + depth * COLUMN_WIDTH, y: top + row * ROW_HEIGHT });
    });
  }

  const nodes = [...graph.nodes]
    .map(({ path }) => path)
    .sort(comparePaths)
    .map((path) => ({
      path,
      x: positions.get(path)?.x ?? MARGIN_X,
      y: positions.get(path)?.y ?? MARGIN_Y,
      inCycle: cycles.has(path),
    }));
  const edges = [...graph.edges]
    .sort(
      (a, b) =>
        comparePaths(a.sourcePath, b.sourcePath) || comparePaths(a.targetPath, b.targetPath),
    )
    .map(({ sourcePath, targetPath }) => ({ sourcePath, targetPath }));

  return { width, height, nodes, edges };
}

export function dependencyEdgePath(from: GraphViewNode, to: GraphViewNode): string {
  if (from.path === to.path) {
    // Join two points just inside the 8px node with the long arc above it, clear of the label.
    return `M ${from.x - 6} ${from.y - 5} a 10 10 0 1 1 12 0`;
  }
  return `M ${from.x} ${from.y} L ${to.x} ${to.y}`;
}

export function neighborsOf(view: DependencyGraphView, path: string): Set<string> {
  const neighbors = new Set<string>([path]);
  for (const edge of view.edges) {
    if (edge.sourcePath === path) neighbors.add(edge.targetPath);
    if (edge.targetPath === path) neighbors.add(edge.sourcePath);
  }
  return neighbors;
}
