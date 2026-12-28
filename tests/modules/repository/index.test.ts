import { describe, expect, it } from 'vitest';
import { parseRepositoryUrl } from '../../../src/modules/repository';

describe('parseRepositoryUrl', () => {
  const url = 'https://github.com/owner/repo';

  it.each(['#readme', '/#installation', '.git#usage'])(
    'ignores a root fragment in %s',
    (suffix) => {
      expect(parseRepositoryUrl(url + suffix)).toEqual({ owner: 'owner', name: 'repo', url });
    },
  );

  it.each([url + '/issues#top', 'https://example.org/#' + url, url + '%23readme'])(
    'still rejects %s',
    (input) => {
      expect(parseRepositoryUrl(input)).toBeNull();
    },
  );
});
