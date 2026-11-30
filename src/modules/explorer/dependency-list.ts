import type { DependencyGraph } from '../analysis/dependency-graph';

export interface FileDependencySummary {
  path: string;
  imports: string[];
  importedBy: string[];
}

export function summarizeFileDependencies(graph: DependencyGraph): FileDependencySummary[] {
  const imports = new Map<string, Set<string>>();
  const importedBy = new Map<string, Set<string>>();

  for (const { path } of graph.nodes) {
    imports.set(path, new Set());
    importedBy.set(path, new Set());
  }

  for (const edge of graph.edges) {
    imports.get(edge.sourcePath)?.add(edge.targetPath);
    importedBy.get(edge.targetPath)?.add(edge.sourcePath);
  }

  return [...graph.nodes]
    .map(({ path }) => path)
    .sort()
    .map((path) => ({
      path,
      imports: [...(imports.get(path) ?? [])].sort(),
      importedBy: [...(importedBy.get(path) ?? [])].sort(),
    }));
}
