import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type { SetSummary } from '@domain/models/card';
import type {
  GameState,
  GradingCompany,
  GradingServiceTier,
  MissionId,
  OwnedCard,
} from '@domain/models/collection';
import type { MysteryBoxTier, MysteryBoxTierId } from '@domain/models/shop';
import type { AppContainer } from '../../app/container';

export type ActiveTab = 'shop' | 'binder' | 'grading' | 'profile';

export interface OpeningSession {
  readonly kind: 'pack' | 'mystery_box';
  readonly title: string;
  readonly accentColor: string;
  readonly setId: string;
  readonly tier?: MysteryBoxTier;
  readonly featuredCard?: OwnedCard;
  readonly bonusCoins?: number;
  readonly cards: readonly OwnedCard[];
}

export interface ToastNotice {
  readonly id: number;
  readonly message: string;
  readonly tone: 'success' | 'error' | 'info';
}

interface GameContextValue {
  readonly state: GameState | null;
  readonly sets: readonly SetSummary[];
  readonly loading: boolean;
  readonly busy: boolean;
  readonly activeTab: ActiveTab;
  readonly setActiveTab: (tab: ActiveTab) => void;
  readonly openingSession: OpeningSession | null;
  readonly closeOpeningSession: () => void;
  readonly selectedCard: OwnedCard | null;
  readonly setSelectedCard: (card: OwnedCard | null) => void;
  readonly preselectedGradeCardId: string | null;
  readonly openGradingForCard: (instanceId: string) => void;
  readonly clearPreselectedGradeCard: () => void;
  readonly toast: ToastNotice | null;
  readonly notify: (message: string, tone?: ToastNotice['tone']) => void;
  readonly openPack: (setId: string) => Promise<void>;
  readonly openMysteryBox: (tierId: MysteryBoxTierId, setId: string) => Promise<void>;
  readonly gradeCard: (
    instanceId: string,
    company: GradingCompany,
    tier: GradingServiceTier,
  ) => Promise<OwnedCard | null>;
  readonly sellCard: (instanceId: string) => Promise<void>;
  readonly sellDuplicates: () => Promise<void>;
  readonly toggleFavorite: (instanceId: string) => Promise<void>;
  readonly claimDailyReward: () => Promise<void>;
  readonly claimMission: (missionId: MissionId) => Promise<void>;
  readonly toggleFreePlay: () => Promise<void>;
  readonly toggleSound: () => Promise<void>;
  readonly updateTrainerName: (name: string) => Promise<void>;
  readonly exportSaveJson: () => string;
  readonly importSaveJson: (raw: string) => Promise<boolean>;
  readonly sound: AppContainer['sound'];
}

const GameContext = createContext<GameContextValue | null>(null);

export function GameProvider({
  container,
  children,
}: {
  container: AppContainer;
  children: ReactNode;
}) {
  const [state, setState] = useState<GameState | null>(null);
  const [sets, setSets] = useState<readonly SetSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [activeTab, setActiveTab] = useState<ActiveTab>('shop');
  const [openingSession, setOpeningSession] = useState<OpeningSession | null>(null);
  const [selectedCard, setSelectedCard] = useState<OwnedCard | null>(null);
  const [preselectedGradeCardId, setPreselectedGradeCardId] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastNotice | null>(null);

  const stateRef = useRef<GameState | null>(null);
  const busyRef = useRef(false);

  const commitState = useCallback((next: GameState) => {
    stateRef.current = next;
    setState(next);
  }, []);

  const notify = useCallback(
    (message: string, tone: ToastNotice['tone'] = 'info') => {
      const id = Date.now();
      setToast({ id, message, tone });
      window.setTimeout(() => {
        setToast((prev) => (prev?.id === id ? null : prev));
      }, 3600);
    },
    [],
  );

  // Single-flight mutation lock prevents stale-closure clobbering across async operations.
  const runMutation = useCallback(
    async <T,>(
      task: (current: GameState) => Promise<T>,
      fallbackError: string,
    ): Promise<T | null> => {
      const current = stateRef.current;
      if (!current || busyRef.current) return null;
      busyRef.current = true;
      setBusy(true);
      try {
        return await task(current);
      } catch (err) {
        notify(err instanceof Error ? err.message : fallbackError, 'error');
        return null;
      } finally {
        busyRef.current = false;
        setBusy(false);
      }
    },
    [notify],
  );

  useEffect(() => {
    let active = true;
    Promise.all([
      container.gameService.loadOrInitializeGame(),
      container.catalog.listSets(),
    ])
      .then(([loadedState, loadedSets]) => {
        if (!active) return;
        commitState(loadedState);
        setSets(loadedSets);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [container, commitState]);

  const openPack = useCallback(
    async (setId: string) => {
      await runMutation(async (current) => {
        const outcome = await container.gameService.openBoosterPack(current, setId);
        commitState(outcome.state);
        const setMeta = sets.find((s) => s.id === setId);
        setOpeningSession({
          kind: 'pack',
          title: setMeta?.name ?? 'Sobre Pokémon',
          accentColor: setMeta?.accentColor ?? '#f59e0b',
          setId,
          cards: outcome.pulledCards,
        });
      }, 'Error al abrir el sobre.');
    },
    [runMutation, container, commitState, sets],
  );

  const openMysteryBox = useCallback(
    async (tierId: MysteryBoxTierId, setId: string) => {
      await runMutation(async (current) => {
        const outcome = await container.gameService.openMysteryBox(current, tierId, setId);
        commitState(outcome.state);
        setOpeningSession({
          kind: 'mystery_box',
          title: outcome.opening.tier.name,
          accentColor: outcome.opening.tier.accentTo,
          setId,
          tier: outcome.opening.tier,
          featuredCard: outcome.opening.featuredCard,
          bonusCoins: outcome.opening.bonusCoins,
          cards: outcome.opening.cards,
        });
      }, 'Error al abrir la Mystery Box.');
    },
    [runMutation, container, commitState],
  );

  const gradeCard = useCallback(
    async (
      instanceId: string,
      company: GradingCompany,
      tier: GradingServiceTier,
    ): Promise<OwnedCard | null> => {
      return runMutation(async (current) => {
        const outcome = await container.gameService.gradeCard(
          current,
          instanceId,
          company,
          tier,
        );
        commitState(outcome.state);
        container.sound.playGradeComplete(
          outcome.state.profile.soundEnabled,
          outcome.gradedCard.grade?.overallGrade ?? 8,
        );
        notify(
          `¡Encapsulada! ${outcome.gradedCard.snapshot.name} obtuvo ${outcome.gradedCard.grade?.label}`,
          'success',
        );
        return outcome.gradedCard;
      }, 'No se pudo gradear la carta.');
    },
    [runMutation, container, commitState, notify],
  );

  const sellCard = useCallback(
    async (instanceId: string) => {
      await runMutation(async (current) => {
        const outcome = await container.gameService.sellCard(current, instanceId);
        commitState(outcome.state);
        setSelectedCard((prev) => (prev?.instanceId === instanceId ? null : prev));
        container.sound.playCoin(outcome.state.profile.soundEnabled);
        notify(`Vendiste la carta por +${outcome.coinsEarned} monedas.`, 'success');
      }, 'No se pudo vender la carta.');
    },
    [runMutation, container, commitState, notify],
  );

  const sellDuplicates = useCallback(async () => {
    await runMutation(async (current) => {
      const outcome = await container.gameService.sellDuplicates(current);
      commitState(outcome.state);
      if (outcome.soldCount === 0) {
        notify('No hay repetidas vendibles (protegemos tus favoritas y gradeadas).', 'info');
      } else {
        container.sound.playCoin(outcome.state.profile.soundEnabled);
        notify(
          `Vendiste ${outcome.soldCount} repetidas por +${outcome.coinsEarned} monedas.`,
          'success',
        );
      }
    }, 'No se pudieron vender las repetidas.');
  }, [runMutation, container, commitState, notify]);

  const toggleFavorite = useCallback(
    async (instanceId: string) => {
      await runMutation(async (current) => {
        const next = await container.gameService.toggleFavorite(current, instanceId);
        commitState(next);
        setSelectedCard((prev) => {
          if (!prev || prev.instanceId !== instanceId) return prev;
          return next.collection.find((c) => c.instanceId === instanceId) ?? prev;
        });
      }, 'No se pudo actualizar favorita.');
    },
    [runMutation, container, commitState],
  );

  const claimDailyReward = useCallback(async () => {
    await runMutation(async (current) => {
      const outcome = await container.gameService.claimDailyReward(current);
      commitState(outcome.state);
      container.sound.playCoin(outcome.state.profile.soundEnabled);
      notify(
        `¡Regalo diario! +${outcome.coinsEarned} monedas (racha día ${outcome.streak}).`,
        'success',
      );
    }, 'Regalo aún no disponible.');
  }, [runMutation, container, commitState, notify]);

  const claimMission = useCallback(
    async (missionId: MissionId) => {
      await runMutation(async (current) => {
        const outcome = await container.gameService.claimMissionReward(current, missionId);
        commitState(outcome.state);
        container.sound.playCoin(outcome.state.profile.soundEnabled);
        notify(`¡Misión reclamada! +${outcome.coinsEarned} monedas.`, 'success');
      }, 'No se pudo reclamar la misión.');
    },
    [runMutation, container, commitState, notify],
  );

  const toggleFreePlay = useCallback(async () => {
    await runMutation(async (current) => {
      const next = await container.gameService.toggleFreePlayMode(current);
      commitState(next);
      notify(
        next.profile.freePlayMode
          ? 'Modo Libre activado: ¡sobres, cajas y gradeo ilimitados!'
          : 'Modo Coleccionista activado: volvés a jugar con monedas.',
        'info',
      );
    }, 'No se pudo cambiar el modo de juego.');
  }, [runMutation, container, commitState, notify]);

  const toggleSound = useCallback(async () => {
    await runMutation(async (current) => {
      const next = await container.gameService.toggleSound(current);
      commitState(next);
    }, 'No se pudo cambiar el sonido.');
  }, [runMutation, container, commitState]);

  const updateTrainerName = useCallback(
    async (name: string) => {
      await runMutation(async (current) => {
        const next = await container.gameService.updateTrainerName(current, name);
        commitState(next);
        notify('Nombre de entrenadora actualizado.', 'success');
      }, 'No se pudo actualizar el nombre.');
    },
    [runMutation, container, commitState, notify],
  );

  const exportSaveJson = useCallback(() => {
    if (!stateRef.current) return '';
    return container.gameService.exportSave(stateRef.current);
  }, [container]);

  const importSaveJson = useCallback(
    async (raw: string): Promise<boolean> => {
      const imported = await runMutation(async () => {
        const next = await container.gameService.importSave(raw);
        commitState(next);
        notify(`¡Partida importada! ${next.collection.length} cartas cargadas.`, 'success');
        return true;
      }, 'No se pudo importar la partida.');
      return imported === true;
    },
    [runMutation, container, commitState, notify],
  );

  const openGradingForCard = useCallback((instanceId: string) => {
    setSelectedCard(null);
    setOpeningSession(null);
    setPreselectedGradeCardId(instanceId);
    setActiveTab('grading');
  }, []);

  const value = useMemo<GameContextValue>(
    () => ({
      state,
      sets,
      loading,
      busy,
      activeTab,
      setActiveTab,
      openingSession,
      closeOpeningSession: () => setOpeningSession(null),
      selectedCard,
      setSelectedCard,
      preselectedGradeCardId,
      openGradingForCard,
      clearPreselectedGradeCard: () => setPreselectedGradeCardId(null),
      toast,
      notify,
      openPack,
      openMysteryBox,
      gradeCard,
      sellCard,
      sellDuplicates,
      toggleFavorite,
      claimDailyReward,
      claimMission,
      toggleFreePlay,
      toggleSound,
      updateTrainerName,
      exportSaveJson,
      importSaveJson,
      sound: container.sound,
    }),
    [
      state,
      sets,
      loading,
      busy,
      activeTab,
      openingSession,
      selectedCard,
      preselectedGradeCardId,
      openGradingForCard,
      toast,
      notify,
      openPack,
      openMysteryBox,
      gradeCard,
      sellCard,
      sellDuplicates,
      toggleFavorite,
      claimDailyReward,
      claimMission,
      toggleFreePlay,
      toggleSound,
      updateTrainerName,
      exportSaveJson,
      importSaveJson,
      container.sound,
    ],
  );

  return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
}

export function useGame(): GameContextValue {
  const ctx = useContext(GameContext);
  if (!ctx) throw new Error('useGame debe usarse dentro de GameProvider');
  return ctx;
}
