#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const SRC = path.join(ROOT, 'src');
const DIST = path.join(ROOT, 'dist');

const config = JSON.parse(fs.readFileSync(path.join(SRC, 'site.json'), 'utf8'));
const cards = JSON.parse(fs.readFileSync(path.join(SRC, 'data', 'cards.json'), 'utf8'));
const curated = JSON.parse(fs.readFileSync(path.join(SRC, 'data', 'risa-curated.json'), 'utf8'));

const esc = (value = '') => String(value)
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;')
  .replace(/'/g, '&#39;');
const norm = (value = '') => String(value).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const pad3 = (n) => String(n).padStart(3, '0');
const bySlug = new Map(cards.map((c) => [c.slug, c]));
const idToIndex = new Map(cards.map((c, i) => [c.id, i]));
const byTitle = new Map();
for (const c of cards) {
  if (!byTitle.has(c.title)) byTitle.set(c.title, []);
  byTitle.get(c.title).push(c);
}

const counts = {
  total: cards.length,
  bestias: cards.filter((c) => c.type === 'Bestia').length,
  herramientas: cards.filter((c) => c.type === 'Herramienta').length,
  terrenos: cards.filter((c) => c.type === 'Terreno').length,
  fullArt: cards.filter((c) => c.fullArt).length,
  holo: cards.filter((c) => c.holo).length,
  rareClass: cards.filter((c) => c.rare || c.rarity === 'Rara' || c.rarity === 'Épica').length,
};

const siteUrl = (config.siteUrl || '').replace(/\/$/, '');
const absAsset = (p) => (siteUrl ? `${siteUrl}/` : '') + p;

const rarityCls = {
  'Común': 'badge--common',
  'Poco común': 'badge--uncommon',
  'Rara': 'badge--rare',
  'Épica': 'badge--epic',
};

function cardBadges(c) {
  const out = [
    { label: c.type, cls: 'badge--type' },
    { label: c.rarity, cls: rarityCls[c.rarity] || 'badge--common' },
  ];
  if (c.holo) {
    const label = c.serial ? `Holo ${pad3(c.serial)}/${c.serialMax}` : 'Holográfica';
    out.push({ label, cls: 'badge--holo' });
  }
  if (c.fullArt) out.push({ label: 'Full Art', cls: 'badge--full' });
  return out;
}
function badgeHTML(badges) {
  return badges.map((b) => `<span class="badge ${b.cls}">${esc(b.label)}</span>`).join('');
}

const typeSlug = { Bestia: 'bestias', Herramienta: 'herramientas', Terreno: 'terrenos' };
const typePlural = { Bestia: 'bestias', Herramienta: 'herramientas', Terreno: 'terrenos' };

const categories = [
  {
    id: 'bestias',
    title: 'Bestias',
    blurb: 'Perros, suegras, panzas, objetos con alma y pequeños monstruos cotidianos. Muerden, ladran y te recuerdan que la pensión no se paga sola.',
    items: cards.filter((c) => c.type === 'Bestia'),
  },
  {
    id: 'herramientas',
    title: 'Herramientas',
    blurb: 'Cosas que se usan, se rompen y se guardan en el garaje. Como tu dignidad, pero con menos tornillos.',
    items: cards.filter((c) => c.type === 'Herramienta'),
  },
  {
    id: 'terrenos',
    title: 'Terrenos',
    blurb: 'Sitios: el juzgado, el garaje, la cabaña, el motel. El escenario donde ocurre el desastre. Pisa con cuidado.',
    items: cards.filter((c) => c.type === 'Terreno'),
  },
  {
    id: 'full-art',
    title: 'Full Art',
    blurb: '62 cartas con arte a sangre, panel oscuro y etiqueta de lujo. Para mirarlas, presumir y decir «yo tengo esa» en la cara de tu ex.',
    items: cards.filter((c) => c.fullArt),
  },
  {
    id: 'holograficas',
    title: 'Holográficas',
    blurb: '24 cartas con brillo arcoíris, destellos y numeración serial. Brillan más que tu futuro y no se pagan solas.',
    items: cards.filter((c) => c.holo),
  },
  {
    id: 'raras',
    title: 'Raras y épicas',
    blurb: 'Cartas que valen más de lo que admitirías en el juzgado. Algunas duelen el doble. Otras duelen el doble de gracia.',
    items: cards.filter((c) => c.rare || c.rarity === 'Rara' || c.rarity === 'Épica'),
  },
];

/* ---------- slideshow deck ---------- */
const curatedCards = curated.map((slug) => bySlug.get(slug)).filter(Boolean);
const curatedSet = new Set(curatedCards.map((c) => c.slug));
const deckCards = [...curatedCards, ...cards.filter((c) => !curatedSet.has(c.slug))];
const deck = deckCards.map((c) => ({
  slug: c.slug,
  title: c.title,
  quote: (c.quote || []).join(' '),
  attention: (c.attention || []).join(' '),
  img: `assets/cards/full/${c.slug}.webp`,
  href: `cartas/${c.slug}.html`,
  badges: cardBadges(c).map((b) => ({ label: b.label, cls: b.cls })),
}));
if (deck.length !== cards.length) {
  throw new Error(`El mazo del slideshow tiene ${deck.length} cartas y debería tener ${cards.length}`);
}
const deckJson = JSON.stringify(deck).replace(/</g, '\\u003c');
const deckScript = `<script type="application/json" id="risa-deck">${deckJson}</script>`;

/* ---------- helpers ---------- */
function picture(name, alt, widths, sizes, opts = {}) {
  const srcset = widths.map((w) => `assets/illustrations/${name}-${w}.webp ${w}w`).join(', ');
  const w = opts.width || widths[widths.length - 1];
  const h = opts.height || Math.round(w * 9 / 16);
  const loading = opts.eager ? 'loading="eager" fetchpriority="high"' : 'loading="lazy"';
  return `<picture><source type="image/webp" srcset="${srcset}" sizes="${sizes}"><img src="assets/illustrations/${name}-${widths[0]}.webp" width="${w}" height="${h}" alt="${esc(alt)}" ${loading} decoding="async"></picture>`;
}

function cardTile(c) {
  return `<a class="card-tile" href="cartas/${c.slug}.html">
  <img src="assets/cards/thumb/${c.slug}.webp" srcset="assets/cards/thumb/${c.slug}.webp 300w, assets/cards/full/${c.slug}.webp 675w" sizes="(min-width: 64rem) 16rem, (min-width: 40rem) 38vw, 44vw" width="300" height="400" loading="lazy" decoding="async" alt="Carta ${c.id}: ${esc(c.title)}">
  <span class="tile-meta"><span class="tile-num">#${c.id}</span></span>
  <span class="tile-title">${esc(c.title)}</span>
  <span class="tile-sub">${esc(c.subtitle)}</span>
</a>`;
}

function indexCard(c) {
  const haystack = norm([
    c.id, c.title, c.subtitle, c.type, c.rarity,
    (c.quote || []).join(' '), (c.attention || []).join(' '), c.seal,
  ].join(' '));
  return `<a class="index-card" href="cartas/${c.slug}.html" data-search="${esc(haystack)}">
  <img class="index-thumb" src="assets/cards/thumb/${c.slug}.webp" width="300" height="400" loading="lazy" decoding="async" alt="">
  <span class="index-text">
    <span class="index-num">#${c.id} · ${esc(c.rarity).toUpperCase()}</span>
    <span class="index-title">${esc(c.title)}</span>
    <span class="index-sub">${esc(c.subtitle)}</span>
    <span class="index-badges">${badgeHTML(cardBadges(c))}</span>
  </span>
</a>`;
}

function categorySection(cat) {
  return `<section class="index-section" id="${cat.id}">
  <div class="index-head">
    <h2>${esc(cat.title)}</h2>
    <span class="count">${cat.items.length} cartas</span>
  </div>
  <p class="index-intro">${esc(cat.blurb)}</p>
  <div class="index-grid">
    ${cat.items.map(indexCard).join('\n    ')}
  </div>
</section>`;
}

function attackHTML(a) {
  return `<div class="attack">
  <div class="attack-head">
    <span class="attack-name">${esc(a.name)}</span>
    <span class="attack-dmg">${esc(a.damage[0])}${esc(a.damage[1])}</span>
  </div>
  <div class="attack-sub">${esc(a.sub)}</div>
  ${a.desc.map((line) => `<p>${esc(line)}</p>`).join('')}
</div>`;
}

function slideshowHTML() {
  const first = deck[0];
  const progress = ((1 / deck.length) * 100).toFixed(2);
  return `<div class="slideshow" data-slideshow>
  <p class="slide-hint">Toca o desliza · En escritorio, clic o ← →</p>
  <div class="risa-stage-outer">
    <div class="slide-stage" data-slide-stage tabindex="0" role="button" aria-label="Carta actual: ${esc(first.title)}. Toca, desliza o pulsa Enter para la siguiente.">
      <img data-slide-img src="${first.img}" width="675" height="900" alt="Carta de KEEP CALM DIVORCIADOS: ${esc(first.title)}" decoding="async">
    </div>
  </div>
  <div class="slide-meta">
    <span data-slide-counter>1 / ${deck.length}</span>
    <span class="slide-badges" data-slide-badges>${badgeHTML(first.badges)}</span>
  </div>
  <div class="slide-progress" aria-hidden="true"><span data-slide-progress style="width:${progress}%"></span></div>
  <div class="risa-caption" aria-live="polite">
    <p class="risa-quote" data-slide-quote>${esc(first.quote)}</p>
    <p class="risa-attn" data-slide-attn>${esc(first.attention)}</p>
  </div>
  <div class="slide-controls">
    <button class="slide-btn slide-btn--arrow" type="button" data-slide-prev aria-label="Carta anterior">‹</button>
    <button class="slide-btn slide-btn--primary" type="button" data-slide-next>Siguiente carta</button>
    <button class="slide-btn" type="button" data-slide-random>Aleatoria</button>
    <button class="slide-btn" type="button" data-slide-auto aria-pressed="false">Pasar solo</button>
  </div>
  <span class="laugh-counter" aria-hidden="true">Carcajadas: <span data-laugh-count>0</span></span>
  <div class="slide-link-row"><a class="btn btn-ghost btn-small" data-slide-link href="${first.href}">Ver ficha de esta carta</a></div>
</div>`;
}

/* ---------- header/footer/layout ---------- */
function header(prefix, active) {
  const items = [
    ['index.html', 'inicio', 'Inicio'],
    ['modo-risa.html', 'risa', 'Modo risa'],
    ['reglas.html', 'reglas', 'Reglas'],
    ['cartas.html', 'cartas', 'Cartas'],
    ['codigo-abierto.html', 'open', 'Código abierto'],
  ];
  const links = items.map(([href, id, label]) => {
    const current = active === id ? ' aria-current="page"' : '';
    const cls = id === 'risa' ? ' class="nav-risa"' : '';
    return `<li><a href="${prefix}${href}"${cls}${current}>${label}</a></li>`;
  }).join('');
  return `<header class="site-header">
  <div class="wrap header-inner">
    <a class="brand" href="${prefix}index.html" aria-label="KEEP CALM DIVORCIADOS, inicio">
      <span class="brand-mark" aria-hidden="true">EX</span>
      <span class="brand-text"><span class="brand-name">KEEP CALM</span><span class="brand-sub">DIVORCIADOS</span></span>
    </a>
    <div class="header-tools">
      <button class="nav-toggle" type="button" aria-expanded="false" aria-controls="site-nav">Menú</button>
    </div>
    <nav class="site-nav" id="site-nav" aria-label="Navegación principal">
      <ul>${links}</ul>
    </nav>
  </div>
</header>`;
}

function footer(prefix) {
  return `<footer class="site-footer">
  <div class="wrap">
    <div class="footer-grid">
      <div>
        <div class="footer-brand">
          <span class="brand-mark" aria-hidden="true">EX</span>
          <span class="brand-text"><span class="brand-name">KEEP CALM</span><span class="brand-sub">DIVORCIADOS</span></span>
        </div>
        <p class="footer-about">El juego de cartas donde tu PACIENCIA es lo único que te queda. Proyecto fan open-source basado en <a href="${esc(config.originalGameUrl)}" target="_blank" rel="noopener">${esc(config.originalGameLabel)}</a>. Sin afiliación con el juego original. 357 cartas, 0 abogados incluidos.</p>
        <div class="license-badges">
          <span class="license-badge">Código ${esc(config.codeLicense)}</span>
          <span class="license-badge">Cartas ${esc(config.contentLicense)}</span>
        </div>
      </div>
      <div>
        <p class="footer-title">Juego</p>
        <ul class="footer-links">
          <li><a href="${prefix}reglas.html">Reglas</a></li>
          <li><a href="${prefix}cartas.html">Índice de cartas</a></li>
          <li><a href="${prefix}modo-risa.html">Modo risa</a></li>
          <li><a href="${prefix}codigo-abierto.html">Código abierto</a></li>
        </ul>
      </div>
      <div>
        <p class="footer-title">Créditos y legal</p>
        <ul class="footer-links">
          <li><a href="${esc(config.originalGameUrl)}" target="_blank" rel="noopener">Warhammer 40K (juego original)</a></li>
          <li><a href="${esc(config.repoUrl)}" target="_blank" rel="noopener">Repositorio en GitHub</a></li>
          <li><a href="${prefix}codigo-abierto.html#licencias">Licencias y créditos</a></li>
          <li><a href="${prefix}cartas.html">Las 357 cartas</a></li>
        </ul>
      </div>
    </div>
    <div class="footer-bottom">
      <span>© ${esc(config.year)} KEEP CALM DIVORCIADOS. Hecho con demasiado café y cartas.</span>
      <span>Esta web no sustituye a un abogado. Ni a un terapeuta. Ni a tu ex.</span>
    </div>
  </div>
</footer>`;
}

function layout({ title = '', description = '', body, prefix = '', active = '' }) {
  const fullTitle = title ? `${title} — KEEP CALM DIVORCIADOS` : 'KEEP CALM DIVORCIADOS — El juego de cartas del divorcio';
  const desc = description || 'KEEP CALM DIVORCIADOS: 357 cartas, reglas absurdas, humor negro y un slideshow para reír sin parar. El juego de cartas donde tu paciencia es lo único que te queda.';
  return `<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(fullTitle)}</title>
  <meta name="description" content="${esc(desc)}">
  <meta name="theme-color" content="#080604">
  <meta property="og:title" content="${esc(fullTitle)}">
  <meta property="og:description" content="${esc(desc)}">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="KEEP CALM DIVORCIADOS">
  <meta property="og:image" content="${esc(absAsset('assets/illustrations/og-cover.jpg'))}">
  <meta name="twitter:card" content="summary_large_image">
  <link rel="icon" type="image/svg+xml" href="${prefix}assets/favicon.svg">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Cinzel:wght@400..900&family=Spectral:ital,wght@0,300;0,400;0,600;0,700;1,400&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="${prefix}assets/css/styles.css">
  <script defer src="${prefix}assets/js/site.js"></script>
</head>
<body id="top">
  <a class="skip-link" href="#main">Saltar al contenido</a>
  ${header(prefix, active)}
  <main id="main">
${body}
  </main>
  ${footer(prefix)}
</body>
</html>
`;
}

const featuredSlugs = [
  '01-la-pension-fin-del-mundo',
  '03-llama-a-tu-ex',
  '112-the-judge',
  '135-the-ring-of-darkness',
  '235-parole-officer-full-art',
  '357-holiday-ham',
];
const featuredCards = featuredSlugs.map((s) => bySlug.get(s)).filter(Boolean);

const homeBody = `
<section class="hero">
  <div class="wrap hero-grid">
    <div class="hero-copy">
      <p class="eyebrow">Colección burocrática · Vol. 1</p>
      <h1 class="hero-title"><span class="line">KEEP CALM</span><span class="line accent">DIVORCIADOS</span></h1>
      <p class="lead">El juego de cartas donde tu PACIENCIA es lo único que te queda. Y está en peligro.</p>
      <p>${counts.total} cartas. ${counts.bestias} bestias, ${counts.herramientas} herramientas y ${counts.terrenos} terrenos. ${counts.fullArt} Full Art, ${counts.holo} holográficas y ${counts.rareClass} cartas con más rareza que tu ex. Roba, ataca, salva, culpa al juez y, sobre todo, no pierdas la calma.</p>
      <div class="hero-actions">
        <a class="btn btn-primary" href="cartas.html">Ver las ${counts.total} cartas</a>
        <a class="btn btn-ghost" href="reglas.html">Aprender a jugar sin abogado</a>
      </div>
      <ul class="hero-pills" aria-label="Datos rápidos">
        <li>2–6 jugadores</li>
        <li>20–90 min</li>
        <li>${counts.total} cartas</li>
        <li>Modo risa incluido</li>
      </ul>
    </div>
    <figure class="hero-art">
      ${picture('hero', 'Un divorciado juega a las cartas en una sala del tribunal gótica mientras su ex se marcha con una maleta.', [800, 1600], '(min-width: 56rem) 46vw, 92vw', { width: 1600, height: 900, eager: true })}
      <figcaption>Representación artística del momento en que pierdes la pensión (y la partida).</figcaption>
    </figure>
  </div>
</section>

<div class="wrap">
  <div class="stat-strip" aria-label="La colección en cifras">
    <div class="stat"><span class="stat-value">${counts.total}</span><span class="stat-label">cartas únicas</span></div>
    <div class="stat"><span class="stat-value">${counts.holo}</span><span class="stat-label">holográficas</span></div>
    <div class="stat"><span class="stat-value">${counts.fullArt}</span><span class="stat-label">Full Art</span></div>
    <div class="stat"><span class="stat-value">${counts.rareClass}</span><span class="stat-label">raras o épicas</span></div>
  </div>
</div>

<section class="section band--red risa-section" id="modo-risa">
  <div class="wrap">
    <div class="section-head section-head--center">
      <p class="eyebrow">Mínimo esfuerzo · máxima carcajada</p>
      <h2>Modo risa: un dedo, un clic, una carcajada.</h2>
      <p class="lead">Toca la carta o desliza con un dedo. En el ordenador, un clic y a otra. Cada carta trae su frase, su «Atención» y su nivel de vergüenza. ${counts.total} cartas en bucle: ríete hasta que te duela el juzgado.</p>
    </div>
    ${slideshowHTML()}
    <div class="center mt-1"><a class="btn btn-ghost btn-small" href="modo-risa.html">Abrir el Modo risa a lo grande</a></div>
  </div>
</section>
${deckScript}

<section class="section">
  <div class="wrap split">
    <div class="prose">
      <p class="eyebrow">¿Qué demonios es esto?</p>
      <h2>El divorcio como juego de cartas. Y como terapia de grupo barata.</h2>
      <p><strong>KEEP CALM DIVORCIADOS</strong> es un juego de cartas de mesa para 2–6 personas que se turnan para arruinarse la vida con la mejor de sus sonrisas. No hace falta experiencia previa: solo una mesa, un dado de veinte caras y la capacidad de mirar a tu ex sin llorar (o llorando con estilo).</p>
      <p>En cada partida encarnas a un divorciado con una <strong>carta activa</strong>: tu abogado, tu tótem y tu último reducto de dignidad. Atacas con sus dos ataques, aguantas con su PACIENCIA y sobrevives con su BB. Tus amigos harán lo mismo. Tu ex, si se apunta, hará trampas.</p>
      <p>Esta colección tiene <strong>${counts.total} cartas únicas</strong>, con <strong>${counts.bestias} bestias</strong>, <strong>${counts.herramientas} herramientas</strong>, <strong>${counts.terrenos} terrenos</strong> y <strong>${counts.fullArt} versiones Full Art</strong>. Hay ${counts.holo} holográficas, ${counts.rareClass} raras o épicas y 247 cartas que no habías visto ni en tus peores pesadillas. Sí, las ${counts.total}. No, no es una errata.</p>
      <div class="callout"><p><strong>Advertencia:</strong> si tu ex dice que esto es una tontería, tiene razón. Y aun así te va a quitar la custodia del mando a distancia.</p></div>
    </div>
    <figure class="illustration">
      ${picture('collection', 'Mesa gótica llena de cartas ilustradas, una carta holográfica flota en un haz de luz dorada.', [800, 1400], '(min-width: 55rem) 46vw, 92vw')}
      <figcaption>Colección completa: ${counts.total} cartas, ${counts.fullArt} Full Art y una pensión que no se paga sola.</figcaption>
    </figure>
  </div>
</section>

<section class="section band">
  <div class="wrap split split--reverse">
    <figure class="illustration">
      ${picture('rules', 'Cuatro divorciados juegan a las cartas alrededor de una mesa redonda en una taberna gótica.', [800, 1400], '(min-width: 55rem) 46vw, 92vw')}
      <figcaption>Cuatro amigos. Una mesa. Cero posibilidades de llegar a un acuerdo.</figcaption>
    </figure>
    <div>
      <p class="eyebrow">Reglas en 60 segundos</p>
      <h2>Se aprende en lo que tardas en abrir una cerveza.</h2>
      <ol class="steps">
        <li class="step">
          <h3>Reparte y elige abogado</h3>
          <p>Reparte cinco cartas a cada jugador. Cada uno elige una como <strong>carta activa</strong> y la pone delante. El resto es su mano. La carta activa es tu vida; la mano, tus excusas.</p>
        </li>
        <li class="step">
          <h3>Ataca con d20 + 5 contra el BB</h3>
          <p>Tira el dado, suma 5 y compáralo con el <strong>BB</strong> del rival. Si igualas o superas, le haces el daño y aplicas el efecto. Si fallas, culpas al juez. El juez no está impresionado.</p>
        </li>
        <li class="step">
          <h3>Gana el que conserve la calma</h3>
          <p>El último con PACIENCIA o el primero en llegar a 10 EXP gana la partida. El perdedor paga la siguiente ronda y, si hay suerte, se lleva la custodia del perro.</p>
        </li>
      </ol>
      <div class="mt-1"><a class="btn btn-primary" href="reglas.html">Leer las reglas completas (sin abogado)</a></div>
    </div>
  </div>
</section>

<section class="section">
  <div class="wrap">
    <div class="section-head">
      <p class="eyebrow">Dosis de caos</p>
      <h2>Cartas que te van a arruinar la cena.</h2>
      <p class="lead">Seis muestras del nivel de toxicidad que maneja este mazo. Las otras ${counts.total - featuredCards.length} están en el índice, esperando su turno.</p>
    </div>
    <div class="cards-grid">
      ${featuredCards.map(cardTile).join('\n      ')}
    </div>
    <div class="mt-2"><a class="btn btn-primary" href="cartas.html">Abrir el índice completo</a></div>
  </div>
</section>

<section class="section band">
  <div class="wrap">
    <div class="section-head">
      <p class="eyebrow">Galería</p>
      <h2>El arte de perder la calma.</h2>
      <p class="lead">Ilustraciones originales del mismo estilo grimdark que las cartas. Míralas hasta que te den ganas de imprimir un mazo y demandar a tu ex.</p>
    </div>
    <div class="art-grid">
      <figure class="art-card"><img src="assets/gallery/the-judge.webp" width="1000" height="563" loading="lazy" decoding="async" alt="Ilustración gótica de un juez con mazo y papeles de divorcio."><figcaption><strong>El Juez</strong> La ley es ciega. Tu cartera también.</figcaption></figure>
      <figure class="art-card"><img src="assets/gallery/the-ring-of-darkness.webp" width="1000" height="563" loading="lazy" decoding="async" alt="Un anillo oscuro y dorado flotando sobre un pedestal en una bóveda gótica."><figcaption><strong>El Anillo de la Oscuridad</strong> Brilla, pero no devuelve la llamada.</figcaption></figure>
      <figure class="art-card"><img src="assets/gallery/holiday-ham.webp" width="1000" height="563" loading="lazy" decoding="async" alt="Un jamón glaseado en una mesa navideña gótica con velas."><figcaption><strong>Jamón de Navidad</strong> El único miembro de la familia que no se va.</figcaption></figure>
      <figure class="art-card"><img src="assets/gallery/goth-girlfriend.webp" width="1000" height="563" loading="lazy" decoding="async" alt="Una mujer gótica elegante junto a un hombre enamorado en una sala a la luz de las velas."><figcaption><strong>Novia Gótica</strong> Te entiende. Eso es lo preocupante.</figcaption></figure>
      <figure class="art-card"><img src="assets/gallery/post-nut-clarity.webp" width="1000" height="563" loading="lazy" decoding="async" alt="Un hombre sentado en el borde de una cama gótica con un halo de claridad repentina."><figcaption><strong>Claridad Después</strong> El único momento en que sabes qué hacer. Dura poco.</figcaption></figure>
      <figure class="art-card"><img src="assets/gallery/the-void.webp" width="1000" height="563" loading="lazy" decoding="async" alt="Un hombre mirando un vacío oscuro y estrellado en una habitación gótica."><figcaption><strong>El Vacío</strong> No te juzga, no te pide pensión, no te llama a las 3:00.</figcaption></figure>
    </div>
  </div>
</section>

<section class="section">
  <div class="wrap">
    <div class="section-head">
      <p class="eyebrow">¿Por qué jugar?</p>
      <h2>Porque tu terapeuta ya te dijo que no podía más.</h2>
    </div>
    <div class="feature-grid">
      <article class="feature">
        <div class="feature-icon" aria-hidden="true">⚖️</div>
        <h3>Más barato que una pensión</h3>
        <p>Un mazo, un dado y una mesa. No hay mensualidades, no hay abogados y no hay que compartir el sofá.</p>
      </article>
      <article class="feature">
        <div class="feature-icon" aria-hidden="true">🎲</div>
        <h3>Aprende a perder con estilo</h3>
        <p>No hay mejor sensación que quedar último y saber que fue culpa del dado. O de tu ex. O de los dos.</p>
      </article>
      <article class="feature">
        <div class="feature-icon" aria-hidden="true">🍻</div>
        <h3>2–6 jugadores, 0 responsabilidades</h3>
        <p>Invita a tus amigos. Invita a tu ex si te sobra valor. Invita al juez: ya está en la lista de invitados.</p>
      </article>
      <article class="feature">
        <div class="feature-icon" aria-hidden="true">🃏</div>
        <h3>Modo risa incluido</h3>
        <p>Hasta el que no sabe jugar puede ganar. O al menos puede reírse mientras los demás se arruinan.</p>
      </article>
    </div>
  </div>
</section>

<section class="section band--red">
  <div class="wrap split split--reverse">
    <figure class="illustration">
      ${picture('opensource', 'Una imprenta gótica en una catedral tallando cartas luminosas, con ríos de luz dorada y tinta.', [800, 1400], '(min-width: 55rem) 46vw, 92vw')}
      <figcaption>El juego es open-source: se imprime en cualquier sótano con luz dorada.</figcaption>
    </figure>
    <div>
      <p class="eyebrow">Código abierto</p>
      <h2>Open-source como tu intención de llamarla a las 3 a.m.</h2>
      <p>Todo el mundo puede verlo, clonarlo, reimprimirlo y remezclarlo. No hay licencias raras ni abogados cobrando... bueno, algunos abogados sí.</p>
      <p>El código de esta web está bajo <strong>${esc(config.codeLicense)}</strong>. Las cartas, textos e ilustraciones están bajo <strong>${esc(config.contentLicense)}</strong>. El JSON con las ${counts.total} cartas está en el repositorio y en <a href="assets/data/cards.json">assets/data/cards.json</a>.</p>
      <div class="hero-actions">
        <a class="btn btn-primary" href="codigo-abierto.html">Ver licencias y créditos</a>
        <a class="btn btn-ghost" href="${esc(config.repoUrl)}" target="_blank" rel="noopener">GitHub</a>
      </div>
    </div>
  </div>
</section>

<section class="section section--tight center">
  <div class="wrap--narrow">
    <div class="ornament"><span>✦</span></div>
    <h2>Deja de leer y reparte.</h2>
    <p class="lead">Imprime un mazo, reparte cinco cartas y observa cómo una mesa de amigos se convierte en un juzgado. Luego pide pizza. Y si nadie se ríe, cambia de amigos.</p>
    <div class="hero-actions hero-actions--center">
      <a class="btn btn-primary" href="cartas.html">Elegir cartas</a>
      <a class="btn btn-ghost" href="reglas.html">Mirar las reglas</a>
    </div>
  </div>
</section>
`;

const modoRisaBody = `
<section class="page-hero band--red">
  <div class="wrap">
    <p class="eyebrow">Slideshow anti-abogados</p>
    <h1>Modo risa</h1>
    <p class="lead">Un dedo en el móvil. Un clic en el ordenador. Cero responsabilidad afectiva. Toca la carta, desliza o pulsa «Siguiente carta»: hay ${counts.total} cartas esperando a que sueltes la carcajada que llevas guardando desde el juicio.</p>
  </div>
</section>
<section class="section risa-section">
  <div class="wrap">
    <div class="risa-shell">
      ${slideshowHTML()}
      <p class="small muted mt-1">Funciona con un dedo (desliza), con el ratón (clic en la carta) y con el teclado (← → o Enter). También puedes activar «Pasar solo» y no volver a tocar nada en tu vida.</p>
    </div>
  </div>
</section>
${deckScript}
<section class="section section--tight">
  <div class="wrap center">
    <div class="ornament"><span>✦</span></div>
    <h2>¿Ya te has reído? Ahora juega.</h2>
    <p class="lead">Un slideshow es muy bonito, pero el verdadero divorcio se vive en la mesa. Aprende las reglas, imprime las cartas y reparte.</p>
    <div class="hero-actions hero-actions--center">
      <a class="btn btn-primary" href="reglas.html">Leer las reglas</a>
      <a class="btn btn-ghost" href="cartas.html">Ver las ${counts.total} cartas</a>
    </div>
  </div>
</section>
`;

const reglasBody = `
<section class="page-hero band--red">
  <div class="wrap">
    <p class="eyebrow">Manual del divorciado · Edición sin abogado</p>
    <h1>Reglas del juego</h1>
    <p class="lead">El reglamento oficial (no oficial). Está escrito para que puedas jugar en veinte minutos y discutir durante dos horas. Si algo no queda claro, gana el que grite más fuerte o el que tenga la carta más cara.</p>
  </div>
</section>
<section class="section section--tight">
  <div class="wrap rules-layout">
    <aside class="rules-toc" aria-label="Índice de reglas">
      <h2>En esta página</h2>
      <ol>
        <li><a href="#objetivo">Objetivo</a></li>
        <li><a href="#material">Material</a></li>
        <li><a href="#conceptos">Conceptos básicos</a></li>
        <li><a href="#preparacion">Preparación</a></li>
        <li><a href="#turno">El turno</a></li>
        <li><a href="#tipos">Tipos de carta</a></li>
        <li><a href="#modos">Modos de juego</a></li>
        <li><a href="#faq">Preguntas frecuentes</a></li>
        <li><a href="#casa">Reglas de la casa</a></li>
      </ol>
    </aside>
    <div class="rules-content">
      <section class="rule-section" id="objetivo">
        <p class="eyebrow">01 · La meta</p>
        <h2>Objetivo: mantener la calma.</h2>
        <p>Gana el primer jugador que llegue a <strong>10 EXP</strong> derrotando cartas rivales... o el último que conserve algo de <strong>PACIENCIA</strong> cuando todos los demás hayan perdido la suya. Lo de «perder la paciencia» es literal: si tu carta activa baja a 0, tu abogado se va a llorar al baño.</p>
        <p>No hay empates. Si dos jugadores llegan a 10 EXP a la vez, gana el que tenga la carta más cara. Si siguen empatados, gana el que haya pagado la última ronda. Si nadie recuerda quién pagó, empiezan otra vez y fingen que no pasó nada.</p>
        <p>No necesitas estar divorciado para jugar. El juego te capacita en la primera partida.</p>
        <figure class="illustration">
          ${picture('rules', 'Cuatro divorciados juegan a las cartas alrededor de una mesa redonda en una taberna gótica.', [800, 1400], '(min-width: 62rem) 44vw, 92vw')}
          <figcaption>El tribunal popular en su hora punta.</figcaption>
        </figure>
      </section>

      <section class="rule-section" id="material">
        <p class="eyebrow">02 · La maleta</p>
        <h2>Material: lo que hay que llevar.</h2>
        <ul class="prose">
          <li><strong>2–6 jugadores</strong> con ganas de perder la dignidad. No hace falta que estén divorciados; ya se encargarán de estarlo.</li>
          <li><strong>Un mazo</strong> de KEEP CALM DIVORCIADOS. Mejor con las ${counts.total} cartas; vale un subconjunto si eres pobre o cobarde.</li>
          <li><strong>Un d20 por jugador</strong> (ese dado raro de veinte caras) o una app que finja ser un d20.</li>
          <li><strong>Papel y lápiz</strong> para apuntar PACIENCIA, BB, COR, Sellos y EXP. Si no tienes papel, usa la memoria y discute luego.</li>
          <li><strong>Un abogado de guardia</strong> (opcional; el juez no pregunta).</li>
          <li><strong>Cerveza fría</strong>. Si conduces, sin alcohol. Si no conduces, tampoco te pases: la partida se pone muy larga.</li>
        </ul>
      </section>

      <section class="rule-section" id="conceptos">
        <p class="eyebrow">03 · La jerga</p>
        <h2>Conceptos básicos.</h2>
        <p>Si entiendes estas nueve cosas, ya sabes jugar. Si no, también puedes tirar dados y gritar; al principio funciona.</p>
        <div class="concept-grid">
          <div class="concept">
            <p class="abbr">PACIENCIA</p>
            <h3>Tu vida (literalmente)</h3>
            <p>Empieza en el número del círculo rojo de tu carta activa. Cuando baja a 0, la carta cae y el rival se lleva su KO en EXP. Si te quedan cartas en la mano, cambias de abogado. Si no, a llorar al baño.</p>
          </div>
          <div class="concept">
            <p class="abbr">BB</p>
            <h3>Burocracia Burocrática</h3>
            <p>Es tu defensa. Un ataque acierta si la tirada de d20 + 5 del rival iguala o supera tu BB. Cuanto más alto, más difícil es que te alcancen (como tu ex en los cumpleaños).</p>
          </div>
          <div class="concept">
            <p class="abbr">ATAQUE</p>
            <h3>d20 + 5 contra BB</h3>
            <p>Cada carta trae dos ataques. Tira d20, suma 5 y compáralo con el BB del rival. Si aciertas, aplicas el daño y el efecto escrito. Si fallas, no pasa nada... salvo la vergüenza.</p>
          </div>
          <div class="concept">
            <p class="abbr">SALVACIÓN</p>
            <h3>La tirada del rival</h3>
            <p>Si el texto dice «El rival debe superar una salvación de CAR CD 14», el rival tira d20 y necesita 14 o más. Puede gastar COR para sumar +1 por cada punto. Si falla, se come el efecto entero. Si acierta, se libra. Que se jure a sí mismo.</p>
          </div>
          <div class="concept">
            <p class="abbr">COR</p>
            <h3>Cordura</h3>
            <p>Empiezas con 10. Se gasta para repetir tiradas (1 COR), sumar +1 a una salvación o pagar ciertos efectos. A 0, pierdes los papeles: no puedes usar habilidades hasta recuperar 1. Se recupera 1 por turno.</p>
          </div>
          <div class="concept">
            <p class="abbr">SELLOS</p>
            <h3>La moneda</h3>
            <p>Empiezas con 3. Ganas 1 al inicio de tu turno. Sirven para jugar cartas de tu mano (1, 2 o 3 Sellos según el ataque o la habilidad) y para sobornar al juez. El juez no acepta monedas de juguete.</p>
          </div>
          <div class="concept">
            <p class="abbr">EXP</p>
            <h3>Experiencia de divorciado</h3>
            <p>Se gana cuando una carta rival cae a 0 de PACIENCIA: te llevas el KO de su barra inferior (1 o 2 EXP, 2 si es rara). Si llegas a 10 EXP, ganas la partida y la custodia del mando a distancia.</p>
          </div>
          <div class="concept">
            <p class="abbr">DEBILIDAD ×2</p>
            <h3>El universo te odia</h3>
            <p>Si el rival saca un 20 natural en su tirada de ataque, el daño se duplica. Sí, es raro. No, no puedes sobornar al dado. Por eso está en la carta, para recordarte que el universo te odia.</p>
          </div>
          <div class="concept">
            <p class="abbr">RESISTENCIA AI −20</p>
            <h3>Contra la inteligencia artificial</h3>
            <p>Cuando el ataque rival es de tipo IA (abogados, apps de citas, terapeutas o tu suegra), te ahorras 20 puntos de daño. Mínimo, te queda la dignidad.</p>
          </div>
        </div>
      </section>

      <section class="rule-section" id="preparacion">
        <p class="eyebrow">04 · La previa</p>
        <h2>Preparación en cinco pasos.</h2>
        <ol class="steps">
          <li class="step">
            <h3>Baraja y monta el Juzgado</h3>
            <p>Baraja todas las cartas y déjalas boca abajo en el centro. Ese montón es el Juzgado. También es el descarte. Sí, es el mismo sitio: la burocracia no se anda con distinciones.</p>
          </li>
          <li class="step">
            <h3>Reparte cinco cartas</h3>
            <p>Cinco cartas boca arriba para cada jugador. Si son cinco, se reparten de una en una; si son más, ya hablaremos.</p>
          </li>
          <li class="step">
            <h3>Elige tu abogado</h3>
            <p>Cada jugador elige una carta de su mano como <strong>carta activa</strong> y la pone delante, boca arriba. El resto de la mano son tus excusas.</p>
          </li>
          <li class="step">
            <h3>Apunta COR, Sellos y EXP</h3>
            <p>Cada jugador empieza con <strong>10 COR</strong>, <strong>3 Sellos</strong> y <strong>0 EXP</strong>. Apúntalo en un papel. Si no tienes papel, usa la memoria y discute luego.</p>
          </li>
          <li class="step">
            <h3>Empieza el que pagó</h3>
            <p>Empieza el jugador que haya pagado la última ronda. Si nadie lo recuerda, empieza el que tenga la carta más cara. Si hay empate, el que grite mejor.</p>
          </li>
        </ol>
      </section>

      <section class="rule-section" id="turno">
        <p class="eyebrow">05 · La rueda</p>
        <h2>El turno (en cuatro pasos y medio).</h2>
        <ul class="turn-list">
          <li>
            <h3>1. Cobra y respira</h3>
            <p>Ganas 1 Sello y recuperas 1 COR, hasta tu máximo de 10. Si ya estás en 10, sonríe: es lo más cerca que estarás de la felicidad.</p>
          </li>
          <li>
            <h3>2. Roba 1 carta</h3>
            <p>Si el mazo se acaba, baraja el Juzgado y sigue robando. Si tampoco hay cartas, bebe agua y mira al techo. Es lo que haría tu ex.</p>
          </li>
          <li>
            <h3>3. Haz UNA de estas cosas</h3>
            <ul>
              <li><strong>Atacar con tu carta activa.</strong> Elige uno de sus dos ataques, tira d20 + 5 contra el BB del rival y aplica el daño y el efecto. Si el ataque pide una salvación, el rival tira d20 y la resuelve (puede gastar COR para sumar +1 por punto).</li>
              <li><strong>Jugar una carta de tu mano como evento.</strong> Paga 1 Sello si usas su primer ataque, 2 Sellos si usas el segundo y 3 Sellos si usas su habilidad. Aplica el texto de la carta como si fuera tuya (si dice «esta carta», es la carta jugada; si dice «el rival», ya sabes quién es). Luego va al Juzgado.</li>
              <li><strong>Cambiar de abogado.</strong> Paga 1 Sello, cambia tu carta activa por otra de tu mano. La carta anterior se va al archivo (tus recuerdos) y no puede volver a la mano. Si la nueva tampoco te convence, siempre puedes beber.</li>
            </ul>
          </li>
          <li>
            <h3>4. Fin del turno</h3>
            <p>Si tu carta activa tiene 0 de PACIENCIA, va al Juzgado y el rival se lleva su KO en EXP. Si era tu carta activa, elige otra de tu mano como nueva carta activa gratis. Si no te queda ninguna, quedas eliminado y pasas a la categoría de «ex marido».</p>
          </li>
          <li>
            <h3>4½. Lee la frase (opcional, pero recomendado)</h3>
            <p>Una vez por turno, si lees en voz alta la FRASE de tu carta activa y haces reír a alguien, ganas 1 Sello. Si haces llorar a la suegra, ganas 2. No vale leer la misma frase dos veces: el juez se aburre y el público se va.</p>
          </li>
        </ul>
        <div class="callout callout--red rules-example">
          <p><strong>Ejemplo de turno:</strong> Mariano tiene «La Caverna del Hombre» (PACIENCIA 60, BB 12) y ataca con «Sillón Eterno» (10+1D6). Tira su d20 y saca 13: 13 + 5 = 18, que supera el BB 12 de Paqui. Paqui apunta 10 + 1D6 de daño (saca un 4: 14 puntos). Mariano lee el efecto en voz alta. Si el ataque dijera «salvación de CAR CD 14», Paqui tiraría d20 y podría gastar 1 COR para sumar +1 por punto. Si no llega a 14, se come el efecto entero y Mariano sonríe como un abogado.</p>
        </div>
      </section>

      <section class="rule-section" id="tipos">
        <p class="eyebrow">06 · La fauna</p>
        <h2>Tipos de carta.</h2>
        <div class="concept-grid">
          <div class="concept">
            <p class="abbr">BESTIA</p>
            <h3>Muerde y cobra</h3>
            <p>Perros, suegras, panzas, objetos con alma y pequeños monstruos cotidianos. Suelen ser tu carta activa. Atacan, ladran y se ofenden rápido.</p>
          </div>
          <div class="concept">
            <p class="abbr">HERRAMIENTA</p>
            <h3>Se usa y se rompe</h3>
            <p>Martillos, cerraduras, pastillas, cuchillos. Se juegan desde la mano y luego van al Juzgado. Como tus planes de reconquistar a tu ex.</p>
          </div>
          <div class="concept">
            <p class="abbr">TERRENO</p>
            <h3>El escenario</h3>
            <p>El garaje, el juzgado, la casa, la cabaña. Se quedan en la mesa y ponen ambiente. Si tu rival pisotea tu terreno, hay doble daño emocional.</p>
          </div>
          <div class="concept">
            <p class="abbr">FULL ART</p>
            <h3>Cartas de exhibición</h3>
            <p>Una vez por partida, si tienes una Full Art en la mano, puedes enseñarla y declarar «eso no está en mis papeles» para ignorar una «Atención» del rival. Luego la guardas. Si el rival dice «qué bonita», ganas 1 COR.</p>
          </div>
          <div class="concept">
            <p class="abbr">HOLOGRÁFICA</p>
            <h3>Brilla más que tu futuro</h3>
            <p>Una vez por partida, una carta holográfica puede repetir una tirada. Si sale peor, culpas al brillo. El brillo no acepta quejas.</p>
          </div>
          <div class="concept">
            <p class="abbr">RARA</p>
            <h3>Duelen más al caer</h3>
            <p>Cuando una carta rara cae, el rival se lleva 2 EXP en lugar de 1. La vida es dura y el juez también. La única épica de la colección es el premio gordo.</p>
          </div>
        </div>
      </section>

      <section class="rule-section" id="modos">
        <p class="eyebrow">07 · Cómo sufrir</p>
        <h2>Modos de juego.</h2>
        <div class="mode-grid">
          <div class="mode">
            <span class="mode-tag">20–30 min</span>
            <h3>Divorcio exprés</h3>
            <p>Cinco cartas, 5 EXP para ganar. Para gente con poco tiempo y mucho rencor.</p>
          </div>
          <div class="mode">
            <span class="mode-tag">60–90 min</span>
            <h3>Pensión completa</h3>
            <p>Siete cartas, 10 EXP. El modo por defecto. Con cartas de la mano y todo. Reserva la tarde y a tu abogado.</p>
          </div>
          <div class="mode">
            <span class="mode-tag">3+ jugadores</span>
            <h3>Terapia de grupo</h3>
            <p>Todos con carta activa y una carta robada por turno. Gana el último que conserve PACIENCIA. El resto va a llorar al baño.</p>
          </div>
          <div class="mode">
            <span class="mode-tag">1 jugador</span>
            <h3>Modo abogado</h3>
            <p>Tú solito contra el mazo. Robas 2 cartas por turno y atacas a un Juez imaginario (BB 13, PACIENCIA 80). Si pierdes, apelas; si ganas, también.</p>
          </div>
        </div>
      </section>

      <section class="rule-section" id="faq">
        <p class="eyebrow">08 · Dudas razonables</p>
        <h2>Preguntas frecuentes (y respuestas que no te van a gustar).</h2>
        <details class="faq">
          <summary>¿Puedo jugar con mi ex?</summary>
          <div class="faq-body"><p>Sí. Pero reparte dos manos y contrata a un abogado. O tres.</p></div>
        </details>
        <details class="faq">
          <summary>¿Cuántas cartas hay?</summary>
          <div class="faq-body"><p>${counts.total}. Sí, ${counts.total}. No, no es una errata. Sí, caben en una caja. No, tu ex no se las queda.</p></div>
        </details>
        <details class="faq">
          <summary>¿Es compatible con mi pareja?</summary>
          <div class="faq-body"><p>No. Con tu abogado, sí. Con tu terapeuta, depende de la hora.</p></div>
        </details>
        <details class="faq">
          <summary>¿Puedo usar una carta como posavasos?</summary>
          <div class="faq-body"><p>Sí, pero luego no te quejes si la carta te demanda. La demanda la ganará ella.</p></div>
        </details>
        <details class="faq">
          <summary>¿Por qué la carta dice «El rival debe superar una salvación...» y no me da la gana de tirar?</summary>
          <div class="faq-body"><p>Porque el juez no admite excusas. Tira el dado. Si no tienes dado, usa el móvil; si no tienes móvil, usa la imaginación y verás cómo gana tu rival.</p></div>
        </details>
        <details class="faq">
          <summary>¿Qué hago si un texto me obliga a hacer algo ilegal?</summary>
          <div class="faq-body"><p>Leerlo en voz alta y reír. La carta es ficción; tu ex no. Y si tu ex es real, entonces el texto es solo una descripción.</p></div>
        </details>
        <details class="faq">
          <summary>¿Puedo jugar sin leer las reglas?</summary>
          <div class="faq-body"><p>Sí. Igual vas a perder, pero con estilo. Eso también cuenta para el EXP emocional.</p></div>
        </details>
        <details class="faq">
          <summary>¿El juego es open-source?</summary>
          <div class="faq-body"><p>Sí: el código de la web y los datos de las cartas están abiertos en el repositorio. Puedes clonarlo, reimprimirlo y modificarlo. Mira la sección de <a href="codigo-abierto.html">código abierto</a>.</p></div>
        </details>
        <details class="faq">
          <summary>¿Y si mi suegra quiere jugar?</summary>
          <div class="faq-body"><p>Déjala. Ya conoce todas las cartas, los trucos y al juez. Lo más probable es que gane. Lo más probable es que ya lo haya hecho.</p></div>
        </details>
      </section>

      <section class="rule-section" id="casa">
        <p class="eyebrow">09 · Letra pequeña</p>
        <h2>Reglas de la casa (opcionales).</h2>
        <div class="callout">
          <p>Estas reglas no están en ninguna carta. Están en todas las partidas de verdad.</p>
        </div>
        <ul class="prose mt-1">
          <li><strong>Si alguien dice «solo estaba mirando», pierde 1 COR.</strong> Y todos los demás ganan 1 Sello.</li>
          <li><strong>La carta más cara manda en caso de empate.</strong> La carta más bonita también.</li>
          <li><strong>Si un jugador se ríe de su propia desgracia, gana 1 Sello.</strong> Si se ríe de la tuya, gana 2.</li>
          <li><strong>Prohibido usar la carta de la suegra contra la suegra real.</strong> Ya lo intentó alguien y no acabó bien.</li>
          <li><strong>El que pierda paga la siguiente ronda.</strong> Si no hay ronda, paga la siguiente cena. Si no hay cena, paga la terapia.</li>
          <li><strong>Si nadie se ríe en toda la partida, gana el divorcio.</strong> Y todos, un poco, también.</li>
        </ul>
      </section>
    </div>
  </div>
</section>
<section class="section section--tight center">
  <div class="wrap--narrow">
    <div class="ornament"><span>✦</span></div>
    <h2>Ya sabes jugar. Miedo me da.</h2>
    <p class="lead">Elige tus cartas, reparte y espera lo peor. Lo peor va a llegar con una sonrisa y un mazo de 357 cartas.</p>
    <div class="hero-actions hero-actions--center">
      <a class="btn btn-primary" href="cartas.html">Ver las ${counts.total} cartas</a>
      <a class="btn btn-ghost" href="modo-risa.html">Entrar al Modo risa</a>
    </div>
  </div>
</section>
`;

const cardsIndexBody = `
<section class="page-hero band--red">
  <div class="wrap">
    <p class="eyebrow">Índice · ${counts.total} cartas</p>
    <h1>Índice de cartas</h1>
    <p class="lead">Busca por título, cita o número. O tira de la carta al azar y culpa al juez. Cada carta tiene su ficha con su arte, sus ataques y su nivel de vergüenza.</p>
    <div class="index-tools">
      <div class="search-box">
        <label class="visually-hidden" for="card-search">Buscar cartas</label>
        <input id="card-search" type="search" placeholder="Buscar por título, cita o número…" autocomplete="off" aria-controls="card-index">
      </div>
      <div class="index-actions">
        <button class="btn btn-ghost btn-small" id="random-card" type="button">Carta al azar</button>
        <p class="results-count" id="results-count" aria-live="polite">${counts.total} cartas en total</p>
      </div>
      <nav class="chips" aria-label="Categorías">
        ${categories.map((cat) => `<a class="chip" href="#${cat.id}">${esc(cat.title)} <span>${cat.items.length}</span></a>`).join('\n        ')}
      </nav>
      <p class="small muted">Las cartas pueden salir en más de una categoría. Es normal: como las deudas.</p>
    </div>
  </div>
</section>
<section class="section section--tight" id="card-index">
  <div class="wrap">
    ${categories.map(categorySection).join('\n    ')}
    <div class="center mt-2"><a class="btn btn-ghost btn-small" href="#top">Volver arriba ↑</a></div>
  </div>
</section>
`;

function cardPage(c) {
  const idx = idToIndex.get(c.id);
  const prev = cards[idx - 1];
  const next = cards[idx + 1];
  const related = (byTitle.get(c.title) || []).filter((x) => x.id !== c.id);
  const relLinks = related.map((r) => `<a href="${r.slug}.html">${r.fullArt ? 'versión Full Art' : 'carta base'} (#${r.id})</a>`).join(' · ');
  const prevHTML = prev
    ? `<a class="pager--prev" href="${prev.slug}.html"><span class="pager-label">← Anterior</span><span class="pager-title">#${prev.id} · ${esc(prev.title)}</span></a>`
    : '<span></span>';
  const nextHTML = next
    ? `<a class="pager--next" href="${next.slug}.html"><span class="pager-label">Siguiente →</span><span class="pager-title">#${next.id} · ${esc(next.title)}</span></a>`
    : '<span></span>';
  const quoteText = (c.quote || []).join(' ');
  const attnText = (c.attention || []).join(' ');
  const body = `
<div class="wrap card-page">
<article class="card-detail">
  <figure class="detail-art">
    <img src="../assets/cards/full/${c.slug}.webp" width="675" height="900" alt="Carta Nº ${c.id}: ${esc(c.title)}" loading="eager" decoding="async">
    <figcaption>${esc(c.code)} · ${esc(c.type)} · ${esc(c.rarity)}</figcaption>
  </figure>
  <div class="detail-info">
    <p class="eyebrow">Carta Nº ${c.id} · ${esc(c.code)}</p>
    <h1>${esc(c.title)}</h1>
    <p class="detail-sub">${esc(c.subtitle)}</p>
    <div class="badges">${badgeHTML(cardBadges(c))}</div>
    ${c.fullArt ? '<p class="small muted">Versión Full Art: misma carta, más arte y más lujo.</p>' : ''}
    <div class="detail-stats">
      <div class="stat-block"><span class="label">PACIENCIA</span><span class="value">${c.patience}</span></div>
      <div class="stat-block"><span class="label">BB</span><span class="value">${c.bb}</span></div>
      <div class="stat-block"><span class="label">KO</span><span class="value">${c.ko} EXP</span></div>
    </div>
    <section class="detail-block">
      <h2>Ataques</h2>
      ${c.attacks.map(attackHTML).join('\n      ')}
    </section>
    <section class="detail-block">
      <h2>Habilidad</h2>
      <div class="skill">
        <p class="skill-label">${esc(c.skill.label)}</p>
        <p>${esc(c.skill.lines[0])}</p>
        <p>${esc(c.skill.lines[1])}</p>
      </div>
    </section>
    <blockquote class="quote-block">${esc(quoteText)}</blockquote>
    <div class="attention">${esc(attnText)}</div>
    <div class="seal-row"><strong>Sello</strong> <span>${esc(c.seal)}</span></div>
    ${relLinks ? `<div class="callout mt-1"><p><strong>También existe:</strong> ${relLinks}.</p></div>` : ''}
    <div class="detail-footer-links">
      <a class="btn btn-ghost btn-small" href="../cartas.html">← Volver al índice</a>
      <a class="btn btn-ghost btn-small" href="../cartas.html#${typeSlug[c.type]}">Más ${typePlural[c.type]}</a>
    </div>
  </div>
</article>
<nav class="pager" aria-label="Cartas anterior y siguiente">
  ${prevHTML}
  ${nextHTML}
</nav>
</div>`;
  return layout({
    title: `Carta ${c.id}: ${c.title}`,
    description: `${c.title} — ${c.subtitle}. ${quoteText}`,
    body,
    prefix: '../',
    active: 'cartas',
  });
}

const openSourceBody = `
<section class="page-hero band--red">
  <div class="wrap">
    <p class="eyebrow">Código abierto · Sin abogados en la puerta</p>
    <h1>Código abierto (de verdad)</h1>
    <p class="lead">El juego entero está abierto: las cartas, los datos, las reglas, esta web y hasta el derecho a culpar al juez. Cópialo, reimprímelo, remézclalo y haz una versión que tu ex no pueda demandar.</p>
  </div>
</section>
<section class="section section--tight">
  <div class="wrap">
    <div class="split">
      <div class="prose">
        <p class="eyebrow">El proyecto</p>
        <h2>KEEP CALM DIVORCIADOS es un proyecto fan open-source.</h2>
        <p>Nació como una colección de cartas paródicas basadas en <a href="${esc(config.originalGameUrl)}" target="_blank" rel="noopener">${esc(config.originalGameLabel)}</a>. Los nombres de las cartas vienen de su lista pública de cartas y el tono está inspirado en su humor. El resto (reglas, textos, ilustraciones y esta web) es de esta colección.</p>
        <p>No hay anuncios, ni cookies, ni rastreadores, ni planes de suscripción. Tampoco hay abogados, aunque a veces lo parezca.</p>
        <div class="callout"><p><strong>Atribución importante:</strong> esta web es un proyecto fan no oficial y no está afiliada ni patrocinada por el juego original. Si eres el titular de Warhammer 40K y quieres que retiremos algo, dilo y lo hablamos con nuestros abogados (que no existen).</p></div>
      </div>
      <figure class="illustration">
        ${picture('opensource', 'Una imprenta gótica en una catedral tallando cartas luminosas, con ríos de luz dorada y tinta.', [800, 1400], '(min-width: 55rem) 46vw, 92vw')}
        <figcaption>Fabricación en serie de excusas legales.</figcaption>
      </figure>
    </div>
  </div>
</section>
<section class="section section--tight band" id="licencias">
  <div class="wrap">
    <div class="section-head">
      <p class="eyebrow">Licencias</p>
      <h2>Dos licencias, ninguna letra pequeña.</h2>
      <p class="lead">El código es libre y abierto. Las cartas y sus textos también, pero con atribución, uso no comercial y compartir igual.</p>
    </div>
    <div class="license-grid">
      <div class="license-card">
        <span class="license-name">${esc(config.codeLicense)}</span>
        <h3>Código de la web</h3>
        <p>Puedes copiar, modificar y distribuir el código de este sitio, también para proyectos comerciales, siempre que conserves el aviso de copyright y la licencia. Hecho con Node.js, HTML, CSS y JavaScript de andar por casa.</p>
        <p><a href="LICENSE">Ver texto completo de la licencia MIT</a></p>
      </div>
      <div class="license-card">
        <span class="license-name">${esc(config.contentLicense)}</span>
        <h3>Cartas, textos e ilustraciones</h3>
        <p>Puedes jugar, imprimir, compartir y remezclar las cartas y sus textos gratis. Debes acreditar el proyecto, no puedes venderlo y debes compartir igual. Si haces una versión peor, también; si es mejor, avísanos.</p>
        <p><a href="LICENSE-CONTENT.md">Ver resumen y atribución de la licencia de contenido</a></p>
      </div>
    </div>
    <div class="callout mt-2"><p><strong>Resumen sin abogados:</strong> úsalo, disfrútalo, dale crédito. No lo vendas. No lo registres como tuyo. Y no nos demandes: acabaríamos jugando a las cartas.</p></div>
  </div>
</section>
<section class="section section--tight">
  <div class="wrap">
    <div class="split">
      <div>
        <p class="eyebrow">Datos abiertos</p>
        <h2>Las ${counts.total} cartas, en un solo JSON.</h2>
        <p class="lead">Cada carta incluye su título, subtítulo, tipo, rareza, PACIENCIA, BB, ataques, habilidad, cita, «Atención» y sello. Hay ${counts.holo} holográficas, ${counts.rareClass} raras o épicas y ${counts.fullArt} Full Art. Todo está en el repositorio.</p>
        <div class="hero-actions">
          <a class="btn btn-primary" href="assets/data/cards.json" download>Descargar cards.json</a>
          <a class="btn btn-ghost" href="${esc(config.repoUrl)}" target="_blank" rel="noopener">Ver el repositorio</a>
        </div>
      </div>
      <div>
        <p class="eyebrow">Tecnología</p>
        <h2>HTML, CSS y Node. Nada de magia.</h2>
        <p>El sitio se genera con un script sin framework y se publica con <code class="inline-code">gh-pages</code>. Las imágenes de las ${counts.total} cartas y las ilustraciones están optimizadas en WebP.</p>
        <p>El slideshow del Modo risa funciona a un dedo. Sí, también con ratón. Sí, también con las flechas del teclado. No, no hemos probado a hacerlo con la nariz.</p>
      </div>
    </div>
  </div>
</section>
<section class="section section--tight band">
  <div class="wrap">
    <div class="section-head">
      <p class="eyebrow">Para valientes</p>
      <h2>Cómo se monta y se publica.</h2>
      <p class="lead">Dos ramas, un script y cero fé.</p>
    </div>
    <div class="split">
      <div>
        <h3>Ramas</h3>
        <ul class="prose">
          <li><strong>main</strong>: el código fuente, los datos, los scripts y la configuración. Aquí trabajas y aquí haces tus estropicios.</li>
          <li><strong>gh-pages</strong>: el sitio ya construido, listo para GitHub Pages. Es la rama que sirve la web.</li>
        </ul>
        <h3>Comandos</h3>
        <pre class="code-block">git clone ${esc(config.repoUrl)}
cd keep-calm-divorciados
npm install
npm run dev</pre>
        <pre class="code-block">npm run build
# genera dist/ con todas las páginas

npm run deploy
# publica dist/ en la rama gh-pages</pre>
      </div>
      <div>
        <h3>GitHub Pages y GitHub Actions</h3>
        <p>El flujo automático está en <code class="inline-code">.github/workflows/deploy.yml</code>. Cada push a <strong>main</strong> vuelve a construir el sitio y lo publica en <strong>gh-pages</strong> usando la dependencia <code class="inline-code">gh-pages</code>.</p>
        <p>Después, en GitHub: <strong>Settings → Pages → Deploy from a branch → gh-pages / (root)</strong>. Si prefieres desplegar desde tu máquina, puedes usar <code class="inline-code">npm run deploy</code> y configurar la página igual.</p>
        <div class="callout"><p><strong>Consejo:</strong> no juegues con la rama <code class="inline-code">gh-pages</code> a mano salvo que sepas lo que haces. Es como la letra pequeña de un contrato: mejor no tocarla.</p></div>
      </div>
    </div>
  </div>
</section>
<section class="section section--tight">
  <div class="wrap">
    <div class="section-head">
      <p class="eyebrow">Créditos</p>
      <h2>Gente a la que hay que darle las gracias (y a la que no).</h2>
    </div>
    <ul class="credits-list">
      <li><strong>Juego original:</strong> <a href="${esc(config.originalGameUrl)}" target="_blank" rel="noopener">Warhammer 40K</a>. Inspiración, nombres de las cartas y fuente de la lista de cartas. Mil gracias por el tono y por el caos.</li>
      <li><strong>Reglas, textos y código:</strong> KEEP CALM DIVORCIADOS, un proyecto fan open-source. Empezó como una broma y acabó teniendo ${counts.total} cartas.</li>
      <li><strong>Ilustraciones:</strong> generadas para esta colección con herramientas de imagen de IA (Nano Banana y Flux). Las versiones Full Art reutilizan la ilustración de su carta base con un diseño a sangre.</li>
      <li><strong>Tipografías:</strong> Cinzel y Spectral, de Google Fonts, bajo licencia SIL Open Font License.</li>
      <li><strong>Herramientas:</strong> Node.js, sharp y gh-pages. Y demasiado café.</li>
    </ul>
    <p class="small muted mt-1">Sin cookies, sin rastreadores, sin formularios. Este sitio solo recuerda lo que tú quieras recordar (y lo que tu ex quiera recordarte).</p>
  </div>
</section>
<section class="section section--tight center">
  <div class="wrap--narrow">
    <div class="ornament"><span>✦</span></div>
    <h2>¿Vas a contribuir o solo mirar?</h2>
    <p class="lead">Las dos opciones valen. Pero si añades cartas, que sean más divertidas que las nuestras; no es difícil.</p>
    <div class="hero-actions hero-actions--center">
      <a class="btn btn-primary" href="${esc(config.repoUrl)}" target="_blank" rel="noopener">Abrir el repositorio</a>
      <a class="btn btn-ghost" href="cartas.html">Volver a las cartas</a>
    </div>
  </div>
</section>
`;

/* ---------- build ---------- */
fs.rmSync(DIST, { recursive: true, force: true });
fs.mkdirSync(DIST, { recursive: true });
fs.cpSync(path.join(SRC, 'assets'), path.join(DIST, 'assets'), { recursive: true });
fs.cpSync(path.join(ROOT, 'public'), DIST, { recursive: true });
fs.mkdirSync(path.join(DIST, 'assets', 'data'), { recursive: true });
fs.copyFileSync(path.join(SRC, 'data', 'cards.json'), path.join(DIST, 'assets', 'data', 'cards.json'));
fs.copyFileSync(path.join(ROOT, 'LICENSE'), path.join(DIST, 'LICENSE'));
fs.copyFileSync(path.join(ROOT, 'LICENSE-CONTENT.md'), path.join(DIST, 'LICENSE-CONTENT.md'));

function writePage(relative, html) {
  const file = path.join(DIST, relative);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, html);
}

writePage('index.html', layout({
  title: '',
  description: `${counts.total} cartas, reglas absurdas y un slideshow para reír sin parar. KEEP CALM DIVORCIADOS es el juego de cartas donde tu PACIENCIA es lo único que te queda.`,
  body: homeBody,
  active: 'inicio',
}));
writePage('modo-risa.html', layout({
  title: 'Modo risa',
  description: `Slideshow de ${counts.total} cartas para reír sin parar. Toca, desliza o haz clic. Un dedo en móvil, un clic en escritorio.`,
  body: modoRisaBody,
  active: 'risa',
}));
writePage('reglas.html', layout({
  title: 'Reglas del juego',
  description: `Las reglas de KEEP CALM DIVORCIADOS: ${counts.total} cartas, 2–6 jugadores, PACIENCIA, BB, Sellos, COR y un juez que nunca se equivoca. Aprende a jugar sin abogado.`,
  body: reglasBody,
  active: 'reglas',
}));
writePage('cartas.html', layout({
  title: 'Índice de cartas',
  description: `Las ${counts.total} cartas de KEEP CALM DIVORCIADOS, separadas por tipos, rarezas, holográficas y Full Art. Cada carta con su ficha, su arte y su chiste.`,
  body: cardsIndexBody,
  active: 'cartas',
}));
writePage('codigo-abierto.html', layout({
  title: 'Código abierto',
  description: 'KEEP CALM DIVORCIADOS es un proyecto fan open-source. Licencias, datos, créditos y cómo montar y publicar el sitio en GitHub Pages.',
  body: openSourceBody,
  active: 'open',
}));

for (const c of cards) {
  writePage(`cartas/${c.slug}.html`, cardPage(c));
}

console.log(`Sitio generado en ${DIST}`);
console.log(`Páginas de carta: ${cards.length}`);
console.log(`Categorías: ${categories.map((c) => `${c.title} (${c.items.length})`).join(', ')}`);
console.log(`Mazo del slideshow: ${deck.length} cartas`);

