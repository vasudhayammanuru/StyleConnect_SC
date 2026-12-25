import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import type {
  AvailabilityStatus,
  ConsultationBrief,
  ConsultationStatus,
  ConsultationType,
  Designer,
  Lookboard,
  PortfolioItem,
  Specialization,
  StyleConnectState,
  UserProfile,
  UserRole,
} from '../types/models';
import { INITIAL_STATE } from '../data/seed';
import type { LoginInput, RegisterInput } from '../services/authService';
import { api, setAuthToken } from '../services/apiClient';

interface AppContextValue {
  state: StyleConnectState;
  toastMessage: string | null;
  showToast: (message: string) => void;
  login: (input: LoginInput) => Promise<UserProfile>;
  register: (input: RegisterInput) => Promise<UserProfile>;
  demoLogin: (role: UserRole) => Promise<UserProfile>;
  switchRole: (role: UserRole) => Promise<void>;
  logout: () => void;
  updateProfile: (patch: Partial<UserProfile>) => Promise<void>;
  toggleFavoriteDesigner: (designerId: string) => Promise<void>;
  bookConsultation: (
    designer: Designer,
    type: ConsultationType,
    brief: ConsultationBrief
  ) => Promise<void>;
  updateConsultationStatus: (consultationId: string, status: ConsultationStatus) => Promise<void>;
  startOrGetThread: (designer: Designer) => Promise<string>;
  sendMessage: (
    threadId: string,
    text: string,
    lookboardId?: string,
    imageUrl?: string
  ) => Promise<void>;
  markThreadRead: (threadId: string) => Promise<void>;
  addPortfolioItem: (designerId: string, item: PortfolioItem) => Promise<void>;
  deletePortfolioItem: (designerId: string, itemId: string) => Promise<void>;
  updateDesignerSettings: (
    designerId: string,
    patch: Partial<
      Pick<Designer, 'consultationFee' | 'offersFreeIntro' | 'availability' | 'specializations' | 'bio'>
    >
  ) => Promise<void>;
  saveLookboard: (lookboard: Lookboard) => Promise<Lookboard>;
  shareLookboard: (lookboardId: string, note?: string) => Promise<string>;
  refreshWorkspace: () => Promise<void>;
  requestLookboardModification: (lookboardId: string, section: string, note: string) => Promise<void>;
  approveLookboard: (lookboardId: string) => Promise<void>;
  addressModificationRequest: (lookboardId: string, modId: string) => Promise<void>;
  activeDesignerProfile: Designer;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<StyleConnectState>(INITIAL_STATE);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === message ? null : prev));
    }, 3000);
  }, []);

  const handleApiError = useCallback(
    (err: unknown, fallback = 'Could not complete request.') => {
      const msg = err instanceof Error ? err.message : fallback;
      showToast(msg);
    },
    [showToast]
  );

  const login = useCallback(
    async (input: LoginInput) => {
      const res = await api.login({
        email: input.email,
        password: input.password,
        role: input.role,
      });
      setAuthToken(res.token);
      setState(res.snapshot);
      const name = res.snapshot.currentUser?.name.split(' ')[0] ?? 'there';
      showToast(`Welcome back, ${name}`);
      return res.snapshot.currentUser!;
    },
    [showToast]
  );

  const register = useCallback(
    async (input: RegisterInput) => {
      const res = await api.register({
        name: input.name,
        email: input.email,
        password: input.password,
        city: input.city,
        role: input.role,
        studioName: input.studioName,
        preferredStyles: input.preferredStyles,
      });
      setAuthToken(res.token);
      setState(res.snapshot);
      const name = res.snapshot.currentUser?.name.split(' ')[0] ?? 'there';
      showToast(`Welcome to StyleConnect, ${name}`);
      return res.snapshot.currentUser!;
    },
    [showToast]
  );

  const demoLogin = useCallback(
    async (role: UserRole) => {
      const res = await api.demoLogin(role);
      setAuthToken(res.token);
      setState(res.snapshot);
      showToast(`Signed into ${role === 'designer' ? 'Designer Studio' : 'Customer Preview'}`);
      return res.snapshot.currentUser!;
    },
    [showToast]
  );

  const switchRole = useCallback(
    async (role: UserRole) => {
      try {
        const res = await api.switchRole(role);
        setAuthToken(res.token);
        setState(res.snapshot);
        showToast(`Switched to ${role === 'designer' ? 'Designer Studio' : 'Customer View'}`);
      } catch (err) {
        handleApiError(err, 'Could not switch role.');
      }
    },
    [handleApiError, showToast]
  );

  const logout = useCallback(() => {
    setAuthToken(null);
    setState(INITIAL_STATE);
  }, []);

  const updateProfile = useCallback(
    async (patch: Partial<UserProfile>) => {
      try {
        const res = await api.updateProfile({ name: patch.name, city: patch.city });
        setState((prev) => ({
          ...prev,
          currentUser: prev.currentUser ? { ...prev.currentUser, ...res.user } : res.user,
        }));
        showToast('Profile saved');
      } catch (err) {
        handleApiError(err, 'Could not save profile.');
      }
    },
    [handleApiError, showToast]
  );

  const toggleFavoriteDesigner = useCallback(
    async (designerId: string) => {
      try {
        const res = await api.toggleFavorite(designerId);
        setState((prev) => ({ ...prev, favoriteDesignerIds: res.favoriteDesignerIds }));
        showToast(res.saved ? 'Saved to favourites' : 'Removed from saved designers');
      } catch (err) {
        handleApiError(err, 'Could not update saved designers.');
      }
    },
    [handleApiError, showToast]
  );

  const bookConsultation = useCallback(
    async (designer: Designer, type: ConsultationType, brief: ConsultationBrief) => {
      try {
        const res = await api.createConsultation({
          designerId: designer.id,
          type,
          brief,
        });
        setState((prev) => {
          const hasThread = prev.threads.some((t) => t.id === res.thread.id);
          const threads = hasThread
            ? prev.threads.map((t) => (t.id === res.thread.id ? res.thread : t))
            : [res.thread, ...prev.threads];
          return {
            ...prev,
            consultations: [res.consultation, ...prev.consultations],
            threads,
            messages: {
              ...prev.messages,
              [res.thread.id]: [...(prev.messages[res.thread.id] ?? []), res.message],
            },
          };
        });
        showToast(`Consultation requested with ${designer.name}`);
      } catch (err) {
        handleApiError(err, 'Could not book consultation.');
      }
    },
    [handleApiError, showToast]
  );

  const updateConsultationStatus = useCallback(
    async (consultationId: string, status: ConsultationStatus) => {
      try {
        const res = await api.updateConsultationStatus(consultationId, status);
        setState((prev) => ({
          ...prev,
          consultations: prev.consultations.map((c) =>
            c.id === consultationId ? res.consultation : c
          ),
        }));
        const labels: Record<ConsultationStatus, string> = {
          pending: 'Moved to pending',
          confirmed: 'Consultation accepted',
          completed: 'Marked as completed',
          declined: 'Request declined',
        };
        showToast(labels[status]);
      } catch (err) {
        handleApiError(err, 'Could not update consultation.');
      }
    },
    [handleApiError, showToast]
  );

  const startOrGetThread = useCallback(
    async (designer: Designer) => {
      const res = await api.ensureThread(designer.id);
      setState((prev) => {
        const exists = prev.threads.some((t) => t.id === res.thread.id);
        return {
          ...prev,
          threads: exists ? prev.threads : [res.thread, ...prev.threads],
          messages: {
            ...prev.messages,
            [res.thread.id]: prev.messages[res.thread.id] ?? [],
          },
        };
      });
      return res.thread.id;
    },
    []
  );

  const sendMessage = useCallback(
    async (threadId: string, text: string, lookboardId?: string, imageUrl?: string) => {
      if (!text.trim() && !imageUrl) return;
      try {
        const res = await api.sendMessage(threadId, text, lookboardId, imageUrl);
        setState((prev) => ({
          ...prev,
          messages: {
            ...prev.messages,
            [threadId]: [...(prev.messages[threadId] ?? []), res.message],
          },
          threads: prev.threads.map((t) => (t.id === threadId ? res.thread : t)),
        }));
      } catch (err) {
        handleApiError(err, 'Could not send message.');
        throw err;
      }
    },
    [handleApiError]
  );

  const markThreadRead = useCallback(async (threadId: string) => {
    try {
      const res = await api.markThreadRead(threadId);
      setState((prev) => ({
        ...prev,
        threads: prev.threads.map((t) => (t.id === threadId ? res.thread : t)),
      }));
    } catch {
      // Non-blocking read indicator update
    }
  }, []);

  const addPortfolioItem = useCallback(
    async (designerId: string, item: PortfolioItem) => {
      try {
        const res = await api.addPortfolioItem(designerId, {
          title: item.title,
          category: item.category,
          description: item.description,
          estimatedRange: item.estimatedRange,
          imageUrl: item.imageUrl,
          palette: item.palette,
        });
        setState((prev) => ({
          ...prev,
          designers: prev.designers.map((d) =>
            d.id === designerId ? { ...d, portfolio: [res.item, ...d.portfolio] } : d
          ),
        }));
        showToast('Added to portfolio');
      } catch (err) {
        handleApiError(err, 'Could not upload portfolio piece.');
        throw err;
      }
    },
    [handleApiError, showToast]
  );

  const deletePortfolioItem = useCallback(
    async (designerId: string, itemId: string) => {
      try {
        await api.deletePortfolioItem(designerId, itemId);
        setState((prev) => ({
          ...prev,
          designers: prev.designers.map((d) =>
            d.id === designerId
              ? { ...d, portfolio: d.portfolio.filter((p) => p.id !== itemId) }
              : d
          ),
        }));
        showToast('Removed from portfolio');
      } catch (err) {
        handleApiError(err, 'Could not remove portfolio piece.');
      }
    },
    [handleApiError, showToast]
  );

  const updateDesignerSettings = useCallback(
    async (
      designerId: string,
      patch: Partial<
        Pick<
          Designer,
          'consultationFee' | 'offersFreeIntro' | 'availability' | 'specializations' | 'bio'
        >
      >
    ) => {
      try {
        const res = await api.updateDesignerSettings(designerId, patch);
        setState((prev) => ({
          ...prev,
          designers: prev.designers.map((d) => (d.id === designerId ? res.designer : d)),
        }));
        showToast('Designer settings updated');
      } catch (err) {
        handleApiError(err, 'Could not update designer settings.');
      }
    },
    [handleApiError, showToast]
  );

  const saveLookboard = useCallback(
    async (lookboard: Lookboard) => {
      try {
        const res = await api.saveLookboard(lookboard);
        setState((prev) => {
          const exists = prev.lookboards.some((lb) => lb.id === res.lookboard.id);
          const nextLookboards = exists
            ? prev.lookboards.map((lb) => (lb.id === res.lookboard.id ? res.lookboard : lb))
            : [res.lookboard, ...prev.lookboards];
          const nextConsultations = res.consultation
            ? prev.consultations.map((c) =>
                c.id === res.consultation!.id ? res.consultation! : c
              )
            : prev.consultations;
          let nextThreads = prev.threads;
          let nextMessages = prev.messages;
          if (res.thread) {
            const hasThread = prev.threads.some((t) => t.id === res.thread!.id);
            nextThreads = hasThread
              ? prev.threads.map((t) => (t.id === res.thread!.id ? res.thread! : t))
              : [res.thread, ...prev.threads];
            if (res.message) {
              const existingMsgs = prev.messages[res.thread.id] ?? [];
              const hasMsg = existingMsgs.some((m) => m.id === res.message!.id);
              nextMessages = {
                ...prev.messages,
                [res.thread.id]: hasMsg ? existingMsgs : [...existingMsgs, res.message],
              };
            }
          }
          return {
            ...prev,
            lookboards: nextLookboards,
            consultations: nextConsultations,
            threads: nextThreads,
            messages: nextMessages,
          };
        });
        showToast('Lookboard saved & shared with client');
        return res.lookboard;
      } catch (err) {
        handleApiError(err, 'Could not save lookboard.');
        throw err;
      }
    },
    [handleApiError, showToast]
  );

  const shareLookboard = useCallback(
    async (lookboardId: string, note?: string) => {
      try {
        const res = await api.shareLookboard(lookboardId, note);
        setState((prev) => {
          const hasThread = prev.threads.some((t) => t.id === res.thread.id);
          const nextThreads = hasThread
            ? prev.threads.map((t) => (t.id === res.thread.id ? res.thread : t))
            : [res.thread, ...prev.threads];
          const existingMsgs = prev.messages[res.thread.id] ?? [];
          return {
            ...prev,
            lookboards: prev.lookboards.map((lb) =>
              lb.id === res.lookboard.id ? res.lookboard : lb
            ),
            threads: nextThreads,
            messages: {
              ...prev.messages,
              [res.thread.id]: [...existingMsgs, res.message],
            },
          };
        });
        showToast('Lookboard shared in customer chat');
        return res.thread.id;
      } catch (err) {
        handleApiError(err, 'Could not share lookboard.');
        throw err;
      }
    },
    [handleApiError, showToast]
  );

  const refreshWorkspace = useCallback(async () => {
    try {
      const res = await api.fetchWorkspace();
      setState(res.snapshot);
    } catch {
      // Non-blocking background sync
    }
  }, []);

  const requestLookboardModification = useCallback(
    async (lookboardId: string, section: string, note: string) => {
      try {
        const res = await api.requestModification(lookboardId, section, note);
        setState((prev) => ({
          ...prev,
          lookboards: prev.lookboards.map((lb) => (lb.id === lookboardId ? res.lookboard : lb)),
        }));
        showToast('Modification request sent to designer');
      } catch (err) {
        handleApiError(err, 'Could not send modification request.');
      }
    },
    [handleApiError, showToast]
  );

  const approveLookboard = useCallback(
    async (lookboardId: string) => {
      try {
        const res = await api.approveLookboard(lookboardId);
        setState((prev) => ({
          ...prev,
          lookboards: prev.lookboards.map((lb) => (lb.id === lookboardId ? res.lookboard : lb)),
        }));
        showToast('Lookboard approved');
      } catch (err) {
        handleApiError(err, 'Could not approve lookboard.');
      }
    },
    [handleApiError, showToast]
  );

  const addressModificationRequest = useCallback(
    async (lookboardId: string, modId: string) => {
      try {
        const res = await api.addressModification(lookboardId, modId);
        setState((prev) => ({
          ...prev,
          lookboards: prev.lookboards.map((lb) => (lb.id === lookboardId ? res.lookboard : lb)),
        }));
        showToast('Marked modification addressed');
      } catch (err) {
        handleApiError(err, 'Could not update modification status.');
      }
    },
    [handleApiError, showToast]
  );

  const activeDesignerProfile = useMemo(() => {
    const id = state.currentUser?.designerId ?? 'des-ananya';
    return state.designers.find((d) => d.id === id) ?? state.designers[0];
  }, [state.currentUser?.designerId, state.designers]);

  const value = useMemo<AppContextValue>(
    () => ({
      state,
      toastMessage,
      showToast,
      login,
      register,
      demoLogin,
      switchRole,
      logout,
      updateProfile,
      toggleFavoriteDesigner,
      bookConsultation,
      updateConsultationStatus,
      startOrGetThread,
      sendMessage,
      markThreadRead,
      addPortfolioItem,
      deletePortfolioItem,
      updateDesignerSettings,
      saveLookboard,
      shareLookboard,
      refreshWorkspace,
      requestLookboardModification,
      approveLookboard,
      addressModificationRequest,
      activeDesignerProfile,
    }),
    [
      state,
      toastMessage,
      showToast,
      login,
      register,
      demoLogin,
      switchRole,
      logout,
      updateProfile,
      toggleFavoriteDesigner,
      bookConsultation,
      updateConsultationStatus,
      startOrGetThread,
      sendMessage,
      markThreadRead,
      addPortfolioItem,
      deletePortfolioItem,
      updateDesignerSettings,
      saveLookboard,
      shareLookboard,
      refreshWorkspace,
      requestLookboardModification,
      approveLookboard,
      addressModificationRequest,
      activeDesignerProfile,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}

export type { AvailabilityStatus, Specialization };
