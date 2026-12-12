import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';

const root = process.cwd();

function read(path: string): string {
  return readFileSync(join(root, path), 'utf8');
}

test('the all-posts index is composed only from reusable paper and blog lists', () => {
  const rootPage = read('src/pages/posts.astro');
  const localePage = read('src/pages/[lang]/posts.astro');
  const pageChrome = read('src/components/personal/PageChrome.astro');
  const skyPage = read('src/components/sky/SkyPage.astro');

  assert.match(rootPage, /<PaperList\b/);
  assert.match(rootPage, /<BlogList\b/);
  assert.match(rootPage, /data-pagefind-ignore="all"/);
  assert.match(rootPage, /showDescription=\{false\}/);
  assert.match(pageChrome, /showDescription\?: boolean/);
  assert.match(pageChrome, /showDescription = true/);
  assert.match(skyPage, /description=\{showDescription \? description : undefined\}/);
  assert.doesNotMatch(rootPage, /PostList|getCollection\(['"]blog['"]\)/);
  assert.match(localePage, /<PostsPage locale=\{locale\}/);
});

test('the homepage preserves bilingual feature copy and uses an English sharing card', () => {
  const home = read('src/pages/index.astro');
  const siteConfig = read('config/site.yaml');
  const galaxyFlight = read('src/components/home/GalaxyFlight.astro');
  const quotes = [
    '证明抵达纸页尽头，求解的人仍独自站在未知之前。',
    '字句一行行亮起，回应它们的始终只有深夜。',
    '照片替世界保存了光，镜头之外却只剩漫长的寂静。',
    '日子从身旁缓慢经过，无人知晓那些未说出口的心事。',
    'The proof reaches the end of the page; the one seeking answers still stands alone before the unknown.',
    'Lines of words light up one by one; only the night ever answers.',
    'Photographs keep the world’s light; beyond the frame, only a long silence remains.',
    'Days pass slowly by; no one knows the thoughts that were never spoken.',
  ];

  for (const quote of quotes) assert.ok(galaxyFlight.includes(quote), quote);
  assert.match(home, /<GalaxyFlight locale=\{locale\} \/>/);
  assert.ok(home.includes("const browserTitle = 'Pyuyi’s Home';"));
  assert.match(home, /title=\{browserTitle\}/);
  assert.match(home, /const shareTitle = 'Pyuyi’s Microcosm';/);
  assert.match(home, /description=\{shareDescription\}/);
  assert.match(home, /openGraph=\{\{\s*title: shareTitle,\s*image: siteConfig\.homeOgImage,\s*imageAlt: shareImageAlt,/);
  assert.match(siteConfig, /homeOgImage: \/og-home-share\.webp/);
});

test('aggregate content contains three papers and twelve bilingual blog articles', () => {
  const paperDirectories = readdirSync(join(root, 'src/content/papers'), { withFileTypes: true }).filter((entry) =>
    entry.isDirectory(),
  );
  const blogs = readdirSync(join(root, 'src/content/blogs'))
    .filter((name) => /\.mdx?$/.test(name))
    .sort();
  assert.deepEqual(paperDirectories.map((entry) => entry.name).sort(), [
    'bernstein-transfers-greedy-records',
    'cycle-decorated-ribbon-complexes',
    'horizon-uniform-sensitivity',
  ]);
  assert.deepEqual(blogs, [
    'agent-layered-memory-en.md',
    'agent-layered-memory-zh.md',
    'agent-memory-security-en.md',
    'agent-memory-security-zh.md',
    'attention-as-spiking-dynamics-en.md',
    'attention-as-spiking-dynamics-zh.md',
    'irrational-encoding-agent-memory-en.md',
    'irrational-encoding-agent-memory-zh.md',
    'llm-sampling-energy-view-en.md',
    'llm-sampling-energy-view-zh.md',
    'monte-carlo-control-natural-starts-en.md',
    'monte-carlo-control-natural-starts-zh.md',
    'multi-agent-cooperation-en.md',
    'multi-agent-cooperation-zh.md',
    'physics-of-deep-learning-free-energy-en.md',
    'physics-of-deep-learning-free-energy-zh.md',
    'potential-functions-latent-topology-en.md',
    'potential-functions-latent-topology-zh.md',
    'raptor-graphrag-hierarchy-en.md',
    'raptor-graphrag-hierarchy-zh.md',
    'sgd-zigzag-posets-en.md',
    'sgd-zigzag-posets-zh.md',
    'workflow-to-agent-harness-en.md',
    'workflow-to-agent-harness-zh.md',
  ]);
});

test('legacy sample posts and their CMS collection are removed', () => {
  for (const file of ['welcome.md', 'site-capabilities.md', 'latex-publishing.md', 'watchlist-notes.md']) {
    assert.equal(existsSync(join(root, 'src/content/blog', file)), false);
  }

  const contentConfig = read('src/content.config.ts');
  const pagesCms = read('.pages.yml');
  assert.doesNotMatch(contentConfig, /\bblog\s*:/);
  assert.doesNotMatch(pagesCms, /- name: posts\b/);
  assert.match(pagesCms, /- name: blogs\b/);
  assert.doesNotMatch(pagesCms, /- name: blogSites\b/);
});

test('aggregate RSS uses stable paper and translated-blog GUID namespaces with publication dates', () => {
  const rssItems = read('src/lib/rss-items.ts');
  assert.match(rssItems, /paper:\$\{escapeHtml\(paper\.id\)\}/);
  assert.match(rssItems, /blog:\$\{escapeHtml\(entry\.data\.translationKey\)\}/);

  const blogObject = rssItems.slice(rssItems.indexOf('const blogItems'));
  assert.match(blogObject, /pubDate: entry\.data\.publishedAt/);
  assert.match(blogObject, /`\/blogs\/\$\{entry\.data\.routeSlug\}`/);
});
