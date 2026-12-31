export function pathMatcher(query: string) {
  const term = query.trim().toLowerCase();
  return (path: string) => path.toLowerCase().includes(term);
}

export function attachPathFilter(container: Element) {
  if (container.querySelector(':scope > [data-path-filter]')) return;

  const rows = Array.from(container.querySelectorAll('details'), (row) => ({
    row,
    path: row.dataset.path ?? '',
  }));
  if (!rows.length) return;

  const label = document.createElement('label');
  label.dataset.pathFilter = '';
  label.className = 'block font-medium text-slate-900';
  label.textContent = 'Filter by file path';
  const input = document.createElement('input');
  input.type = 'search';
  input.placeholder = 'e.g. src/modules/';
  input.className = 'mt-1 block w-full rounded border border-slate-300 p-2 font-normal';
  label.append(input);
  const result = document.createElement('output');
  result.className = 'block text-slate-600';
  const clear = document.createElement('button');
  clear.type = 'button';
  clear.textContent = 'Clear filter';
  clear.className = 'text-indigo-700 underline disabled:hidden';

  function update() {
    const matches = pathMatcher(input.value);
    let count = 0;
    for (const { row, path } of rows) {
      row.hidden = !matches(path);
      if (!row.hidden) count++;
    }
    result.textContent = count
      ? `${count} of ${rows.length} files`
      : 'No matching files. Try another path.';
    clear.disabled = !input.value;
  }
  input.addEventListener('input', update);
  clear.addEventListener('click', () => {
    input.value = '';
    update();
    input.focus();
  });
  update();
  container.prepend(label, result, clear);
}
