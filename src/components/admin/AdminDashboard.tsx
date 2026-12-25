import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Database,
  Edit3,
  KeyRound,
  Lock,
  Palette,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  Users,
} from 'lucide-react';
import { adminApi, getAdminToken, setAdminToken } from '../../services/apiClient';
import type { AdminOverview, AdminStatus, AdminUserRecord, UserRole } from '../../types/models';
import {
  Avatar,
  BackButton,
  BottomSheet,
  BrandWordmark,
  Button,
  EmptyState,
  InputField,
  TextAreaField,
} from '../ui/primitives';

interface AdminDashboardProps {
  onBack: () => void;
  onNotify?: (message: string) => void;
}

type AdminViewTab = 'users' | 'consultations' | 'lookboards' | 'database';
type UserRoleFilter = 'all' | 'customer' | 'designer' | 'active';

function formatRelativeTime(iso?: string): string {
  if (!iso) return 'No recent activity';
  const ts = Date.parse(iso);
  if (!Number.isFinite(ts)) return 'No recent activity';
  const diffMin = Math.floor((Date.now() - ts) / 60000);
  if (diffMin < 1) return 'Active just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  return new Date(ts).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export function AdminDashboard({ onBack, onNotify }: AdminDashboardProps) {
  const [status, setStatus] = useState<AdminStatus | null>(null);
  const [loadingStatus, setLoadingStatus] = useState(true);
  const [overview, setOverview] = useState<AdminOverview | null>(null);

  const [passcode, setPasscode] = useState('');
  const [confirmPasscode, setConfirmPasscode] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authSubmitting, setAuthSubmitting] = useState(false);

  const [activeTab, setActiveTab] = useState<AdminViewTab>('users');
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<UserRoleFilter>('all');
  const [refreshing, setRefreshing] = useState(false);

  const [editingUser, setEditingUser] = useState<AdminUserRecord | null>(null);
  const [editName, setEditName] = useState('');
  const [editCity, setEditCity] = useState('');
  const [editRole, setEditRole] = useState<UserRole>('customer');
  const [editBio, setEditBio] = useState('');
  const [editError, setEditError] = useState<string | null>(null);
  const [savingUser, setSavingUser] = useState(false);

  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const loadStatusAndSession = useCallback(async () => {
    setLoadingStatus(true);
    setAuthError(null);
    try {
      const nextStatus = await adminApi.status();
      setStatus(nextStatus);
      if (getAdminToken()) {
        try {
          const res = await adminApi.overview();
          setOverview(res.overview);
        } catch {
          setAdminToken(null);
          setOverview(null);
        }
      }
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Unable to reach admin service.');
    } finally {
      setLoadingStatus(false);
    }
  }, []);

  useEffect(() => {
    void loadStatusAndSession();
  }, [loadStatusAndSession]);

  const handleRefresh = async () => {
    setRefreshing(true);
    setActionError(null);
    try {
      const res = await adminApi.overview();
      setOverview(res.overview);
      onNotify?.('Dashboard synced with database');
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not refresh dashboard.');
    } finally {
      setRefreshing(false);
    }
  };

  const handleSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (passcode.trim().length < 8) {
      setAuthError('Choose a password with at least 8 characters.');
      return;
    }
    if (passcode !== confirmPasscode) {
      setAuthError('Passwords do not match.');
      return;
    }
    setAuthSubmitting(true);
    setAuthError(null);
    try {
      const res = await adminApi.setup(passcode.trim());
      setAdminToken(res.token);
      setOverview(res.overview);
      setPasscode('');
      setConfirmPasscode('');
      onNotify?.('Admin password created');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Could not complete admin setup.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!passcode.trim()) {
      setAuthError('Please enter your admin password.');
      return;
    }
    setAuthSubmitting(true);
    setAuthError(null);
    try {
      const res = await adminApi.login(passcode.trim());
      setAdminToken(res.token);
      setOverview(res.overview);
      setPasscode('');
      onNotify?.('Signed in to Admin Console');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Incorrect admin password.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleLock = () => {
    setAdminToken(null);
    setOverview(null);
    setPasscode('');
    setConfirmPasscode('');
    setActionError(null);
    void loadStatusAndSession();
  };

  const openEditUser = (user: AdminUserRecord) => {
    setEditingUser(user);
    setEditName(user.name);
    setEditCity(user.city);
    setEditRole(user.role);
    setEditBio(user.bio ?? '');
    setEditError(null);
  };

  const handleSaveUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    if (editName.trim().length < 2) {
      setEditError('Name must be at least 2 characters.');
      return;
    }
    setSavingUser(true);
    setEditError(null);
    try {
      const res = await adminApi.updateUser(editingUser.id, {
        name: editName.trim(),
        city: editCity.trim(),
        role: editRole,
        bio: editBio.trim(),
      });
      setOverview(res.overview);
      setEditingUser(null);
      onNotify?.('User details updated');
    } catch (err) {
      setEditError(err instanceof Error ? err.message : 'Could not update user.');
    } finally {
      setSavingUser(false);
    }
  };

  const handleDeleteUser = async (userId: string) => {
    setDeletingId(userId);
    setActionError(null);
    try {
      const res = await adminApi.deleteUser(userId);
      setOverview(res.overview);
      setConfirmDeleteId(null);
      onNotify?.('User removed from database');
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not delete user.');
    } finally {
      setDeletingId(null);
    }
  };

  const filteredUsers = useMemo(() => {
    if (!overview) return [];
    const q = searchQuery.trim().toLowerCase();
    return overview.users.filter((u) => {
      const matchesRole =
        roleFilter === 'all' ||
        (roleFilter === 'active' ? u.isRecentlyActive : u.role === roleFilter);
      const matchesQuery =
        !q ||
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.city.toLowerCase().includes(q) ||
        (u.studioName?.toLowerCase().includes(q) ?? false);
      return matchesRole && matchesQuery;
    });
  }, [overview, roleFilter, searchQuery]);

  // ---------------------------------------------------------------------------
  // Locked / First-Run Setup Gate
  // ---------------------------------------------------------------------------
  if (!overview) {
    return (
      <div className="min-h-screen bg-[#FAF7F2] px-5 sm:px-8 py-6 flex flex-col">
        <div className="max-w-md w-full mx-auto flex items-center justify-between">
          <BackButton onClick={onBack} label="Back" />
          <BrandWordmark size="sm" showIcon />
        </div>

        <div className="max-w-md w-full mx-auto flex-1 flex flex-col justify-center py-8 animate-sc-fade-up">
          <div className="bg-[#FFFDF9] rounded-3xl border border-[#ECE4D8] p-6 sm:p-8 shadow-sm shadow-[#241C19]/5 space-y-6">
            <div className="space-y-2">
              <div className="w-11 h-11 rounded-2xl bg-[#F2ECE3] text-[#681E2B] flex items-center justify-center mb-3">
                {status?.needsSetup ? (
                  <KeyRound className="w-5 h-5" />
                ) : (
                  <ShieldCheck className="w-5 h-5" />
                )}
              </div>
              <h1 className="font-display text-3xl font-semibold text-[#241C19] leading-tight">
                {loadingStatus
                  ? 'Checking Admin Access'
                  : status?.needsSetup
                  ? 'Set up Admin Console'
                  : 'Admin Console'}
              </h1>
              <p className="text-sm text-[#6E5F57] leading-relaxed">
                {loadingStatus
                  ? 'Verifying server configuration…'
                  : status?.needsSetup
                  ? 'Create your one-time admin password to unlock user management and database stats. Stored securely as a salted hash on the server.'
                  : status?.source === 'env'
                  ? 'Enter the server ADMIN_PASSCODE configured in your environment to inspect users and platform metrics.'
                  : 'Enter your admin password to manage registered accounts and view live system stats.'}
              </p>
            </div>

            {!loadingStatus && status?.needsSetup && (
              <form onSubmit={handleSetup} className="space-y-4">
                <InputField
                  label="Create admin password"
                  type="password"
                  value={passcode}
                  onChange={(e) => setPasscode(e.target.value)}
                  placeholder="At least 8 characters"
                  autoComplete="new-password"
                />
                <InputField
                  label="Confirm admin password"
                  type="password"
                  value={confirmPasscode}
                  onChange={(e) => setConfirmPasscode(e.target.value)}
                  placeholder="Re-enter password"
                  autoComplete="new-password"
                />
                {authError && (
                  <p className="text-xs text-[#9B2C2C] bg-[#FDF2F2] border border-[#F2CCCC] rounded-xl px-3.5 py-2.5">
                    {authError}
                  </p>
                )}
                <Button type="submit" fullWidth size="lg" disabled={authSubmitting}>
                  {authSubmitting ? 'Saving…' : 'Create Admin Password & Enter'}
                </Button>
              </form>
            )}

            {!loadingStatus && !status?.needsSetup && (
              <form onSubmit={handleLogin} className="space-y-4">
                <InputField
                  label="Admin password"
                  type="password"
                  value={passcode}
                  onChange={(e) => setPasscode(e.target.value)}
                  placeholder="Enter admin password"
                  autoComplete="current-password"
                />
                {authError && (
                  <p className="text-xs text-[#9B2C2C] bg-[#FDF2F2] border border-[#F2CCCC] rounded-xl px-3.5 py-2.5">
                    {authError}
                  </p>
                )}
                <Button type="submit" fullWidth size="lg" disabled={authSubmitting}>
                  {authSubmitting ? 'Verifying…' : 'Unlock Admin Console'}
                </Button>
              </form>
            )}
          </div>
        </div>
      </div>
    );
  }

  const { stats, cityBreakdown, specializationBreakdown } = overview;
  const maxCityCount = Math.max(1, ...cityBreakdown.map((c) => c.count));
  const maxSpecCount = Math.max(1, ...specializationBreakdown.map((s) => s.count));

  // ---------------------------------------------------------------------------
  // Unlocked Admin Dashboard
  // ---------------------------------------------------------------------------
  return (
    <div className="min-h-screen bg-[#FAF7F2] pb-16">
      <header className="sticky top-0 z-30 bg-[#FAF7F2]/95 backdrop-blur-md border-b border-[#E6DDD0]">
        <div className="max-w-6xl mx-auto px-5 h-[62px] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <BackButton onClick={onBack} label="Exit" />
            <span className="h-4 w-px bg-[#DFD5C7] hidden sm:inline-block" />
            <div className="flex items-center gap-2 min-w-0">
              <ShieldCheck className="w-4 h-4 text-[#681E2B] shrink-0 hidden sm:inline-block" />
              <span className="font-display text-xl sm:text-2xl font-semibold text-[#241C19] truncate">
                Admin Console
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Button
              size="sm"
              variant="secondary"
              onClick={handleRefresh}
              disabled={refreshing}
            >
              <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Refresh</span>
            </Button>
            <Button size="sm" variant="outline" onClick={handleLock}>
              <Lock className="w-4 h-4" />
              <span className="hidden sm:inline">Lock</span>
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-5 py-7 space-y-7 animate-sc-fade-up">
        {/* Heading + Database Metadata */}
        <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#241C19] leading-tight">
              System overview &amp; users
            </h1>
            <p className="text-sm text-[#6E5F57] mt-1">
              {stats.storageFile} · {overview.authSource === 'env' ? 'Env passcode active' : 'Server-stored admin password'} · Updated{' '}
              <span className="tabular-nums">
                {new Date(stats.updatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </span>
            </p>
          </div>
        </section>

        {/* System-Wide Stats Grid */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <div className="bg-[#FFFDF9] rounded-3xl border border-[#ECE4D8] p-5 space-y-1">
            <p className="text-xs text-[#6E5F57]">Registered users</p>
            <p className="font-display text-3xl sm:text-4xl font-semibold text-[#241C19] tabular-nums">
              {stats.totalUsers}
            </p>
            <p className="text-xs text-[#85756C] tabular-nums">
              {stats.totalCustomers} customers · {stats.totalDesigners} designers
            </p>
          </div>

          <div className="bg-[#FFFDF9] rounded-3xl border border-[#ECE4D8] p-5 space-y-1">
            <p className="text-xs text-[#6E5F57]">Active (last 15 min)</p>
            <p className="font-display text-3xl sm:text-4xl font-semibold text-[#681E2B] tabular-nums">
              {stats.activeLast15Min}
            </p>
            <p className="text-xs text-[#85756C] tabular-nums">
              {stats.totalThreads} threads · {stats.totalMessages} messages
            </p>
          </div>

          <div className="bg-[#FFFDF9] rounded-3xl border border-[#ECE4D8] p-5 space-y-1">
            <p className="text-xs text-[#6E5F57]">Consultations</p>
            <p className="font-display text-3xl sm:text-4xl font-semibold text-[#241C19] tabular-nums">
              {stats.totalConsultations}
            </p>
            <p className="text-xs text-[#85756C] tabular-nums">
              {stats.pendingConsultations} pending · {stats.completedConsultations} completed
            </p>
          </div>

          <div className="bg-[#FFFDF9] rounded-3xl border border-[#ECE4D8] p-5 space-y-1">
            <p className="text-xs text-[#6E5F57]">Lookboards &amp; catalog</p>
            <p className="font-display text-3xl sm:text-4xl font-semibold text-[#241C19] tabular-nums">
              {stats.totalLookboards}
            </p>
            <p className="text-xs text-[#85756C] tabular-nums">
              {stats.approvedLookboards} approved · {stats.totalPortfolioPieces} portfolio looks
            </p>
          </div>
        </section>

        {/* Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 border-b border-[#E6DDD0]">
          {(
            [
              { id: 'users', label: `Users (${stats.totalUsers})`, icon: Users },
              {
                id: 'consultations',
                label: `Consultations (${stats.totalConsultations})`,
                icon: ShieldCheck,
              },
              {
                id: 'lookboards',
                label: `Lookboards (${stats.totalLookboards})`,
                icon: Palette,
              },
              { id: 'database', label: 'Database Breakdown', icon: Database },
            ] as const
          ).map(({ id, label, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`min-h-[42px] px-4 rounded-t-2xl text-xs font-medium inline-flex items-center gap-2 whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer ${
                  active
                    ? 'border-[#681E2B] text-[#681E2B] bg-[#FFFDF9]'
                    : 'border-transparent text-[#6E5F57] hover:text-[#241C19]'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        {actionError && (
          <p className="text-xs text-[#9B2C2C] bg-[#FDF2F2] border border-[#F2CCCC] rounded-2xl px-4 py-3">
            {actionError}
          </p>
        )}

        {/* TAB 1: USERS */}
        {activeTab === 'users' && (
          <section className="space-y-4">
            <div className="flex flex-col md:flex-row gap-3 md:items-center justify-between">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-[#85756C] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by name, email, city, or studio…"
                  className="w-full min-h-[44px] pl-11 pr-4 rounded-2xl bg-[#FFFDF9] border border-[#DFD5C7] text-sm text-[#241C19] placeholder:text-[#9C8D84] focus:outline-none focus:border-[#681E2B]"
                />
              </div>
              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
                {(
                  [
                    { id: 'all', label: 'All' },
                    { id: 'customer', label: 'Customers' },
                    { id: 'designer', label: 'Designers' },
                    { id: 'active', label: 'Active Now' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setRoleFilter(item.id)}
                    className={`min-h-[38px] px-3.5 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                      roleFilter === item.id
                        ? 'bg-[#681E2B] text-[#FAF7F2]'
                        : 'bg-[#F2ECE3] text-[#4F423B] hover:bg-[#E8DFD3]'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            {filteredUsers.length === 0 ? (
              <EmptyState
                icon={<Users className="w-6 h-6" />}
                title="No matching users"
                description="Try clearing your search query or switching the role filter."
              />
            ) : (
              <div className="bg-[#FFFDF9] rounded-3xl border border-[#ECE4D8] overflow-hidden">
                {/* Desktop table */}
                <div className="hidden lg:block overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-[#EFE7DC] text-[11px] font-medium text-[#85756C] uppercase tracking-wider">
                        <th className="py-3.5 px-5">User</th>
                        <th className="py-3.5 px-4">Role</th>
                        <th className="py-3.5 px-4">Location</th>
                        <th className="py-3.5 px-4">Activity</th>
                        <th className="py-3.5 px-4">Last seen</th>
                        <th className="py-3.5 px-5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F2ECE3] text-sm">
                      {filteredUsers.map((user) => (
                        <tr key={user.id} className="hover:bg-[#FAF7F2]/70 transition-colors">
                          <td className="py-4 px-5">
                            <div className="flex items-center gap-3">
                              <Avatar name={user.name} size="sm" />
                              <div className="min-w-0">
                                <p className="font-semibold text-[#241C19] truncate">
                                  {user.name}
                                  {user.isDemo && (
                                    <span className="ml-2 text-[11px] font-normal text-[#85756C]">
                                      · Sample
                                    </span>
                                  )}
                                </p>
                                <p className="text-xs text-[#6E5F57] truncate">{user.email}</p>
                              </div>
                            </div>
                          </td>
                          <td className="py-4 px-4">
                            <p className="text-xs font-medium text-[#241C19] capitalize">
                              {user.role}
                            </p>
                            {user.studioName && (
                              <p className="text-[11px] text-[#85756C]">{user.studioName}</p>
                            )}
                          </td>
                          <td className="py-4 px-4 text-xs text-[#4F423B]">
                            {user.city} · Joined {user.joinedAt}
                          </td>
                          <td className="py-4 px-4 text-xs text-[#4F423B] tabular-nums">
                            {user.consultationCount} bookings · {user.lookboardCount} boards ·{' '}
                            {user.messageThreadCount} chats
                            {typeof user.portfolioCount === 'number'
                              ? ` · ${user.portfolioCount} looks`
                              : ''}
                          </td>
                          <td className="py-4 px-4">
                            <span
                              className={`text-xs font-medium tabular-nums ${
                                user.isRecentlyActive ? 'text-[#2D6A4F]' : 'text-[#85756C]'
                              }`}
                            >
                              {user.isRecentlyActive
                                ? 'Online · ' + formatRelativeTime(user.lastActiveAt)
                                : formatRelativeTime(user.lastActiveAt)}
                            </span>
                          </td>
                          <td className="py-4 px-5 text-right">
                            <div className="inline-flex items-center justify-end gap-2">
                              <Button
                                size="sm"
                                variant="secondary"
                                onClick={() => openEditUser(user)}
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                                <span>Edit</span>
                              </Button>
                              {!user.isDemo &&
                                (confirmDeleteId === user.id ? (
                                  <>
                                    <Button
                                      size="sm"
                                      variant="ghost"
                                      onClick={() => setConfirmDeleteId(null)}
                                    >
                                      Cancel
                                    </Button>
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteUser(user.id)}
                                      disabled={deletingId === user.id}
                                      className="min-h-[38px] px-3 rounded-xl bg-[#9B2C2C] text-[#FAF7F2] text-xs font-medium cursor-pointer disabled:opacity-50"
                                    >
                                      {deletingId === user.id ? 'Removing…' : 'Confirm'}
                                    </button>
                                  </>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteId(user.id)}
                                    aria-label={`Delete ${user.name}`}
                                    className="min-w-[38px] min-h-[38px] rounded-xl text-[#6E5F57] hover:text-[#9B2C2C] hover:bg-[#FDF2F2] flex items-center justify-center transition-colors cursor-pointer"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                ))}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Mobile / Tablet stacked cards */}
                <div className="lg:hidden divide-y divide-[#F2ECE3]">
                  {filteredUsers.map((user) => (
                    <div key={user.id} className="p-4 sm:p-5 space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <Avatar name={user.name} size="md" />
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-[#241C19] truncate">
                              {user.name}
                              {user.isDemo ? ' · Sample' : ''}
                            </p>
                            <p className="text-xs text-[#6E5F57] truncate">{user.email}</p>
                            <p className="text-[11px] text-[#85756C] mt-0.5 capitalize">
                              {user.role}
                              {user.studioName ? ` · ${user.studioName}` : ''} · {user.city}
                            </p>
                          </div>
                        </div>
                        <span
                          className={`text-[11px] font-medium shrink-0 tabular-nums ${
                            user.isRecentlyActive ? 'text-[#2D6A4F]' : 'text-[#85756C]'
                          }`}
                        >
                          {user.isRecentlyActive ? 'Active' : formatRelativeTime(user.lastActiveAt)}
                        </span>
                      </div>
                      <p className="text-xs text-[#4F423B] tabular-nums">
                        {user.consultationCount} bookings · {user.lookboardCount} boards ·{' '}
                        {user.messageThreadCount} chats · Joined {user.joinedAt}
                      </p>
                      <div className="flex items-center gap-2 pt-1">
                        <Button size="sm" variant="secondary" onClick={() => openEditUser(user)}>
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </Button>
                        {!user.isDemo &&
                          (confirmDeleteId === user.id ? (
                            <>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => setConfirmDeleteId(null)}
                              >
                                Cancel
                              </Button>
                              <button
                                type="button"
                                onClick={() => handleDeleteUser(user.id)}
                                disabled={deletingId === user.id}
                                className="min-h-[38px] px-3 rounded-xl bg-[#9B2C2C] text-[#FAF7F2] text-xs font-medium cursor-pointer disabled:opacity-50"
                              >
                                {deletingId === user.id ? 'Removing…' : 'Confirm Delete'}
                              </button>
                            </>
                          ) : (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => setConfirmDeleteId(user.id)}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Remove</span>
                            </Button>
                          ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>
        )}

        {/* TAB 2: CONSULTATIONS */}
        {activeTab === 'consultations' && (
          <section className="bg-[#FFFDF9] rounded-3xl border border-[#ECE4D8] overflow-hidden">
            {overview.recentConsultations.length === 0 ? (
              <div className="p-8">
                <EmptyState
                  icon={<ShieldCheck className="w-6 h-6" />}
                  title="No consultations recorded yet"
                  description="Customer booking requests will appear here automatically."
                />
              </div>
            ) : (
              <div className="divide-y divide-[#F2ECE3]">
                {overview.recentConsultations.map((c) => (
                  <div
                    key={c.id}
                    className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  >
                    <div>
                      <p className="font-display text-xl font-semibold text-[#241C19]">
                        {c.occasion}
                      </p>
                      <p className="text-xs text-[#6E5F57] mt-0.5 tabular-nums">
                        {c.customerName} with {c.designerName} · {c.type} ·{' '}
                        {c.fee === 0 ? 'Free' : `₹${c.fee}`}
                      </p>
                    </div>
                    <p className="text-xs font-medium text-[#681E2B] capitalize tabular-nums">
                      {c.status} · {c.preferredDate}
                      {c.hasLookboard ? ' · Lookboard linked' : ''}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* TAB 3: LOOKBOARDS */}
        {activeTab === 'lookboards' && (
          <section className="bg-[#FFFDF9] rounded-3xl border border-[#ECE4D8] overflow-hidden">
            {overview.recentLookboards.length === 0 ? (
              <div className="p-8">
                <EmptyState
                  icon={<Palette className="w-6 h-6" />}
                  title="No lookboards created yet"
                  description="Complete Look Studio recommendations published by designers will show up here."
                />
              </div>
            ) : (
              <div className="divide-y divide-[#F2ECE3]">
                {overview.recentLookboards.map((lb) => (
                  <div
                    key={lb.id}
                    className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  >
                    <div>
                      <p className="font-display text-xl font-semibold text-[#241C19]">
                        {lb.title}
                      </p>
                      <p className="text-xs text-[#6E5F57] mt-0.5">
                        {lb.occasion} · For {lb.customerName} · By {lb.designerName}
                      </p>
                    </div>
                    <p className="text-xs text-[#4F423B] tabular-nums">
                      <span className="font-medium text-[#681E2B] capitalize">
                        {lb.status.replace('_', ' ')}
                      </span>{' '}
                      · {lb.budgetLabel} · {lb.modificationCount} edits
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* TAB 4: DATABASE BREAKDOWN */}
        {activeTab === 'database' && (
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="bg-[#FFFDF9] rounded-3xl border border-[#ECE4D8] p-6 space-y-5">
              <div>
                <h2 className="font-display text-2xl font-semibold text-[#241C19]">
                  Users by city
                </h2>
                <p className="text-xs text-[#6E5F57] mt-0.5">
                  Registered accounts grouped by location
                </p>
              </div>
              <div className="space-y-3">
                {cityBreakdown.map((item) => (
                  <div key={item.city} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-[#241C19]">{item.city}</span>
                      <span className="text-[#6E5F57] tabular-nums">{item.count}</span>
                    </div>
                    <div className="h-2 rounded-full bg-[#F2ECE3] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#681E2B]"
                        style={{ width: `${Math.round((item.count / maxCityCount) * 100)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-[#FFFDF9] rounded-3xl border border-[#ECE4D8] p-6 space-y-5">
              <div>
                <h2 className="font-display text-2xl font-semibold text-[#241C19]">
                  Designer specializations
                </h2>
                <p className="text-xs text-[#6E5F57] mt-0.5">
                  Across {stats.totalDesignerProfiles} active studio profiles
                </p>
              </div>
              <div className="space-y-3">
                {specializationBreakdown.map((item) => (
                  <div key={item.name} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-[#241C19]">{item.name}</span>
                      <span className="text-[#6E5F57] tabular-nums">{item.count}</span>
                    </div>
                    <div className="h-2 rounded-full bg-[#F2ECE3] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#B57878]"
                        style={{ width: `${Math.round((item.count / maxSpecCount) * 100)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-2 bg-[#F2ECE3] rounded-3xl p-6 grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div>
                <p className="text-xs text-[#6E5F57]">Storage file</p>
                <p className="text-sm font-semibold text-[#241C19] mt-0.5 break-all">
                  {stats.storageFile}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#6E5F57]">Saved favourites</p>
                <p className="text-sm font-semibold text-[#241C19] mt-0.5 tabular-nums">
                  {stats.totalFavorites}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#6E5F57]">Chat threads</p>
                <p className="text-sm font-semibold text-[#241C19] mt-0.5 tabular-nums">
                  {stats.totalThreads} ({stats.totalMessages} msgs)
                </p>
              </div>
              <div>
                <p className="text-xs text-[#6E5F57]">Consultation status</p>
                <p className="text-sm font-semibold text-[#241C19] mt-0.5 tabular-nums">
                  {stats.confirmedConsultations} confirmed · {stats.declinedConsultations} declined
                </p>
              </div>
            </div>
          </section>
        )}
      </main>

      {/* Edit User Sheet */}
      <BottomSheet
        open={Boolean(editingUser)}
        onClose={() => {
          if (!savingUser) setEditingUser(null);
        }}
        title="Manage user"
        subtitle={editingUser ? editingUser.email : undefined}
      >
        {editingUser && (
          <form onSubmit={handleSaveUser} className="space-y-4">
            <InputField
              label="Full name"
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              required
            />
            <InputField
              label="City"
              value={editCity}
              onChange={(e) => setEditCity(e.target.value)}
            />
            <div className="space-y-1.5">
              <span className="block text-xs font-medium text-[#4F423B]">Role</span>
              <div className="grid grid-cols-2 gap-1 p-1 bg-[#F2ECE3] rounded-2xl">
                {(['customer', 'designer'] as UserRole[]).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setEditRole(r)}
                    className={`min-h-[42px] rounded-xl text-sm font-medium capitalize cursor-pointer transition-colors ${
                      editRole === r
                        ? 'bg-[#FFFDF9] text-[#241C19] shadow-sm'
                        : 'text-[#6E5F57]'
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>
            <TextAreaField
              label="Bio"
              value={editBio}
              onChange={(e) => setEditBio(e.target.value)}
            />
            {editError && <p className="text-xs text-[#9B2C2C]">{editError}</p>}
            <Button type="submit" fullWidth size="lg" disabled={savingUser}>
              {savingUser ? 'Saving…' : 'Save Changes'}
            </Button>
          </form>
        )}
      </BottomSheet>
    </div>
  );
}
