const cache = new Map();

function load(path) {
  if (!cache.has(path)) {
    const job = fetch('/reading/' + path).then(async response => {
      if (!response.ok) throw new Error("Bacaan belum tersedia. Coba lagi nanti.");
      if (!path.endsWith('.gz')) return response.json();
      const bytes = new Uint8Array(await response.arrayBuffer());
      // Some CDNs already decompress the response.
      const stream = new Blob([bytes]).stream();
      return new Response(bytes[0] === 31 ? stream.pipeThrough(new DecompressionStream('gzip')) : stream).json();
    }).catch(error => {
      cache.delete(path);
      throw error;
    });
    if (cache.size >= 12) cache.delete(cache.keys().next().value);
    cache.set(path, job);
  }
  return cache.get(path);
}

export async function staticBooks(path) {
  const { pathname, searchParams } = new URL(path, 'https://libris.invalid');
  const catalog = await load('catalog.json');
  if (pathname === '/books') return { data: catalog, meta: { last_page: 1 } };
  const book = catalog.find(b => b.id === Number(pathname.split('/')[2]));
  if (!book) throw new Error('Buku tidak ditemukan.');
  if (!pathname.endsWith('/read')) return { data: book };
  if (book.audioOnly) throw new Error('Edisi ini hanya tersedia dalam format audio di Project Gutenberg.');
  const dir = book.gutenbergId + '/';
  const info = await load(dir + 'info.json');
  const page = Math.min(info.pages, Math.max(1, Number(searchParams.get('page')) || 1));
  const count = Math.min(12, Math.max(1, Number(searchParams.get('count')) || 1));
  const first = Math.floor((page - 1) / 256);
  const offset = (page - 1) % 256;
  const leaves = (await load(dir + first + '.gz')).slice(offset, offset + count);
  if (leaves.length < count && page + leaves.length <= info.pages) {
    leaves.push(...(await load(dir + (first + 1) + '.gz')).slice(0, count - leaves.length));
  }
  return { ...info, title: book.title, author: book.author, page, leaves, paragraphs: leaves[0] };
}
