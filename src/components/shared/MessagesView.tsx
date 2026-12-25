import React, { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ImagePlus, MessageCircle, Palette, Send, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { readFileAsDataUrl } from '../../services/designerService';
import { Avatar, EmptyState } from '../ui/primitives';

interface MessagesViewProps {
  initialThreadId?: string | null;
  onOpenLookboard: (lookboardId: string) => void;
  onClearInitialThread?: () => void;
}

export function MessagesView({
  initialThreadId,
  onOpenLookboard,
  onClearInitialThread,
}: MessagesViewProps) {
  const { state, sendMessage, markThreadRead } = useApp();
  const role = state.currentUser?.role ?? 'customer';
  const [activeThreadId, setActiveThreadId] = useState<string | null>(
    initialThreadId ?? state.threads[0]?.id ?? null
  );
  const [mobileShowThread, setMobileShowThread] = useState<boolean>(Boolean(initialThreadId));
  const [draft, setDraft] = useState('');
  const [pendingImageUrl, setPendingImageUrl] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (initialThreadId) {
      setActiveThreadId(initialThreadId);
      setMobileShowThread(true);
      markThreadRead(initialThreadId);
      onClearInitialThread?.();
    }
  }, [initialThreadId, markThreadRead, onClearInitialThread]);

  const activeThread = state.threads.find((t) => t.id === activeThreadId) ?? null;
  const threadMessages = activeThread ? state.messages[activeThread.id] ?? [] : [];

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [threadMessages.length]);

  const handleAttachPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await readFileAsDataUrl(file);
      setPendingImageUrl(dataUrl);
      setUploadError(null);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Unable to attach image.');
    } finally {
      e.target.value = '';
    }
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeThread || (!draft.trim() && !pendingImageUrl) || isSending) return;
    setIsSending(true);
    try {
      await sendMessage(
        activeThread.id,
        draft.trim(),
        undefined,
        pendingImageUrl ?? undefined
      );
      setDraft('');
      setPendingImageUrl(null);
      setUploadError(null);
    } catch {
      // Toast already surfaced by context
    } finally {
      setIsSending(false);
    }
  };

  if (state.threads.length === 0) {
    return (
      <div className="px-5 py-8 lg:px-10">
        <h1 className="font-display text-3xl font-semibold text-[#241C19] mb-6">Messages</h1>
        <EmptyState
          icon={<MessageCircle className="w-6 h-6" />}
          title="No conversations yet"
          description="Book a consultation or tap Message on any designer profile to start chatting."
        />
      </div>
    );
  }

  return (
    <div className="lg:px-8 lg:py-8">
      <div className="grid grid-cols-1 lg:grid-cols-[320px_1fr] lg:gap-6 lg:min-h-[calc(100vh-5rem)]">
        {/* Thread list */}
        <section
          className={`${
            mobileShowThread ? 'hidden lg:flex' : 'flex'
          } flex-col px-5 py-6 lg:p-4 lg:bg-[#FFFDF9] lg:rounded-3xl lg:border lg:border-[#ECE4D8]`}
        >
          <div className="pb-4 border-b border-[#EFE7DC]">
            <h1 className="font-display text-3xl font-semibold text-[#241C19]">Messages</h1>
            <p className="text-xs text-[#6E5F57] mt-0.5 tabular-nums">
              {state.threads.length} active {state.threads.length === 1 ? 'conversation' : 'conversations'}
            </p>
          </div>

          <div className="divide-y divide-[#EFE7DC] mt-1">
            {state.threads.map((thread) => {
              const counterpartName = role === 'customer' ? thread.designerName : thread.customerName;
              const counterpartSub =
                role === 'customer' ? thread.designerStudio : 'Client inquiry';
              const active = thread.id === activeThreadId;
              return (
                <button
                  key={thread.id}
                  type="button"
                  onClick={() => {
                    setActiveThreadId(thread.id);
                    setMobileShowThread(true);
                    markThreadRead(thread.id);
                  }}
                  className={`w-full flex items-center gap-3.5 py-4 px-2.5 text-left rounded-2xl transition-colors cursor-pointer ${
                    active ? 'bg-[#F2ECE3]/80' : 'hover:bg-[#F2ECE3]/45'
                  }`}
                >
                  <Avatar
                    name={counterpartName}
                    src={role === 'customer' ? thread.designerImage : undefined}
                    size="md"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <p className="text-sm font-semibold text-[#241C19] truncate">
                        {counterpartName}
                      </p>
                      <span className="text-[11px] text-[#6E5F57] shrink-0 tabular-nums">
                        {thread.lastMessageTime}
                      </span>
                    </div>
                    <p className="text-xs text-[#85756C]">{counterpartSub}</p>
                    <p className="text-xs text-[#4F423B] truncate mt-1">{thread.lastMessage}</p>
                  </div>
                  {thread.unreadCount > 0 && (
                    <span className="min-w-[20px] h-[20px] px-1 rounded-full bg-[#681E2B] text-[#FAF7F2] text-[10px] font-semibold flex items-center justify-center tabular-nums shrink-0">
                      {thread.unreadCount}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </section>

        {/* Active chat thread */}
        <section
          className={`${
            mobileShowThread ? 'flex' : 'hidden lg:flex'
          } flex-col h-[calc(100vh-66px)] lg:h-[calc(100vh-5rem)] bg-[#FAF7F2] lg:bg-[#FFFDF9] lg:rounded-3xl lg:border lg:border-[#ECE4D8] overflow-hidden`}
        >
          {activeThread ? (
            <>
              {/* Chat header */}
              <div className="flex items-center gap-3 px-4 py-3 border-b border-[#E8DFD3] bg-[#FAF7F2]/95 lg:bg-[#FFFDF9] shrink-0">
                <button
                  type="button"
                  onClick={() => setMobileShowThread(false)}
                  aria-label="Back to messages"
                  className="lg:hidden min-w-[44px] min-h-[44px] -ml-2 flex items-center justify-center rounded-full text-[#4F423B] hover:bg-[#F2ECE3] cursor-pointer"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <Avatar
                  name={role === 'customer' ? activeThread.designerName : activeThread.customerName}
                  src={role === 'customer' ? activeThread.designerImage : undefined}
                  size="sm"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-[#241C19] truncate">
                    {role === 'customer' ? activeThread.designerName : activeThread.customerName}
                  </p>
                  <p className="text-xs text-[#6E5F57] truncate">
                    {role === 'customer' ? activeThread.designerStudio : 'Consultation client'}
                  </p>
                </div>
              </div>

              {/* Messages scroll area */}
              <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-5 space-y-4">
                {threadMessages.map((msg) => {
                  const mine = msg.senderRole === role;
                  const linkedLookboard = msg.lookboardId
                    ? state.lookboards.find((lb) => lb.id === msg.lookboardId)
                    : undefined;

                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}
                    >
                      <div
                        className={`max-w-[82%] sm:max-w-[70%] px-4 py-3 rounded-2xl text-sm leading-relaxed space-y-2.5 ${
                          mine
                            ? 'bg-[#681E2B] text-[#FAF7F2] rounded-br-md'
                            : 'bg-[#F2ECE3] text-[#241C19] rounded-bl-md'
                        }`}
                      >
                        {msg.imageUrl && (
                          <img
                            src={msg.imageUrl}
                            alt="Shared styling inspiration"
                            referrerPolicy="no-referrer"
                            className="w-full max-w-[260px] max-h-[260px] object-cover rounded-xl"
                          />
                        )}
                        <p>{msg.text}</p>

                        {msg.lookboardId && (
                          <button
                            type="button"
                            onClick={() => onOpenLookboard(msg.lookboardId!)}
                            className={`mt-1 w-full flex items-center gap-2.5 p-3 rounded-xl text-left transition-colors cursor-pointer ${
                              mine
                                ? 'bg-[#FAF7F2]/15 hover:bg-[#FAF7F2]/25 text-[#FAF7F2]'
                                : 'bg-[#FFFDF9] hover:bg-[#FAF7F2] text-[#241C19] border border-[#E6DDD0]'
                            }`}
                          >
                            <Palette className="w-4 h-4 shrink-0 text-[#B57878]" />
                            <div className="min-w-0">
                              <p className="text-xs font-semibold truncate">
                                {linkedLookboard?.title ?? 'Shared Complete Lookboard'}
                              </p>
                              <p className="text-[11px] opacity-80">
                                Open Complete Look Studio
                              </p>
                            </div>
                          </button>
                        )}
                      </div>
                      <span className="text-[10px] text-[#85756C] mt-1 px-1 tabular-nums">
                        {msg.timestamp}
                      </span>
                    </div>
                  );
                })}
                <div ref={endRef} />
              </div>

              {/* Photo preview strip */}
              {(pendingImageUrl || uploadError) && (
                <div className="px-4 py-2.5 border-t border-[#EFE7DC] bg-[#F5EFE6] flex items-center gap-3 shrink-0">
                  {pendingImageUrl && (
                    <div className="relative">
                      <img
                        src={pendingImageUrl}
                        alt="Ready to send"
                        className="w-14 h-14 object-cover rounded-xl border border-[#DFD5C7]"
                      />
                      <button
                        type="button"
                        onClick={() => setPendingImageUrl(null)}
                        aria-label="Remove attached photo"
                        className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-[#241C19] text-[#FAF7F2] flex items-center justify-center cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  )}
                  <p className="text-xs text-[#6E5F57] flex-1">
                    {uploadError ? (
                      <span className="text-[#9B2C2C]">{uploadError}</span>
                    ) : (
                      'Photo ready to send with your styling note.'
                    )}
                  </p>
                </div>
              )}

              {/* Composer */}
              <form
                onSubmit={handleSend}
                className="flex items-center gap-2 px-4 py-3 border-t border-[#E8DFD3] bg-[#FAF7F2] lg:bg-[#FFFDF9] shrink-0"
              >
                <label
                  aria-label="Upload photo suggestion"
                  className="min-w-[46px] min-h-[46px] rounded-2xl bg-[#F2ECE3] text-[#681E2B] flex items-center justify-center hover:bg-[#E8DFD3] transition-colors cursor-pointer shrink-0"
                >
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleAttachPhoto}
                    className="sr-only"
                  />
                  <ImagePlus className="w-5 h-5" />
                </label>
                <input
                  type="text"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder={pendingImageUrl ? 'Add a styling note…' : 'Write a message…'}
                  className="flex-1 min-h-[46px] px-4 rounded-2xl bg-[#FFFDF9] lg:bg-[#FAF7F2] border border-[#DFD5C7] text-sm text-[#241C19] placeholder:text-[#9C8D84] focus:outline-none focus:border-[#681E2B]"
                />
                <button
                  type="submit"
                  disabled={(!draft.trim() && !pendingImageUrl) || isSending}
                  aria-label="Send message"
                  className="min-w-[46px] min-h-[46px] rounded-2xl bg-[#681E2B] text-[#FAF7F2] flex items-center justify-center hover:bg-[#4E141F] disabled:opacity-40 transition-colors cursor-pointer shrink-0"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center p-8 text-sm text-[#6E5F57]">
              Select a conversation to view messages.
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
