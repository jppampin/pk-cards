import fs from 'node:fs/promises';
import path from 'node:path';

const ROOT_DIR = path.resolve(decodeURIComponent(new URL('..', import.meta.url).pathname));
const PUBLIC_CATALOG_DIR = path.join(ROOT_DIR, 'public', 'catalog');
const PUBLIC_CARDS_DIR = path.join(ROOT_DIR, 'public', 'cards');

const TCGDEX_ES = 'https://api.tcgdex.net/v2/es';
const TCGDEX_EN = 'https://api.tcgdex.net/v2/en';
const ALLOWED_ASSET_PREFIX = 'https://assets.tcgdex.net/';
const CONCURRENCY = 12;
const FETCH_TIMEOUT_MS = 12000;

const SETS_TO_SYNC = [
  {
    id: 'sv03.5',
    fallbackName: 'Escarlata y Púrpura — 151',
    releaseDate: '2023-09-22',
    packPriceCoins: 150,
    accentColor: '#ec4899',
  },
  {
    id: 'sv03',
    fallbackName: 'Llamas Obsidianas',
    releaseDate: '2023-08-11',
    packPriceCoins: 140,
    accentColor: '#f97316',
  },
  {
    id: 'sv02',
    fallbackName: 'Evoluciones en Paldea',
    releaseDate: '2023-06-09',
    packPriceCoins: 130,
    accentColor: '#10b981',
  },
  {
    id: 'sv01',
    fallbackName: 'Escarlata y Púrpura',
    releaseDate: '2023-03-31',
    packPriceCoins: 120,
    accentColor: '#6366f1',
  },
  {
    id: 'swsh7',
    fallbackName: 'Cielos Evolutivos',
    releaseDate: '2021-08-27',
    packPriceCoins: 180,
    accentColor: '#06b6d4',
  },
  {
    id: 'base1',
    fallbackName: 'Set Base (1999)',
    releaseDate: '1999-01-09',
    packPriceCoins: 220,
    accentColor: '#eab308',
  },
  {
    id: 'me01',
    fallbackName: 'Megaevolución',
    releaseDate: '2025-09-26',
    packPriceCoins: 170,
    accentColor: '#e11d48',
  },
  {
    id: 'xyp',
    fallbackName: 'XY Promos (M Absol EX)',
    releaseDate: '2013-10-12',
    packPriceCoins: 190,
    accentColor: '#8b5cf6',
  },
  {
    id: 'B1',
    fallbackName: 'Mega Rising (Pocket)',
    releaseDate: '2025-10-30',
    packPriceCoins: 180,
    accentColor: '#be123c',
  },
];

const FALLBACK_BASE_VALUES_USD = {
  common: 0.2,
  uncommon: 0.55,
  rare: 1.8,
  holo_rare: 5.5,
  ultra_rare: 19,
  secret_rare: 58,
};

function normalizeRarity(rawRarity) {
  const lower = (rawRarity ?? '').toLowerCase();
  if (
    lower.includes('hyper') ||
    lower.includes('hiper') ||
    lower.includes('secret') ||
    lower.includes('special illustration') ||
    lower.includes('ilustración rara especial') ||
    lower.includes('gold') ||
    lower.includes('rainbow')
  ) {
    return 'secret_rare';
  }
  if (
    lower.includes('ultra') ||
    lower.includes('double rare') ||
    lower.includes('doble rara') ||
    lower.includes('illustration rare') ||
    lower.includes('ilustración rara') ||
    lower.includes('shiny') ||
    lower.includes('vmax') ||
    lower.includes('vstar') ||
    lower.includes(' ex') ||
    lower.includes('gx')
  ) {
    return 'ultra_rare';
  }
  if (lower.includes('holo') || lower.includes('radiant')) return 'holo_rare';
  if (lower.includes('rare') || lower.includes('rara')) return 'rare';
  if (lower.includes('uncommon') || lower.includes('infrecuente')) return 'uncommon';
  return 'common';
}

function estimateRarityFromPosition(localId, officialCount) {
  const num = Number.parseInt(localId, 10);
  if (!Number.isFinite(num) || officialCount <= 0) return 'common';
  if (num > officialCount) {
    return num > officialCount + Math.max(8, Math.floor(officialCount * 0.14))
      ? 'secret_rare'
      : 'ultra_rare';
  }
  const ratio = num / officialCount;
  if (ratio > 0.88) return 'holo_rare';
  if (ratio > 0.72) return 'rare';
  if (ratio > 0.42) return 'uncommon';
  return 'common';
}

function normalizeCategory(raw) {
  const lower = (raw ?? '').toLowerCase();
  if (lower.includes('trainer') || lower.includes('entrenador')) return 'Trainer';
  if (lower.includes('energy') || lower.includes('energ')) return 'Energy';
  return 'Pokemon';
}

function extractMarketPriceUsd(detail, rarity) {
  const tcg = detail?.pricing?.tcgplayer;
  if (tcg && typeof tcg === 'object') {
    for (const variantKey of ['holofoil', 'reverse-holofoil', 'normal', '1st-edition-holofoil']) {
      const variant = tcg[variantKey];
      if (variant && typeof variant.marketPrice === 'number' && variant.marketPrice > 0) {
        return Math.round(variant.marketPrice * 100) / 100;
      }
      if (variant && typeof variant.midPrice === 'number' && variant.midPrice > 0) {
        return Math.round(variant.midPrice * 100) / 100;
      }
    }
  }
  const cm = detail?.pricing?.cardmarket;
  if (cm) {
    const eur = cm['avg-holo'] ?? cm.trend ?? cm.avg;
    if (typeof eur === 'number' && eur > 0) {
      return Math.round(eur * 1.08 * 100) / 100;
    }
  }
  return FALLBACK_BASE_VALUES_USD[rarity];
}

function sanitizeLocalSegment(value) {
  return String(value).replace(/[^a-zA-Z0-9._-]/g, '_');
}

async function fetchWithTimeout(url, retries = 2) {
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
    try {
      const res = await fetch(url, { signal: controller.signal });
      clearTimeout(timer);
      if (res.ok) return res;
      if (res.status === 404) return null;
    } catch {
      clearTimeout(timer);
    }
    await new Promise((r) => setTimeout(r, 250 * (attempt + 1)));
  }
  return null;
}

async function fetchJson(url) {
  const res = await fetchWithTimeout(url);
  if (!res) return null;
  try {
    return await res.json();
  } catch {
    return null;
  }
}

async function fileExists(filePath) {
  try {
    const stat = await fs.stat(filePath);
    return stat.size > 0;
  } catch {
    return false;
  }
}

async function downloadCardImage(remoteBaseUrl, fallbackEnBaseUrl, setId, localId) {
  const safeSet = sanitizeLocalSegment(setId);
  const safeLocal = sanitizeLocalSegment(localId);
  const dir = path.join(PUBLIC_CARDS_DIR, safeSet);
  const filePath = path.join(dir, `${safeLocal}.webp`);
  const publicPath = `/cards/${safeSet}/${safeLocal}.webp`;

  if (await fileExists(filePath)) {
    return publicPath;
  }

  const candidates = [];
  for (const base of [remoteBaseUrl, fallbackEnBaseUrl]) {
    if (!base || typeof base !== 'string' || !base.startsWith(ALLOWED_ASSET_PREFIX)) continue;
    if (base.endsWith('.webp')) {
      candidates.push(base);
    } else {
      candidates.push(`${base}/high.webp`, `${base}/low.webp`);
    }
  }

  for (const url of candidates) {
    const res = await fetchWithTimeout(url, 1);
    if (!res) continue;
    const buffer = Buffer.from(await res.arrayBuffer());
    if (buffer.length > 500) {
      await fs.mkdir(dir, { recursive: true });
      await fs.writeFile(filePath, buffer);
      return publicPath;
    }
  }
  return undefined;
}

async function runPool(items, concurrency, workerFn) {
  const results = new Array(items.length);
  let cursor = 0;
  const worker = async () => {
    while (cursor < items.length) {
      const idx = cursor;
      cursor += 1;
      results[idx] = await workerFn(items[idx], idx);
    }
  };
  await Promise.all(Array.from({ length: Math.min(concurrency, items.length) }, () => worker()));
  return results;
}

async function syncSet(setConfig) {
  console.log(`\n[Sync] Descargando expansión ${setConfig.id} (${setConfig.fallbackName})...`);
  const setEs = await fetchJson(`${TCGDEX_ES}/sets/${encodeURIComponent(setConfig.id)}`);
  const setEn = await fetchJson(`${TCGDEX_EN}/sets/${encodeURIComponent(setConfig.id)}`);
  const primarySet = setEs?.cards?.length ? setEs : setEn;

  if (!primarySet?.cards?.length) {
    console.warn(`[Sync] No se pudo obtener el set ${setConfig.id}, omitiendo.`);
    return null;
  }

  const enBriefById = new Map((setEn?.cards ?? []).map((c) => [c.id, c]));
  const officialCount = primarySet.cardCount?.official ?? primarySet.cards.length;
  const setName = setEs?.name ?? setConfig.fallbackName ?? setEn?.name ?? setConfig.id;

  let doneCount = 0;
  let imgCount = 0;

  const cards = await runPool(primarySet.cards, CONCURRENCY, async (brief) => {
    const detailEs = await fetchJson(`${TCGDEX_ES}/cards/${encodeURIComponent(brief.id)}`);
    const detailEn =
      detailEs?.pricing?.tcgplayer || detailEs?.pricing?.cardmarket
        ? null
        : await fetchJson(`${TCGDEX_EN}/cards/${encodeURIComponent(brief.id)}`);

    const detail = detailEs ?? detailEn ?? {};
    const pricingSource =
      detailEs?.pricing?.tcgplayer || detailEs?.pricing?.cardmarket ? detailEs : detailEn ?? detailEs;

    const rarityTier = detail.rarity
      ? normalizeRarity(detail.rarity)
      : estimateRarityFromPosition(brief.localId, officialCount);

    const enBrief = enBriefById.get(brief.id);
    const localImage = await downloadCardImage(
      detailEs?.image ?? brief.image,
      detailEn?.image ?? enBrief?.image,
      setConfig.id,
      brief.localId,
    );
    if (localImage) imgCount += 1;

    doneCount += 1;
    if (doneCount % 50 === 0 || doneCount === primarySet.cards.length) {
      console.log(`  [${setConfig.id}] ${doneCount}/${primarySet.cards.length} cartas (${imgCount} imágenes)`);
    }

    const attacks = (detail.attacks ?? [])
      .filter((a) => typeof a?.name === 'string')
      .slice(0, 4)
      .map((a) => ({
        name: a.name,
        ...(a.damage !== undefined ? { damage: String(a.damage) } : {}),
        ...(Array.isArray(a.cost) ? { cost: a.cost } : {}),
        ...(typeof a.effect === 'string' ? { effect: a.effect } : {}),
      }));

    return {
      id: brief.id,
      localId: brief.localId,
      setId: setConfig.id,
      setName,
      name: detail.name ?? brief.name,
      category: normalizeCategory(detail.category),
      ...(typeof detail.hp === 'number' ? { hp: detail.hp } : {}),
      types: Array.isArray(detail.types) && detail.types.length > 0 ? detail.types : ['Pokémon'],
      ...(detail.stage ? { stage: detail.stage } : {}),
      ...(detail.illustrator ? { illustrator: detail.illustrator } : {}),
      rarityTier,
      rawRarity: detail.rarity ?? rarityTier,
      attacks,
      weaknesses: (detail.weaknesses ?? [])
        .map((w) => w?.type)
        .filter((t) => typeof t === 'string'),
      ...(detail.description ? { description: detail.description } : {}),
      ...(localImage ? { imageUrl: localImage } : {}),
      baseMarketValueUsd: extractMarketPriceUsd(pricingSource, rarityTier),
    };
  });

  await fs.mkdir(PUBLIC_CATALOG_DIR, { recursive: true });
  await fs.writeFile(
    path.join(PUBLIC_CATALOG_DIR, `${setConfig.id}.json`),
    JSON.stringify(cards),
  );

  return {
    id: setConfig.id,
    name: setName,
    releaseDate: primarySet.releaseDate ?? setConfig.releaseDate,
    totalCards: cards.length,
    source: 'offline',
    packPriceCoins: setConfig.packPriceCoins,
    accentColor: setConfig.accentColor,
  };
}

async function main() {
  const requestedIds = new Set(process.argv.slice(2).filter(Boolean));
  const indexPath = path.join(PUBLIC_CATALOG_DIR, 'index.json');
  let existingById = new Map();
  try {
    const prev = JSON.parse(await fs.readFile(indexPath, 'utf8'));
    if (Array.isArray(prev?.sets)) {
      existingById = new Map(prev.sets.map((s) => [s.id, s]));
    }
  } catch {
    // No previous index yet.
  }

  const targets =
    requestedIds.size > 0
      ? SETS_TO_SYNC.filter((cfg) => requestedIds.has(cfg.id))
      : SETS_TO_SYNC;

  for (const cfg of targets) {
    const summary = await syncSet(cfg);
    if (summary) existingById.set(summary.id, summary);
  }

  const syncedSets = SETS_TO_SYNC.map((cfg) => existingById.get(cfg.id)).filter(Boolean);

  await fs.mkdir(PUBLIC_CATALOG_DIR, { recursive: true });
  await fs.writeFile(
    indexPath,
    JSON.stringify(
      {
        syncedAt: new Date().toISOString(),
        sets: syncedSets,
      },
      null,
      2,
    ),
  );

  const totalCards = syncedSets.reduce((acc, s) => acc + s.totalCards, 0);
  console.log(`\n✅ Sincronización completa: ${syncedSets.length} expansiones, ${totalCards} cartas guardadas en public/catalog y public/cards.`);
}

main().catch((err) => {
  console.error('❌ Error al sincronizar catálogo offline:', err);
  process.exit(1);
});
