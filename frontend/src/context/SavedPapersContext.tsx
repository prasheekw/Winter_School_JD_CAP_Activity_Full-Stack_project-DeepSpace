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
import { savedPaperService } from '../services/savedPaperService';
import { ragService } from '../services/ragService';
import { useAuth } from './AuthContext';
import type { RagIngestResponse, SavedPaperEntry } from '../types/api';
import { parseApiError } from '../utils/errors';

export interface PaperIngestionState {
  status: 'idle' | 'ingesting' | 'completed' | 'error';
  result?: RagIngestResponse;
  error?: string;
}

interface SavedPapersContextValue {
  savedPapers: SavedPaperEntry[];
  count: number;
  isLoading: boolean;
  error: string | null;
  savingIds: Record<string, boolean>;
  removingIds: Record<number, boolean>;
  ingestionStates: Record<number, PaperIngestionState>;
  refreshSavedPapers: () => Promise<void>;
  savePaper: (canonicalArxivId: string) => Promise<{ ok: boolean; alreadySaved?: boolean; error?: string }>;
  removeSavedPaper: (savedPaperId: number) => Promise<{ ok: boolean; error?: string }>;
  ingestSavedPaper: (savedPaperId: number) => Promise<{ ok: boolean; data?: RagIngestResponse; error?: string }>;
  getSavedEntry: (canonicalArxivId: string) => SavedPaperEntry | undefined;
}

const SavedPapersContext = createContext<SavedPapersContextValue | undefined>(undefined);

export function SavedPapersProvider({ children }: { children: ReactNode }) {
  const { isAuthenticated, isLoading: isAuthLoading } = useAuth();
  const [savedPapers, setSavedPapers] = useState<SavedPaperEntry[]>([]);
  const [count, setCount] = useState<number>(0);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [savingIds, setSavingIds] = useState<Record<string, boolean>>({});
  const [removingIds, setRemovingIds] = useState<Record<number, boolean>>({});
  const [ingestionStates, setIngestionStates] = useState<Record<number, PaperIngestionState>>({});
  const inFlightIngestionsRef = useRef<Set<number>>(new Set());

  const refreshSavedPapers = useCallback(async () => {
    if (!isAuthenticated) {
      setSavedPapers([]);
      setCount(0);
      setError(null);
      setIngestionStates({});
      return;
    }

    setIsLoading(true);
    setError(null);
    try {
      const response = await savedPaperService.listSavedPapers();
      setSavedPapers(response.saved_papers ?? []);
      setCount(response.count ?? response.saved_papers?.length ?? 0);
    } catch (err) {
      const parsed = parseApiError(err, 'Failed to load your saved papers.');
      setError(parsed.message);
    } finally {
      setIsLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (isAuthLoading) return;
    if (isAuthenticated) {
      void refreshSavedPapers();
    } else {
      setSavedPapers([]);
      setCount(0);
      setError(null);
      setIngestionStates({});
      inFlightIngestionsRef.current.clear();
    }
  }, [isAuthenticated, isAuthLoading, refreshSavedPapers]);

  const savedByCanonicalId = useMemo(() => {
    const map = new Map<string, SavedPaperEntry>();
    for (const entry of savedPapers) {
      const canonical = entry.paper.canonical_arxiv_id || entry.paper.arxiv_id;
      if (canonical) {
        map.set(canonical, entry);
      }
      if (entry.paper.arxiv_id) {
        map.set(entry.paper.arxiv_id, entry);
      }
    }
    return map;
  }, [savedPapers]);

  const getSavedEntry = useCallback(
    (canonicalArxivId: string) => {
      return savedByCanonicalId.get(canonicalArxivId.trim());
    },
    [savedByCanonicalId],
  );

  const savePaper = useCallback(
    async (canonicalArxivId: string) => {
      const trimmedId = canonicalArxivId.trim();
      setSavingIds((prev) => ({ ...prev, [trimmedId]: true }));
      try {
        await savedPaperService.savePaper(trimmedId);
        await refreshSavedPapers();
        return { ok: true };
      } catch (err) {
        const parsed = parseApiError(err, 'Unable to save this paper right now.');
        if (parsed.isConflict) {
          await refreshSavedPapers();
          return { ok: true, alreadySaved: true };
        }
        return { ok: false, error: parsed.message };
      } finally {
        setSavingIds((prev) => {
          const next = { ...prev };
          delete next[trimmedId];
          return next;
        });
      }
    },
    [refreshSavedPapers],
  );

  const removeSavedPaper = useCallback(async (savedPaperId: number) => {
    setRemovingIds((prev) => ({ ...prev, [savedPaperId]: true }));
    try {
      await savedPaperService.removeSavedPaper(savedPaperId);
      setSavedPapers((prev) => {
        const next = prev.filter((item) => item.saved_paper_id !== savedPaperId);
        setCount(next.length);
        return next;
      });
      setIngestionStates((prev) => {
        if (!(savedPaperId in prev)) return prev;
        const next = { ...prev };
        delete next[savedPaperId];
        return next;
      });
      return { ok: true };
    } catch (err) {
      const parsed = parseApiError(err, 'Unable to remove this paper.');
      return { ok: false, error: parsed.message };
    } finally {
      setRemovingIds((prev) => {
        const next = { ...prev };
        delete next[savedPaperId];
        return next;
      });
    }
  }, []);

  const ingestSavedPaper = useCallback(async (savedPaperId: number) => {
    if (inFlightIngestionsRef.current.has(savedPaperId)) {
      return { ok: false, error: 'Preparation is already running for this paper.' };
    }

    inFlightIngestionsRef.current.add(savedPaperId);
    setIngestionStates((prev) => ({
      ...prev,
      [savedPaperId]: { status: 'ingesting' },
    }));

    try {
      const data = await ragService.ingestSavedPaper(savedPaperId);
      setIngestionStates((prev) => ({
        ...prev,
        [savedPaperId]: {
          status: 'completed',
          result: data,
        },
      }));
      return { ok: true, data };
    } catch (err) {
      const parsed = parseApiError(err, 'Could not prepare this paper for AI chat.');
      setIngestionStates((prev) => ({
        ...prev,
        [savedPaperId]: {
          status: 'error',
          error: parsed.message,
        },
      }));
      return { ok: false, error: parsed.message };
    } finally {
      inFlightIngestionsRef.current.delete(savedPaperId);
    }
  }, []);

  const value = useMemo<SavedPapersContextValue>(
    () => ({
      savedPapers,
      count,
      isLoading,
      error,
      savingIds,
      removingIds,
      ingestionStates,
      refreshSavedPapers,
      savePaper,
      removeSavedPaper,
      ingestSavedPaper,
      getSavedEntry,
    }),
    [
      savedPapers,
      count,
      isLoading,
      error,
      savingIds,
      removingIds,
      ingestionStates,
      refreshSavedPapers,
      savePaper,
      removeSavedPaper,
      ingestSavedPaper,
      getSavedEntry,
    ],
  );

  return <SavedPapersContext.Provider value={value}>{children}</SavedPapersContext.Provider>;
}

export function useSavedPapers(): SavedPapersContextValue {
  const context = useContext(SavedPapersContext);
  if (!context) {
    throw new Error('useSavedPapers must be used within a SavedPapersProvider');
  }
  return context;
}
