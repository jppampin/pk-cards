import type { MissionId, MissionState, OwnedCard, PlayerStats } from '../models/collection';

interface MissionTemplate {
  readonly id: MissionId;
  readonly title: string;
  readonly description: string;
  readonly target: number;
  readonly rewardCoins: number;
}

const MISSION_TEMPLATES: readonly MissionTemplate[] = [
  {
    id: 'open_first_pack',
    title: '¡Primer Sobre!',
    description: 'Abrí tu primer sobre de cartas Pokémon.',
    target: 1,
    rewardCoins: 180,
  },
  {
    id: 'open_five_packs',
    title: 'Fanática de los Sobres',
    description: 'Abrí 5 sobres en total.',
    target: 5,
    rewardCoins: 450,
  },
  {
    id: 'open_mystery_box',
    title: 'Caja Sorpresa',
    description: 'Abrí tu primera Mystery Box.',
    target: 1,
    rewardCoins: 350,
  },
  {
    id: 'pull_ultra_rare',
    title: '¡Hit Legendario!',
    description: 'Conseguí una carta Ultra Rara o Secreta.',
    target: 1,
    rewardCoins: 500,
  },
  {
    id: 'grade_first_card',
    title: 'Coleccionista Profesional',
    description: 'Gradeá tu primera carta en el Laboratorio.',
    target: 1,
    rewardCoins: 300,
  },
  {
    id: 'achieve_gem_mint_10',
    title: 'Perfección Nota 10',
    description: 'Conseguí una carta en Slab con nota 10.',
    target: 1,
    rewardCoins: 800,
  },
  {
    id: 'collect_15_unique',
    title: 'Álbum en Marcha',
    description: 'Coleccioná 15 cartas diferentes en tu álbum.',
    target: 15,
    rewardCoins: 400,
  },
  {
    id: 'collect_30_unique',
    title: 'Maestra del Álbum',
    description: 'Coleccioná 30 cartas diferentes en tu álbum.',
    target: 30,
    rewardCoins: 900,
  },
];

export function createInitialMissions(): MissionState[] {
  return MISSION_TEMPLATES.map((tpl) => ({
    ...tpl,
    progress: 0,
    claimed: false,
  }));
}

function computeProgress(
  id: MissionId,
  stats: PlayerStats,
  collection: readonly OwnedCard[],
): number {
  switch (id) {
    case 'open_first_pack':
    case 'open_five_packs':
      return stats.packsOpened;
    case 'open_mystery_box':
      return stats.boxesOpened;
    case 'pull_ultra_rare':
      return collection.filter(
        (c) =>
          c.snapshot.rarityTier === 'ultra_rare' || c.snapshot.rarityTier === 'secret_rare',
      ).length;
    case 'grade_first_card':
      return stats.cardsGraded;
    case 'achieve_gem_mint_10':
      return collection.filter((c) => c.grade !== null && c.grade.overallGrade === 10).length;
    case 'collect_15_unique':
    case 'collect_30_unique':
      return new Set(collection.map((c) => c.cardId)).size;
  }
}

export function reconcileMissions(
  existing: readonly MissionState[],
  stats: PlayerStats,
  collection: readonly OwnedCard[],
): MissionState[] {
  const existingById = new Map(existing.map((m) => [m.id, m]));

  return MISSION_TEMPLATES.map((tpl) => {
    const prev = existingById.get(tpl.id);
    const rawProgress = computeProgress(tpl.id, stats, collection);
    return {
      ...tpl,
      progress: Math.min(tpl.target, rawProgress),
      claimed: prev?.claimed ?? false,
    };
  });
}
