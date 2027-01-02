import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';

const root = new URL('..', import.meta.url);
const prompts = JSON.parse(await readFile(new URL('data/prompts.json', root), 'utf8'));
let multimodelCases = [];
try {
  multimodelCases = JSON.parse(await readFile(new URL('data/multimodel-3d.json', root), 'utf8'));
} catch {
  multimodelCases = [];
}
let interactiveDemos = [];
try {
  interactiveDemos = JSON.parse(await readFile(new URL('data/interactive-3d.json', root), 'utf8'));
} catch {
  interactiveDemos = [];
}
const PAGES_URL = 'https://beatapi.github.io/awesome-3d-prompts/';
const detailsDir = new URL('details/', root);
const multimodelDetailsDir = new URL('details/multimodel/', root);
const catalogDir = new URL('catalog/', root);
const videoCount = prompts.filter((item) => item.result.media_type === 'video').length;
const imageCount = prompts.length - videoCount;
const fidelityCounts = Object.groupBy(prompts, (item) => item.instruction.fidelity);
const publicPromptCount = prompts.length >= 300 ? '300+' : `${prompts.length}`;

const categoryOrder = [
  'blender-scenes',
  'web-3d',
  'game-engines',
  'product-visualization',
  'cad-3d-printing',
  '3d-workflow',
];

const copy = {
  en: {
    title: 'Awesome GPT-6 Astra 3D Prompts',
    description: `${publicPromptCount} hand-reviewed, source-backed GPT-6 Astra 3D prompts and stated instructions for Blender, Three.js, WebGL, games, CAD, product visualization, and agent workflows—with visual results and creator attribution.`,
    browse: `Browse all ${publicPromptCount} prompts`,
    api: 'Use GPT-6 Astra via API',
    language: '中文说明',
    contribute: 'Contribute a prompt',
    explore: 'Explore by workflow',
    gallery: 'Featured 36',
    prompt: 'Prompt',
    model: 'Model',
    engine: 'Engine',
    fidelity: 'Prompt fidelity',
    source: 'Source',
    stats: `${publicPromptCount} source-backed cases · ${categoryOrder.length} workflows · ${videoCount} WebM videos · ${imageCount} WebP images · ${fidelityCounts.exact?.length ?? 0} verbatim · ${fidelityCounts['creator-stated']?.length ?? 0} creator-stated · ${fidelityCounts['source-stated']?.length ?? 0} source-stated`,
    original: 'Original post and result',
    detail: 'Full evidence and rights notes',
    categories: {
      'blender-scenes': 'Blender Scenes',
      'web-3d': 'Web 3D',
      'game-engines': 'Game Engines',
      'product-visualization': 'Product Visualization',
      'cad-3d-printing': 'CAD & 3D Printing',
      '3d-workflow': 'Agent Workflows',
    },
  },
  zh: {
    title: 'Awesome GPT-6 Astra 3D Prompts 中文版',
    description: `${publicPromptCount} 条经过人工审核、可追溯 X 来源的 GPT-6 Astra 3D Prompt 与明确陈述的制作指令，覆盖 Blender、Three.js、WebGL、游戏、CAD、产品可视化和 Agent 工作流，并展示真实结果与作者署名。`,
    browse: `浏览全部 ${publicPromptCount} 条 Prompt`,
    api: '通过 API 使用 GPT-6 Astra',
    language: 'English',
    contribute: '贡献 Prompt',
    explore: '按工作流浏览',
    gallery: '精选 36 条',
    prompt: 'Prompt',
    model: '模型',
    engine: '引擎',
    fidelity: 'Prompt 类型',
    source: '来源',
    stats: `${publicPromptCount} 条来源可追溯案例 · ${categoryOrder.length} 类工作流 · ${videoCount} 段 WebM 视频 · ${imageCount} 张 WebP 图片 · ${fidelityCounts.exact?.length ?? 0} 条逐字原文 · ${fidelityCounts['creator-stated']?.length ?? 0} 条作者陈述 · ${fidelityCounts['source-stated']?.length ?? 0} 条来源陈述`,
    original: '原始帖子与结果',
    detail: '完整证据与版权说明',
    categories: {
      'blender-scenes': 'Blender 场景',
      'web-3d': 'Web 3D',
      'game-engines': '游戏引擎',
      'product-visualization': '产品可视化',
      'cad-3d-printing': 'CAD 与 3D 打印',
      '3d-workflow': 'Agent 工作流',
    },
  },
};

const categories = new Map(categoryOrder.map((category) => [category, []]));
for (const prompt of prompts) {
  const values = categories.get(prompt.category) ?? [];
  values.push(prompt);
  categories.set(prompt.category, values);
}
const featuredPrompts = categoryOrder.flatMap((category) => categories.get(category).slice(0, 6));

function previewPath(item) {
  return item.result.preview_public_url;
}

function escapeHtml(value) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function excerpt(value, maxLength = 180) {
  const compact = value.replaceAll(/\s+/g, ' ').trim();
  if (compact.length <= maxLength) return compact;
  return `${compact.slice(0, maxLength - 1).trimEnd()}…`;
}

function categoryNavigation(language) {
  const labels = copy[language];
  return categoryOrder
    .map((category) => `[${labels.categories[category]} (${categories.get(category).length})](catalog/${category}.md)`)
    .join(' · ');
}

function formatLikes(n = 0) {
  if (!n || n <= 0) return '';
  if (n >= 1000) return `♥ ${(n / 1000).toFixed(1)}k`;
  return `♥ ${n}`;
}

function renderInteractiveSection(language) {
  if (!interactiveDemos.length) return '';
  const isZh = language === 'zh';
  const rows = [];
  for (let i = 0; i < interactiveDemos.length; i += 3) {
    const chunk = interactiveDemos.slice(i, i + 3);
    const tds = chunk.map((d) => {
      const title = isZh ? (d.titleZh || d.title) : d.title;
      const summary = isZh ? (d.summaryZh || d.summary) : d.summary;
      const imgUrl = d.mediaUrl || d.localPreview;
      return `<td width="33%" valign="top">\n<a href="${escapeHtml(d.demoUrl)}"><img src="${escapeHtml(imgUrl)}" alt="${escapeHtml(title)}" width="100%"></a><br>\n<b><a href="${escapeHtml(d.demoUrl)}">${escapeHtml(title)}</a></b><br>\n<sub>${escapeHtml(d.modelLabel)} · ${isZh ? '浏览器直接旋转交互' : 'Live 3D Orbit'}</sub><br>\n<sub>${escapeHtml(summary)}</sub><br>\n<sub><a href="${escapeHtml(d.demoUrl)}"><b>🧊 ${isZh ? '点击直接把玩 3D' : 'Open Live 3D'}</b></a> · <a href="${PAGES_URL}?prompt=${escapeHtml(d.slug)}"><b>✨ ${isZh ? '免费 Prompt' : 'Free Prompt'}</b></a></sub>\n</td>`;
    });
    while (tds.length < 3) tds.push('<td width="33%" valign="top"></td>');
    rows.push(`<tr>\n${tds.join('\n')}\n</tr>`);
  }
  return [
    isZh
      ? `## 🧊 点开即玩：${interactiveDemos.length} 个浏览器实时 3D 交互场景（BeatAPI 3D Lab）`
      : `## 🧊 Live Interactive 3D Demos in Your Browser (${interactiveDemos.length} Self-Hosted Scenes)`,
    '',
    isZh
      ? `无需安装、不跳外站，点击任意卡片即可在 **[BeatAPI 3D Lab](${PAGES_URL})** 中拖拽旋转、缩放并免费复制 Prompt：`
      : `Drag to orbit, scroll to zoom, and copy every prompt for free in **[BeatAPI 3D Lab](${PAGES_URL})** — hosted on GitHub Pages with previews on \`media.beatapi.io\`:`,
    '',
    `<table>\n${rows.join('\n')}\n</table>`,
    '',
  ].join('\n');
}

function renderMultimodelSection(language) {
  if (!multimodelCases.length) return '';
  const isZh = language === 'zh';
  const groups = [
    { id: 'claude-fable-5-2', en: 'Claude Fable 5.2 — Viral 3D Worlds & Games', zh: 'Claude Fable 5.2 — 爆款 3D 世界与场景', apiUrl: 'https://beatapi.io/claude-fable-5-2-api' },
    { id: 'gpt-6-2-astra', en: 'GPT-6.2 Astra — High-Precision 3D & WebGL', zh: 'GPT-6.2 Astra — 高精度 3D 与 WebGL', apiUrl: 'https://beatapi.io/gpt-6-2-astra-api' },
    { id: 'gemini-4', en: 'Gemini 4 Neon / Carbon — Spatial 3D & Voxel Worlds', zh: 'Gemini 4 Neon / Carbon — 空间 3D 与体素世界', apiUrl: 'https://beatapi.io/gemini-4-neon-api' },
    { id: 'claude-opus-5-5', en: 'Claude Opus 5.5 — Three.js & Interactive 3D', zh: 'Claude Opus 5.5 — Three.js 与交互式 3D', apiUrl: 'https://beatapi.io/claude-opus-5-5-api' },
  ];
  const out = [
    isZh
      ? `## 🔥 多模型高赞 3D 精选（新增 ${multimodelCases.length} 条 · media.beatapi.io 托管）`
      : `## 🔥 High-Heat Multi-Model 3D Showcases (+${multimodelCases.length} Cases on media.beatapi.io)`,
    '',
    isZh
      ? '除下方 306 条 GPT-6 Astra 完整归档外，以下精选来自 **Claude Fable 5.2、GPT-6.2 Astra、Gemini 4 Neon/Carbon、Claude Opus 5.5** 的高赞 3D 作品；所有预览图均托管在 `media.beatapi.io`，保留原 X 帖溯源且不跳其他第三方网站。'
      : 'Alongside the 306 verified GPT-6 Astra cases below, we curated high-engagement 3D demos across **Claude Fable 5.2, GPT-6.2 Astra, Gemini 4 Neon/Carbon, and Claude Opus 5.5**. All previews are hosted on `media.beatapi.io` with original X post attribution and zero third-party aggregator redirects.',
    '',
  ];
  for (const g of groups) {
    const items = multimodelCases.filter((x) => x.modelId === g.id);
    if (!items.length) continue;
    out.push(`### ${isZh ? g.zh : g.en} (${items.length})`, '');
    const rows = [];
    for (let i = 0; i < items.length; i += 3) {
      const chunk = items.slice(i, i + 3);
      const tds = chunk.map((item) => {
        const title = isZh ? (item.titleZh || item.title) : item.title;
        const likes = formatLikes(item.likes);
        const detailHref = `./details/multimodel/${item.slug}.md`;
        const imgUrl = item.mediaUrl || item.localPreview;
        const xLink = item.tweetUrl ? ` · <a href="${escapeHtml(item.tweetUrl)}">${isZh ? '▶ X 原帖' : '▶ X Post'}</a>` : '';
        const meta = [item.author, likes, (item.engines || []).slice(0, 2).join(' · ')].filter(Boolean).join(' · ');
        return `<td width="33%" valign="top">\n<a href="${detailHref}"><img src="${escapeHtml(imgUrl)}" alt="${escapeHtml(title)}" width="100%"></a><br>\n<a href="${detailHref}"><strong>${escapeHtml(title)}</strong></a><br>\n<sub>${escapeHtml(meta)}${xLink}</sub><br>\n<a href="${detailHref}"><b>✨ ${isZh ? '免费查看 Prompt' : 'Free Prompt & Notes'}</b></a>\n</td>`;
      });
      while (tds.length < 3) tds.push('<td width="33%" valign="top"></td>');
      rows.push(`<tr>\n${tds.join('\n')}\n</tr>`);
    }
    out.push(`<table>\n${rows.join('\n')}\n</table>`, '');
  }
  out.push(
    isZh
      ? `**[查看全部 ${multimodelCases.length} 条多模型 3D 索引表](catalog/multimodel-3d.md)**`
      : `**[Browse all ${multimodelCases.length} multi-model 3D showcases](catalog/multimodel-3d.md)**`,
    '',
  );
  return out.join('\n');
}

function gallery(language, values = featuredPrompts, detailPrefix = 'details') {
  const labels = copy[language];
  let index = 0;
  return [
      ...values.flatMap((item) => {
        index += 1;
        const engines = item.engines.join(' + ') || (language === 'zh' ? '原始来源未注明' : 'Not specified in source');
        const fidelityLabels = language === 'zh'
          ? { exact: '逐字原文', 'creator-stated': '作者明确陈述', 'source-stated': '来源明确陈述' }
          : { exact: 'Verbatim', 'creator-stated': 'Creator-stated', 'source-stated': 'Source-stated' };
        const fidelity = fidelityLabels[item.instruction.fidelity];
        const clickTarget = item.result.video_public_url || `${detailPrefix}/${item.slug}.md`;
        return [
          `#### ${index}. [${item.title}](${detailPrefix}/${item.slug}.md)`,
          '',
          `<a href="${clickTarget}">`,
          `  <img src="${previewPath(item)}" alt="${escapeHtml(item.title)} result preview" width="700" />`,
          '</a>',
          '',
          item.effect_summary,
          '',
          '<details>',
          `<summary><strong>${labels.prompt}</strong> — ${escapeHtml(excerpt(item.instruction.text))}</summary>`,
          '',
          '~~~~text',
          item.instruction.text,
          '~~~~',
          '',
          '</details>',
          '',
          `**${labels.model}:** ${item.model.label} · **${labels.engine}:** ${engines} · **${labels.fidelity}:** ${fidelity}`,
          '',
          `**${labels.source}:** ${item.source.author.name}${item.source.url?.startsWith('https://x.com/') ? ` · [${language === 'zh' ? '▶ X 原帖' : '▶ Original X Post'}](${item.source.url})` : ''} · [${labels.detail}](${detailPrefix}/${item.slug}.md)${item.result.video_public_url ? ` · [${language === 'zh' ? '播放视频' : 'Watch WebM'}](${item.result.video_public_url})` : ''}`,
          '',
          '---',
          '',
        ];
      }),
    ].join('\n');
}

const astraFeatured = JSON.parse(await readFile(new URL('data/gpt-6-3-astra-3d.json', root), 'utf8'));
const astraNavigation = ['awesome-gpt-6-3-astra-prompts','awesome-3d-prompts','gpt-6-3-astra-api','gpt-6-3-astra-mcp','n8n-nodes-gpt-6-3-astra']
  .map(name => '['+name+'](https://github.com/BeatAPI/'+name+')').join(' · ');
function parseAstraViews(r) {
  const eng = r.source_metadata?.media_details?.engagement || '';
  const m = /([\d,]+(?:\.\d+)?)\s*([KM])?\+?\s*views/i.exec(eng);
  if (!m) return 0;
  const base = Number(m[1].replaceAll(',', ''));
  const unit = (m[2] || '').toUpperCase();
  return Math.round(base * (unit === 'M' ? 1_000_000 : unit === 'K' ? 1_000 : 1));
}

function formatAstraViews(v, zh) {
  if (!v) return '';
  if (v >= 1_000_000) return zh ? `${(v / 1_000_000).toFixed(2)}M 浏览` : `${(v / 1_000_000).toFixed(2)}M views`;
  if (v >= 1_000) return zh ? `${(v / 1_000).toFixed(1)}K 浏览` : `${(v / 1_000).toFixed(1)}K views`;
  return zh ? `${v} 浏览` : `${v} views`;
}

const mdCell = (s) => String(s || '').replaceAll('|', '\\|').replaceAll(/\r?\n/g, ' ').trim();

function renderAstraFeatured(language) {
  const zh = language === 'zh';
  const repo = 'https://github.com/BeatAPI/awesome-gpt-6-3-astra-prompts';
  const gallery = 'https://beatapi.io/gpt-6-3-astra-prompts?utm_source=github&utm_medium=referral&utm_campaign=awesome-3d-prompts';
  const model = 'https://beatapi.io/gpt-6-3-astra-api?utm_source=github&utm_medium=referral&utm_campaign=awesome-3d-prompts';

  const community = astraFeatured.filter((r) => r.prompt_status !== 'blueprint');
  const blueprints = astraFeatured.filter((r) => r.prompt_status === 'blueprint');
  const ranked = [...community].sort((a, b) => {
    const dv = parseAstraViews(b) - parseAstraViews(a);
    if (dv !== 0) return dv;
    return a.slug.localeCompare(b.slug);
  });

  // Top 18 visually verified 3D showcase cards (100% permanent R2 WebP previews, curated order)
  const pinned3d = [
    'astra63-sutro-baths-blender',
    'astra63-crystal-palace-blender',
    'astra63-qingming-scroll-blender',
    'astra63-wandering-earth-elevator-blender',
    'astra63-custom-gpu-renderer-forest-pov',
    'astra63-zombie-city-blender-threejs',
    'astra63-dark-fantasy-rpg-single-html',
    'astra63-1h11m-open-3d-world-html',
    'astra63-blacktide-pirate-threejs',
    'astra63-18min-fps-and-trailer',
    'astra63-japanese-castle-night-24m',
    'astra63-dimillian-555557',
    'astra63-three-body-dual-vector-foil',
    'astra63-keegabit-3day-3d-world',
    'astra63-emollick-802165',
    'astra63-blender-mcp-jukebox-sfx',
    'astra63-pokemon-black-unity-remake',
    'astra63-densitylucky-653599',
  ];
  const withPreview = ranked.filter((r) => r.media_preview && r.media_preview.startsWith('https://'));
  const wall = [];
  const seen = new Set();
  for (const slug of pinned3d) {
    const found = withPreview.find((r) => r.slug === slug);
    if (found && !seen.has(found.slug)) {
      wall.push(found);
      seen.add(found.slug);
    }
  }
  for (const r of withPreview) {
    if (wall.length >= 18) break;
    if (!seen.has(r.slug)) {
      wall.push(r);
      seen.add(r.slug);
    }
  }

  const wallCards = wall.map((r) => {
    const title = escapeHtml(zh && r.title_zh ? r.title_zh : r.title);
    const target = repo + '/blob/main/prompts/' + r.slug + '.md';
    const preview = r.media_preview || './assets/blender-3d-cinematic.webp';
    const image = '<img src="' + escapeHtml(preview) + '" alt="' + title + '" width="100%"><br>';
    const meta = [
      escapeHtml(r.creator_handle),
      '<a href="' + target + '">' + (zh ? '提示词' : 'Prompt') + '</a>',
      '<a href="' + escapeHtml(r.source_url) + '">' + (zh ? '原帖' : 'Source') + '</a>',
      r.interactive_demo_url ? '<a href="' + escapeHtml(r.interactive_demo_url) + '">' + (zh ? '试玩' : 'Demo') + '</a>' : '',
    ]
      .filter(Boolean)
      .join(' · ');
    return '<td width="33%" valign="top"><a href="' + target + '">' + image + '<strong>' + title + '</strong></a><br><sub>' + meta + '</sub></td>';
  });
  while (wallCards.length % 3 !== 0) wallCards.push('<td width="33%" valign="top"></td>');
  const wallRows = [];
  for (let i = 0; i < wallCards.length; i += 3) wallRows.push('<tr>' + wallCards.slice(i, i + 3).join('') + '</tr>');

  const subGroups = [
    {
      id: '3d-blender',
      en: '3D & Blender / Unity Pipelines',
      zh: '3D 与 Blender / Unity 建模渲染',
      items: ranked.filter((r) => r.source_metadata?.category === '3d-blender'),
    },
    {
      id: '3d-webgl',
      en: '3D Web Games & WebGL / WebGPU',
      zh: '3D 网页游戏与 WebGL / WebGPU',
      items: ranked.filter((r) => r.source_metadata?.category === '3d-webgl'),
    },
    {
      id: '3d-persistent-av',
      en: 'Persistent GPU Renderers & 3D Video Reconstruction',
      zh: '长程自研 GPU 渲染器与 3D 视频重建',
      items: ranked.filter((r) => !['3d-blender', '3d-webgl'].includes(r.source_metadata?.category)),
    },
  ].filter((g) => g.items.length > 0);

  const renderTable = (items) => {
    const header = zh
      ? '| # | 3D 案例与详情页 | 作者 | 证据类型 | 热度 / 引擎 | 媒体与出处 |'
      : '| # | 3D Showcase & Prompt Detail | Creator | Evidence | Views / Engines | Media & Source |';
    const sep = '|---:|---|---|---|---|---|';
    const lines = items.map((r, idx) => {
      const title = mdCell(zh && r.title_zh ? r.title_zh : r.title);
      const target = repo + '/blob/main/prompts/' + r.slug + '.md';
      const views = formatAstraViews(parseAstraViews(r), zh);
      const engines = (r.source_metadata?.engines || []).slice(0, 2).join(', ');
      const meta = mdCell([views, engines].filter(Boolean).join(' · '));
      const links = [
        `[${zh ? '原帖' : 'Source'}](${r.source_url})`,
        r.interactive_demo_url ? `[${zh ? '试玩' : 'Demo'}](${r.interactive_demo_url})` : '',
        r.direct_video_url ? `[MP4](${r.direct_video_url})` : '',
      ]
        .filter(Boolean)
        .join(' · ');
      return `| ${idx + 1} | [${title}](${target}) | ${mdCell(r.creator_handle)} | \`${r.prompt_status}\` | ${meta} | ${links} |`;
    });
    return [header, sep, ...lines].join('\n');
  };

  const blueprintCards = blueprints.map((r) => {
    const title = escapeHtml(zh && r.title_zh ? r.title_zh : r.title);
    const target = repo + '/blob/main/prompts/' + r.slug + '.md';
    const image = '<img src="./assets/blender-3d-cinematic.webp" alt="' + (zh ? '三维工作流示意图' : '3D workflow illustration') + '" width="100%"><br>';
    return '<td width="33%" valign="top"><a href="' + target + '">' + image + '<strong>' + title + '</strong></a><br><sub>BeatAPI Engineering Blueprint</sub></td>';
  });
  while (blueprintCards.length % 3 !== 0) blueprintCards.push('<td width="33%" valign="top"></td>');
  const bpRows = [];
  for (let i = 0; i < blueprintCards.length; i += 3) bpRows.push('<tr>' + blueprintCards.slice(i, i + 3).join('') + '</tr>');

  return [
    '<a id="astra63-3d"></a>',
    `## GPT-6.3 Astra Persistent Mode × Blender & WebGL 3D (${community.length} Visually Verified Cases + ${blueprints.length} Blueprints)`,
    zh
      ? `人工逐帧精选 **${community.length} 条 GPT-6.3 Astra 3D 案例**（全部配永久高清 WebP 成品预览图并直链原帖）+ **${blueprints.length} 套 BeatAPI 3D 工程复现蓝图**，覆盖 Blender Python、Three.js、WebGPU、Unity 与自研 GPU 渲染器；下方 306 条 GPT-6 Astra 历史 3D 归档保持零回归。`
      : `Visually verified gallery of **${community.length} GPT-6.3 Astra 3D showcases** with permanent finished-frame WebP previews and direct creator links, plus **${blueprints.length} BeatAPI 3D engineering blueprints** across Blender Python, Three.js, WebGPU, Unity, and custom GPU renderers — while preserving all 306 historical GPT-6 Astra 3D entries below.`,
    `[${zh ? '在 BeatAPI 官网浏览 128 条精选画廊' : 'Browse All 128 Showcases on BeatAPI'}](${gallery}) · [${zh ? 'GPT-6.3 Astra API' : 'GPT-6.3 Astra API'}](${model}) · [${zh ? '完整 128 条 GPT-6.3 总仓' : 'Full 128-Case GPT-6.3 Prompt Repo'}](${repo})`,
    `### ${zh ? `GPT-6.3 Astra 3D 精选画廊 (${wall.length})` : `GPT-6.3 Astra 3D Showcase (${wall.length})`}`,
    '<table>\n' + wallRows.join('\n') + '\n</table>',
    `### ${zh ? `全部 ${community.length} 条 GPT-6.3 Astra 3D 分类目录` : `Complete ${community.length}-Case GPT-6.3 Astra 3D Index`}`,
    ...subGroups.flatMap((g) => [`#### ${zh ? g.zh : g.en} (${g.items.length})`, renderTable(g.items)]),
    ...(blueprints.length ? [`### BeatAPI Engineering Blueprints (${blueprints.length})`, '<table>\n' + bpRows.join('\n') + '\n</table>'] : []),
  ].join('\n\n');
}

function buildReadme(language) {
  const labels = copy[language];
  const alternateReadme = language === 'zh' ? './README.md' : './README.zh-CN.md';
  const galleryUrl = 'https://beatapi.io/gpt-6-astra-3d-prompts?utm_source=github&utm_medium=referral&utm_campaign=awesome-3d-prompts';
  const apiUrl = 'https://beatapi.io/gpt-6-astra-api?utm_source=github&utm_medium=referral&utm_campaign=awesome-3d-prompts';
  const sections = [
    '<!-- Generated by scripts/generate.mjs. Edit data/prompts.json or the generator, not this file. -->',
    '',
    '<p align="center">',
    '  <a href="https://beatapi.io/gpt-6-3-astra-api?utm_source=github&utm_medium=referral&utm_campaign=awesome-3d-prompts"><img src="./assets/readme-hero.webp" alt="GPT-6.3 Astra Persistent Mode × Blender 3D" width="100%" /></a>',
    '</p>',
    '',
    `# ${labels.title}`,
    '',
    astraNavigation,
    '',
    renderAstraFeatured(language),
    '',
    labels.description,
    '',
    `**[${labels.browse}](${galleryUrl})** · **[🧊 ${language === 'zh' ? '在线 3D 交互实验室' : 'Live 3D Interactive Lab'}](${PAGES_URL})** · **[${labels.api}](${apiUrl})** · **[${labels.language}](${alternateReadme})** · **[${labels.contribute}](https://github.com/BeatAPI/awesome-3d-prompts/issues/new?template=prompt.yml)**`,
    '',
    labels.stats,
    '',
    renderInteractiveSection(language),
    `## ${labels.explore}`,
    '',
    categoryNavigation(language),
    '',
  ];

  if (language === 'zh') {
    sections.push(
      '## 多模型常青 3D 路线图（GPT-6 / 6.2 Astra · Opus 5.6 · Gemini 4 Krypton）',
      '',
      '本仓库已升级为 BeatAPI 的**跨模型常青 3D 编程与生成提示词总库**：完整保留 300+ 条经核验的 GPT-6 Astra 3D 案例，并持续承接下一代 3D 强模型的新增分镜与对比评测：',
      '',
      '| 模型 | 当前状态 | 3D 方向与入口 |',
      '| --- | --- | --- |',
      '| **GPT-6.3 Astra** | 已收录来源案例与原创模板 | [Blender / Three.js 持久迭代精选](#astra63-3d) |',
      '| **GPT-6 Astra** | 306 条核验案例已收录 | Blender / Three.js / WebGL / CAD / 游戏引擎（[API 页面](https://beatapi.io/zh/gpt-6-astra-api?utm_source=github&utm_medium=referral&utm_campaign=awesome-3d-prompts)） |',
      '| **GPT-6.2 Astra** | BeatAPI 已上线 | 复杂三维装配、交互式网页 3D 与 Agent 工作流（[GPT-6.2 Astra API](https://beatapi.io/zh/gpt-6-2-astra-api?utm_source=github&utm_medium=referral&utm_campaign=awesome-3d-prompts)） |',
      '| **Claude Opus 5.5 → 5.6** | 5.6 灰度追踪中 | Three.js 场景、3D 小游戏与代码渲染动画（[Awesome Opus 5.6 Videos](https://github.com/BeatAPI/awesome-opus-5-6-videos)） |',
      '| **Gemini 4 Neon → Krypton** | Krypton 盲测追踪中 | 体素世界、空间 3D 几何与 WebGL 演示（[Awesome Gemini 4 Krypton Videos](https://github.com/BeatAPI/awesome-gemini-4-krypton-videos)） |',
      '',
      '## 这个合集有什么不同',
      '',
      '这里不只罗列 Prompt。每条案例都会展示实际结果预览、公开 Prompt 或明确陈述的制作指令、原始作者与帖子、使用的 3D 引擎和核验日期，并标注证据层级。',
      '',
      '> GPT-6 Astra 是来源所述工作流使用的模型。BeatAPI 提供模型 API；Blender、Three.js、WebGL、Godot、MCP 服务和渲染工具属于工作流中的独立部分。',
      '',
    );
  } else {
    sections.push(
      '## Evergreen Multi-Model 3D Hub (GPT-6 / 6.2 Astra · Opus 5.6 · Gemini 4 Krypton)',
      '',
      'This repository serves as BeatAPI’s **evergreen 3D coding & generation prompt hub**: all 300+ verified GPT-6 Astra 3D cases remain preserved, while expanding to track next-generation 3D coding leaders and cross-model benchmarks:',
      '',
      '| Model | Status | 3D Focus & Links |',
      '| --- | --- | --- |',
      '| **GPT-6.3 Astra** | Source records and engineering blueprints | [Persistent Blender and Three.js workflows](#astra63-3d) |',
      '| **GPT-6 Astra** | 306 verified cases indexed | Blender, Three.js, WebGL, CAD & game engines ([API](https://beatapi.io/gpt-6-astra-api?utm_source=github&utm_medium=referral&utm_campaign=awesome-3d-prompts)) |',
      '| **GPT-6.2 Astra** | Live on BeatAPI | Upgraded spatial 3D scenes, Blender MCP & interactive web 3D ([GPT-6.2 Astra API](https://beatapi.io/gpt-6-2-astra-api?utm_source=github&utm_medium=referral&utm_campaign=awesome-3d-prompts)) |',
      '| **Claude Opus 5.5 → 5.6** | 5.6 stealth tracker active | Three.js scenes, 3D games & code-rendered animations ([Awesome Opus 5.6 Videos](https://github.com/BeatAPI/awesome-opus-5-6-videos)) |',
      '| **Gemini 4 Neon → Krypton** | Krypton blind-test tracker | Voxel worlds, 3D WebGL shaders & spatial geometry ([Awesome Gemini 4 Krypton Videos](https://github.com/BeatAPI/awesome-gemini-4-krypton-videos)) |',
      '',
      '## What makes this collection useful',
      '',
      'This is more than a list of prompt text. Every case pairs a publicly stated prompt or instruction with its visible result, original post, creator attribution, 3D workflow, and verification date. Fidelity labels distinguish verbatim prompts from creator- or source-stated instructions.',
      '',
      '> GPT-6 Astra identifies the model used in the cited workflow. BeatAPI provides model API access; Blender, Three.js, WebGL, Godot, MCP servers, and rendering tools remain separate parts of the workflow.',
      '',
    );
  }

  sections.push(
    renderMultimodelSection(language),
    '<a id="prompt-gallery"></a>',
    '',
    `## ${labels.gallery}`,
    '',
    '<img src="./assets/historical-hero.webp" alt="GPT-6 Astra 3D Prompt Gallery" width="100%" />',
    '',
    gallery(language),
    '',
    language === 'zh'
      ? `**[查看 GitHub 完整 ${publicPromptCount} 条目录](catalog/README.md)** · **[在 BeatAPI 可视化浏览全部案例](${galleryUrl})**`
      : `**[Open the complete ${publicPromptCount} prompt GitHub catalog](catalog/README.md)** · **[Browse every result visually on BeatAPI](${galleryUrl})**`,
  );

  if (language === 'zh') {
    sections.push(
      '## 核验方法',
      '',
      `当前版本收录 ${publicPromptCount} 条通过审核的案例。每条都需要公开 X 来源、GPT-6 Astra 模型证据、公开 Prompt 或明确陈述的制作指令，以及可见结果。我们不会为了数量补写或反推 Prompt。Prompt fidelity 字段区分逐字原文、作者明确陈述与来源明确陈述；模型归因来自公开来源，不代表所有案例都经过独立复现。`,
      '',
      '## 更多 BeatAPI Prompt 与创意编程合集',
      '',
      '- [Awesome AI Games](https://github.com/BeatAPI/awesome-ai-games) — 跨模型浏览器可玩 AI 游戏、动图预览与一键复现提示词',
      '- [Awesome Seedance 2.6 Prompts](https://github.com/BeatAPI/awesome-seedance-2-6-prompts) — Seedance 2.6 & 2.6 Flash 案例与 2.5/HappyWan 现网基线',
      '- [Awesome Opus 5.6 Videos](https://github.com/BeatAPI/awesome-opus-5-6-videos) — 201 条 Claude Opus 5.6 精选案例，含 WebGPU、Three.js 与 SVG 演示（LIVE · 立省 65%）',
      '- [Awesome Nano Banana 3 Prompts](https://github.com/BeatAPI/awesome-nano-banana-3-prompts) — Nano Banana 3 / Pro 2 (`paper-volcano`) 提示词库',
      '- [Awesome Midjourney V9 Prompts](https://github.com/BeatAPI/awesome-midjourney-v9-prompts) — Midjourney V9 API（LIVE on BeatAPI：`$0.085` / 4 张图 standard & HD · `$0.10` / 4K 1 张图 ~6K · 无需 Discord · 按量计费 · 失败任务 100% 自动退款）· [API 入口](https://beatapi.io/midjourney-api) · [网页画廊](https://beatapi.io/midjourney-v9-prompts)',
      '- [Awesome Gemini 4 Krypton Videos](https://github.com/BeatAPI/awesome-gemini-4-krypton-videos) — Gemini 4 Neon / Argon 创意编程基线与 Krypton 追踪',
      '- [Awesome MiniMax H3 Prompts](https://github.com/BeatAPI/awesome-minimax-h3-prompts) — 550+ MiniMax H3 视频提示词',
      '- [Awesome Seedance 2.5 Prompts](https://github.com/BeatAPI/awesome-seedance-2-5-prompts) — 330+ Seedance 2.5 视频提示词',
      '- [GPT-6.2 Astra API](https://beatapi.io/zh/gpt-6-2-astra-api) · [GPT-6 Astra API](https://beatapi.io/zh/gpt-6-astra-api)',
      '',
      '## 贡献与版权',
      '',
      '新增条目必须提供公开来源、可复制 Prompt 或 Agent 指令、明确的模型声明与可见结果。请阅读 [CONTRIBUTING.md](CONTRIBUTING.md)。',
      '',
      'MIT 许可证只覆盖本仓库原创工具与编辑结构。来源 Prompt 和媒体保留各自原始权利，详见 [RIGHTS.md](RIGHTS.md)。',
      '',
      '## 现已上线 BeatAPI：Claude Opus 5.6 与 Sonnet 5.6（立省 65%）',
      '',
      '- **官方 API 页面：** [BeatAPI Claude Opus 5.6 API](https://beatapi.io/claude-opus-5-6-api) — 已上线 `claude-opus-5-6`（`$1.40/$7.00` per 1M、缓存读 `$0.07`、1M 上下文）与 `claude-sonnet-5-6`（`$0.70/$3.50`、较官价立省 65%）',
      '- **官网交互式画廊：** [BeatAPI Claude Opus 5.6 Prompts](https://beatapi.io/claude-opus-5-6-prompts) — 可视化纯代码与 WebGPU 精选案例 · [Claude Messages API 文档](https://beatapi.io/docs/api-reference/text-api/claude-messages)',
      '- **开源视频与代码画廊：** [BeatAPI/awesome-opus-5-6-videos](https://github.com/BeatAPI/awesome-opus-5-6-videos) — 201 条 Claude Opus 5.6 精选案例，含 WebGPU、Three.js 与 SVG 演示',
      '- **API 起步包、MCP 与 n8n：** [BeatAPI/claude-opus-5-6-api](https://github.com/BeatAPI/claude-opus-5-6-api) · [BeatAPI/claude-opus-5-6-mcp](https://github.com/BeatAPI/claude-opus-5-6-mcp) · [BeatAPI/n8n-nodes-claude-opus-5-6](https://github.com/BeatAPI/n8n-nodes-claude-opus-5-6)',
      '',
      '## 现已上线 BeatAPI：Muse Video 2（$0.01/秒）与 Muse Image 2（$0.008/张）',
      '',
      '- **Muse Video 2 API（$0.01/秒 · 对比 Meta 官价省 87.5%）：** [beatapi.io/muse-video-2-api](https://beatapi.io/muse-video-2-api)（[API 文档](https://beatapi.io/docs/api-reference/video-api/muse-video-2)） — 4–30 秒 720p 原生同步音频，支持 1–10 张 `reference_images`',
      '- **Muse Image 2 API（$0.008/张 全画幅同价）：** [beatapi.io/muse-image-2-api](https://beatapi.io/muse-image-2-api)（[API 文档](https://beatapi.io/docs/api-reference/image-api/muse-image-2)） — 高清生图与多轮 `images` 精准编辑',
      '- **开源画廊与 API 起步包：** [BeatAPI/awesome-muse-video-2-prompts](https://github.com/BeatAPI/awesome-muse-video-2-prompts) · [BeatAPI/muse-video-2-api](https://github.com/BeatAPI/muse-video-2-api)',
      '- **ComfyUI 自定义节点：** [BeatAPI/comfyui-muse-video-2](https://github.com/BeatAPI/comfyui-muse-video-2) — Muse Image 2 -> Muse Video 2 多图参考链路',
      '',
      '## BeatAPI 已上线：Seedance 2.6 与 Seedance 2.6 Flash',
      '',
      '- **官方 API 页面：** [BeatAPI Seedance 2.6 API](https://beatapi.io/seedance-2.6-api) — BytePlus ModelArk 官方规格已确认（Flagship：4–30s、720p/1080p/原生 4K、最多 50 路参考、新增 Video Edit & Extend；Flash：4–30s、720p/1080p、最多 20 路参考；现已上线 LIVE now（限时 8 折，较官方挂牌价省 20%）· [接口文档](https://beatapi.io/docs/api-reference/video-api/seedance-2-6)）',
      '- **提示词画廊与现网基线：** [BeatAPI/awesome-seedance-2-6-prompts](https://github.com/BeatAPI/awesome-seedance-2-6-prompts) — Seedance 2.6 实测案例 + Seedance 2.5 / HappyWan 现网基线',
      '- **API 起步包与 PyPI CLI：** [BeatAPI/seedance-2-6-api](https://github.com/BeatAPI/seedance-2-6-api) — Day-1 探测工具（`beatapi-seedance-2-6`）与 Python / Node.js / TypeScript / cURL 示例',
      '- **MCP 服务器与 n8n 节点：** [BeatAPI/seedance-2-6-mcp](https://github.com/BeatAPI/seedance-2-6-mcp) · [BeatAPI/n8n-nodes-seedance-2-6](https://github.com/BeatAPI/n8n-nodes-seedance-2-6)',
      '',
      '## BeatAPI 现已上线：Midjourney V9 API',
      '',
      '- **Midjourney V9 API（LIVE on BeatAPI）：** [beatapi.io/midjourney-api](https://beatapi.io/midjourney-api) — **`$0.085` / 4 张图（standard & HD）· `$0.10` / 4K（1 张图 ~6K）· 无需 Discord · 按量计费（Pay-as-you-go）· 失败任务 100% 自动退款**',
      '- **官网可视化提示词画廊：** [beatapi.io/midjourney-v9-prompts](https://beatapi.io/midjourney-v9-prompts) — Midjourney V9 精选视觉案例与可复制提示词',
      '- **开源提示词画廊仓库：** [BeatAPI/awesome-midjourney-v9-prompts](https://github.com/BeatAPI/awesome-midjourney-v9-prompts) — Midjourney V9 开源提示词库与 API 接入示例',
      '',
    );
  } else {
    sections.push(
      '## Verification methodology',
      '',
      `The current release contains ${publicPromptCount} accepted cases. Every entry needs a public X source, GPT-6 Astra model evidence, a publicly stated prompt or production instruction, and a visible result. We do not reconstruct prompts merely to hit a number. The prompt fidelity field distinguishes verbatim, creator-stated, and source-stated instructions. Model attribution follows public evidence; it does not mean every case was independently reproduced.`,
      '',
      '## More prompt collections from BeatAPI',
      '',
      '- [Awesome AI Games](https://github.com/BeatAPI/awesome-ai-games) — Playable AI browser games, animated previews & one-shot prompts across Fable 5.2, Opus 5.6, Astra 6.2 & Gemini 4',
      '- [Awesome Seedance 2.6 Prompts](https://github.com/BeatAPI/awesome-seedance-2-6-prompts) — Seedance 2.6 & 2.6 Flash showcases & live 2.5/HappyWan baselines',
      '- [Awesome Opus 5.6 Videos](https://github.com/BeatAPI/awesome-opus-5-6-videos) — 201 Claude Opus 5.6 showcases, including WebGPU, Three.js and SVG demos (LIVE · 65% off)',
      '- [Awesome Nano Banana 3 Prompts](https://github.com/BeatAPI/awesome-nano-banana-3-prompts) — Nano Banana 3 / Pro 2 (`paper-volcano`) image prompt gallery',
      '- [Awesome Midjourney V9 Prompts](https://github.com/BeatAPI/awesome-midjourney-v9-prompts) — Midjourney V9 API (LIVE on BeatAPI: `$0.085` / 4 images standard & HD · `$0.10` / 4K 1 image ~6K · No Discord required · Pay-as-you-go · 100% failed-task refund) · [API Page](https://beatapi.io/midjourney-api) · [Web Gallery](https://beatapi.io/midjourney-v9-prompts)',
      '- [Awesome Gemini 4 Krypton Videos](https://github.com/BeatAPI/awesome-gemini-4-krypton-videos) — Gemini 4 Neon / Argon creative coding baseline & Krypton tracker',
      '- [Awesome MiniMax H3 Prompts](https://github.com/BeatAPI/awesome-minimax-h3-prompts) — 550+ MiniMax H3 video generation prompts',
      '- [Awesome Seedance 2.5 Prompts](https://github.com/BeatAPI/awesome-seedance-2-5-prompts) — 330+ Seedance 2.5 video generation prompts',
      '- [GPT-6.2 Astra API](https://beatapi.io/gpt-6-2-astra-api) · [GPT-6 Astra API](https://beatapi.io/gpt-6-astra-api)',
      '',
      '## Contributing and rights',
      '',
      'New entries need a public source, a copyable prompt or agent instruction, an explicit model claim, and a visible result. Read [CONTRIBUTING.md](CONTRIBUTING.md).',
      '',
      'The MIT license covers this repository’s original tooling and editorial structure only. Source prompts and media retain their original rights; see [RIGHTS.md](RIGHTS.md).',
      '',
      '## LIVE Now on BeatAPI: Claude Opus 5.6 & Sonnet 5.6 (65% Off)',
      '',
      '- **Official API Page:** [BeatAPI Claude Opus 5.6 API](https://beatapi.io/claude-opus-5-6-api) — LIVE `claude-opus-5-6` (`$1.40/$7.00` per 1M, Cached `$0.07`, 1M context) & `claude-sonnet-5-6` (`$0.70/$3.50`, 65% off Anthropic official)',
      '- **Interactive Web Gallery:** [BeatAPI Claude Opus 5.6 Prompts](https://beatapi.io/claude-opus-5-6-prompts) — visual pure-code & WebGPU showcases on BeatAPI · [Claude Messages API Docs](https://beatapi.io/docs/api-reference/text-api/claude-messages)',
      '- **Open-Source Video & Code Repo:** [BeatAPI/awesome-opus-5-6-videos](https://github.com/BeatAPI/awesome-opus-5-6-videos) — 201 Claude Opus 5.6 showcases, including WebGPU, Three.js and SVG demos',
      '- **API Starter Kit, MCP & n8n:** [BeatAPI/claude-opus-5-6-api](https://github.com/BeatAPI/claude-opus-5-6-api) · [BeatAPI/claude-opus-5-6-mcp](https://github.com/BeatAPI/claude-opus-5-6-mcp) · [BeatAPI/n8n-nodes-claude-opus-5-6](https://github.com/BeatAPI/n8n-nodes-claude-opus-5-6)',
      '',
      '## Live Now on BeatAPI: Muse Video 2 ($0.01/s) & Muse Image 2 ($0.008/img)',
      '',
      '- **Muse Video 2 API ($0.01/s · 87.5% off Meta official):** [beatapi.io/muse-video-2-api](https://beatapi.io/muse-video-2-api) ([API Docs](https://beatapi.io/docs/api-reference/video-api/muse-video-2)) — 4–30s 720p with native synced audio & up to 10 `reference_images`',
      '- **Muse Image 2 API ($0.008/img flat):** [beatapi.io/muse-image-2-api](https://beatapi.io/muse-image-2-api) ([API Docs](https://beatapi.io/docs/api-reference/image-api/muse-image-2)) — high-res generation & multi-turn editing via `images`',
      '- **Prompt Gallery & Starter Kit:** [BeatAPI/awesome-muse-video-2-prompts](https://github.com/BeatAPI/awesome-muse-video-2-prompts) · [BeatAPI/muse-video-2-api](https://github.com/BeatAPI/muse-video-2-api)',
      '- **ComfyUI Custom Nodes:** [BeatAPI/comfyui-muse-video-2](https://github.com/BeatAPI/comfyui-muse-video-2) — Muse Image 2 -> Muse Video 2 multi-reference workflows',
      '',
      '## LIVE Now on BeatAPI: Seedance 2.6 & Seedance 2.6 Flash',
      '',
      '- **Official API Page:** [BeatAPI Seedance 2.6 API](https://beatapi.io/seedance-2.6-api) — BytePlus ModelArk specs confirmed (Flagship: 4–30s, 720p/1080p/native 4K, up to 50 refs, Video Edit & Extend; Flash: 4–30s, 720p/1080p, up to 20 refs; LIVE now (20% off launch pricing) · [API Docs](https://beatapi.io/docs/api-reference/video-api/seedance-2-6))',
      '- **Prompt Gallery & Live Baselines:** [BeatAPI/awesome-seedance-2-6-prompts](https://github.com/BeatAPI/awesome-seedance-2-6-prompts) — real Seedance 2.6 showcases + Seedance 2.5 & HappyWan live baselines',
      '- **API Starter Kit & PyPI CLI:** [BeatAPI/seedance-2-6-api](https://github.com/BeatAPI/seedance-2-6-api) — Day-1 availability probe (`beatapi-seedance-2-6`) + Python / Node.js / TypeScript / cURL starters',
      '- **MCP Server & n8n Node:** [BeatAPI/seedance-2-6-mcp](https://github.com/BeatAPI/seedance-2-6-mcp) · [BeatAPI/n8n-nodes-seedance-2-6](https://github.com/BeatAPI/n8n-nodes-seedance-2-6)',
      '',
      '## LIVE Now on BeatAPI: Midjourney V9 API',
      '',
      '- **Midjourney V9 API (LIVE on BeatAPI):** [beatapi.io/midjourney-api](https://beatapi.io/midjourney-api) — **`$0.085` / 4 images (standard & HD) · `$0.10` / 4K (1 image ~6K) · No Discord required · Pay-as-you-go · 100% failed-task refund**',
      '- **Interactive Prompt Gallery:** [beatapi.io/midjourney-v9-prompts](https://beatapi.io/midjourney-v9-prompts) — visual Midjourney V9 showcases & copyable prompts on BeatAPI',
      '- **Open-Source Prompt Repo:** [BeatAPI/awesome-midjourney-v9-prompts](https://github.com/BeatAPI/awesome-midjourney-v9-prompts) — Midjourney V9 curated prompt gallery & API integration examples',
      '',
    );
  }

  return sections.join('\n');
}

await rm(detailsDir, { recursive: true, force: true });
await mkdir(detailsDir, { recursive: true });
await mkdir(multimodelDetailsDir, { recursive: true });
await rm(catalogDir, { recursive: true, force: true });
await mkdir(catalogDir, { recursive: true });

const modelApiMap = {
  'claude-fable-5-2': 'https://beatapi.io/claude-fable-5-2-api',
  'gpt-6-2-astra': 'https://beatapi.io/gpt-6-2-astra-api',
  'gemini-4': 'https://beatapi.io/gemini-4-neon-api',
  'claude-opus-5-5': 'https://beatapi.io/claude-opus-5-5-api',
};

for (const item of multimodelCases) {
  const imgUrl = item.mediaUrl || `../../${item.localPreview.replace(/^\.\//, '')}`;
  const apiUrl = `${modelApiMap[item.modelId] || 'https://beatapi.io/model'}?utm_source=github&utm_medium=referral&utm_campaign=awesome-3d-prompts`;
  const mmBody = [
    '<!-- Generated by scripts/generate.mjs. -->',
    '',
    `# ${item.title}`,
    '',
    ...(item.titleZh && item.titleZh !== item.title ? [`> ${item.titleZh}`, ''] : []),
    `<img src="${imgUrl}" alt="${escapeHtml(item.title)}" width="860" />`,
    '',
    `- **Model:** ${item.modelLabel}`,
    `- **Engine / Stack:** ${(item.engines || []).join(' + ')}`,
    ...(item.likes ? [`- **Community Heat:** ${formatLikes(item.likes)}`] : []),
    `- **Creator Credit:** ${item.author}${item.tweetUrl ? ` · [Original Post on X](${item.tweetUrl})` : ''}`,
    '',
    ...(item.summary ? ['## Summary', '', item.summary, ''] : []),
    '## Prompt / Creator Notes',
    '',
    '~~~~text',
    item.prompt || item.summary || item.title,
    '~~~~',
    '',
    `## Run ${item.modelLabel} via BeatAPI`,
    '',
    `[Open ${item.modelLabel} API on BeatAPI](${apiUrl})`,
    '',
    '[← Back to Awesome 3D Prompts](../../README.md)',
    '',
  ].join('\n');
  await writeFile(new URL(`${item.slug}.md`, multimodelDetailsDir), mmBody, 'utf8');
}

if (multimodelCases.length) {
  const mmIndex = [
    `# Multi-Model 3D Showcases (${multimodelCases.length} Self-Hosted Cases)`,
    '',
    'Curated high-heat 3D demos across **Claude Fable 5.2**, **GPT-6.2 Astra**, **Gemini 4 Neon / Carbon**, and **Claude Opus 5.5**. All previews are self-hosted inside this repository.',
    '',
    '| # | Model | Title | Stack | Heat | Creator | Details |',
    '| --- | --- | --- | --- | --- | --- | --- |',
    ...multimodelCases.map((x, i) => `| ${i + 1} | ${x.modelLabel} | ${x.title.replaceAll('|', '\\|')} | ${(x.engines || []).join(' / ')} | ${formatLikes(x.likes) || '—'} | ${x.author} | [View](../details/multimodel/${x.slug}.md) |`),
    '',
    '[← Back to README](../README.md)',
    '',
  ].join('\n');
  await writeFile(new URL('multimodel-3d.md', catalogDir), mmIndex, 'utf8');
}
for (const item of prompts) {
  const engines = item.engines.join(' + ') || 'Not specified in source';
  const fidelity = {
    exact: 'Verbatim source instruction',
    'creator-stated': 'Creator-stated instruction',
    'source-stated': 'Source-stated instruction',
  }[item.instruction.fidelity];
  const body = [
    '<!-- Generated by scripts/generate.mjs. -->',
    '',
    `# ${item.title}`,
    '',
    `<a href="${item.result.video_public_url || previewPath(item)}">`,
    `  <img src="${previewPath(item)}" alt="${escapeHtml(item.title)} result preview" width="900" />`,
    '</a>',
    '',
    item.effect_summary,
    '',
    `- **Model:** ${item.model.label}`,
    `- **Engine:** ${engines}`,
    `- **Category:** ${copy.en.categories[item.category]}`,
    `- **Prompt fidelity:** ${fidelity}`,
    `- **Source checked:** ${item.verification.verified_at}`,
    `- **Creator Credit:** ${item.source.author.name}${item.source.url?.startsWith('https://x.com/') ? ` · [Original Post on X](${item.source.url})` : ''}`,
    `- **Rights:** ${item.rights.status}; self-hosted preview on \`media.beatapi.io\` and prompt retain creator attribution`,
    '',
    '## Prompt',
    '',
    '~~~~text',
    item.instruction.text,
    '~~~~',
    '',
    '## Self-Hosted Result on BeatAPI Media',
    '',
    `[View full-resolution preview on BeatAPI Media](${previewPath(item)})`,
    ...(item.result.video_public_url ? ['', `[Watch the optimized WebM result](${item.result.video_public_url})`] : []),
    '',
    '## Run it with GPT-6 Astra',
    '',
    '[Open GPT-6 Astra API](https://beatapi.io/gpt-6-astra-api?utm_source=github&utm_medium=referral&utm_campaign=awesome-3d-prompts)',
    '',
    '> BeatAPI provides model API access. The 3D application, MCP integration, assets, and rendering pipeline remain separate parts of the workflow.',
    '',
    '[← Back to the full prompt gallery](../README.md#prompt-gallery)',
    '',
  ].join('\n');
  await writeFile(new URL(`details/${item.slug}.md`, root), body);
}

const catalogIndex = [
  '# Complete GPT-6 Astra 3D Prompt Catalog',
  '',
  `${publicPromptCount} source-backed prompt/result pairs. Open a workflow page below or use the [visual BeatAPI gallery](https://beatapi.io/gpt-6-astra-3d-prompts?utm_source=github&utm_medium=referral&utm_campaign=awesome-3d-prompts).`,
  '',
  ...categoryOrder.map((category) => `- [${copy.en.categories[category]} (${categories.get(category).length})](./${category}.md)`),
  '',
  '[← Back to README](../README.md)',
  '',
].join('\n');
await writeFile(new URL('README.md', catalogDir), catalogIndex);

for (const category of categoryOrder) {
  const values = categories.get(category);
  const body = [
    `# ${copy.en.categories[category]} — ${values.length} prompts`,
    '',
    `[← Complete catalog](./README.md) · [Visual gallery](https://beatapi.io/gpt-6-astra-3d-prompts?utm_source=github&utm_medium=referral&utm_campaign=awesome-3d-prompts)`,
    '',
    gallery('en', values, '../details'),
  ].join('\n');
  await writeFile(new URL(`${category}.md`, catalogDir), body);
}

await writeFile(new URL('README.md', root), buildReadme('en') + '\n[Google Flow API (Gemini Omni 1.2 Flash)](https://beatapi.io/gemini-omni-1-2-flash-api) · [Compare workflows](https://beatapi.io/blog/google-flow-api)\n' + '\n[MAGI-2.5 API preview](https://beatapi.io/magi-2-5-api) · [Creator examples and viewing notes](https://github.com/BeatAPI/awesome-magi-2-5-prompts)\n');
await writeFile(new URL('README.zh-CN.md', root), buildReadme('zh'));
