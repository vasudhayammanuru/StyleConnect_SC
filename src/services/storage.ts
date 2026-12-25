import { INITIAL_STATE } from '../data/seed';
import type { StyleConnectState } from '../types/models';

const STORAGE_KEY = 'styleconnect_state_v1';

export function loadPersistedState(): StyleConnectState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_STATE;
    const parsed = JSON.parse(raw) as Partial<StyleConnectState>;
    return {
      ...INITIAL_STATE,
      ...parsed,
      designers: parsed.designers?.length ? parsed.designers : INITIAL_STATE.designers,
      lookboards: parsed.lookboards?.length ? parsed.lookboards : INITIAL_STATE.lookboards,
      consultations: parsed.consultations ?? INITIAL_STATE.consultations,
      threads: parsed.threads ?? INITIAL_STATE.threads,
      messages: parsed.messages ?? INITIAL_STATE.messages,
      favoriteDesignerIds: parsed.favoriteDesignerIds ?? INITIAL_STATE.favoriteDesignerIds,
    };
  } catch {
    return INITIAL_STATE;
  }
}

export function savePersistedState(state: StyleConnectState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function clearPersistedState(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore
  }
}
