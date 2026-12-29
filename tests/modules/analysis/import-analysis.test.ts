import { describe, expect, it } from 'vitest';
import { analyzeImports } from '../../../src/modules/analysis';

describe('analyzeImports', () => {
  it('skips unterminated specifiers while keeping valid imports', () => {
    const targets = (content: string) =>
      analyzeImports([{ path: 'a.ts', content }], ['b.ts', 'c.ts']).map((entry) =>
        entry.kind === 'internal' ? entry.targetPath : entry.kind,
      );

    expect(targets("import './b\nimport './c'")).toEqual(['c.ts']);
    expect(targets("import './b'\nimport './c'")).toEqual(['b.ts', 'c.ts']);
  });

  it('resolves module substitutions after exact files and before indexes', () => {
    const source = {
      path: 'a.ts',
      content: "import './b.mjs'; import './c.cjs'; import './d.mjs'; import './e/';",
    };
    expect(
      analyzeImports(
        [source],
        ['b.mts', 'b.mjs/index.ts', 'c.cts', 'd.mjs', 'd.mts', 'e/index.cjs'],
      ),
    ).toMatchObject(
      ['b.mts', 'c.cts', 'd.mjs', 'e/index.cjs'].map((targetPath) => ({
        kind: 'internal',
        targetPath,
      })),
    );
  });
  it('tracks import-equals module references and skips namespace aliases', () => {
    const content = [
      'import lib = require("./lib");',
      'import pkg = require("pkg");',
      'import missing = require("./missing");',
      'import alias = lib.member;',
    ].join('\n');
    const sourcePath = 'main.ts';
    const base = { sourcePath, syntax: 'import' };
    expect(analyzeImports([{ path: sourcePath, content }], ['lib.ts'])).toEqual([
      { ...base, specifier: './lib', kind: 'internal', targetPath: 'lib.ts' },
      { ...base, specifier: 'pkg', kind: 'external' },
      { ...base, specifier: './missing', kind: 'unresolved' },
    ]);
  });
  it('checks script-named directories after sibling substitutions miss', () => {
    const source = { path: 'a.ts', content: "import './theme.js'; export * from './ui.jsx';" };
    const paths = ['theme.js/index.ts', 'ui.jsx/index.tsx'];

    expect(analyzeImports([source], paths)).toMatchObject([
      { kind: 'internal', targetPath: paths[0] },
      { kind: 'internal', targetPath: paths[1] },
    ]);
    expect(analyzeImports([source], [...paths, 'theme.ts'])[0]).toMatchObject({
      targetPath: 'theme.ts',
    });
    expect(analyzeImports([source], ['theme.js.ts'])[0].kind).toBe('unresolved');
  });

  it('extracts declarations and ignores comments, strings, local exports, and dynamic imports', () => {
    const results = analyzeImports([
      {
        path: 'src/main.ts',
        content: [
          '// import "comment";',
          'const text = "import \\"example\\"";',
          'export { text };',
          'import("dynamic");',
          'require("commonjs");',
          'import type { Options } from',
          '  "./options";',
          'import "./startup";',
          'export { handler } from "./handler.js";',
          'export * from "external-package";',
        ].join('\n'),
      },
      { path: 'src/options.ts', content: 'export interface Options {}' },
      { path: 'src/startup.ts', content: 'export {};' },
      { path: 'src/handler.ts', content: 'export const handler = () => {};' },
    ]);

    expect(results).toEqual([
      {
        sourcePath: 'src/main.ts',
        specifier: './options',
        syntax: 'import',
        kind: 'internal',
        targetPath: 'src/options.ts',
      },
      {
        sourcePath: 'src/main.ts',
        specifier: './startup',
        syntax: 'import',
        kind: 'internal',
        targetPath: 'src/startup.ts',
      },
      {
        sourcePath: 'src/main.ts',
        specifier: './handler.js',
        syntax: 're-export',
        kind: 'internal',
        targetPath: 'src/handler.ts',
      },
      {
        sourcePath: 'src/main.ts',
        specifier: 'external-package',
        syntax: 're-export',
        kind: 'external',
      },
    ]);
  });

  it('resolves parent paths, explicit extensions, and directory indexes against known paths', () => {
    expect(
      analyzeImports(
        [
          {
            path: 'src/ui/Page.jsx',
            content:
              'import "../config.json"; import "../lib/"; import "../exact.js"; import "..";',
          },
        ],
        ['src/config.json', 'src/lib/index.ts', 'src/exact.js', 'src/exact.ts', 'src/index.js'],
      ),
    ).toMatchObject([
      { kind: 'internal', targetPath: 'src/config.json' },
      { kind: 'internal', targetPath: 'src/lib/index.ts' },
      { kind: 'internal', targetPath: 'src/exact.js' },
      { kind: 'internal', targetPath: 'src/index.js' },
    ]);
  });

  it('preserves missing and out-of-root imports and separates non-relative specifiers', () => {
    expect(
      analyzeImports(
        [
          {
            path: 'src/main.tsx',
            content:
              'import "./missing"; import "../../outside"; import "node:fs"; import "@/alias";',
          },
        ],
        ['outside.ts'],
      ),
    ).toMatchObject([
      { specifier: './missing', kind: 'unresolved' },
      { specifier: '../../outside', kind: 'unresolved' },
      { specifier: 'node:fs', kind: 'external' },
      { specifier: '@/alias', kind: 'external' },
    ]);
  });

  it('returns no relationships for empty input', () => {
    expect(analyzeImports([])).toEqual([]);
  });
});
