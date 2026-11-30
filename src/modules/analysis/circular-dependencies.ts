import type { DependencyGraph } from './dependency-graph';

function comparePaths(a: string, b: string): number {
  if (a < b) return -1;
  if (a > b) return 1;
  return 0;
}

export function findCircularDependencies(graph: DependencyGraph): string[][] {
  const outgoing = new Map<string, string[]>();
  for (const { path } of graph.nodes) outgoing.set(path, []);
  for (const edge of graph.edges) outgoing.get(edge.sourcePath)?.push(edge.targetPath);

  const indexOf = new Map<string, number>();
  const lowLink = new Map<string, number>();
  const onStack = new Set<string>();
  const stack: string[] = [];
  const cycles: string[][] = [];
  let nextIndex = 0;

  function strongConnect(node: string): void {
    indexOf.set(node, nextIndex);
    lowLink.set(node, nextIndex);
    nextIndex += 1;
    stack.push(node);
    onStack.add(node);

    for (const target of outgoing.get(node) ?? []) {
      if (!indexOf.has(target)) {
        strongConnect(target);
        lowLink.set(node, Math.min(lowLink.get(node) ?? 0, lowLink.get(target) ?? 0));
      } else if (onStack.has(target)) {
        lowLink.set(node, Math.min(lowLink.get(node) ?? 0, indexOf.get(target) ?? 0));
      }
    }

    if (lowLink.get(node) === indexOf.get(node)) {
      const component: string[] = [];
      let member: string | undefined;
      do {
        member = stack.pop();
        if (member !== undefined) {
          onStack.delete(member);
          component.push(member);
        }
      } while (member !== undefined && member !== node);
      if (component.length > 1) {
        cycles.push(component.sort(comparePaths));
      }
    }
  }

  for (const { path } of graph.nodes) {
    if (!indexOf.has(path)) strongConnect(path);
  }

  const selfImports = graph.edges
    .filter((edge) => edge.sourcePath === edge.targetPath)
    .map((edge) => edge.sourcePath)
    .filter((path) => !cycles.some((cycle) => cycle.includes(path)))
    .map((path) => [path]);

  return [...cycles, ...selfImports].sort((a, b) => comparePaths(a[0] ?? '', b[0] ?? ''));
}
