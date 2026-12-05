// In-browser mock of the ShareStrength Laravel API (routes/api.php, prefix /api/v1).
// Used as an axios adapter in demo mode so the full frontend works without a backend.
// State persists in localStorage so the demo survives page reloads.

import { createSeed } from './seed';

const STORAGE_KEY = 'ss_demo_db_v2';
const LATENCY = [120, 320];

let db = load();

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch { /* corrupted — reseed */ }
  const seed = createSeed();
  localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
  return seed;
}

function save() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  } catch (e) {
    console.warn('[demo] could not persist demo data', e);
  }
}

export function resetDemoData() {
  db = createSeed();
  save();
}

// ---------------------------------------------------------------------------
// helpers
// ---------------------------------------------------------------------------
class HttpError extends Error {
  constructor(status, message, errors) {
    super(message);
    this.status = status;
    this.errors = errors;
  }
}

const nowIso = () => new Date().toISOString();
const nextId = (rows) => rows.reduce((m, r) => Math.max(m, r.id || 0), 0) + 1;
const toNum = (v) => (v === undefined || v === null || v === '' ? v : Number(v));
const strip = ({ password, ...rest }) => rest; // never leak passwords
const find = (rows, id) => rows.find(r => String(r.id) === String(id));
const mustFind = (rows, id, what = 'Resource') => {
  const row = find(rows, id);
  if (!row) throw new HttpError(404, `${what} not found`);
  return row;
};

const TYPE_TO_TABLE = { pwd: 'users', helpmate: 'helpers', admin: 'admins' };

function currentAuth(config) {
  const header = config.headers?.Authorization || config.headers?.authorization || '';
  const token = String(header).replace(/^Bearer\s+/i, '') || localStorage.getItem('token') || '';
  const m = token.match(/^demo\|(pwd|helpmate|admin)\|(\d+)$/);
  if (!m) return null;
  const [, type, id] = m;
  const row = find(db[TYPE_TO_TABLE[type]], id);
  return row ? { type, id: row.id, row } : null;
}

function requireAuth(ctx, ...types) {
  if (!ctx.auth) throw new HttpError(401, 'Unauthenticated.');
  if (types.length && !types.includes(ctx.auth.type)) throw new HttpError(403, 'This action is unauthorized.');
  return ctx.auth;
}

function publicUser(u) {
  if (!u) return null;
  return { ...strip(u), account_type: 'pwd', role: 'pwd' };
}

function publicHelper(h) {
  if (!h) return null;
  return { ...strip(h), account_type: 'helpmate', role: 'helpmate' };
}

function withAccount(type, row) {
  if (type === 'pwd') return publicUser(row);
  if (type === 'helpmate') return publicHelper(row);
  return { ...strip(row), account_type: 'admin', role: 'admin' };
}

function expandTask(t) {
  if (!t) return null;
  return {
    ...t,
    creator: publicUser(find(db.users, t.created_by)),
    caregiver: t.caregiver_id ? publicHelper(find(db.helpers, t.caregiver_id)) : null,
    applications_count: db.applications.filter(a => a.task_id === t.id).length,
  };
}

function expandApplication(a) {
  return {
    ...a,
    application_id: a.id,
    task: expandTask(find(db.tasks, a.task_id)),
    applicant: publicHelper(find(db.helpers, a.applicant_id)),
  };
}

function expandPayment(p) {
  return {
    ...p,
    task: find(db.tasks, p.task_id) || null,
    payer: publicUser(find(db.users, p.payer_id)),
    payee: publicHelper(find(db.helpers, p.payee_id)),
  };
}

function expandReview(r) {
  return {
    ...r,
    task: find(db.tasks, r.task_id) || null,
    reviewer: publicUser(find(db.users, r.reviewer_id)),
    reviewee: publicHelper(find(db.helpers, r.reviewee_id)),
  };
}

function notify(ownerType, ownerId, title, body, link) {
  db.notifications.push({
    id: nextId(db.notifications), owner_type: ownerType, owner_id: ownerId,
    title, body, link, is_read: false, created_at: nowIso(),
  });
}

// Message participant type: 'user' (PWD) or 'helper'
const msgType = (accountType) => (accountType === 'helpmate' ? 'helper' : 'user');
const participant = (type, id) => (type === 'helper' ? find(db.helpers, id) : find(db.users, id));

function conversationFor(conv, meType, meId) {
  const iAmOne = conv.user_one_type === meType && String(conv.user_one_id) === String(meId);
  const otherType = iAmOne ? conv.user_two_type : conv.user_one_type;
  const otherId = iAmOne ? conv.user_two_id : conv.user_one_id;
  const other = participant(otherType, otherId) || { name: 'Unknown' };
  const msgs = db.messages.filter(m => m.conversation_id === conv.id);
  const last = msgs[msgs.length - 1];
  return {
    id: conv.id,
    task: conv.task_id ? find(db.tasks, conv.task_id) || null : null,
    last_message_at: conv.last_message_at,
    other_user: {
      id: otherId, type: otherType, name: other.name, profile_photo: other.profile_photo,
      role: otherType === 'helper' ? 'HelpMate' : 'Member',
    },
    last_message: last ? {
      content: last.content,
      is_from_me: last.sender_type === meType && String(last.sender_id) === String(meId),
      created_at: last.created_at,
    } : null,
    unread_count: msgs.filter(m => !m.is_read && m.receiver_type === meType && String(m.receiver_id) === String(meId)).length,
  };
}

function findOrCreateConversation(aType, aId, bType, bId, taskId) {
  let conv = db.conversations.find(c =>
    (c.user_one_type === aType && String(c.user_one_id) === String(aId) && c.user_two_type === bType && String(c.user_two_id) === String(bId)) ||
    (c.user_one_type === bType && String(c.user_one_id) === String(bId) && c.user_two_type === aType && String(c.user_two_id) === String(aId)));
  if (!conv) {
    conv = {
      id: nextId(db.conversations), user_one_type: aType, user_one_id: Number(aId), user_two_type: bType,
      user_two_id: Number(bId), task_id: taskId ? Number(taskId) : null, last_message_at: nowIso(), created_at: nowIso(),
    };
    db.conversations.push(conv);
  }
  return conv;
}

const AUTO_REPLIES = [
  'Thanks for your message! I will get back to you shortly.',
  'Sounds good 👍 See you then.',
  'Sure, I can help with that. Could you share a few more details?',
  'Noted! I have added it to my schedule.',
  'Absolutely — happy to help. 😊',
];

// Simulate the other participant replying so live demos feel real.
function scheduleAutoReply(convId, fromType, fromId, toType, toId) {
  setTimeout(() => {
    const reply = AUTO_REPLIES[Math.floor(Math.random() * AUTO_REPLIES.length)];
    const conv = find(db.conversations, convId);
    if (!conv) return;
    db.messages.push({
      id: nextId(db.messages), conversation_id: convId, sender_type: fromType, sender_id: Number(fromId),
      receiver_type: toType, receiver_id: Number(toId), content: reply, is_read: false, read_at: null, created_at: nowIso(),
    });
    conv.last_message_at = nowIso();
    save();
  }, 2500 + Math.random() * 2000);
}

async function readFormData(data) {
  if (!(data instanceof FormData)) return data || {};
  const out = {};
  for (const [key, value] of data.entries()) {
    if (value instanceof File) {
      out[key] = value.size < 1.5 * 1024 * 1024 ? await fileToDataUrl(value) : URL.createObjectURL(value);
      out[`${key}__meta`] = { name: value.name, type: value.type, size: value.size };
    } else {
      out[key] = value;
    }
  }
  return out;
}

const fileToDataUrl = (file) => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(reader.result);
  reader.onerror = reject;
  reader.readAsDataURL(file);
});

const humanSize = (bytes) => (bytes > 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`);

const PROFILE_FIELDS = ['name', 'email', 'phone', 'address', 'location', 'bio', 'skills', 'disability_type', 'hourly_rate', 'accessibility_settings'];

function applyProfileUpdate(row, body) {
  PROFILE_FIELDS.forEach(f => {
    if (body[f] !== undefined && body[f] !== 'null') row[f] = body[f];
  });
  const photo = typeof body.profile_photo === 'string' ? body.profile_photo : '';
  if (photo.startsWith('data:') || photo.startsWith('blob:')) {
    row.profile_photo = photo;
    row.profile_photo_url = photo;
  }
  row.updated_at = nowIso();
}

function paginate(rows) {
  return { data: rows, total: rows.length, current_page: 1, last_page: 1 };
}

function matches(q, ...fields) {
  if (!q) return true;
  const needle = String(q).toLowerCase();
  return fields.some(f => String(f ?? '').toLowerCase().includes(needle));
}

const truthy = (v) => v === true || v === 'true' || v === 1 || v === '1';

function recalcHelperRating(helperId) {
  const h = find(db.helpers, helperId);
  if (!h) return;
  const rs = db.reviews.filter(r => String(r.reviewee_id) === String(helperId));
  if (rs.length) h.rating = Math.round((rs.reduce((s, r) => s + Number(r.rating), 0) / rs.length) * 10) / 10;
}

// ---------------------------------------------------------------------------
// routes
// ---------------------------------------------------------------------------
const routes = [];
const route = (method, pattern, handler) => {
  const keys = [];
  const regex = new RegExp('^' + pattern.replace(/:(\w+)/g, (_, k) => { keys.push(k); return '([^/]+)'; }) + '/?$');
  routes.push({ method, regex, keys, handler });
};

// ---- Auth ----
route('post', '/login', ({ body }) => {
  const email = String(body.email || '').trim().toLowerCase();
  for (const [type, table] of Object.entries(TYPE_TO_TABLE)) {
    const row = db[table].find(r => r.email.toLowerCase() === email);
    if (row && row.password === body.password) {
      if (row.is_suspended) throw new HttpError(403, 'Account is suspended. Please contact support.');
      return { message: 'Login successful', user: withAccount(type, row), token: `demo|${type}|${row.id}`, account_type: type };
    }
  }
  throw new HttpError(401, 'Invalid credentials');
});

route('post', '/register', ({ body }) => {
  const type = body.account_type === 'helpmate' ? 'helpmate' : 'pwd';
  const email = String(body.email || '').trim().toLowerCase();
  if (!body.name || !email || !body.password) throw new HttpError(422, 'Name, email and password are required.');
  if (String(body.password).length < 8) {
    throw new HttpError(422, 'The password field must be at least 8 characters.', { password: ['The password field must be at least 8 characters.'] });
  }
  const taken = Object.values(TYPE_TO_TABLE).some(t => db[t].some(r => r.email.toLowerCase() === email));
  if (taken) throw new HttpError(422, 'The email has already been taken.', { email: ['The email has already been taken.'] });

  const table = TYPE_TO_TABLE[type];
  const id = nextId(db[table]);
  const photo = `https://ui-avatars.com/api/?background=6D28D9&color=fff&name=${encodeURIComponent(body.name)}`;
  const base = {
    id, name: body.name, email, password: body.password, phone: '', location: '', bio: '',
    profile_photo: photo, profile_photo_url: photo, is_suspended: false, is_active: true, created_at: nowIso(),
  };
  const row = type === 'pwd'
    ? { ...base, user_id: id, address: '', disability_type: '', verification_status: 'pending' }
    : { ...base, helper_id: id, skills: body.skills || '', rating: 0, completed_jobs: 0, hourly_rate: 20, is_verified: false, verification_status: 'pending' };
  db[table].push(row);
  return { message: 'Registration successful', user: withAccount(type, row), token: `demo|${type}|${id}`, account_type: type };
});

route('post', '/logout', () => ({ message: 'Logged out' }));

route('get', '/me', (ctx) => {
  const { type, row } = requireAuth(ctx);
  return withAccount(type, row);
});

const updateMe = async (ctx) => {
  const { type, row } = requireAuth(ctx);
  applyProfileUpdate(row, ctx.body);
  return { message: 'Profile updated successfully', user: withAccount(type, row) };
};
route('put', '/me', updateMe);
route('post', '/me', updateMe);
route('put', '/profile', updateMe);
route('put', '/helper/profile', updateMe);
route('post', '/profile/photo', (ctx) => {
  const { type, row } = requireAuth(ctx);
  const photo = ctx.body.photo || ctx.body.profile_photo;
  if (photo) { row.profile_photo = photo; row.profile_photo_url = photo; }
  return { message: 'Photo uploaded', user: withAccount(type, row), profile_photo_url: row.profile_photo };
});
route('post', '/helper/profile/photo', (ctx) => routes.find(r => r.regex.test('/profile/photo') && r.method === 'post').handler(ctx));

// ---- Users & helpers ----
route('get', '/users', (ctx) => { requireAuth(ctx); return db.users.map(publicUser); });
route('get', '/users/:id', (ctx) => {
  requireAuth(ctx);
  const u = mustFind(db.users, ctx.params.id, 'User');
  return {
    ...publicUser(u),
    trusted_contacts: db.trusted_contacts.filter(c => c.user_id === u.id),
    tasks_posted: db.tasks.filter(t => t.created_by === u.id).length,
  };
});

route('get', '/helpers', (ctx) => {
  const { search, skill } = ctx.query;
  return db.helpers
    .filter(h => !h.is_suspended)
    .filter(h => matches(search, h.name, h.email, h.bio, h.skills, h.location))
    .filter(h => matches(skill, h.skills))
    .sort((a, b) => b.rating - a.rating)
    .map(publicHelper);
});
route('get', '/helpers/:id', (ctx) => {
  const h = mustFind(db.helpers, ctx.params.id, 'HelpMate');
  return {
    ...publicHelper(h),
    role: 'caregiver',
    reviews: db.reviews.filter(r => r.reviewee_id === h.id).map(expandReview).reverse(),
  };
});

// ---- Tasks ----
route('get', '/tasks', (ctx) => { requireAuth(ctx); return db.tasks.map(expandTask); });
route('get', '/my-tasks', (ctx) => {
  const { id } = requireAuth(ctx, 'pwd');
  return db.tasks.filter(t => t.created_by === id).sort((a, b) => new Date(b.created_at) - new Date(a.created_at)).map(expandTask);
});
route('get', '/tasks/:id', (ctx) => { requireAuth(ctx); return expandTask(mustFind(db.tasks, ctx.params.id, 'Task')); });

route('post', '/tasks', (ctx) => {
  const { id: userId, row: me } = requireAuth(ctx, 'pwd');
  const b = ctx.body;
  if (!b.title || !b.description) throw new HttpError(422, 'Title and description are required.');
  const id = nextId(db.tasks);
  const skills = Array.isArray(b.required_skills) ? b.required_skills.filter(Boolean) : [];
  const directHelper = b.helper_id ? find(db.helpers, b.helper_id) : null;
  const t = {
    id, task_id: id, created_by: userId, title: b.title, description: b.description,
    location: b.location || 'Remote', budget: Number(b.budget) || 15, urgency: b.urgency || 'Medium',
    required_skills: skills, skill_required: skills[0] || 'Other Support', scheduled_at: b.scheduled_at || nowIso(),
    status: directHelper ? 'requested' : 'open', caregiver_id: directHelper ? directHelper.id : null,
    started_at: null, completed_at: null, accumulated_seconds: 0, created_at: nowIso(),
  };
  db.tasks.push(t);
  if (directHelper) {
    notify('helper', directHelper.id, 'Direct hire request', `${me.name} wants to hire you for “${t.title}”.`, '/helper-dashboard');
  }
  return [201, expandTask(t)];
});

route('put', '/tasks/:id', (ctx) => {
  const { id } = requireAuth(ctx, 'pwd');
  const t = mustFind(db.tasks, ctx.params.id, 'Task');
  if (t.created_by !== id) throw new HttpError(403, 'Unauthorized');
  ['title', 'description', 'location', 'budget', 'urgency', 'status'].forEach(k => { if (ctx.body[k] !== undefined) t[k] = ctx.body[k]; });
  return expandTask(t);
});

route('delete', '/tasks/:id', (ctx) => {
  const { id } = requireAuth(ctx, 'pwd');
  const t = mustFind(db.tasks, ctx.params.id, 'Task');
  if (t.created_by !== id) throw new HttpError(403, 'Unauthorized');
  db.tasks = db.tasks.filter(x => x.id !== t.id);
  db.applications = db.applications.filter(a => a.task_id !== t.id);
  return { message: 'Task deleted successfully' };
});

route('post', '/tasks/:id/repost', (ctx) => {
  const { id } = requireAuth(ctx, 'pwd');
  const t = mustFind(db.tasks, ctx.params.id, 'Task');
  if (t.created_by !== id) throw new HttpError(403, 'Unauthorized');
  const newId = nextId(db.tasks);
  const copy = {
    ...t, id: newId, task_id: newId, status: 'open', caregiver_id: null, started_at: null, completed_at: null,
    accumulated_seconds: 0, created_at: nowIso(), scheduled_at: nowIso(),
  };
  db.tasks.push(copy);
  return { message: 'Task reposted successfully', task: expandTask(copy) };
});

function assignedTask(ctx) {
  const { id } = requireAuth(ctx, 'helpmate');
  const t = mustFind(db.tasks, ctx.params.id, 'Task');
  if (String(t.caregiver_id) !== String(id)) throw new HttpError(403, 'Unauthorized. You are not assigned to this task.');
  return t;
}

route('put', '/tasks/:id/accept', (ctx) => {
  const t = assignedTask(ctx);
  if (t.status !== 'requested') throw new HttpError(400, `Cannot accept task. Current status: ${t.status}. Expected: requested`);
  t.status = 'accepted';
  notify('user', t.created_by, 'Offer accepted', `${ctx.auth.row.name} accepted “${t.title}”.`, '/dashboard');
  return { message: 'Task accepted successfully', task: expandTask(t) };
});

route('put', '/tasks/:id/start', (ctx) => {
  const t = assignedTask(ctx);
  if (t.status !== 'accepted') throw new HttpError(400, `Cannot start task. Current status: ${t.status}. Expected: accepted`);
  t.status = 'in_progress';
  t.started_at = nowIso();
  notify('user', t.created_by, 'Task started', `${ctx.auth.row.name} started “${t.title}”.`, '/dashboard');
  return { message: 'Task started successfully', task: expandTask(t) };
});

route('put', '/tasks/:id/pause', (ctx) => {
  const t = assignedTask(ctx);
  if (t.status !== 'in_progress') throw new HttpError(400, 'Task not in progress');
  const secs = t.started_at ? Math.floor((Date.now() - new Date(t.started_at)) / 1000) : 0;
  t.accumulated_seconds = (t.accumulated_seconds || 0) + secs;
  t.started_at = null;
  t.status = 'paused';
  return { message: 'Task paused', task: expandTask(t) };
});

route('put', '/tasks/:id/resume', (ctx) => {
  const t = assignedTask(ctx);
  if (t.status !== 'paused') throw new HttpError(400, 'Task is not paused');
  t.status = 'in_progress';
  t.started_at = nowIso();
  return { message: 'Task resumed', task: expandTask(t) };
});

route('put', '/tasks/:id/complete', (ctx) => {
  const t = assignedTask(ctx);
  if (!['in_progress', 'paused', 'accepted'].includes(t.status)) throw new HttpError(400, `Cannot complete task. Current status: ${t.status}`);
  let secs = t.accumulated_seconds || 0;
  if (t.status === 'in_progress' && t.started_at) secs += Math.floor((Date.now() - new Date(t.started_at)) / 1000);
  Object.assign(t, { status: 'completed', completed_at: nowIso(), accumulated_seconds: secs, started_at: null });

  const hours = Math.max(0.5, Math.ceil((secs / 3600) * 2) / 2);
  const rate = Number(t.budget) || 15;
  const amount = Math.round(hours * rate * 100) / 100;
  db.payments.push({
    id: nextId(db.payments), task_id: t.id, payer_id: t.created_by, payee_id: t.caregiver_id, amount,
    hours_worked: hours, hourly_rate: rate, status: 'pending', paid_at: null, created_at: nowIso(),
  });
  const h = find(db.helpers, t.caregiver_id);
  if (h) h.completed_jobs = (h.completed_jobs || 0) + 1;
  notify('user', t.created_by, 'Payment due', `${ctx.auth.row.name} completed “${t.title}”. $${amount.toFixed(2)} is awaiting your confirmation.`, '/dashboard');
  return {
    message: 'Task completed successfully', task: expandTask(t),
    payment: { amount, hours_worked: hours, hourly_rate: rate, status: 'pending' },
  };
});

route('get', '/tasks/:id/match', (ctx) => {
  const t = mustFind(db.tasks, ctx.params.id, 'Task');
  const skill = (t.required_skills?.[0] || '').toLowerCase().split(' ')[0];
  return db.helpers.filter(h => h.is_verified && h.skills.toLowerCase().includes(skill)).map(publicHelper);
});

// ---- Applications ----
route('get', '/applications', (ctx) => {
  const { id } = requireAuth(ctx, 'helpmate');
  return db.applications.filter(a => a.applicant_id === id).map(expandApplication);
});
route('post', '/applications', (ctx) => {
  const { id, row: me } = requireAuth(ctx, 'helpmate');
  const t = mustFind(db.tasks, ctx.body.task_id, 'Task');
  if (db.applications.some(a => a.task_id === t.id && a.applicant_id === id)) throw new HttpError(409, 'You have already applied for this task');
  if (t.status !== 'open') throw new HttpError(400, 'This task is no longer accepting applications');
  const a = { id: nextId(db.applications), task_id: t.id, applicant_id: id, applicant_type: 'helper', status: 'pending', created_at: nowIso() };
  db.applications.push(a);
  notify('user', t.created_by, 'New applicant', `${me.name} applied to “${t.title}”.`, '/dashboard');
  return [201, expandApplication(a)];
});
route('put', '/applications/:id', (ctx) => {
  const { id } = requireAuth(ctx, 'pwd');
  const a = mustFind(db.applications, ctx.params.id, 'Application');
  const t = mustFind(db.tasks, a.task_id, 'Task');
  if (t.created_by !== id) throw new HttpError(403, 'Unauthorized');
  const status = ctx.body.status;
  if (!['accepted', 'rejected', 'pending'].includes(status)) throw new HttpError(422, 'Invalid status');
  if (status === 'accepted' && t.status !== 'open') throw new HttpError(400, 'A HelpMate has already been hired for this task.');
  a.status = status;
  if (status === 'accepted') {
    t.status = 'requested';
    t.caregiver_id = a.applicant_id;
    notify('helper', a.applicant_id, 'You were hired! 🎉', `${ctx.auth.row.name} selected you for “${t.title}”. Accept the offer to confirm.`, '/helper-dashboard');
  }
  return expandApplication(a);
});
route('get', '/applications/received', (ctx) => {
  const { id } = requireAuth(ctx, 'pwd');
  const myTaskIds = new Set(db.tasks.filter(t => t.created_by === id && ['open', 'requested'].includes(t.status)).map(t => t.id));
  return db.applications.filter(a => myTaskIds.has(a.task_id)).map(expandApplication);
});

// ---- Payments ----
route('get', '/payments', (ctx) => {
  const { type, id } = requireAuth(ctx);
  const rows = type === 'pwd' ? db.payments.filter(p => p.payer_id === id)
    : type === 'helpmate' ? db.payments.filter(p => p.payee_id === id)
      : db.payments;
  return rows.slice().sort((a, b) => new Date(b.created_at) - new Date(a.created_at)).map(expandPayment);
});
route('put', '/payments/:id', (ctx) => {
  const { id } = requireAuth(ctx, 'pwd', 'admin');
  const p = mustFind(db.payments, ctx.params.id, 'Payment');
  if (ctx.auth.type === 'pwd' && p.payer_id !== id) throw new HttpError(403, 'Unauthorized');
  if (ctx.body.status) p.status = ctx.body.status;
  if (p.status === 'paid' && !p.paid_at) {
    p.paid_at = nowIso();
    notify('helper', p.payee_id, 'Payment received 💸', `You received $${Number(p.amount).toFixed(2)} for “${find(db.tasks, p.task_id)?.title || 'a task'}”.`, '/my-earnings');
  }
  return expandPayment(p);
});
route('post', '/payments', (ctx) => {
  requireAuth(ctx);
  const p = { id: nextId(db.payments), status: 'pending', created_at: nowIso(), ...ctx.body };
  db.payments.push(p);
  return [201, expandPayment(p)];
});

function insightsFor(userId) {
  const paid = db.payments.filter(p => p.payer_id === userId && p.status === 'paid')
    .sort((a, b) => new Date(a.paid_at) - new Date(b.paid_at));
  const buckets = new Map();
  paid.forEach(p => {
    const d = new Date(p.paid_at || p.created_at);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const label = d.toLocaleString('en-US', { month: 'short', year: 'numeric' });
    const b = buckets.get(key) || { label, total: 0 };
    b.total += Number(p.amount);
    buckets.set(key, b);
  });
  const monthly = [...buckets.entries()].sort(([a], [b]) => a.localeCompare(b)).slice(-12).map(([, v]) => v);
  const byHelper = {};
  paid.forEach(p => {
    const name = find(db.helpers, p.payee_id)?.name || 'Unknown';
    byHelper[name] = (byHelper[name] || 0) + Number(p.amount);
  });
  const since = (ms) => paid.filter(p => Date.now() - new Date(p.paid_at) <= ms).reduce((s, p) => s + Number(p.amount), 0);
  const DAY = 86400000;
  return {
    monthly: { labels: monthly.map(m => m.label), values: monthly.map(m => Math.round(m.total * 100) / 100) },
    helpers: Object.entries(byHelper).map(([name, amount]) => ({ name, amount })).sort((a, b) => b.amount - a.amount),
    tasks: paid.slice().reverse().slice(0, 20).map(p => ({
      title: find(db.tasks, p.task_id)?.title || 'Unknown Task',
      helper: find(db.helpers, p.payee_id)?.name || 'Unknown',
      fee: Number(p.amount),
      date: (p.paid_at || p.created_at).slice(0, 10),
    })),
    spending_summary: { last_1_month: since(30 * DAY), last_6_months: since(182 * DAY), last_1_year: since(365 * DAY) },
  };
}
route('get', '/payments/insights', (ctx) => { const { id } = requireAuth(ctx, 'pwd'); return insightsFor(id); });
route('get', '/payments/summary', (ctx) => {
  const { id } = requireAuth(ctx);
  const mine = db.payments.filter(p => p.payer_id === id || p.payee_id === id);
  return {
    total_paid: mine.filter(p => p.status === 'paid').reduce((s, p) => s + Number(p.amount), 0),
    total_pending: mine.filter(p => p.status === 'pending').reduce((s, p) => s + Number(p.amount), 0),
  };
});

// ---- Reviews ----
route('post', '/reviews', (ctx) => {
  const { id } = requireAuth(ctx, 'pwd');
  const b = ctx.body;
  const rating = Number(b.rating);
  if (!(rating >= 1 && rating <= 5)) throw new HttpError(422, 'Rating must be between 1 and 5');
  const r = { id: nextId(db.reviews), task_id: toNum(b.task_id), reviewer_id: id, reviewee_id: toNum(b.reviewee_id), rating, comment: b.comment || '', created_at: nowIso() };
  db.reviews.push(r);
  recalcHelperRating(r.reviewee_id);
  notify('helper', r.reviewee_id, `New review ${'⭐'.repeat(rating)}`, `${ctx.auth.row.name} left you a ${rating}-star review.`, '/my-earnings');
  return [201, expandReview(r)];
});

// ---- Trusted contacts ----
route('get', '/trusted-contacts', (ctx) => {
  const { id } = requireAuth(ctx, 'pwd');
  return db.trusted_contacts.filter(c => c.user_id === id);
});
route('post', '/trusted-contacts', (ctx) => {
  const { id } = requireAuth(ctx, 'pwd');
  const b = ctx.body;
  if (!b.name || !b.phone) throw new HttpError(422, 'The name and phone fields are required.');
  if (b.is_primary) db.trusted_contacts.forEach(c => { if (c.user_id === id) c.is_primary = false; });
  const c = {
    id: nextId(db.trusted_contacts), user_id: id, contact_name: b.name, contact_phone: b.phone, contact_email: b.email || '',
    relation: b.relation || 'Other', is_primary: !!b.is_primary, status: 'pending', created_at: nowIso(),
  };
  db.trusted_contacts.push(c);
  return [201, c];
});
route('put', '/trusted-contacts/:id', (ctx) => {
  const { id } = requireAuth(ctx, 'pwd');
  const c = mustFind(db.trusted_contacts, ctx.params.id, 'Contact');
  if (c.user_id !== id) throw new HttpError(403, 'Unauthorized');
  if (truthy(ctx.body.is_primary)) db.trusted_contacts.forEach(x => { if (x.user_id === id) x.is_primary = false; });
  Object.assign(c, {
    contact_name: ctx.body.name ?? c.contact_name, contact_phone: ctx.body.phone ?? c.contact_phone,
    relation: ctx.body.relation ?? c.relation, is_primary: ctx.body.is_primary !== undefined ? truthy(ctx.body.is_primary) : c.is_primary,
  });
  return c;
});
route('delete', '/trusted-contacts/:id', (ctx) => {
  const { id } = requireAuth(ctx, 'pwd');
  const c = mustFind(db.trusted_contacts, ctx.params.id, 'Contact');
  if (c.user_id !== id) throw new HttpError(403, 'Unauthorized');
  db.trusted_contacts = db.trusted_contacts.filter(x => x.id !== c.id);
  return { message: 'Contact removed' };
});

// ---- Emergency SOS (new feature) ----
route('post', '/sos', (ctx) => {
  const { id, row: me } = requireAuth(ctx, 'pwd');
  const contacts = db.trusted_contacts.filter(c => c.user_id === id);
  const alert = {
    id: nextId(db.sos_alerts), user_id: id, message: ctx.body.message || 'I need help.',
    location: ctx.body.location || me.address || me.location || 'Unknown location',
    notified: contacts.map(c => ({ name: c.contact_name, phone: c.contact_phone, relation: c.relation })),
    status: 'active', created_at: nowIso(),
  };
  db.sos_alerts.push(alert);
  // Let the user's active HelpMate know as well.
  db.tasks.filter(t => t.created_by === id && ['accepted', 'in_progress', 'paused'].includes(t.status) && t.caregiver_id)
    .forEach(t => notify('helper', t.caregiver_id, '🚨 SOS alert', `${me.name} triggered an emergency alert: “${alert.message}”`, '/helper-dashboard'));
  db.admins.forEach(a => notify('admin', a.id, '🚨 SOS alert', `${me.name} triggered an emergency alert.`, '/admin-dashboard'));
  return [201, alert];
});
route('get', '/sos', (ctx) => {
  const { type, id } = requireAuth(ctx);
  const rows = type === 'admin' ? db.sos_alerts : db.sos_alerts.filter(a => a.user_id === id);
  return rows.slice().reverse().map(a => ({ ...a, user: publicUser(find(db.users, a.user_id)) }));
});
route('put', '/sos/:id/resolve', (ctx) => {
  requireAuth(ctx);
  const a = mustFind(db.sos_alerts, ctx.params.id, 'Alert');
  a.status = 'resolved';
  a.resolved_at = nowIso();
  return a;
});

// ---- Notifications (new feature) ----
const myNotifications = (auth) => {
  const ownerType = auth.type === 'pwd' ? 'user' : auth.type === 'helpmate' ? 'helper' : 'admin';
  return db.notifications.filter(n => n.owner_type === ownerType && String(n.owner_id) === String(auth.id));
};
route('get', '/notifications', (ctx) => {
  const auth = requireAuth(ctx);
  return myNotifications(auth).slice().sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
});
route('put', '/notifications/read-all', (ctx) => {
  const auth = requireAuth(ctx);
  myNotifications(auth).forEach(n => { n.is_read = true; });
  return { message: 'All notifications marked as read' };
});

// ---- Messaging ----
route('get', '/conversations', (ctx) => {
  const auth = requireAuth(ctx);
  const meType = msgType(auth.type);
  return db.conversations
    .filter(c => (c.user_one_type === meType && c.user_one_id === auth.id) || (c.user_two_type === meType && c.user_two_id === auth.id))
    .sort((a, b) => new Date(b.last_message_at) - new Date(a.last_message_at))
    .map(c => conversationFor(c, meType, auth.id));
});
route('get', '/conversations/:id', (ctx) => {
  const auth = requireAuth(ctx);
  const meType = msgType(auth.type);
  const conv = mustFind(db.conversations, ctx.params.id, 'Conversation');
  const msgs = db.messages.filter(m => m.conversation_id === conv.id).map(m => ({
    ...m, sender: { name: participant(m.sender_type, m.sender_id)?.name || 'Unknown' },
  }));
  return { conversation: conversationFor(conv, meType, auth.id), messages: { data: msgs, current_page: 1, last_page: 1 } };
});
route('post', '/conversations/get-or-create', (ctx) => {
  const auth = requireAuth(ctx);
  const b = ctx.body;
  const otherType = ['helper', 'helpmate', 'caregiver'].includes(b.other_user_type) ? 'helper' : 'user';
  const conv = findOrCreateConversation(msgType(auth.type), auth.id, otherType, b.other_user_id, b.task_id);
  return conversationFor(conv, msgType(auth.type), auth.id);
});
route('patch', '/conversations/:id/read', (ctx) => {
  const auth = requireAuth(ctx);
  const meType = msgType(auth.type);
  db.messages.forEach(m => {
    if (String(m.conversation_id) === String(ctx.params.id) && m.receiver_type === meType && m.receiver_id === auth.id && !m.is_read) {
      m.is_read = true;
      m.read_at = nowIso();
    }
  });
  return { message: 'Conversation marked as read' };
});
route('get', '/messages', (ctx) => {
  const auth = requireAuth(ctx);
  const meType = msgType(auth.type);
  return db.messages.filter(m => (m.sender_type === meType && m.sender_id === auth.id) || (m.receiver_type === meType && m.receiver_id === auth.id));
});
route('post', '/messages', (ctx) => {
  const auth = requireAuth(ctx);
  const b = ctx.body;
  const content = String(b.content || '').trim();
  if (!content) throw new HttpError(422, 'Message content is required.');
  const meType = msgType(auth.type);
  const toType = ['helper', 'helpmate', 'caregiver'].includes(b.receiver_type) ? 'helper' : 'user';
  const conv = findOrCreateConversation(meType, auth.id, toType, b.receiver_id, b.task_id);
  const m = {
    id: nextId(db.messages), conversation_id: conv.id, sender_type: meType, sender_id: auth.id,
    receiver_type: toType, receiver_id: Number(b.receiver_id), content, is_read: false, read_at: null, created_at: nowIso(),
  };
  db.messages.push(m);
  conv.last_message_at = m.created_at;
  scheduleAutoReply(conv.id, toType, b.receiver_id, meType, auth.id);
  return [201, { ...m, sender: { name: auth.row.name } }];
});
route('patch', '/messages/:id/read', (ctx) => {
  requireAuth(ctx);
  const m = mustFind(db.messages, ctx.params.id, 'Message');
  m.is_read = true;
  m.read_at = nowIso();
  return m;
});

// ---- Marketplace ----
route('get', '/products', () => db.products);
route('get', '/products/:id', (ctx) => mustFind(db.products, ctx.params.id, 'Product'));
route('post', '/orders', (ctx) => {
  const auth = requireAuth(ctx);
  const items = Array.isArray(ctx.body.items) ? ctx.body.items : [];
  if (!items.length) throw new HttpError(422, 'Your cart is empty.');
  items.forEach(i => {
    const p = find(db.products, i.product_id ?? i.id);
    if (p) p.stock_quantity = Math.max(0, p.stock_quantity - (i.quantity || 1));
  });
  const order = {
    id: nextId(db.orders), order_number: `SS-${Date.now().toString().slice(-6)}`, buyer_type: auth.type, buyer_id: auth.id,
    items, total: items.reduce((s, i) => s + Number(i.price) * (i.quantity || 1), 0), status: 'paid',
    shipping_address: ctx.body.shipping_address, created_at: nowIso(),
  };
  db.orders.push(order);
  return [201, { message: 'Order placed successfully', order }];
});
route('get', '/orders', (ctx) => {
  const auth = requireAuth(ctx);
  return db.orders.filter(o => o.buyer_type === auth.type && o.buyer_id === auth.id).reverse();
});

// ---- Resources ----
route('get', '/resources', () => db.resources.slice().sort((a, b) => Number(b.is_featured) - Number(a.is_featured)));
route('get', '/resources/featured', () => db.resources.filter(r => r.is_featured));
route('get', '/resources/search', (ctx) => db.resources.filter(r => matches(ctx.query.q || ctx.query.search, r.title, r.description)));
route('get', '/resources/categories', () => [
  { id: 1, name: 'video', label: 'Sign Language Videos' }, { id: 2, name: 'audio', label: 'Audiobooks' }, { id: 3, name: 'tutorial', label: 'Tutorials' },
]);
route('get', '/resources/:id', (ctx) => mustFind(db.resources, ctx.params.id, 'Resource'));

// ---- Donations / transparency ----
route('post', '/donations', (ctx) => {
  const amount = Number(ctx.body.amount);
  if (!(amount > 0)) throw new HttpError(422, 'Donation amount must be greater than 0.');
  const d = { id: nextId(db.donations), donor_name: ctx.body.name || 'Anonymous', amount, is_monthly: !!ctx.body.is_monthly, status: 'completed', created_at: nowIso() };
  db.donations.push(d);
  return [201, { message: 'Thank you for your donation!', donation: d }];
});
route('get', '/financial-transparency', () => {
  const year = new Date().getFullYear();
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const raised = Array(12).fill(0);
  const spent = Array(12).fill(0);
  db.donations.forEach(d => { const dt = new Date(d.created_at); if (dt.getFullYear() === year) raised[dt.getMonth()] += Number(d.amount); });
  db.expenses.forEach(e => { const dt = new Date(e.date); if (dt.getFullYear() === year) spent[dt.getMonth()] += Number(e.amount); });
  const totalRaised = db.donations.reduce((s, d) => s + Number(d.amount), 0);
  const totalSpent = db.expenses.reduce((s, e) => s + Number(e.amount), 0);
  return {
    total_raised: Math.round(totalRaised),
    funds_used_percentage: totalRaised ? Math.round((totalSpent / totalRaised) * 100) : 0,
    remaining_funds: Math.round(totalRaised - totalSpent),
    chart_data: { labels: months, raised, expenses: spent },
    recent_expenses: db.expenses.slice().sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 5)
      .map(e => ({ ...e, date: new Date(e.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) })),
  };
});

// ---- Admin ----
const adminOnly = (ctx) => requireAuth(ctx, 'admin');
route('get', '/admin/stats', (ctx) => {
  adminOnly(ctx);
  return {
    total_users: db.users.length, total_helpers: db.helpers.length, total_tasks: db.tasks.length,
    total_payments: db.payments.length, open_sos: db.sos_alerts.filter(a => a.status === 'active').length,
  };
});
route('get', '/admin/users', (ctx) => {
  adminOnly(ctx);
  const { search, verification_status, is_suspended } = ctx.query;
  return paginate(db.users
    .filter(u => matches(search, u.name, u.email))
    .filter(u => !verification_status || u.verification_status === verification_status)
    .filter(u => is_suspended === undefined || !!u.is_suspended === truthy(is_suspended))
    .map(publicUser));
});
route('put', '/admin/users/:id/verify', (ctx) => {
  adminOnly(ctx);
  const u = mustFind(db.users, ctx.params.id, 'User');
  u.verification_status = 'verified';
  notify('user', u.id, 'Account verified ✅', 'Your ShareStrength account has been verified by an administrator.', '/my-profile');
  return { message: 'User verified', user: publicUser(u) };
});
route('put', '/admin/users/:id/suspend', (ctx) => {
  adminOnly(ctx);
  const u = mustFind(db.users, ctx.params.id, 'User');
  u.is_suspended = ctx.body.suspend !== undefined ? truthy(ctx.body.suspend) : !u.is_suspended;
  return { message: u.is_suspended ? 'User suspended' : 'User unsuspended', user: publicUser(u) };
});
route('get', '/admin/helpers', (ctx) => {
  adminOnly(ctx);
  const { search, is_verified, is_suspended } = ctx.query;
  return paginate(db.helpers
    .filter(h => matches(search, h.name, h.email, h.skills))
    .filter(h => is_verified === undefined || !!h.is_verified === truthy(is_verified))
    .filter(h => is_suspended === undefined || !!h.is_suspended === truthy(is_suspended))
    .map(publicHelper));
});
route('put', '/admin/helpers/:id/verify', (ctx) => {
  adminOnly(ctx);
  const h = mustFind(db.helpers, ctx.params.id, 'HelpMate');
  h.is_verified = true;
  h.verification_status = 'verified';
  notify('helper', h.id, 'Profile verified ✅', 'You are now a verified HelpMate and will appear in search results.', '/helper-dashboard');
  return { message: 'HelpMate verified', helper: publicHelper(h) };
});
route('put', '/admin/helpers/:id/suspend', (ctx) => {
  adminOnly(ctx);
  const h = mustFind(db.helpers, ctx.params.id, 'HelpMate');
  h.is_suspended = ctx.body.suspend !== undefined ? truthy(ctx.body.suspend) : !h.is_suspended;
  return { message: h.is_suspended ? 'HelpMate suspended' : 'HelpMate unsuspended', helper: publicHelper(h) };
});
route('get', '/admin/payments', (ctx) => {
  adminOnly(ctx);
  const { status } = ctx.query;
  return paginate(db.payments.filter(p => !status || p.status === status)
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at)).map(expandPayment));
});
route('put', '/admin/payments/:id/approve', (ctx) => {
  adminOnly(ctx);
  const p = mustFind(db.payments, ctx.params.id, 'Payment');
  p.status = 'paid';
  p.paid_at = p.paid_at || nowIso();
  return expandPayment(p);
});
route('get', '/admin/reviews', (ctx) => {
  adminOnly(ctx);
  const { rating } = ctx.query;
  return paginate(db.reviews.filter(r => !rating || String(r.rating) === String(rating)).slice().reverse().map(expandReview));
});
route('delete', '/admin/reviews/:id', (ctx) => {
  adminOnly(ctx);
  const r = mustFind(db.reviews, ctx.params.id, 'Review');
  db.reviews = db.reviews.filter(x => x.id !== r.id);
  recalcHelperRating(r.reviewee_id);
  return { message: 'Review deleted' };
});
route('get', '/admin/resources', (ctx) => {
  adminOnly(ctx);
  return paginate(db.resources.filter(r => matches(ctx.query.search, r.title, r.description)).slice().reverse());
});
route('post', '/admin/resources/upload', (ctx) => {
  adminOnly(ctx);
  const b = ctx.body;
  const meta = b.file__meta || {};
  const type = meta.type || '';
  const category = type.startsWith('video') ? 'video' : type.startsWith('audio') ? 'audio' : 'tutorial';
  const r = {
    id: nextId(db.resources), title: b.title, description: b.description || '', category, url: b.file,
    file_type: type || 'application/octet-stream', file_size: meta.size ? humanSize(meta.size) : '—', is_featured: false, created_at: nowIso(),
  };
  db.resources.push(r);
  return [201, { message: 'Resource uploaded', resource: r }];
});
route('delete', '/admin/resources/:id/delete', (ctx) => {
  adminOnly(ctx);
  mustFind(db.resources, ctx.params.id, 'Resource');
  db.resources = db.resources.filter(r => String(r.id) !== String(ctx.params.id));
  return { message: 'Resource deleted' };
});
route('get', '/admin/sos', (ctx) => {
  adminOnly(ctx);
  return db.sos_alerts.slice().reverse().map(a => ({ ...a, user: publicUser(find(db.users, a.user_id)) }));
});

route('get', '/test', () => ({ status: 'API is working (demo mode)' }));

// ---------------------------------------------------------------------------
// axios adapter
// ---------------------------------------------------------------------------
function parseUrl(config) {
  let url = config.url || '';
  url = url.replace(/^https?:\/\/[^/]+/, '').replace(/^\/?api\/v1/, '');
  if (!url.startsWith('/')) url = '/' + url;
  const [path, qs] = url.split('?');
  const query = Object.fromEntries(new URLSearchParams(qs || ''));
  Object.entries(config.params || {}).forEach(([k, v]) => { if (v !== undefined && v !== null) query[k] = v; });
  return { path, query };
}

function parseBody(data) {
  if (!data) return {};
  if (typeof data === 'string') {
    try { return JSON.parse(data); } catch { return {}; }
  }
  return data;
}

const delay = (ms) => new Promise(r => setTimeout(r, ms));

export async function mockAdapter(config) {
  const method = (config.method || 'get').toLowerCase();
  const { path, query } = parseUrl(config);
  await delay(LATENCY[0] + Math.random() * (LATENCY[1] - LATENCY[0]));

  // Laravel-style method spoofing for multipart forms
  let body = await readFormData(parseBody(config.data));
  const effectiveMethod = method === 'post' && body?._method ? String(body._method).toLowerCase() : method;

  const respond = (status, data) => {
    const response = { data, status, statusText: String(status), headers: { 'content-type': 'application/json' }, config, request: {} };
    if (status >= 400) {
      const err = new Error(data?.message || `Request failed with status code ${status}`);
      err.response = response;
      err.config = config;
      err.isAxiosError = true;
      throw err;
    }
    return response;
  };

  const match = routes.find(r => r.method === effectiveMethod && r.regex.test(path))
    || routes.find(r => r.method === method && r.regex.test(path));
  if (!match) {
    console.warn(`[demo] No mock route for ${method.toUpperCase()} ${path}`);
    return respond(404, { message: `Endpoint ${method.toUpperCase()} ${path} is not available in demo mode.` });
  }

  const values = path.match(match.regex).slice(1);
  const params = Object.fromEntries(match.keys.map((k, i) => [k, decodeURIComponent(values[i])]));
  const ctx = { params, query, body, auth: currentAuth(config) };

  try {
    const result = await match.handler(ctx);
    save();
    if (Array.isArray(result) && typeof result[0] === 'number' && result.length === 2) return respond(result[0], structuredClone(result[1]));
    return respond(200, structuredClone(result));
  } catch (e) {
    if (e instanceof HttpError) return respond(e.status, { message: e.message, ...(e.errors ? { errors: e.errors } : {}) });
    if (e.response) throw e;
    console.error('[demo] handler error', e);
    return respond(500, { message: e.message || 'Server error' });
  }
}
