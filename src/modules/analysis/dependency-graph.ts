import type { ImportRelationship } from './import-analysis';

export interface DependencyGraphNode {
  path: string;
}

export interface DependencyGraphEdge {
  sourcePath: string;
  targetPath: string;
}

export interface DependencyGraph {
  nodes: DependencyGraphNode[];
  edges: DependencyGraphEdge[];
  externalCount: number;
  unresolvedCount: number;
}

function comparePaths(a: string, b: string): number {
  if (a < b) return -1;
  if (a > b) return 1;
  return 0;
}

export function buildDependencyGraph(
  relationships: readonly ImportRelationship[],
  knownPaths: Iterable<string> = [],
): DependencyGraph {
  const paths = new Set<string>(knownPaths);
  let externalCount = 0;
  let unresolvedCount = 0;
  const seenEdges = new Set<string>();
  const edges: DependencyGraphEdge[] = [];

  for (const relationship of relationships) {
    paths.add(relationship.sourcePath);
    if (relationship.kind === 'internal') {
      paths.add(relationship.targetPath);
      const key = JSON.stringify([relationship.sourcePath, relationship.targetPath]);
      if (!seenEdges.has(key)) {
        seenEdges.add(key);
        edges.push({
          sourcePath: relationship.sourcePath,
          targetPath: relationship.targetPath,
        });
      }
    } else if (relationship.kind === 'external') {
      externalCount += 1;
    } else {
      unresolvedCount += 1;
    }
  }

  const nodes = [...paths].sort(comparePaths).map((path) => ({ path }));
  edges.sort(
    (a, b) => comparePaths(a.sourcePath, b.sourcePath) || comparePaths(a.targetPath, b.targetPath),
  );

  return { nodes, edges, externalCount, unresolvedCount };
}
