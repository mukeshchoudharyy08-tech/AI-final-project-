import React, { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  Flag,
  FolderGit2,
  Globe2,
  Hash,
  Image as ImageIcon,
  MessageSquare,
  Plus,
  Reply,
  Search,
  Send,
  ShieldAlert,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { messagesApi, profilesApi, projectsApi, safetyApi, uploadsApi } from '../services/api';
import { realtimeClient } from '../services/realtime';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import type { Conversation, Message, Project, UserProfile } from '../types';
import { timeAgo } from '../utils/format';
import { Avatar, Badge, Button, Card, ConfirmModal, Modal } from '../components/ui/Primitives';
import { ReportModal } from '../components/safety/ReportModal';

const QUICK_EMOJIS = ['🚀', '🔥', '💡', '👏'];

export function MessagesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialConvId = searchParams.get('c') || '';
  const { user } = useAuth();
  const { showToast } = useToast();

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [onlineIds, setOnlineIds] = useState<string[]>([]);
  const [activeConvId, setActiveConvId] = useState(initialConvId);
  const [messages, setMessages] = useState<Message[]>([]);
  const [convSearch, setConvSearch] = useState('');
  const [loadingMsgs, setLoadingMsgs] = useState(false);
  const [typingUser, setTypingUser] = useState<string | null>(null);
  const [confirmDeleteMsg, setConfirmDeleteMsg] = useState<Message | null>(null);
  const [deletingMsg, setDeletingMsg] = useState(false);

  const [draft, setDraft] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [sharedProjectId, setSharedProjectId] = useState('');
  const [replyTo, setReplyTo] = useState<Message | null>(null);
  const [sending, setSending] = useState(false);
  const [sharePickerOpen, setSharePickerOpen] = useState(false);
  const [myProjects, setMyProjects] = useState<Project[]>([]);
  const [newChatOpen, setNewChatOpen] = useState(false);
  const [peopleSearch, setPeopleSearch] = useState('');
  const [peopleList, setPeopleList] = useState<UserProfile[]>([]);
  const [reportMsg, setReportMsg] = useState<Message | null>(null);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const lastTypingEmit = useRef(0);

  const loadConversations = async () => {
    try {
      const res = await messagesApi.listConversations();
      setConversations(res.conversations);
      setOnlineIds(res.online_user_ids);
      if (!activeConvId && res.conversations.length > 0 && window.innerWidth >= 768) {
        setActiveConvId(res.conversations[0].id);
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to load chats', 'error');
    }
  };

  useEffect(() => {
    loadConversations();
    projectsApi.list({ limit: '20' }).then((r) => setMyProjects(r.projects)).catch(() => {});
  }, []);

  useEffect(() => {
    if (initialConvId) setActiveConvId(initialConvId);
  }, [initialConvId]);

  useEffect(() => {
    if (!activeConvId) return;
    setLoadingMsgs(true);
    setTypingUser(null);
    realtimeClient.joinRoom(activeConvId);
    messagesApi
      .getMessages(activeConvId)
      .then((res) => {
        setMessages(res.messages);
        setConversations((prev) =>
          prev.map((c) => (c.id === activeConvId ? { ...c, unread_count: 0 } : c))
        );
      })
      .catch((err) => showToast(err instanceof Error ? err.message : 'Failed to load messages', 'error'))
      .finally(() => setLoadingMsgs(false));

    return () => {
      realtimeClient.leaveRoom(activeConvId);
    };
  }, [activeConvId]);

  useEffect(() => {
    let typingTimer: number | null = null;
    const unsubMsg = realtimeClient.on('message:new', (payload) => {
      const incoming = payload as Message;
      if (incoming.conversation_id === activeConvId) {
        setMessages((prev) => (prev.some((m) => m.id === incoming.id) ? prev : [...prev, incoming]));
        setTypingUser(null);
      }
      setConversations((prev) =>
        prev.map((c) =>
          c.id === incoming.conversation_id
            ? {
                ...c,
                last_message: incoming,
                updated_at: incoming.created_at,
                unread_count:
                  incoming.conversation_id === activeConvId || incoming.sender_id === user?.id
                    ? 0
                    : (c.unread_count || 0) + 1,
              }
            : c
        )
      );
    });

    const unsubTyping = realtimeClient.on('chat:typing', (payload) => {
      const data = payload as { conversation_id: string; user_id: string; full_name: string };
      if (data.conversation_id === activeConvId && data.user_id !== user?.id) {
        setTypingUser(data.full_name);
        if (typingTimer) clearTimeout(typingTimer);
        typingTimer = window.setTimeout(() => setTypingUser(null), 2600);
      }
    });

    const unsubReact = realtimeClient.on('message:reaction', (payload) => {
      const { message_id, reactions } = payload as { message_id: string; reactions: Record<string, string[]> };
      setMessages((prev) => prev.map((m) => (m.id === message_id ? { ...m, reactions } : m)));
    });

    const unsubDel = realtimeClient.on('message:deleted', (payload) => {
      const { message_id } = payload as { message_id: string };
      setMessages((prev) =>
        prev.map((m) => (m.id === message_id ? { ...m, is_deleted: true, content: '[Message removed by moderation]', image_url: '' } : m))
      );
    });

    return () => {
      if (typingTimer) clearTimeout(typingTimer);
      unsubMsg();
      unsubTyping();
      unsubReact();
      unsubDel();
    };
  }, [activeConvId, user?.id]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, typingUser]);

  const activeConv = conversations.find((c) => c.id === activeConvId) || null;

  const filteredConversations = conversations.filter((c) =>
    !convSearch.trim() ? true : c.name.toLowerCase().includes(convSearch.trim().toLowerCase())
  );

  const worldRooms = filteredConversations.filter((c) => c.type === 'world_room');
  const directAndGroup = filteredConversations.filter((c) => c.type !== 'world_room');

  const handleDraftChange = (val: string) => {
    setDraft(val);
    if (activeConvId && Date.now() - lastTypingEmit.current > 1500) {
      lastTypingEmit.current = Date.now();
      realtimeClient.sendTyping(activeConvId);
    }
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeConvId) return;
    if (!draft.trim() && !imageUrl && !sharedProjectId) return;
    setSending(true);
    try {
      const res = await messagesApi.sendMessage(activeConvId, {
        content: draft.trim(),
        image_url: imageUrl,
        shared_project_id: sharedProjectId || null,
        reply_to_id: replyTo?.id || null,
      });
      setMessages((prev) => (prev.some((m) => m.id === res.message.id) ? prev : [...prev, res.message]));
      setDraft('');
      setImageUrl('');
      setSharedProjectId('');
      setReplyTo(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to send message', 'error');
    } finally {
      setSending(false);
    }
  };

  const handleImageUpload = async (file: File) => {
    try {
      const up = await uploadsApi.uploadFile(file);
      setImageUrl(up.url);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Image upload failed', 'error');
    }
  };

  const handleOpenNewChat = async () => {
    setNewChatOpen(true);
    const res = await profilesApi.list({ q: peopleSearch });
    setPeopleList(res.profiles.filter((p) => p.id !== user?.id));
  };

  const startDmWith = async (targetId: string) => {
    try {
      const res = await messagesApi.startDirectChat(targetId);
      setNewChatOpen(false);
      await loadConversations();
      setActiveConvId(res.conversation_id);
      setSearchParams({ c: res.conversation_id });
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Cannot message user', 'error');
    }
  };

  return (
    <div className="h-[calc(100vh-9.5rem)] md:h-[calc(100vh-7rem)] flex gap-4 overflow-hidden">
      {/* Left Conversations List */}
      <Card
        className={`w-full md:w-80 shrink-0 flex flex-col overflow-hidden ${
          activeConvId ? 'hidden md:flex' : 'flex'
        }`}
      >
        <div className="p-3.5 border-b border-[var(--bn-border)] space-y-2.5">
          <div className="flex items-center justify-between">
            <h1 className="font-display font-bold text-base">Messages & World</h1>
            <Button size="sm" variant="secondary" onClick={handleOpenNewChat}>
              <Plus className="w-3.5 h-3.5" />
              New DM
            </Button>
          </div>
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[var(--bn-teal-secondary)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={convSearch}
              onChange={(e) => setConvSearch(e.target.value)}
              placeholder="Search chats & rooms..."
              className="w-full rounded-xl bn-input pl-8 pr-3 py-1.5 text-xs"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-2.5 space-y-4">
          <div className="space-y-1">
            <p className="px-2 text-[10px] font-bold uppercase tracking-wider text-[var(--bn-gold)] flex items-center gap-1.5">
              <Globe2 className="w-3 h-3" />
              BUILDNEST WORLD & City Rooms
            </p>
            {worldRooms.map((c) => {
              const active = c.id === activeConvId;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    setActiveConvId(c.id);
                    setSearchParams({ c: c.id });
                  }}
                  className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-left cursor-pointer transition-colors ${
                    active ? 'bn-teal-gradient text-[#F7FAFC]' : 'hover:bg-[var(--bn-bg-secondary)] text-[var(--bn-text-secondary)]'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <Hash className="w-4 h-4 text-[var(--bn-teal-secondary)] shrink-0" />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold truncate">{c.name}</p>
                      <p className="text-[10px] opacity-75 truncate">{c.last_message?.content || c.description}</p>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="space-y-1">
            <p className="px-2 text-[10px] font-bold uppercase tracking-wider text-[var(--bn-text-muted)] flex items-center gap-1.5">
              <MessageSquare className="w-3 h-3" />
              Direct & Project Rooms
            </p>
            {directAndGroup.length === 0 ? (
              <p className="px-2 py-3 text-xs text-[var(--bn-text-muted)]">
                No direct messages yet. Start a DM with any builder!
              </p>
            ) : (
              directAndGroup.map((c) => {
                const active = c.id === activeConvId;
                const isOnline = c.other_user ? onlineIds.includes(c.other_user.id) : false;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      setActiveConvId(c.id);
                      setSearchParams({ c: c.id });
                    }}
                    className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-left cursor-pointer transition-colors ${
                      active ? 'bn-teal-gradient text-[#F7FAFC]' : 'hover:bg-[var(--bn-bg-secondary)] text-[var(--bn-text-secondary)]'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      {c.type === 'direct' ? (
                        <Avatar src={c.other_user?.avatar_url} name={c.name} size="xs" online={isOnline} />
                      ) : (
                        <div className="w-7 h-7 rounded-xl bg-[var(--bn-teal-tint)] border border-[var(--bn-teal)]/45 flex items-center justify-center shrink-0">
                          <Users className="w-3.5 h-3.5 text-[var(--bn-teal-secondary)]" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="text-xs font-semibold truncate">{c.name}</p>
                        <p className="text-[10px] opacity-75 truncate">{c.last_message?.content || 'No messages yet'}</p>
                      </div>
                    </div>
                    {(c.unread_count || 0) > 0 && <Badge variant="gold">{c.unread_count}</Badge>}
                  </button>
                );
              })
            )}
          </div>
        </div>
      </Card>

      {/* Right Active Chat Pane */}
      <Card
        className={`flex-1 flex flex-col overflow-hidden ${
          !activeConvId ? 'hidden md:flex' : 'flex'
        }`}
      >
        {activeConv ? (
          <>
            <div className="px-4 py-3 border-b border-[var(--bn-border)] flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <button
                  type="button"
                  onClick={() => setActiveConvId('')}
                  className="md:hidden p-1.5 rounded-xl bn-surface-secondary"
                  aria-label="Back to conversations"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                {activeConv.type === 'world_room' ? (
                  <div className="w-9 h-9 rounded-xl bn-teal-gradient flex items-center justify-center shrink-0">
                    <Globe2 className="w-4 h-4 text-[#F7FAFC]" />
                  </div>
                ) : activeConv.type === 'direct' ? (
                  <Avatar
                    src={activeConv.other_user?.avatar_url}
                    name={activeConv.name}
                    size="sm"
                    online={activeConv.other_user ? onlineIds.includes(activeConv.other_user.id) : false}
                  />
                ) : (
                  <div className="w-9 h-9 rounded-xl bg-[var(--bn-teal-tint)] border border-[var(--bn-teal)]/45 flex items-center justify-center shrink-0">
                    <Users className="w-4 h-4 text-[var(--bn-teal-secondary)]" />
                  </div>
                )}
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h2 className="font-display font-bold text-sm sm:text-base truncate">{activeConv.name}</h2>
                    {activeConv.type === 'world_room' && <Badge variant="gold">Global Room</Badge>}
                    {activeConv.type === 'project_group' && <Badge variant="teal">Project Room</Badge>}
                  </div>
                  <p className="text-[11px] text-[var(--bn-text-muted)] truncate">
                    {typingUser
                      ? `${typingUser} is typing...`
                      : activeConv.description ||
                        (activeConv.other_user ? `@${activeConv.other_user.username}` : 'Team collaboration chat')}
                  </p>
                </div>
              </div>

              {activeConv.type === 'direct' && activeConv.other_user && (
                <div className="flex items-center gap-1.5">
                  <Link
                    to={`/profile/${activeConv.other_user.username}`}
                    className="text-xs text-[var(--bn-teal-secondary)] hover:underline px-2"
                  >
                    Profile
                  </Link>
                  <button
                    type="button"
                    onClick={async () => {
                      await safetyApi.toggleBlock(activeConv.other_user!.id);
                      showToast(`Blocked ${activeConv.other_user!.full_name}.`, 'info');
                      setActiveConvId('');
                      loadConversations();
                    }}
                    className="p-1.5 rounded-xl text-[var(--bn-text-muted)] hover:text-[var(--bn-error)] hover:bg-[var(--bn-bg-secondary)] cursor-pointer"
                    title="Block user"
                  >
                    <ShieldAlert className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {loadingMsgs ? (
                <p className="text-xs text-[var(--bn-text-muted)] text-center py-6">Loading conversation...</p>
              ) : messages.length === 0 ? (
                <div className="text-center py-10 space-y-1">
                  <p className="text-sm font-semibold">Start the conversation</p>
                  <p className="text-xs text-[var(--bn-text-muted)]">
                    Messages in {activeConv.name} update in real time.
                  </p>
                </div>
              ) : (
                messages.map((m) => {
                  const isMine = m.sender_id === user?.id;
                  const canMod = isMine || user?.role === 'admin' || user?.role === 'moderator';
                  return (
                    <motion.div
                      key={m.id}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.16 }}
                      className={`flex gap-2.5 group ${isMine ? 'flex-row-reverse' : ''}`}
                    >
                      <Link to={`/profile/${m.sender?.username}`} className="shrink-0 self-end">
                        <Avatar
                          src={m.sender?.avatar_url}
                          name={m.sender?.full_name || 'User'}
                          size="xs"
                          online={onlineIds.includes(m.sender_id)}
                        />
                      </Link>
                      <div className={`max-w-[78%] sm:max-w-[68%] space-y-1 ${isMine ? 'items-end flex flex-col' : ''}`}>
                        <div className="flex items-center gap-2 text-[11px] text-[var(--bn-text-muted)]">
                          <span className="font-semibold text-[var(--bn-text-secondary)]">{m.sender?.full_name}</span>
                          <span>{timeAgo(m.created_at)}</span>
                        </div>

                        <div
                          className={`rounded-2xl px-3.5 py-2.5 text-sm space-y-2 ${
                            isMine
                              ? 'bn-teal-gradient text-[#F7FAFC] rounded-br-sm'
                              : 'bn-surface-secondary text-[var(--bn-text)] rounded-bl-sm'
                          }`}
                        >
                          {m.reply_to && (
                            <div className="text-[11px] px-2.5 py-1 rounded-lg bg-black/20 border-l-2 border-[var(--bn-gold)]">
                              <span className="font-semibold text-[var(--bn-gold)]">{m.reply_to.sender_name}: </span>
                              <span className="opacity-80 line-clamp-1">{m.reply_to.content}</span>
                            </div>
                          )}

                          <p className="whitespace-pre-wrap leading-relaxed break-words">{m.content}</p>

                          {m.image_url && (
                            <img src={m.image_url} alt="Chat attachment" className="rounded-xl max-h-56 object-cover" />
                          )}

                          {m.shared_project && (
                            <Link
                              to={`/projects/${m.shared_project.id}`}
                              className="block p-2.5 rounded-xl bg-black/20 border border-[var(--bn-teal)]/45 hover:border-[var(--bn-gold)]"
                            >
                              <p className="text-xs font-bold text-[var(--bn-teal-secondary)]">{m.shared_project.title}</p>
                              <p className="text-[11px] opacity-80 line-clamp-1">{m.shared_project.tagline}</p>
                            </Link>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-1">
                          {Object.entries(m.reactions || {}).map(([emoji, users]) =>
                            users.length > 0 ? (
                              <button
                                key={emoji}
                                type="button"
                                onClick={() => messagesApi.toggleReaction(m.id, emoji)}
                                className={`px-2 py-0.5 rounded-full text-[11px] border cursor-pointer ${
                                  user && users.includes(user.id)
                                    ? 'bg-[var(--bn-teal-tint)] border-[var(--bn-teal)] text-[var(--bn-text)]'
                                    : 'bn-surface-secondary text-[var(--bn-text-muted)]'
                                }`}
                              >
                                {emoji} {users.length}
                              </button>
                            ) : null
                          )}

                          {!m.is_deleted && (
                            <div className="opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity flex items-center gap-1 ml-1">
                              {QUICK_EMOJIS.map((emoji) => (
                                <button
                                  key={emoji}
                                  type="button"
                                  onClick={() => messagesApi.toggleReaction(m.id, emoji)}
                                  className="text-xs px-1 hover:scale-125 transition-transform cursor-pointer"
                                  title={`React ${emoji}`}
                                >
                                  {emoji}
                                </button>
                              ))}
                              <button
                                type="button"
                                onClick={() => setReplyTo(m)}
                                className="p-1 text-[var(--bn-text-muted)] hover:text-[var(--bn-teal-secondary)] cursor-pointer"
                                title="Reply"
                              >
                                <Reply className="w-3.5 h-3.5" />
                              </button>
                              {!isMine && (
                                <button
                                  type="button"
                                  onClick={() => setReportMsg(m)}
                                  className="p-1 text-[var(--bn-text-muted)] hover:text-[var(--bn-gold)] cursor-pointer"
                                  title="Report message"
                                >
                                  <Flag className="w-3.5 h-3.5" />
                                </button>
                              )}
                              {canMod && (
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteMsg(m)}
                                  className="p-1 text-[var(--bn-text-muted)] hover:text-[var(--bn-error)] cursor-pointer"
                                  title="Delete message"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    </motion.div>
                  );
                })
              )}
              <div ref={messagesEndRef} />
            </div>

            <form onSubmit={handleSend} className="p-3 border-t border-[var(--bn-border)] space-y-2">
              {replyTo && (
                <div className="flex items-center justify-between text-xs px-3 py-1.5 rounded-xl bn-surface-secondary">
                  <span className="truncate">
                    Replying to <strong>{replyTo.sender?.full_name}</strong>: {replyTo.content}
                  </span>
                  <button type="button" onClick={() => setReplyTo(null)}>
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {(imageUrl || sharedProjectId) && (
                <div className="flex items-center gap-2 text-xs px-3 py-1.5 rounded-xl bn-surface-secondary">
                  {imageUrl && <span className="text-[var(--bn-teal-secondary)]">Image attached</span>}
                  {sharedProjectId && (
                    <span className="text-[var(--bn-teal-secondary)]">
                      Sharing project: {myProjects.find((p) => p.id === sharedProjectId)?.title}
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setImageUrl('');
                      setSharedProjectId('');
                    }}
                    className="ml-auto text-[var(--bn-error)]"
                  >
                    Clear
                  </button>
                </div>
              )}

              <div className="flex items-center gap-2">
                <label className="p-2 rounded-xl bn-surface-secondary text-[var(--bn-teal-secondary)] cursor-pointer hover:border-[var(--bn-teal)]">
                  <ImageIcon className="w-4 h-4" />
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleImageUpload(f);
                    }}
                  />
                </label>

                <button
                  type="button"
                  onClick={() => setSharePickerOpen(true)}
                  className="p-2 rounded-xl bn-surface-secondary text-[var(--bn-teal-secondary)] cursor-pointer hover:border-[var(--bn-teal)]"
                  title="Share a project link"
                >
                  <FolderGit2 className="w-4 h-4" />
                </button>

                <input
                  type="text"
                  value={draft}
                  onChange={(e) => handleDraftChange(e.target.value)}
                  placeholder={`Message ${activeConv.name}...`}
                  className="flex-1 rounded-xl bn-input px-3.5 py-2 text-sm"
                />
                <Button type="submit" size="sm" loading={sending}>
                  <Send className="w-4 h-4" />
                </Button>
              </div>
            </form>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
            <Globe2 className="w-10 h-10 text-[var(--bn-teal-secondary)] mb-3" />
            <h3 className="font-display font-bold text-lg">BUILDNEST Messaging & World Chat</h3>
            <p className="text-xs text-[var(--bn-text-muted)] max-w-sm mt-1">
              Select BUILDNEST WORLD, a city room, a project team room, or start a direct message.
            </p>
          </div>
        )}
      </Card>

      <Modal open={newChatOpen} onClose={() => setNewChatOpen(false)} title="Start Direct Message" maxWidth="max-w-md">
        <div className="space-y-3">
          <input
            type="search"
            value={peopleSearch}
            onChange={async (e) => {
              setPeopleSearch(e.target.value);
              const res = await profilesApi.list({ q: e.target.value });
              setPeopleList(res.profiles.filter((p) => p.id !== user?.id));
            }}
            placeholder="Search builders by name, skill, or city..."
            className="w-full rounded-xl bn-input px-3 py-2 text-sm"
          />
          <div className="space-y-2 max-h-72 overflow-y-auto">
            {peopleList.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => startDmWith(p.id)}
                className="w-full flex items-center justify-between p-2.5 rounded-xl bn-surface-secondary hover:border-[var(--bn-teal)] cursor-pointer text-left"
              >
                <div className="flex items-center gap-2.5">
                  <Avatar src={p.avatar_url} name={p.full_name} size="sm" />
                  <div>
                    <p className="text-xs font-semibold">{p.full_name}</p>
                    <p className="text-[11px] text-[var(--bn-text-muted)]">
                      @{p.username} · {p.city || 'Remote'}
                    </p>
                  </div>
                </div>
                <Badge variant="teal">Chat</Badge>
              </button>
            ))}
          </div>
        </div>
      </Modal>

      <Modal open={sharePickerOpen} onClose={() => setSharePickerOpen(false)} title="Share a Project in Chat" maxWidth="max-w-md">
        <div className="space-y-2 max-h-72 overflow-y-auto">
          {myProjects.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => {
                setSharedProjectId(p.id);
                setSharePickerOpen(false);
              }}
              className="w-full text-left p-3 rounded-xl bn-surface-secondary hover:border-[var(--bn-teal)] cursor-pointer"
            >
              <p className="text-sm font-semibold">{p.title}</p>
              <p className="text-xs text-[var(--bn-text-muted)] line-clamp-1">{p.tagline}</p>
            </button>
          ))}
        </div>
      </Modal>

      {reportMsg && (
        <ReportModal
          open={Boolean(reportMsg)}
          onClose={() => setReportMsg(null)}
          targetType="message"
          targetId={reportMsg.id}
          targetLabel="chat message"
        />
      )}

      <ConfirmModal
        open={Boolean(confirmDeleteMsg)}
        onClose={() => !deletingMsg && setConfirmDeleteMsg(null)}
        onConfirm={async () => {
          if (!confirmDeleteMsg) return;
          setDeletingMsg(true);
          try {
            await messagesApi.deleteMessage(confirmDeleteMsg.id);
            setConfirmDeleteMsg(null);
            showToast('Message deleted.', 'info');
          } catch (err) {
            showToast(err instanceof Error ? err.message : 'Failed to delete message', 'error');
          } finally {
            setDeletingMsg(false);
          }
        }}
        title="Delete Message"
        message="Do you want to delete this message? This action cannot be undone."
        confirmLabel="Delete"
        danger
        loading={deletingMsg}
      />
    </div>
  );
}
