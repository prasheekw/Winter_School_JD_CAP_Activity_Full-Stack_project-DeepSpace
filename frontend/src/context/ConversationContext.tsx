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
import { useAuth } from './AuthContext';
import { assistantService } from '../services/assistantService';
import { ragService } from '../services/ragService';
import type { AssistantResponse, RagQueryResponse } from '../types/api';
import { parseApiError } from '../utils/errors';

export interface AssistantTurn {
  id: string;
  response: AssistantResponse;
}

export interface RagChatTurn {
  id: string;
  query: string;
  response: RagQueryResponse;
}

const ASSISTANT_STORAGE_PREFIX = 'deepspace_assistant_history_v1_';
const RAG_STORAGE_PREFIX = 'deepspace_rag_history_v1_';

export function clearStoredConversations(): void {
  try {
    const keysToRemove: string[] = [];
    for (let i = 0; i < sessionStorage.length; i += 1) {
      const key = sessionStorage.key(i);
      if (
        key &&
        (key.startsWith(ASSISTANT_STORAGE_PREFIX) || key.startsWith(RAG_STORAGE_PREFIX))
      ) {
        keysToRemove.push(key);
      }
    }
    for (const key of keysToRemove) {
      sessionStorage.removeItem(key);
    }
  } catch {
    // Ignore storage access errors in restricted environments
  }
}

function createTurnId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function isValidAssistantTurn(item: unknown): item is AssistantTurn {
  if (!item || typeof item !== 'object') return false;
  const candidate = item as Partial<AssistantTurn>;
  if (typeof candidate.id !== 'string' || !candidate.response || typeof candidate.response !== 'object') {
    return false;
  }
  const resp = candidate.response as Partial<AssistantResponse>;
  return (
    typeof resp.query === 'string' &&
    typeof resp.report === 'string' &&
    Array.isArray(resp.papers)
  );
}

function isValidRagTurn(item: unknown): item is RagChatTurn {
  if (!item || typeof item !== 'object') return false;
  const candidate = item as Partial<RagChatTurn>;
  if (
    typeof candidate.id !== 'string' ||
    typeof candidate.query !== 'string' ||
    !candidate.response ||
    typeof candidate.response !== 'object'
  ) {
    return false;
  }
  const resp = candidate.response as Partial<RagQueryResponse>;
  return (
    typeof resp.query === 'string' &&
    typeof resp.answer === 'string' &&
    Array.isArray(resp.sources)
  );
}

function deduplicateById<T extends { id: string }>(items: T[]): T[] {
  const seen = new Set<string>();
  const unique: T[] = [];
  for (const item of items) {
    if (!seen.has(item.id)) {
      seen.add(item.id);
      unique.push(item);
    }
  }
  return unique;
}

function readStoredTurns<T extends { id: string }>(
  storageKey: string,
  validator: (item: unknown) => item is T,
): T[] {
  try {
    const raw = sessionStorage.getItem(storageKey);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return deduplicateById(parsed.filter(validator));
  } catch {
    return [];
  }
}

function writeStoredTurns<T>(storageKey: string, turns: T[]): void {
  try {
    sessionStorage.setItem(storageKey, JSON.stringify(turns));
  } catch {
    // Ignore quota or restricted storage errors
  }
}

interface ConversationContextValue {
  assistantTurns: AssistantTurn[];
  isAssistantGenerating: boolean;
  assistantActiveQuery: string | null;
  assistantError: string | null;
  assistantFailedQuery: string | null;
  submitAssistantQuestion: (rawQuery: string) => Promise<boolean>;

  ragTurns: RagChatTurn[];
  isRagQuerying: boolean;
  ragActiveQuery: string | null;
  ragError: string | null;
  ragFailedQuery: string | null;
  submitRagQuestion: (rawQuestion: string) => Promise<boolean>;
  setRagValidationError: (message: string | null) => void;
}

const ConversationContext = createContext<ConversationContextValue | undefined>(undefined);

export function ConversationProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const userId = user?.id ?? null;

  const hydratedUserIdRef = useRef<number | null>(null);
  const assistantInFlightRef = useRef(false);
  const ragInFlightRef = useRef(false);

  const [assistantTurns, setAssistantTurns] = useState<AssistantTurn[]>([]);
  const [isAssistantGenerating, setIsAssistantGenerating] = useState(false);
  const [assistantActiveQuery, setAssistantActiveQuery] = useState<string | null>(null);
  const [assistantError, setAssistantError] = useState<string | null>(null);
  const [assistantFailedQuery, setAssistantFailedQuery] = useState<string | null>(null);

  const [ragTurns, setRagTurns] = useState<RagChatTurn[]>([]);
  const [isRagQuerying, setIsRagQuerying] = useState(false);
  const [ragActiveQuery, setRagActiveQuery] = useState<string | null>(null);
  const [ragError, setRagError] = useState<string | null>(null);
  const [ragFailedQuery, setRagFailedQuery] = useState<string | null>(null);

  useEffect(() => {
    if (userId === null) {
      hydratedUserIdRef.current = null;
      setAssistantTurns([]);
      setRagTurns([]);
      setIsAssistantGenerating(false);
      setAssistantActiveQuery(null);
      setAssistantError(null);
      setAssistantFailedQuery(null);
      setIsRagQuerying(false);
      setRagActiveQuery(null);
      setRagError(null);
      setRagFailedQuery(null);
      return;
    }

    if (hydratedUserIdRef.current === userId) {
      return;
    }

    const loadedAssistant = readStoredTurns(
      `${ASSISTANT_STORAGE_PREFIX}${userId}`,
      isValidAssistantTurn,
    );
    const loadedRag = readStoredTurns(
      `${RAG_STORAGE_PREFIX}${userId}`,
      isValidRagTurn,
    );

    hydratedUserIdRef.current = userId;
    setAssistantTurns(loadedAssistant);
    setRagTurns(loadedRag);
  }, [userId]);

  const submitAssistantQuestion = useCallback(
    async (rawQuery: string): Promise<boolean> => {
      const trimmed = rawQuery.trim();
      if (!trimmed || assistantInFlightRef.current) return false;

      const requestUserId = userId;
      assistantInFlightRef.current = true;
      setIsAssistantGenerating(true);
      setAssistantError(null);
      setAssistantFailedQuery(null);
      setAssistantActiveQuery(trimmed);

      try {
        const response = await assistantService.askAssistant(trimmed);
        const newTurn: AssistantTurn = {
          id: createTurnId('ast'),
          response,
        };

        setAssistantTurns((prev) => {
          const next = deduplicateById([...prev, newTurn]);
          if (requestUserId !== null) {
            writeStoredTurns(`${ASSISTANT_STORAGE_PREFIX}${requestUserId}`, next);
          }
          return next;
        });
        setAssistantActiveQuery(null);
        return true;
      } catch (err) {
        const parsed = parseApiError(err, 'Unable to generate a research report right now.');
        setAssistantError(parsed.message);
        setAssistantFailedQuery(trimmed);
        setAssistantActiveQuery(null);
        return false;
      } finally {
        assistantInFlightRef.current = false;
        setIsAssistantGenerating(false);
      }
    },
    [userId],
  );

  const submitRagQuestion = useCallback(
    async (rawQuestion: string): Promise<boolean> => {
      const trimmed = rawQuestion.trim();
      if (!trimmed || ragInFlightRef.current) return false;

      const requestUserId = userId;
      ragInFlightRef.current = true;
      setIsRagQuerying(true);
      setRagError(null);
      setRagFailedQuery(null);
      setRagActiveQuery(trimmed);

      try {
        const response = await ragService.askSavedPapers(trimmed);
        const newTurn: RagChatTurn = {
          id: createTurnId('rag'),
          query: trimmed,
          response,
        };

        setRagTurns((prev) => {
          const next = deduplicateById([...prev, newTurn]);
          if (requestUserId !== null) {
            writeStoredTurns(`${RAG_STORAGE_PREFIX}${requestUserId}`, next);
          }
          return next;
        });
        setRagActiveQuery(null);
        return true;
      } catch (err) {
        const parsed = parseApiError(err, 'Unable to retrieve passages from your saved papers.');
        setRagError(parsed.message);
        setRagFailedQuery(trimmed);
        setRagActiveQuery(null);
        return false;
      } finally {
        ragInFlightRef.current = false;
        setIsRagQuerying(false);
      }
    },
    [userId],
  );

  const setRagValidationError = useCallback((message: string | null) => {
    setRagError(message);
  }, []);

  const value = useMemo<ConversationContextValue>(
    () => ({
      assistantTurns,
      isAssistantGenerating,
      assistantActiveQuery,
      assistantError,
      assistantFailedQuery,
      submitAssistantQuestion,
      ragTurns,
      isRagQuerying,
      ragActiveQuery,
      ragError,
      ragFailedQuery,
      submitRagQuestion,
      setRagValidationError,
    }),
    [
      assistantTurns,
      isAssistantGenerating,
      assistantActiveQuery,
      assistantError,
      assistantFailedQuery,
      submitAssistantQuestion,
      ragTurns,
      isRagQuerying,
      ragActiveQuery,
      ragError,
      ragFailedQuery,
      submitRagQuestion,
      setRagValidationError,
    ],
  );

  return <ConversationContext.Provider value={value}>{children}</ConversationContext.Provider>;
}

export function useConversations(): ConversationContextValue {
  const context = useContext(ConversationContext);
  if (!context) {
    throw new Error('useConversations must be used within a ConversationProvider');
  }
  return context;
}
