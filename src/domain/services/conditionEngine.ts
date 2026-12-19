import type {
  CardCondition,
  CardDefect,
  CardDefectKind,
  CardDefectSeverity,
  DefectImpactArea,
} from '../models/collection';
import type { RandomFn } from './gradingEngine';

interface DefectSpec {
  readonly kind: CardDefectKind;
  readonly impactArea: DefectImpactArea;
  readonly labels: Record<CardDefectSeverity, string>;
}

const DEFECT_CATALOG: readonly DefectSpec[] = [
  {
    kind: 'off_center',
    impactArea: 'centering',
    labels: {
      minor: 'Levemente descentrada',
      moderate: 'Descentrada de fábrica',
      heavy: 'Muy descentrada (miscut)',
    },
  },
  {
    kind: 'whitened_corners',
    impactArea: 'corners',
    labels: {
      minor: 'Puntito blanco en esquina',
      moderate: 'Esquinas blanqueadas',
      heavy: 'Esquinas desgastadas',
    },
  },
  {
    kind: 'edge_wear',
    impactArea: 'edges',
    labels: {
      minor: 'Roce fino en borde',
      moderate: 'Desgaste en bordes (silvering)',
      heavy: 'Bordes muy gastados',
    },
  },
  {
    kind: 'surface_scratch',
    impactArea: 'surface',
    labels: {
      minor: 'Micro-rayón en brillo',
      moderate: 'Rayón visible en superficie',
      heavy: 'Rayón marcado en el arte',
    },
  },
  {
    kind: 'print_line',
    impactArea: 'surface',
    labels: {
      minor: 'Línea sutil de impresión',
      moderate: 'Línea de impresión holográfica',
      heavy: 'Doble línea de impresión',
    },
  },
];

const CORNER_POSITIONS: readonly { xPct: number; yPct: number }[] = [
  { xPct: 8, yPct: 8 },
  { xPct: 92, yPct: 8 },
  { xPct: 8, yPct: 92 },
  { xPct: 92, yPct: 92 },
];

function clampUnit(value: number): number {
  if (!Number.isFinite(value)) return 0.5;
  return Math.min(0.999999, Math.max(0, value));
}

function pickPosition(kind: CardDefectKind, rng: RandomFn): { xPct: number; yPct: number } {
  if (kind === 'off_center') return { xPct: 50, yPct: 50 };
  if (kind === 'whitened_corners') {
    const idx = Math.floor(clampUnit(rng()) * CORNER_POSITIONS.length);
    return CORNER_POSITIONS[idx];
  }
  if (kind === 'edge_wear') {
    const onLeft = rng() < 0.5;
    return { xPct: onLeft ? 4 : 96, yPct: Math.round(20 + clampUnit(rng()) * 60) };
  }
  return {
    xPct: Math.round(22 + clampUnit(rng()) * 56),
    yPct: Math.round(22 + clampUnit(rng()) * 52),
  };
}

function rollSeverity(baseRoll: number, tier: 'light' | 'medium' | 'heavy'): CardDefectSeverity {
  if (tier === 'light') return 'minor';
  if (tier === 'medium') return baseRoll > 0.45 ? 'moderate' : 'minor';
  if (baseRoll > 0.55) return 'heavy';
  return baseRoll > 0.2 ? 'moderate' : 'minor';
}

export function createPackFreshCondition(): CardCondition {
  return {
    centeringOffsetX: 0,
    centeringOffsetY: 0,
    defects: [],
  };
}

export function rollCardCondition(rng: RandomFn): CardCondition {
  const qualityRoll = clampUnit(rng());

  // ~20% Pack Fresh (no defects -> real PSA 10 / BGS 10 candidate!)
  if (qualityRoll < 0.2) {
    return createPackFreshCondition();
  }

  let defectCount: number;
  let severityBand: 'light' | 'medium' | 'heavy';

  if (qualityRoll < 0.56) {
    // ~36%: 1 minor flaw (usually grades 8–9.5)
    defectCount = 1;
    severityBand = 'light';
  } else if (qualityRoll < 0.84) {
    // ~28%: 1–2 minor/moderate flaws (usually grades 6–8)
    defectCount = rng() > 0.5 ? 2 : 1;
    severityBand = 'medium';
  } else {
    // ~16%: 2–3 moderate/heavy flaws (usually grades 4–7)
    defectCount = rng() > 0.45 ? 3 : 2;
    severityBand = 'heavy';
  }

  const available = [...DEFECT_CATALOG];
  const defects: CardDefect[] = [];
  let centeringOffsetX = 0;
  let centeringOffsetY = 0;

  for (let i = 0; i < defectCount && available.length > 0; i += 1) {
    const pickIdx = Math.floor(clampUnit(rng()) * available.length);
    const [spec] = available.splice(pickIdx, 1);
    const severity = rollSeverity(clampUnit(rng()), severityBand);

    if (spec.kind === 'off_center') {
      const magnitude = severity === 'heavy' ? 11 : severity === 'moderate' ? 7 : 4;
      const signX = rng() < 0.5 ? -1 : 1;
      const signY = rng() < 0.5 ? -1 : 1;
      centeringOffsetX = signX * magnitude;
      centeringOffsetY = signY * Math.round(magnitude * 0.65);
    }

    defects.push({
      kind: spec.kind,
      severity,
      label: spec.labels[severity],
      impactArea: spec.impactArea,
      position: pickPosition(spec.kind, rng),
    });
  }

  return {
    centeringOffsetX,
    centeringOffsetY,
    defects,
  };
}
