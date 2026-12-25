import 'dotenv/config';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import path from 'node:path';
import fs from 'node:fs';
import http from 'node:http';
import crypto from 'node:crypto';
import type {
  AdminOverview,
  AdminUserRecord,
  AvailabilityStatus,
  Consultation,
  ConsultationStatus,
  Lookboard,
  PortfolioItem,
  Specialization,
  UserRole,
} from './src/types/models.ts';
import {
  cleanString,
  hashPassword,
  isSafeImageUrl,
  isValidEmail,
  isValidHexColor,
  signAdminToken,
  signSessionToken,
  timingSafeEqualString,
  verifyAdminToken,
  verifyPassword,
  verifySessionToken,
  type SessionPayload,
} from './server/security.ts';
import { loadDatabase, saveDatabase, toPublicUser } from './server/store.ts';

interface AuthedRequest extends Request {
  session?: SessionPayload;
}

const ALLOWED_SPECS = new Set<Specialization>([
  'Bridal Wear',
  'Ethnic Wear',
  'Western Wear',
  'Casual Wear',
  'Festive Couture',
  'Sustainable Fashion',
]);

const ALLOWED_AVAILABILITY = new Set<AvailabilityStatus>([
  'Available Today',
  'This Week',
  'By Appointment',
]);

const ALLOWED_CONSULTATION_STATUS = new Set<ConsultationStatus>([
  'pending',
  'confirmed',
  'completed',
  'declined',
]);

const db = loadDatabase();
const DEMO_USER_IDS = new Set(['cust-demo', 'user-designer-demo']);
const ACTIVE_WINDOW_MS = 1000 * 60 * 15; // 15 minutes
const recentUserActivity = new Map<string, number>();

function recordUserActivity(userId: string, persist = false): void {
  const now = Date.now();
  recentUserActivity.set(userId, now);
  const user = db.users.find((u) => u.id === userId);
  if (user) {
    user.lastActiveAt = new Date(now).toISOString();
    if (persist) {
      saveDatabase(db);
    }
  }
}

function getEnvAdminPasscode(): string {
  return (process.env.ADMIN_PASSCODE ?? '').trim();
}

function getAdminAuthSource(): 'env' | 'stored' | 'none' {
  if (getEnvAdminPasscode().length > 0) return 'env';
  if (db.adminAuth?.passcodeHash) return 'stored';
  return 'none';
}

function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Admin authentication required.' });
    return;
  }
  const token = header.slice('Bearer '.length).trim();
  const payload = verifyAdminToken(token);
  if (!payload) {
    res.status(403).json({ error: 'Valid admin session required.' });
    return;
  }
  next();
}

function buildAdminOverview(): AdminOverview {
  const now = Date.now();
  const authSource = getAdminAuthSource() === 'env' ? 'env' : 'stored';
  const users: AdminUserRecord[] = db.users.map((u) => {
    const pub = toPublicUser(u);
    const seenMs = recentUserActivity.get(u.id) ?? (u.lastActiveAt ? Date.parse(u.lastActiveAt) : 0);
    const isRecentlyActive = Number.isFinite(seenMs) && seenMs > 0 && now - seenMs <= ACTIVE_WINDOW_MS;
    const matchedDesigner = u.designerId
      ? db.designers.find((d) => d.id === u.designerId)
      : undefined;
    const consultationCount = db.consultations.filter(
      (c) => c.customerId === u.id || (u.designerId && c.designerId === u.designerId)
    ).length;
    const lookboardCount = db.lookboards.filter(
      (lb) => lb.customerId === u.id || (u.designerId && lb.designerId === u.designerId)
    ).length;
    const messageThreadCount = db.threads.filter(
      (t) => t.customerId === u.id || (u.designerId && t.designerId === u.designerId)
    ).length;
    return {
      ...pub,
      isDemo: DEMO_USER_IDS.has(u.id),
      isRecentlyActive,
      consultationCount,
      lookboardCount,
      favoriteCount: (db.favoritesByUser[u.id] ?? []).length,
      messageThreadCount,
      studioName: matchedDesigner?.studioName,
      portfolioCount: matchedDesigner?.portfolio.length,
    };
  });

  users.sort((a, b) => {
    if (a.isRecentlyActive !== b.isRecentlyActive) return a.isRecentlyActive ? -1 : 1;
    const timeA = a.lastActiveAt ? Date.parse(a.lastActiveAt) : 0;
    const timeB = b.lastActiveAt ? Date.parse(b.lastActiveAt) : 0;
    return timeB - timeA;
  });

  const totalMessages = Object.values(db.messages).reduce((sum, list) => sum + list.length, 0);
  const totalFavorites = Object.values(db.favoritesByUser).reduce(
    (sum, list) => sum + list.length,
    0
  );
  const totalPortfolioPieces = db.designers.reduce((sum, d) => sum + d.portfolio.length, 0);

  const cityCounts = new Map<string, number>();
  for (const u of db.users) {
    const city = u.city?.trim() || 'Unspecified';
    cityCounts.set(city, (cityCounts.get(city) ?? 0) + 1);
  }
  const cityBreakdown = Array.from(cityCounts.entries())
    .map(([city, count]) => ({ city, count }))
    .sort((a, b) => b.count - a.count);

  const specCounts = new Map<string, number>();
  for (const d of db.designers) {
    for (const s of d.specializations) {
      specCounts.set(s, (specCounts.get(s) ?? 0) + 1);
    }
  }
  const specializationBreakdown = Array.from(specCounts.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count);

  const recentConsultations = db.consultations.slice(0, 12).map((c) => ({
    id: c.id,
    customerName: c.customerName,
    designerName: c.designerName,
    occasion: c.brief.occasion,
    type: c.type,
    fee: c.fee,
    status: c.status,
    preferredDate: c.brief.preferredDate,
    hasLookboard: Boolean(c.lookboardId),
  }));

  const recentLookboards = db.lookboards.slice(0, 12).map((lb) => ({
    id: lb.id,
    title: lb.title,
    occasion: lb.occasion,
    customerName: lb.customerName,
    designerName: lb.designerName,
    status: lb.status,
    budgetLabel: `₹${lb.estimatedBudget.min.toLocaleString('en-IN')} – ₹${lb.estimatedBudget.max.toLocaleString('en-IN')}`,
    modificationCount: lb.modificationRequests.length,
  }));

  return {
    authSource,
    stats: {
      totalUsers: db.users.length,
      totalCustomers: db.users.filter((u) => u.role === 'customer').length,
      totalDesigners: db.users.filter((u) => u.role === 'designer').length,
      activeLast15Min: users.filter((u) => u.isRecentlyActive).length,
      totalDesignerProfiles: db.designers.length,
      totalPortfolioPieces,
      totalConsultations: db.consultations.length,
      pendingConsultations: db.consultations.filter((c) => c.status === 'pending').length,
      confirmedConsultations: db.consultations.filter((c) => c.status === 'confirmed').length,
      completedConsultations: db.consultations.filter((c) => c.status === 'completed').length,
      declinedConsultations: db.consultations.filter((c) => c.status === 'declined').length,
      totalLookboards: db.lookboards.length,
      approvedLookboards: db.lookboards.filter((lb) => lb.status === 'approved').length,
      totalThreads: db.threads.length,
      totalMessages,
      totalFavorites,
      storageFile: 'data/styleconnect-db.json',
      updatedAt: new Date().toISOString(),
    },
    users,
    recentConsultations,
    recentLookboards,
    cityBreakdown,
    specializationBreakdown,
  };
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  const token = header.slice('Bearer '.length).trim();
  const payload = verifySessionToken(token);
  if (!payload) {
    res.status(401).json({ error: 'Session expired. Please sign in again.' });
    return;
  }
  req.session = payload;
  recordUserActivity(payload.sub, false);
  next();
}

function getWorkspaceSnapshot(session: SessionPayload) {
  const user = db.users.find((u) => u.id === session.sub);
  const effectiveRole = session.role;
  const favorites = db.favoritesByUser[session.sub] ?? [];
  const designerId = session.designerId ?? user?.designerId;

  const consultations =
    effectiveRole === 'designer' && designerId
      ? db.consultations.filter((c) => c.designerId === designerId)
      : db.consultations.filter((c) => c.customerId === session.sub);

  const threads =
    effectiveRole === 'designer' && designerId
      ? db.threads.filter((t) => t.designerId === designerId)
      : db.threads.filter((t) => t.customerId === session.sub);

  const threadIdSet = new Set(threads.map((t) => t.id));
  const messages: Record<string, typeof db.messages[string]> = {};
  for (const tid of threadIdSet) {
    messages[tid] = db.messages[tid] ?? [];
  }

  const linkedLookboardIds = new Set<string>();
  for (const c of consultations) {
    if (c.lookboardId) linkedLookboardIds.add(c.lookboardId);
  }
  for (const tid of threadIdSet) {
    for (const m of messages[tid]) {
      if (m.lookboardId) linkedLookboardIds.add(m.lookboardId);
    }
  }

  const lookboards =
    effectiveRole === 'designer' && designerId
      ? db.lookboards.filter((lb) => lb.designerId === designerId)
      : db.lookboards.filter(
          (lb) => lb.customerId === session.sub || linkedLookboardIds.has(lb.id)
        );

  return {
    currentUser: user ? { ...toPublicUser(user), role: effectiveRole, designerId } : null,
    designers: db.designers,
    favoriteDesignerIds: favorites,
    consultations,
    threads,
    messages,
    lookboards,
  };
}

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json({ limit: '8mb' }));

  // Public health endpoint
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'StyleConnect API', mode: 'persistent-local-store' });
  });

  // Public designers catalog
  app.get('/api/designers', (req, res) => {
    const q = cleanString(req.query.q, 80).toLowerCase();
    const spec = cleanString(req.query.specialization, 40);
    const availability = cleanString(req.query.availability, 40);
    const list = db.designers.filter((d) => {
      const matchQ =
        !q ||
        d.name.toLowerCase().includes(q) ||
        d.studioName.toLowerCase().includes(q) ||
        d.city.toLowerCase().includes(q) ||
        d.specializations.some((s) => s.toLowerCase().includes(q));
      const matchSpec = !spec || spec === 'All' || d.specializations.includes(spec as Specialization);
      const matchAvail = !availability || availability === 'All' || d.availability === availability;
      return matchQ && matchSpec && matchAvail;
    });
    res.json({ designers: list });
  });

  // Auth: Register
  app.post('/api/auth/register', (req, res) => {
    const name = cleanString(req.body?.name, 80);
    const emailRaw = req.body?.email;
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const city = cleanString(req.body?.city, 60);
    const studioName = cleanString(req.body?.studioName, 80);
    const role: UserRole = req.body?.role === 'designer' ? 'designer' : 'customer';
    const rawStyles = Array.isArray(req.body?.preferredStyles) ? req.body.preferredStyles : [];
    const preferredStyles = rawStyles.filter((s: unknown): s is Specialization =>
      typeof s === 'string' && ALLOWED_SPECS.has(s as Specialization)
    );

    if (name.length < 2) {
      res.status(400).json({ error: 'Please enter your full name.' });
      return;
    }
    if (!isValidEmail(emailRaw)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    if (password.length < 6 || password.length > 128) {
      res.status(400).json({ error: 'Password must be between 6 and 128 characters.' });
      return;
    }
    if (!city) {
      res.status(400).json({ error: 'Please enter your city.' });
      return;
    }

    const email = emailRaw.trim().toLowerCase();
    if (db.users.some((u) => u.email.toLowerCase() === email)) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const userId = `${role === 'designer' ? 'user-des' : 'cust'}-${crypto.randomUUID()}`;
    let designerId: string | undefined;

    if (role === 'designer') {
      designerId = `des-${crypto.randomUUID().slice(0, 8)}`;
      db.designers.unshift({
        id: designerId,
        name,
        studioName: studioName || `${name.split(' ')[0]} Atelier`,
        tier: 'Independent Designer',
        city,
        experienceYears: 1,
        rating: 5.0,
        reviewCount: 0,
        consultationFee: 399,
        offersFreeIntro: true,
        availability: 'Available Today',
        availableSlots: ['11:00 AM', '2:30 PM', '5:30 PM'],
        specializations: preferredStyles.length ? preferredStyles : ['Ethnic Wear'],
        bio: `Personal fashion styling by ${name} in ${city}.`,
        accentGradient: 'from-[#B57878]/80 via-[#D1A59F]/40 to-[#FAF7F2]',
        responseTime: 'Replies within 2 hrs',
        completedLooks: 0,
        portfolio: [],
        reviews: [],
      });
    }

    const newUser = {
      id: userId,
      name,
      email,
      role,
      city,
      bio: role === 'designer' ? `Designer at ${studioName || `${name} Atelier`}.` : 'Exploring personalized fashion on StyleConnect.',
      joinedAt: '2026',
      preferredStyles: preferredStyles.length ? preferredStyles : ['Ethnic Wear'],
      designerId,
      passwordHash: hashPassword(password),
    };

    db.users.push(newUser);
    db.favoritesByUser[userId] = [];
    recordUserActivity(userId, true);

    const token = signSessionToken({ sub: userId, email, role, designerId });
    res.status(201).json({ token, snapshot: getWorkspaceSnapshot({ sub: userId, email, role, designerId, exp: 0 }) });
  });

  // Auth: Login
  app.post('/api/auth/login', (req, res) => {
    const emailRaw = req.body?.email;
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const requestedRole: UserRole | undefined =
      req.body?.role === 'designer' || req.body?.role === 'customer' ? req.body.role : undefined;

    if (!isValidEmail(emailRaw) || !password) {
      res.status(400).json({ error: 'Please enter a valid email and password.' });
      return;
    }

    const email = emailRaw.trim().toLowerCase();
    const user = db.users.find((u) => u.email.toLowerCase() === email);
    if (!user || !verifyPassword(password, user.passwordHash)) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const role = requestedRole ?? user.role;
    recordUserActivity(user.id, true);
    const designerId = role === 'designer' ? user.designerId ?? (DEMO_USER_IDS.has(user.id) ? 'des-ananya' : undefined) : user.designerId;
    const token = signSessionToken({ sub: user.id, email: user.email, role, designerId });
    res.json({
      token,
      snapshot: getWorkspaceSnapshot({ sub: user.id, email: user.email, role, designerId, exp: 0 }),
    });
  });

  // Auth: Preview Demo Session (issues a real signed session token for sample accounts)
  app.post('/api/auth/demo', (req, res) => {
    const role: UserRole = req.body?.role === 'designer' ? 'designer' : 'customer';
    const targetId = role === 'designer' ? 'user-designer-demo' : 'cust-demo';
    const user = db.users.find((u) => u.id === targetId);
    if (!user) {
      res.status(404).json({ error: 'Demo account unavailable.' });
      return;
    }
    recordUserActivity(user.id, true);
    const designerId = role === 'designer' ? user.designerId ?? 'des-ananya' : undefined;
    const token = signSessionToken({ sub: user.id, email: user.email, role, designerId });
    res.json({
      token,
      snapshot: getWorkspaceSnapshot({ sub: user.id, email: user.email, role, designerId, exp: 0 }),
    });
  });

  // Auth: Switch view role (re-issues scoped session token without granting access to other studios)
  app.post('/api/auth/switch-role', requireAuth, (req: AuthedRequest, res) => {
    const session = req.session!;
    const role: UserRole = req.body?.role === 'designer' ? 'designer' : 'customer';
    const user = db.users.find((u) => u.id === session.sub);
    if (!user) {
      res.status(404).json({ error: 'Account not found.' });
      return;
    }

    let designerId = user.designerId;
    if (role === 'designer' && !designerId) {
      if (user.id === 'cust-demo' || user.id === 'user-designer-demo') {
        designerId = 'des-ananya';
      } else {
        designerId = `des-${crypto.randomUUID().slice(0, 8)}`;
        user.designerId = designerId;
        db.designers.unshift({
          id: designerId,
          name: user.name,
          studioName: `${user.name.split(' ')[0]} Atelier`,
          tier: 'Independent Designer',
          city: user.city || 'India',
          experienceYears: 1,
          rating: 5.0,
          reviewCount: 0,
          consultationFee: 399,
          offersFreeIntro: true,
          availability: 'Available Today',
          availableSlots: ['11:00 AM', '2:30 PM', '5:30 PM'],
          specializations: user.preferredStyles?.length ? user.preferredStyles : ['Ethnic Wear'],
          bio: `Personal fashion styling by ${user.name}.`,
          accentGradient: 'from-[#B57878]/80 via-[#D1A59F]/40 to-[#FAF7F2]',
          responseTime: 'Replies within 2 hrs',
          completedLooks: 0,
          portfolio: [],
          reviews: [],
        });
        saveDatabase(db);
      }
    }

    const scopedDesignerId = role === 'designer' ? designerId : undefined;
    const token = signSessionToken({
      sub: session.sub,
      email: session.email,
      role,
      designerId: scopedDesignerId,
    });
    res.json({
      token,
      snapshot: getWorkspaceSnapshot({
        sub: session.sub,
        email: session.email,
        role,
        designerId: scopedDesignerId,
        exp: 0,
      }),
    });
  });

  // Workspace snapshot for authenticated user
  app.get('/api/workspace', requireAuth, (req: AuthedRequest, res) => {
    res.json({ snapshot: getWorkspaceSnapshot(req.session!) });
  });

  // Update authenticated user profile
  app.patch('/api/profile', requireAuth, (req: AuthedRequest, res) => {
    const session = req.session!;
    const user = db.users.find((u) => u.id === session.sub);
    if (!user) {
      res.status(404).json({ error: 'Account not found.' });
      return;
    }
    const name = cleanString(req.body?.name, 80);
    const city = cleanString(req.body?.city, 60);
    if (name.length >= 2) user.name = name;
    if (city) user.city = city;
    saveDatabase(db);
    res.json({ user: toPublicUser(user) });
  });

  // Toggle favorite designer
  app.post('/api/favorites/:designerId/toggle', requireAuth, (req: AuthedRequest, res) => {
    const session = req.session!;
    const designerId = cleanString(req.params.designerId, 60);
    if (!db.designers.some((d) => d.id === designerId)) {
      res.status(404).json({ error: 'Designer not found.' });
      return;
    }
    const current = db.favoritesByUser[session.sub] ?? [];
    const exists = current.includes(designerId);
    const updated = exists ? current.filter((id) => id !== designerId) : [...current, designerId];
    db.favoritesByUser[session.sub] = updated;
    saveDatabase(db);
    res.json({ favoriteDesignerIds: updated, saved: !exists });
  });

  // Create consultation booking + auto thread intro message
  app.post('/api/consultations', requireAuth, (req: AuthedRequest, res) => {
    const session = req.session!;
    const user = db.users.find((u) => u.id === session.sub);
    if (!user) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    const designerId = cleanString(req.body?.designerId, 60);
    const designer = db.designers.find((d) => d.id === designerId);
    if (!designer) {
      res.status(404).json({ error: 'Designer not found.' });
      return;
    }

    const type = req.body?.type === 'Free Intro' && designer.offersFreeIntro ? 'Free Intro' : 'Paid Styling';
    const brief = req.body?.brief ?? {};
    const occasion = cleanString(brief.occasion, 120);
    const budgetRange = cleanString(brief.budgetRange, 60);
    const preferredDate = cleanString(brief.preferredDate, 30);
    const preferredSlot = cleanString(brief.preferredSlot, 30);
    const inspirationNotes = cleanString(brief.inspirationNotes, 600) || 'Open to designer suggestions.';
    const preferredColors = Array.isArray(brief.preferredColors)
      ? brief.preferredColors.slice(0, 8).map((c: unknown) => cleanString(c, 30)).filter(Boolean)
      : [];

    if (!occasion || !budgetRange || !preferredDate || !preferredSlot) {
      res.status(400).json({ error: 'Please complete all required consultation brief fields.' });
      return;
    }

    const consultation: Consultation = {
      id: `con-${crypto.randomUUID().slice(0, 8)}`,
      customerId: user.id,
      customerName: user.name,
      designerId: designer.id,
      designerName: designer.name,
      designerStudio: designer.studioName,
      type,
      fee: type === 'Free Intro' ? 0 : designer.consultationFee,
      status: 'pending',
      createdAt: 'Just now',
      brief: {
        occasion,
        budgetRange,
        preferredColors,
        inspirationNotes,
        preferredDate,
        preferredSlot,
      },
    };
    db.consultations.unshift(consultation);

    let thread = db.threads.find((t) => t.customerId === user.id && t.designerId === designer.id);
    const introText = `Requested a ${type} for ${occasion} on ${preferredDate} at ${preferredSlot} (${budgetRange}).`;
    if (!thread) {
      thread = {
        id: `thr-${crypto.randomUUID().slice(0, 8)}`,
        customerId: user.id,
        customerName: user.name,
        designerId: designer.id,
        designerName: designer.name,
        designerStudio: designer.studioName,
        designerImage: designer.heroImage,
        lastMessage: introText,
        lastMessageTime: 'Now',
        unreadCount: 0,
      };
      db.threads.unshift(thread);
      db.messages[thread.id] = [];
    } else {
      thread.lastMessage = introText;
      thread.lastMessageTime = 'Now';
    }

    const introMsg = {
      id: `msg-${crypto.randomUUID().slice(0, 8)}`,
      threadId: thread.id,
      senderRole: 'customer' as const,
      senderName: user.name,
      text: introText,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
    db.messages[thread.id] = [...(db.messages[thread.id] ?? []), introMsg];
    saveDatabase(db);

    res.status(201).json({ consultation, thread, message: introMsg });
  });

  // Update consultation status (designer owns the consultation)
  app.patch('/api/consultations/:id/status', requireAuth, (req: AuthedRequest, res) => {
    const session = req.session!;
    const con = db.consultations.find((c) => c.id === req.params.id);
    if (!con) {
      res.status(404).json({ error: 'Consultation not found.' });
      return;
    }
    const status = req.body?.status;
    if (typeof status !== 'string' || !ALLOWED_CONSULTATION_STATUS.has(status as ConsultationStatus)) {
      res.status(400).json({ error: 'Invalid status.' });
      return;
    }
    if (session.role !== 'designer' || con.designerId !== session.designerId) {
      res.status(403).json({ error: 'Only the assigned designer can update consultation status.' });
      return;
    }
    con.status = status as ConsultationStatus;
    saveDatabase(db);
    res.json({ consultation: con });
  });

  // Ensure or fetch direct chat thread
  app.post('/api/threads', requireAuth, (req: AuthedRequest, res) => {
    const session = req.session!;
    const user = db.users.find((u) => u.id === session.sub);
    if (!user) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    const designerId = cleanString(req.body?.designerId, 60);
    const designer = db.designers.find((d) => d.id === designerId);
    if (!designer) {
      res.status(404).json({ error: 'Designer not found.' });
      return;
    }
    let thread = db.threads.find((t) => t.designerId === designer.id && t.customerId === user.id);
    if (!thread && session.role === 'designer') {
      thread = db.threads.find((t) => t.designerId === designer.id);
    }
    if (!thread) {
      thread = {
        id: `thr-${crypto.randomUUID().slice(0, 8)}`,
        customerId: user.id,
        customerName: user.name,
        designerId: designer.id,
        designerName: designer.name,
        designerStudio: designer.studioName,
        designerImage: designer.heroImage,
        lastMessage: 'Conversation started',
        lastMessageTime: 'Now',
        unreadCount: 0,
      };
      db.threads.unshift(thread);
      db.messages[thread.id] = [];
      saveDatabase(db);
    }
    res.json({ thread });
  });

  // Mark thread read
  app.post('/api/threads/:id/read', requireAuth, (req: AuthedRequest, res) => {
    const session = req.session!;
    const thread = db.threads.find((t) => t.id === req.params.id);
    if (!thread) {
      res.status(404).json({ error: 'Thread not found.' });
      return;
    }
    const isParticipant = thread.customerId === session.sub || thread.designerId === session.designerId;
    if (!isParticipant) {
      res.status(403).json({ error: 'Access denied.' });
      return;
    }
    thread.unreadCount = 0;
    saveDatabase(db);
    res.json({ thread });
  });

  // Send message inside thread
  app.post('/api/threads/:id/messages', requireAuth, (req: AuthedRequest, res) => {
    const session = req.session!;
    const user = db.users.find((u) => u.id === session.sub);
    const thread = db.threads.find((t) => t.id === req.params.id);
    if (!thread || !user) {
      res.status(404).json({ error: 'Thread not found.' });
      return;
    }
    const isParticipant = thread.customerId === session.sub || thread.designerId === session.designerId;
    if (!isParticipant) {
      res.status(403).json({ error: 'Access denied.' });
      return;
    }
    const text = cleanString(req.body?.text, 1200);
    const imageUrl = isSafeImageUrl(req.body?.imageUrl) ? req.body.imageUrl : undefined;
    if (!text && !imageUrl) {
      res.status(400).json({ error: 'Message or photo is required.' });
      return;
    }
    const rawLookboardId = cleanString(req.body?.lookboardId, 60) || undefined;
    const lookboardId =
      rawLookboardId && db.lookboards.some((lb) => lb.id === rawLookboardId)
        ? rawLookboardId
        : undefined;
    const msg = {
      id: `msg-${crypto.randomUUID().slice(0, 8)}`,
      threadId: thread.id,
      senderRole: session.role,
      senderName: user.name,
      text: text || (imageUrl ? 'Shared a photo suggestion' : ''),
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      lookboardId,
      imageUrl,
    };
    db.messages[thread.id] = [...(db.messages[thread.id] ?? []), msg];
    thread.lastMessage = msg.text;
    thread.lastMessageTime = 'Now';
    thread.unreadCount = 0;
    saveDatabase(db);
    res.status(201).json({ message: msg, thread });
  });

  // Designer: Add portfolio item
  app.post('/api/designers/:id/portfolio', requireAuth, (req: AuthedRequest, res) => {
    const session = req.session!;
    const designer = db.designers.find((d) => d.id === req.params.id);
    if (!designer) {
      res.status(404).json({ error: 'Designer not found.' });
      return;
    }
    if (session.role !== 'designer' || session.designerId !== designer.id) {
      res.status(403).json({ error: 'Only the studio owner can update this portfolio.' });
      return;
    }
    const title = cleanString(req.body?.title, 100);
    const categoryRaw = req.body?.category;
    const category: Specialization = ALLOWED_SPECS.has(categoryRaw) ? categoryRaw : 'Ethnic Wear';
    const description = cleanString(req.body?.description, 500) || 'Custom tailored look.';
    const estimatedRange = cleanString(req.body?.estimatedRange, 60) || '₹15,000 – ₹25,000';
    const imageUrl = isSafeImageUrl(req.body?.imageUrl) ? req.body.imageUrl : undefined;
    const palette = Array.isArray(req.body?.palette)
      ? req.body.palette.filter(isValidHexColor).slice(0, 5)
      : ['#FAF7F2', '#B57878', '#681E2B'];

    if (!title) {
      res.status(400).json({ error: 'Portfolio title is required.' });
      return;
    }

    const item: PortfolioItem = {
      id: `pf-${crypto.randomUUID().slice(0, 8)}`,
      title,
      category,
      description,
      estimatedRange,
      imageUrl,
      palette,
      year: '2026',
    };
    designer.portfolio.unshift(item);
    saveDatabase(db);
    res.status(201).json({ item });
  });

  // Designer: Delete portfolio item
  app.delete('/api/designers/:id/portfolio/:itemId', requireAuth, (req: AuthedRequest, res) => {
    const session = req.session!;
    const designer = db.designers.find((d) => d.id === req.params.id);
    if (!designer) {
      res.status(404).json({ error: 'Designer not found.' });
      return;
    }
    if (session.role !== 'designer' || session.designerId !== designer.id) {
      res.status(403).json({ error: 'Only the studio owner can update this portfolio.' });
      return;
    }
    const before = designer.portfolio.length;
    designer.portfolio = designer.portfolio.filter((p) => p.id !== req.params.itemId);
    if (designer.portfolio.length === before) {
      res.status(404).json({ error: 'Portfolio piece not found.' });
      return;
    }
    saveDatabase(db);
    res.json({ ok: true, deletedId: req.params.itemId });
  });

  // Designer: Update pricing, availability, specializations & bio
  app.patch('/api/designers/:id/settings', requireAuth, (req: AuthedRequest, res) => {
    const session = req.session!;
    const designer = db.designers.find((d) => d.id === req.params.id);
    if (!designer) {
      res.status(404).json({ error: 'Designer not found.' });
      return;
    }
    if (session.role !== 'designer' || session.designerId !== designer.id) {
      res.status(403).json({ error: 'Only the studio owner can update these settings.' });
      return;
    }
    if (typeof req.body?.consultationFee === 'number' && Number.isFinite(req.body.consultationFee)) {
      designer.consultationFee = Math.max(0, Math.min(50000, Math.round(req.body.consultationFee)));
    }
    if (typeof req.body?.offersFreeIntro === 'boolean') {
      designer.offersFreeIntro = req.body.offersFreeIntro;
    }
    if (typeof req.body?.availability === 'string' && ALLOWED_AVAILABILITY.has(req.body.availability as AvailabilityStatus)) {
      designer.availability = req.body.availability as AvailabilityStatus;
    }
    if (typeof req.body?.bio === 'string') {
      designer.bio = cleanString(req.body.bio, 600);
    }
    if (Array.isArray(req.body?.specializations)) {
      const specs = req.body.specializations.filter((s: unknown): s is Specialization =>
        typeof s === 'string' && ALLOWED_SPECS.has(s as Specialization)
      );
      if (specs.length) designer.specializations = specs;
    }
    saveDatabase(db);
    res.json({ designer });
  });

  // Complete Look Studio: Create or update lookboard
  app.post('/api/lookboards', requireAuth, (req: AuthedRequest, res) => {
    const session = req.session!;
    if (session.role !== 'designer' || !session.designerId) {
      res.status(403).json({ error: 'Only designers can publish lookboards.' });
      return;
    }
    const designer = db.designers.find((d) => d.id === session.designerId);
    if (!designer) {
      res.status(404).json({ error: 'Designer profile not found.' });
      return;
    }
    const raw = req.body ?? {};
    const title = cleanString(raw.title, 100);
    const occasion = cleanString(raw.occasion, 100);
    const outfitName = cleanString(raw.mainOutfit?.name, 120);
    if (!title || !outfitName) {
      res.status(400).json({ error: 'Lookboard title and main outfit name are required.' });
      return;
    }

    const id = cleanString(raw.id, 60) || `lb-${crypto.randomUUID().slice(0, 8)}`;
    const existingIdx = db.lookboards.findIndex((lb) => lb.id === id);
    if (existingIdx >= 0 && db.lookboards[existingIdx].designerId !== designer.id) {
      res.status(403).json({ error: 'You cannot modify another designer’s lookboard.' });
      return;
    }

    const rawConsultationId = cleanString(raw.consultationId, 60) || undefined;
    const matchedConsultation = rawConsultationId
      ? db.consultations.find((c) => c.id === rawConsultationId && c.designerId === designer.id)
      : undefined;

    const targetCustomerId =
      matchedConsultation?.customerId || cleanString(raw.customerId, 60) || 'cust-demo';
    const targetCustomerName =
      matchedConsultation?.customerName || cleanString(raw.customerName, 80) || 'Priya Sharma';

    const board: Lookboard = {
      id,
      title,
      occasion: occasion || matchedConsultation?.brief.occasion || 'Special Occasion',
      customerId: targetCustomerId,
      customerName: targetCustomerName,
      designerId: designer.id,
      designerName: designer.name,
      consultationId: matchedConsultation?.id ?? (existingIdx >= 0 ? db.lookboards[existingIdx].consultationId : undefined),
      createdAt: existingIdx >= 0 ? db.lookboards[existingIdx].createdAt : 'Today',
      status: 'shared',
      mainOutfit: {
        name: outfitName,
        silhouette: cleanString(raw.mainOutfit?.silhouette, 500),
        notes: cleanString(raw.mainOutfit?.notes, 500),
        imageUrl: isSafeImageUrl(raw.mainOutfit?.imageUrl)
          ? raw.mainOutfit.imageUrl
          : '/src/assets/images/lookboard_main_outfit_1798175307002.jpg',
      },
      designInspiration: cleanString(raw.designInspiration, 600),
      fabricSuggestions: Array.isArray(raw.fabricSuggestions)
        ? raw.fabricSuggestions.slice(0, 8).map((f: unknown) => cleanString(f, 200)).filter(Boolean)
        : [],
      colorPalette: Array.isArray(raw.colorPalette)
        ? raw.colorPalette
            .slice(0, 6)
            .filter((s: { name?: unknown; hex?: unknown }) => s && isValidHexColor(s.hex))
            .map((s: { name?: unknown; hex: string }) => ({ name: cleanString(s.name, 40) || s.hex, hex: s.hex }))
        : [],
      jewellery: cleanString(raw.jewellery, 400),
      footwear: cleanString(raw.footwear, 400),
      hairstyle: cleanString(raw.hairstyle, 400),
      makeup: cleanString(raw.makeup, 400),
      estimatedBudget: {
        min: Math.max(0, Number(raw.estimatedBudget?.min) || 0),
        max: Math.max(0, Number(raw.estimatedBudget?.max) || 0),
        currency: 'INR',
        breakdown: cleanString(raw.estimatedBudget?.breakdown, 260),
      },
      detailImageUrl: isSafeImageUrl(raw.detailImageUrl)
        ? raw.detailImageUrl
        : '/src/assets/images/lookboard_accessories_1798175307060.jpg',
      modificationRequests: existingIdx >= 0 ? db.lookboards[existingIdx].modificationRequests : [],
    };

    if (existingIdx >= 0) {
      db.lookboards[existingIdx] = board;
    } else {
      db.lookboards.unshift(board);
    }

    // Always link this lookboard back to the matching consultation so the customer sees it in Bookings.
    let updatedConsultation: Consultation | undefined;
    if (matchedConsultation) {
      matchedConsultation.lookboardId = board.id;
      updatedConsultation = matchedConsultation;
    } else {
      const fallbackCon = db.consultations.find(
        (c) => c.designerId === designer.id && c.customerId === targetCustomerId && !c.lookboardId
      );
      if (fallbackCon) {
        fallbackCon.lookboardId = board.id;
        board.consultationId = fallbackCon.id;
        updatedConsultation = fallbackCon;
      }
    }

    // Ensure the customer's chat thread receives a share card whenever the designer publishes a new board.
    let sharedThread = db.threads.find(
      (t) => t.designerId === designer.id && t.customerId === targetCustomerId
    );
    let sharedMessage: (typeof db.messages)[string][number] | undefined;
    if (!sharedThread) {
      sharedThread = {
        id: `thr-${crypto.randomUUID().slice(0, 8)}`,
        customerId: targetCustomerId,
        customerName: targetCustomerName,
        designerId: designer.id,
        designerName: designer.name,
        designerStudio: designer.studioName,
        designerImage: designer.heroImage,
        lastMessage: `Shared your "${board.title}" Complete Lookboard!`,
        lastMessageTime: 'Now',
        unreadCount: 1,
      };
      db.threads.unshift(sharedThread);
      db.messages[sharedThread.id] = [];
    }
    const alreadyLinkedInThread = (db.messages[sharedThread.id] ?? []).some(
      (m) => m.lookboardId === board.id
    );
    if (!alreadyLinkedInThread) {
      const text = `I’ve shared your Complete Look Studio board “${board.title}” — tap below to view the full outfit, photos, and styling breakdown.`;
      sharedMessage = {
        id: `msg-${crypto.randomUUID().slice(0, 8)}`,
        threadId: sharedThread.id,
        senderRole: 'designer',
        senderName: designer.name,
        text,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        lookboardId: board.id,
      };
      db.messages[sharedThread.id] = [...(db.messages[sharedThread.id] ?? []), sharedMessage];
      sharedThread.lastMessage = text;
      sharedThread.lastMessageTime = 'Now';
      sharedThread.unreadCount = (sharedThread.unreadCount ?? 0) + 1;
    }

    saveDatabase(db);
    res.json({
      lookboard: board,
      consultation: updatedConsultation,
      thread: sharedThread,
      message: sharedMessage,
    });
  });

  // Designer: Explicitly share an existing lookboard into the customer's chat thread
  app.post('/api/lookboards/:id/share', requireAuth, (req: AuthedRequest, res) => {
    const session = req.session!;
    const board = db.lookboards.find((lb) => lb.id === req.params.id);
    if (!board) {
      res.status(404).json({ error: 'Lookboard not found.' });
      return;
    }
    if (session.role !== 'designer' || board.designerId !== session.designerId) {
      res.status(403).json({ error: 'Only the owning designer can share this lookboard.' });
      return;
    }
    const designer = db.designers.find((d) => d.id === board.designerId);
    if (!designer) {
      res.status(404).json({ error: 'Designer not found.' });
      return;
    }
    let thread = db.threads.find(
      (t) => t.designerId === board.designerId && t.customerId === board.customerId
    );
    if (!thread) {
      thread = {
        id: `thr-${crypto.randomUUID().slice(0, 8)}`,
        customerId: board.customerId,
        customerName: board.customerName,
        designerId: designer.id,
        designerName: designer.name,
        designerStudio: designer.studioName,
        designerImage: designer.heroImage,
        lastMessage: '',
        lastMessageTime: 'Now',
        unreadCount: 0,
      };
      db.threads.unshift(thread);
      db.messages[thread.id] = [];
    }
    const note = cleanString(req.body?.note, 400);
    const text =
      note ||
      `I’ve shared your updated Complete Look Studio board “${board.title}”. Take a look and let me know what you think!`;
    const msg = {
      id: `msg-${crypto.randomUUID().slice(0, 8)}`,
      threadId: thread.id,
      senderRole: 'designer' as const,
      senderName: designer.name,
      text,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      lookboardId: board.id,
    };
    db.messages[thread.id] = [...(db.messages[thread.id] ?? []), msg];
    thread.lastMessage = text;
    thread.lastMessageTime = 'Now';
    thread.unreadCount = (thread.unreadCount ?? 0) + 1;
    board.status = board.status === 'draft' ? 'shared' : board.status;

    if (board.consultationId) {
      const con = db.consultations.find((c) => c.id === board.consultationId);
      if (con) con.lookboardId = board.id;
    }

    saveDatabase(db);
    res.json({ thread, message: msg, lookboard: board });
  });

  // Customer: Approve lookboard
  app.post('/api/lookboards/:id/approve', requireAuth, (req: AuthedRequest, res) => {
    const session = req.session!;
    const board = db.lookboards.find((lb) => lb.id === req.params.id);
    if (!board) {
      res.status(404).json({ error: 'Lookboard not found.' });
      return;
    }
    if (board.customerId !== session.sub) {
      res.status(403).json({ error: 'Only the client can approve this lookboard.' });
      return;
    }
    board.status = 'approved';
    saveDatabase(db);
    res.json({ lookboard: board });
  });

  // Customer: Request modification
  app.post('/api/lookboards/:id/modifications', requireAuth, (req: AuthedRequest, res) => {
    const session = req.session!;
    const user = db.users.find((u) => u.id === session.sub);
    const board = db.lookboards.find((lb) => lb.id === req.params.id);
    if (!board || !user) {
      res.status(404).json({ error: 'Lookboard not found.' });
      return;
    }
    if (board.customerId !== session.sub) {
      res.status(403).json({ error: 'Access denied.' });
      return;
    }
    const section = cleanString(req.body?.section, 60) || 'Main outfit';
    const note = cleanString(req.body?.note, 600);
    if (!note) {
      res.status(400).json({ error: 'Please describe the requested change.' });
      return;
    }
    const mod = {
      id: `mod-${crypto.randomUUID().slice(0, 8)}`,
      customerName: user.name,
      section,
      note,
      createdAt: 'Just now',
      status: 'open' as const,
    };
    board.status = 'revision_requested';
    board.modificationRequests.unshift(mod);
    saveDatabase(db);
    res.status(201).json({ lookboard: board, modification: mod });
  });

  // Designer: Mark modification addressed
  app.post('/api/lookboards/:id/modifications/:modId/address', requireAuth, (req: AuthedRequest, res) => {
    const session = req.session!;
    const board = db.lookboards.find((lb) => lb.id === req.params.id);
    if (!board) {
      res.status(404).json({ error: 'Lookboard not found.' });
      return;
    }
    if (session.role !== 'designer' || board.designerId !== session.designerId) {
      res.status(403).json({ error: 'Only the assigned designer can address revisions.' });
      return;
    }
    const mod = board.modificationRequests.find((m) => m.id === req.params.modId);
    if (!mod) {
      res.status(404).json({ error: 'Modification request not found.' });
      return;
    }
    mod.status = 'addressed';
    if (board.modificationRequests.every((m) => m.status === 'addressed')) {
      board.status = 'shared';
    }
    saveDatabase(db);
    res.json({ lookboard: board });
  });

  // ---------------------------------------------------------------------------
  // Admin Console API (protected by ADMIN_PASSCODE env or one-time claimed hash)
  // ---------------------------------------------------------------------------

  app.get('/api/admin/status', (_req, res) => {
    const source = getAdminAuthSource();
    res.json({
      configured: source !== 'none',
      needsSetup: source === 'none',
      source,
    });
  });

  app.post('/api/admin/setup', (req, res) => {
    if (getEnvAdminPasscode().length > 0) {
      res.status(409).json({
        error: 'Admin passcode is already managed via server environment configuration.',
      });
      return;
    }
    if (db.adminAuth?.passcodeHash) {
      res.status(409).json({
        error: 'Admin password has already been set. Please sign in instead.',
      });
      return;
    }
    const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
    if (passcode.length < 8 || passcode.length > 128) {
      res.status(400).json({ error: 'Please choose an admin password between 8 and 128 characters.' });
      return;
    }
    db.adminAuth = {
      passcodeHash: hashPassword(passcode),
      updatedAt: new Date().toISOString(),
    };
    saveDatabase(db);
    const token = signAdminToken();
    res.status(201).json({
      token,
      overview: buildAdminOverview(),
    });
  });

  app.post('/api/admin/login', (req, res) => {
    const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
    if (!passcode) {
      res.status(400).json({ error: 'Please enter the admin password.' });
      return;
    }
    const envPasscode = getEnvAdminPasscode();
    let valid = false;
    if (envPasscode.length > 0) {
      valid = timingSafeEqualString(passcode, envPasscode);
    } else if (db.adminAuth?.passcodeHash) {
      valid = verifyPassword(passcode, db.adminAuth.passcodeHash);
    } else {
      res.status(400).json({ error: 'Admin access is not set up yet.' });
      return;
    }
    if (!valid) {
      res.status(401).json({ error: 'Incorrect admin password.' });
      return;
    }
    const token = signAdminToken();
    res.json({
      token,
      overview: buildAdminOverview(),
    });
  });

  app.get('/api/admin/overview', requireAdmin, (_req, res) => {
    res.json({ overview: buildAdminOverview() });
  });

  app.patch('/api/admin/users/:id', requireAdmin, (req, res) => {
    const userId = cleanString(req.params.id, 80);
    const user = db.users.find((u) => u.id === userId);
    if (!user) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }

    if (typeof req.body?.name === 'string') {
      const nextName = cleanString(req.body.name, 80);
      if (nextName.length < 2) {
        res.status(400).json({ error: 'Name must be at least 2 characters.' });
        return;
      }
      user.name = nextName;
    }
    if (typeof req.body?.city === 'string') {
      const nextCity = cleanString(req.body.city, 60);
      if (nextCity) user.city = nextCity;
    }
    if (typeof req.body?.bio === 'string') {
      user.bio = cleanString(req.body.bio, 400);
    }
    if (req.body?.role === 'customer' || req.body?.role === 'designer') {
      user.role = req.body.role;
      if (user.role === 'designer' && !user.designerId) {
        const designerId = `des-${crypto.randomUUID().slice(0, 8)}`;
        user.designerId = designerId;
        db.designers.unshift({
          id: designerId,
          name: user.name,
          studioName: `${user.name.split(' ')[0]} Atelier`,
          tier: 'Independent Designer',
          city: user.city || 'India',
          experienceYears: 1,
          rating: 5.0,
          reviewCount: 0,
          consultationFee: 399,
          offersFreeIntro: true,
          availability: 'Available Today',
          availableSlots: ['11:00 AM', '2:30 PM', '5:30 PM'],
          specializations: user.preferredStyles?.length ? user.preferredStyles : ['Ethnic Wear'],
          bio: user.bio || `Personal fashion styling by ${user.name}.`,
          accentGradient: 'from-[#B57878]/80 via-[#D1A59F]/40 to-[#FAF7F2]',
          responseTime: 'Replies within 2 hrs',
          completedLooks: 0,
          portfolio: [],
          reviews: [],
        });
      }
    }

    saveDatabase(db);
    res.json({ overview: buildAdminOverview() });
  });

  app.delete('/api/admin/users/:id', requireAdmin, (req, res) => {
    const userId = cleanString(req.params.id, 80);
    if (DEMO_USER_IDS.has(userId)) {
      res.status(400).json({ error: 'Sample preview accounts cannot be deleted.' });
      return;
    }
    const idx = db.users.findIndex((u) => u.id === userId);
    if (idx < 0) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    const [removed] = db.users.splice(idx, 1);
    delete db.favoritesByUser[userId];
    recentUserActivity.delete(userId);
    if (removed.designerId) {
      db.designers = db.designers.filter((d) => d.id !== removed.designerId);
    }
    saveDatabase(db);
    res.json({ overview: buildAdminOverview(), deletedId: userId });
  });

  const httpServer = http.createServer(app);

  // Vite middleware in dev, static dist in prod
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    // Disable HMR WebSocket inside reverse-proxied preview environments to prevent @vite/client socket errors.
    process.env.DISABLE_HMR = 'true';
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        watch: null,
      },
      appType: 'spa',
    });
    // Serve a clean WebSocket-free /@vite/client shim when HMR is disabled in preview environments.
    app.get('/@vite/client', (_req, res) => {
      res.type('application/javascript').send(`
const sheets = new Map();
export function createHotContext() {
  return {
    data: {},
    accept() {},
    acceptExports() {},
    dispose() {},
    prune() {},
    invalidate() {},
    on() {},
    off() {},
    send() {},
  };
}
export function updateStyle(id, content) {
  let style = sheets.get(id);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    document.head.appendChild(style);
    sheets.set(id, style);
  }
  style.textContent = content;
}
export function removeStyle(id) {
  const style = sheets.get(id);
  if (style) {
    style.remove();
    sheets.delete(id);
  }
}
export function injectQuery(url) { return url; }
export class ErrorOverlay {}
`);
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  const port = Number(process.env.PORT) || 3000;
  httpServer.listen(port, '0.0.0.0', () => {
    console.log(`StyleConnect server running on http://localhost:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
