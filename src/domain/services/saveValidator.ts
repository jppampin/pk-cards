import {
  RARITY_ORDER,
  type CardCategory,
  type CardDefinition,
  type CardFinish,
  type RarityTier,
} from '../models/card';
import {
  CURRENT_SCHEMA_VERSION,
  type CardCondition,
  type CardDefect,
  type CardDefectKind,
  type CardDefectSeverity,
  type CardSource,
  type DefectImpactArea,
  type GameState,
  type GradingCompany,
  type GradingReport,
  type OwnedCard,
} from '../models/collection';
import { reconcileMissions } from './missionEngine';
import { getGradeMultiplier } from './valuationEngine';

const MAX_SAVE_BYTES = 2 * 1024 * 1024;
const MAX_COLLECTION_ITEMS = 5000;
const MAX_COINS = 1_000_000_000;
const MAX_CARD_VALUE_USD = 1_000_000;
const MAX_STAT_COUNT = 1_000_000;
const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const ALLOWED_FINISHES = new Set<CardFinish>(['normal', 'reverse_holo', 'holo', 'full_art']);
const ALLOWED_SOURCES = new Set<CardSource>(['pack', 'mystery_box', 'starter']);
const ALLOWED_CATEGORIES = new Set<CardCategory>(['Pokemon', 'Trainer', 'Energy']);
const ALLOWED_COMPANIES = new Set<GradingCompany>(['PKA', 'PSA', 'BGS']);
const ALLOWED_RARITIES = new Set<RarityTier>(RARITY_ORDER);
const ALLOWED_DEFECT_KINDS = new Set<CardDefectKind>([
  'off_center',
  'whitened_corners',
  'edge_wear',
  'surface_scratch',
  'print_line',
]);
const ALLOWED_SEVERITIES = new Set<CardDefectSeverity>(['minor', 'moderate', 'heavy']);
const ALLOWED_AREAS = new Set<DefectImpactArea>(['centering', 'corners', 'edges', 'surface']);

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return false;
  }
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

function parseJsonRejectingUnsafeKeys(rawJson: string): unknown {
  let unsafeKeyFound = false;
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson, (key, value) => {
      if (FORBIDDEN_KEYS.has(key)) {
        unsafeKeyFound = true;
      }
      return value;
    });
  } catch {
    throw new Error('El formato JSON de la partida no es válido.');
  }
  if (unsafeKeyFound) {
    throw new Error('Archivo de partida rechazado por clave insegura.');
  }
  return parsed;
}

function expectString(value: unknown, field: string, maxLen = 240): string {
  if (typeof value !== 'string' || value.length > maxLen) {
    throw new Error(`Campo inválido: ${field}`);
  }
  return value;
}

function expectBoundedNumber(
  value: unknown,
  field: string,
  min: number,
  max: number,
): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < min || value > max) {
    throw new Error(`Número fuera de rango: ${field}`);
  }
  return value;
}

const LOCAL_CARD_IMAGE_RE = /^\/cards\/[a-zA-Z0-9._-]+\/[a-zA-Z0-9._-]+\.webp$/;

function sanitizeImageUrl(value: unknown): string | undefined {
  if (value === undefined || value === null || value === '') return undefined;
  if (typeof value !== 'string') throw new Error('URL de imagen inválida');
  if (LOCAL_CARD_IMAGE_RE.test(value)) return value;
  if (value.startsWith('https://assets.tcgdex.net/')) return value;
  return undefined;
}

function validateCardSnapshot(raw: unknown): CardDefinition {
  if (!isPlainObject(raw)) throw new Error('Snapshot de carta inválido');

  const rarityTier = expectString(raw.rarityTier, 'rarityTier', 32) as RarityTier;
  if (!ALLOWED_RARITIES.has(rarityTier)) {
    throw new Error(`Rareza desconocida: ${rarityTier}`);
  }

  const category = expectString(raw.category, 'category', 32) as CardCategory;
  if (!ALLOWED_CATEGORIES.has(category)) {
    throw new Error(`Categoría desconocida: ${category}`);
  }

  const types = Array.isArray(raw.types)
    ? raw.types.filter((t): t is string => typeof t === 'string').slice(0, 6)
    : [];
  const weaknesses = Array.isArray(raw.weaknesses)
    ? raw.weaknesses.filter((w): w is string => typeof w === 'string').slice(0, 6)
    : [];
  const attacks = Array.isArray(raw.attacks)
    ? raw.attacks
        .filter(isPlainObject)
        .slice(0, 6)
        .map((atk) => ({
          name: expectString(atk.name, 'attack.name', 80),
          damage: typeof atk.damage === 'string' ? atk.damage.slice(0, 20) : undefined,
          effect: typeof atk.effect === 'string' ? atk.effect.slice(0, 260) : undefined,
          cost: Array.isArray(atk.cost)
            ? atk.cost.filter((c): c is string => typeof c === 'string').slice(0, 6)
            : undefined,
        }))
    : [];

  return {
    id: expectString(raw.id, 'card.id', 80),
    localId: expectString(raw.localId, 'card.localId', 32),
    setId: expectString(raw.setId, 'card.setId', 60),
    setName: expectString(raw.setName, 'card.setName', 100),
    name: expectString(raw.name, 'card.name', 100),
    category,
    hp:
      typeof raw.hp === 'number' && Number.isFinite(raw.hp) && raw.hp > 0
        ? Math.min(999, Math.round(raw.hp))
        : undefined,
    types,
    stage: typeof raw.stage === 'string' ? raw.stage.slice(0, 40) : undefined,
    illustrator:
      typeof raw.illustrator === 'string' ? raw.illustrator.slice(0, 80) : undefined,
    rarityTier,
    rawRarity: expectString(raw.rawRarity, 'card.rawRarity', 60),
    attacks,
    weaknesses,
    description:
      typeof raw.description === 'string' ? raw.description.slice(0, 400) : undefined,
    imageUrl: sanitizeImageUrl(raw.imageUrl),
    baseMarketValueUsd: expectBoundedNumber(
      raw.baseMarketValueUsd,
      'baseMarketValueUsd',
      0,
      MAX_CARD_VALUE_USD,
    ),
  };
}

function validateGrade(raw: unknown): GradingReport | null {
  if (raw === null || raw === undefined) return null;
  if (!isPlainObject(raw)) throw new Error('Reporte de gradeo inválido');

  const company = expectString(raw.company, 'grade.company', 10) as GradingCompany;
  if (!ALLOWED_COMPANIES.has(company)) {
    throw new Error(`Compañía de gradeo desconocida: ${company}`);
  }

  const overallGrade = expectBoundedNumber(raw.overallGrade, 'grade.overallGrade', 1, 10);
  if (!Number.isInteger(overallGrade)) {
    throw new Error('La nota global de gradeo debe ser un número entero entre 1 y 10.');
  }

  if (!isPlainObject(raw.subgrades)) throw new Error('Subgrades inválidos');
  const subgrades = {
    centering: expectBoundedNumber(raw.subgrades.centering, 'subgrades.centering', 1, 10),
    corners: expectBoundedNumber(raw.subgrades.corners, 'subgrades.corners', 1, 10),
    edges: expectBoundedNumber(raw.subgrades.edges, 'subgrades.edges', 1, 10),
    surface: expectBoundedNumber(raw.subgrades.surface, 'subgrades.surface', 1, 10),
  };

  const isPristine =
    Boolean(raw.isPristine) &&
    overallGrade === 10 &&
    subgrades.centering === 10 &&
    subgrades.corners === 10 &&
    subgrades.edges === 10 &&
    subgrades.surface === 10;

  return {
    company,
    overallGrade,
    isPristine,
    label: expectString(raw.label, 'grade.label', 40),
    subgrades,
    certNumber: expectString(raw.certNumber, 'grade.certNumber', 32),
    gradedAt: expectString(raw.gradedAt, 'grade.gradedAt', 40),
    // Always derive multiplier from validated grade to prevent save tampering/overflow.
    valueMultiplier: getGradeMultiplier(overallGrade, isPristine),
  };
}

function validateCondition(raw: unknown): CardCondition | undefined {
  if (raw === undefined || raw === null) return undefined;
  if (!isPlainObject(raw)) throw new Error('Estado físico de carta inválido');

  const centeringOffsetX = expectBoundedNumber(
    raw.centeringOffsetX,
    'condition.centeringOffsetX',
    -20,
    20,
  );
  const centeringOffsetY = expectBoundedNumber(
    raw.centeringOffsetY,
    'condition.centeringOffsetY',
    -20,
    20,
  );
  if (!Array.isArray(raw.defects) || raw.defects.length > 6) {
    throw new Error('Lista de fallas de carta inválida');
  }

  const defects: CardDefect[] = raw.defects.map((item) => {
    if (!isPlainObject(item) || !isPlainObject(item.position)) {
      throw new Error('Falla de carta inválida');
    }
    const kind = expectString(item.kind, 'defect.kind', 32) as CardDefectKind;
    if (!ALLOWED_DEFECT_KINDS.has(kind)) throw new Error(`Tipo de falla inválido: ${kind}`);

    const severity = expectString(item.severity, 'defect.severity', 16) as CardDefectSeverity;
    if (!ALLOWED_SEVERITIES.has(severity)) {
      throw new Error(`Severidad de falla inválida: ${severity}`);
    }

    const impactArea = expectString(item.impactArea, 'defect.impactArea', 16) as DefectImpactArea;
    if (!ALLOWED_AREAS.has(impactArea)) {
      throw new Error(`Área de impacto inválida: ${impactArea}`);
    }

    return {
      kind,
      severity,
      label: expectString(item.label, 'defect.label', 80),
      impactArea,
      position: {
        xPct: expectBoundedNumber(item.position.xPct, 'defect.position.xPct', 0, 100),
        yPct: expectBoundedNumber(item.position.yPct, 'defect.position.yPct', 0, 100),
      },
    };
  });

  return { centeringOffsetX, centeringOffsetY, defects };
}

function validateOwnedCard(raw: unknown): OwnedCard {
  if (!isPlainObject(raw)) throw new Error('Carta de colección inválida');

  const finish = expectString(raw.finish, 'owned.finish', 24) as CardFinish;
  if (!ALLOWED_FINISHES.has(finish)) throw new Error(`Acabado inválido: ${finish}`);

  const source = expectString(raw.source, 'owned.source', 24) as CardSource;
  if (!ALLOWED_SOURCES.has(source)) throw new Error(`Origen inválido: ${source}`);

  return {
    instanceId: expectString(raw.instanceId, 'owned.instanceId', 80),
    cardId: expectString(raw.cardId, 'owned.cardId', 80),
    obtainedAt: expectString(raw.obtainedAt, 'owned.obtainedAt', 40),
    source,
    finish,
    isFavorite: Boolean(raw.isFavorite),
    grade: validateGrade(raw.grade),
    condition: validateCondition(raw.condition),
    snapshot: validateCardSnapshot(raw.snapshot),
  };
}

export function parseAndValidateGameState(rawJson: string): GameState {
  if (typeof rawJson !== 'string' || rawJson.trim().length === 0) {
    throw new Error('El archivo de partida está vacío.');
  }
  if (rawJson.length > MAX_SAVE_BYTES) {
    throw new Error('El archivo de partida supera el límite permitido de 2 MB.');
  }

  const parsed = parseJsonRejectingUnsafeKeys(rawJson);

  if (!isPlainObject(parsed)) {
    throw new Error('La estructura raíz de la partida es inválida.');
  }
  if (parsed.schemaVersion !== CURRENT_SCHEMA_VERSION) {
    throw new Error(`Versión de partida no soportada: ${String(parsed.schemaVersion)}`);
  }
  if (!isPlainObject(parsed.profile) || !isPlainObject(parsed.profile.stats)) {
    throw new Error('Perfil de entrenadora inválido.');
  }
  if (!Array.isArray(parsed.collection) || parsed.collection.length > MAX_COLLECTION_ITEMS) {
    throw new Error('Colección inválida o excede el límite máximo.');
  }

  const rawStats = parsed.profile.stats;
  const stats = {
    packsOpened: expectBoundedNumber(rawStats.packsOpened, 'stats.packsOpened', 0, MAX_STAT_COUNT),
    boxesOpened: expectBoundedNumber(rawStats.boxesOpened, 'stats.boxesOpened', 0, MAX_STAT_COUNT),
    cardsGraded: expectBoundedNumber(rawStats.cardsGraded, 'stats.cardsGraded', 0, MAX_STAT_COUNT),
    cardsSold: expectBoundedNumber(rawStats.cardsSold, 'stats.cardsSold', 0, MAX_STAT_COUNT),
    highestPullValueUsd: expectBoundedNumber(
      rawStats.highestPullValueUsd,
      'stats.highestPullValueUsd',
      0,
      MAX_CARD_VALUE_USD * 25,
    ),
    dailyStreak: expectBoundedNumber(rawStats.dailyStreak, 'stats.dailyStreak', 0, 100_000),
  };

  const seenInstanceIds = new Set<string>();
  const collection = parsed.collection.map((rawCard) => {
    const owned = validateOwnedCard(rawCard);
    if (seenInstanceIds.has(owned.instanceId)) {
      throw new Error(`ID de carta duplicado en la partida: ${owned.instanceId}`);
    }
    seenInstanceIds.add(owned.instanceId);
    return owned;
  });

  const rawMissions = Array.isArray(parsed.missions) ? parsed.missions : [];
  const claimedMap = new Set(
    rawMissions
      .filter((m): m is Record<string, unknown> => isPlainObject(m) && m.claimed === true)
      .map((m) => String(m.id)),
  );
  const missions = reconcileMissions([], stats, collection).map((m) => ({
    ...m,
    claimed: claimedMap.has(m.id) && m.progress >= m.target,
  }));

  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    profile: {
      trainerName:
        expectString(parsed.profile.trainerName, 'profile.trainerName', 40).trim() ||
        'Entrenadora',
      coins: expectBoundedNumber(parsed.profile.coins, 'profile.coins', 0, MAX_COINS),
      freePlayMode: Boolean(parsed.profile.freePlayMode),
      soundEnabled: parsed.profile.soundEnabled !== false,
      dailyRewardLastClaimed:
        typeof parsed.profile.dailyRewardLastClaimed === 'string'
          ? parsed.profile.dailyRewardLastClaimed.slice(0, 40)
          : null,
      stats,
    },
    collection,
    missions,
  };
}
