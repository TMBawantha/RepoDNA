import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderFileTree } from '../../../src/modules/repository/render-file-tree';

class TestElement extends EventTarget {
  children: TestElement[] = [];
  textContent = '';
  open = false;
  tagName: string;

  constructor(tag: string) {
    super();
    this.tagName = tag.toUpperCase();
  }

  get childElementCount() {
    return this.children.length;
  }

  append(child: TestElement) {
    this.children.push(child);
  }
}

describe('renderFileTree', () => {
  beforeEach(() => {
    vi.stubGlobal('document', { createElement: (tag: string) => new TestElement(tag) });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('returns an empty list for an empty tree', () => {
    const list = renderFileTree([]);
    expect(list.tagName).toBe('UL');
    expect(list.childElementCount).toBe(0);
  });

  it('labels files, empty directories and submodules in order', () => {
    const list = renderFileTree([
      { kind: 'file', name: 'README.md' },
      { kind: 'directory', name: 'src', children: [] },
      { kind: 'submodule', name: 'vendor' },
    ]);

    expect(Array.from(list.children, (item) => item.textContent)).toEqual([
      'README.md',
      'src/',
      'vendor (submodule)',
    ]);
  });

  it('renders a directory once on first expansion and reuses its list', () => {
    const list = renderFileTree([
      { kind: 'directory', name: 'src', children: [{ kind: 'file', name: 'index.ts' }] },
    ]);
    const directory = list.children[0].children[0] as HTMLDetailsElement;
    expect(directory.tagName).toBe('DETAILS');
    expect(directory.children[0].tagName).toBe('SUMMARY');
    expect(directory.children[0].textContent).toBe('src/');
    expect(directory.childElementCount).toBe(1);

    directory.dispatchEvent(new Event('toggle'));
    expect(directory.childElementCount).toBe(1);

    directory.open = true;
    directory.dispatchEvent(new Event('toggle'));
    const nested = directory.children[1];
    expect(nested.tagName).toBe('UL');
    expect(nested.children[0].textContent).toBe('index.ts');

    directory.open = false;
    directory.dispatchEvent(new Event('toggle'));
    directory.open = true;
    directory.dispatchEvent(new Event('toggle'));
    expect(directory.childElementCount).toBe(2);
    expect(directory.children[1]).toBe(nested);
  });
});
