
  const STORAGE_KEY = 'paracosm_data';

  const PRESET_COLORS = [
   '#7c6fcd','#e85d75','#e8935d','#e8d45d','#5db85d',
   '#5db8e8','#5d6fe8','#b05de8','#e85db8','#5de8d4',
   '#e07070','#70b0e0','#90c97b','#d4a76a','#c47eb5',
   '#6a8fa8','#a8756a','#7a9e7e','#c9a0dc','#f4a261'
  ];

  const DEFAULT_TERMINOLOGY = {
   alter: 'alter',
   alters: 'alters',
   system: 'system',
   fronting: 'fronting',
   board: 'board',
   boards: 'boards',
   post: 'post',
   posts: 'posts',
   role: 'role',
   pronouns: 'pronouns'
  };

  const FONT_OPTIONS = [
   { id: 'system', label: 'System', stack: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" },
   { id: 'serif', label: 'Serif', stack: "Georgia, 'Times New Roman', serif" },
   { id: 'mono', label: 'Mono', stack: "'Courier New', Courier, monospace" },
   { id: 'rounded', label: 'Rounded', stack: "'Trebuchet MS', 'Gill Sans', sans-serif" },
   { id: 'dyslexia',label: 'Readable', stack: "'Comic Sans MS', 'Comic Sans', 'Chalkboard SE', cursive" }
  ];

  const SIZE_OPTIONS = [
   { id: 'xs', label: 'XS', px: '12px' },
   { id: 'sm', label: 'S', px: '13px' },
   { id: 'md', label: 'M', px: '15px' },
   { id: 'lg', label: 'L', px: '17px' },
   { id: 'xl', label: 'XL', px: '19px' },
   { id: 'xxl', label: 'XXL', px: '22px' }
  ];

  const LINE_HEIGHT_OPTIONS = [
   { id: 'tight', label: 'Tight', val: '1.3' },
   { id: 'normal', label: 'Normal', val: '1.55' },
   { id: 'relaxed', label: 'Relaxed', val: '1.8' },
   { id: 'loose', label: 'Loose', val: '2.1' }
  ];

  const PADDING_OPTIONS = [
   { id: 'none',    label: 'None',    main: '8px',  card: '8px 10px',  post: '8px 10px'  },
   { id: 'compact', label: 'Compact', main: '16px', card: '12px 14px', post: '10px 12px' },
   { id: 'normal',  label: 'Normal',  main: '24px', card: '16px',      post: '14px 16px' },
   { id: 'relaxed', label: 'Relaxed', main: '36px', card: '22px',      post: '20px 22px' },
   { id: 'spacious',label: 'Spacious',main: '48px', card: '28px',      post: '24px 28px' }
  ];
  function getSystemStats() {
   const stats = {};
   const alters = state.alters || [];
   const boards = state.boards || [];
   const posts = state.posts || [];
   const groups = state.groups || [];
   const relationships = state.relationships || [];
   const frontHistory = (state.frontHistory || []).slice();

   stats.totalAlters = alters.length;
   stats.activeAlters = alters.filter(a => !a.archived).length;
   stats.archivedAlters = alters.filter(a => a.archived).length;

   stats.totalBoards = boards.length;
   stats.archivedBoards = boards.filter(b => b.archived).length;
   stats.activeBoards = stats.totalBoards - stats.archivedBoards;

   stats.totalPosts = posts.length;
   stats.totalGroups = groups.length;
   stats.totalRelationships = relationships.length;

   // Posts per alter — posts are keyed by alterId, not authorId.
   const alterCounts = {};
   posts.forEach(post => {
   if (!post.alterId) return;
   alterCounts[post.alterId] = (alterCounts[post.alterId] || 0) + 1;
  });

   const sortedAlterIds = Object.keys(alterCounts).sort((a, b) => alterCounts[b] - alterCounts[a]);
   const topAlterId = sortedAlterIds[0];
   const topAlter = alters.find(a => a.id === topAlterId);
   stats.mostActiveAlter = topAlter ? (topAlter.displayName && topAlter.displayName.trim() ? topAlter.displayName.trim() : topAlter.name) : 'None';
   stats.mostActiveAlterPosts = alterCounts[topAlterId] || 0;

   // How many alters have never posted at all — surfaces at a glance who
   // might be underrepresented in the system's shared spaces.
   stats.altersWithNoPosts = alters.filter(a => !a.archived && !alterCounts[a.id]).length;

   // Posts per board
   const boardCounts = {};
   posts.forEach(post => {
   if (!post.boardId) return;
   boardCounts[post.boardId] = (boardCounts[post.boardId] || 0) + 1;
  });

   const sortedBoardIds = Object.keys(boardCounts).sort((a, b) => boardCounts[b] - boardCounts[a]);
   const topBoardId = sortedBoardIds[0];
   const topBoard = boards.find(b => b.id === topBoardId);
   stats.mostActiveBoard = topBoard ? topBoard.name : 'None';
   stats.mostActiveBoardPosts = boardCounts[topBoardId] || 0;

   stats.avgPostsPerBoard = stats.totalBoards ? (stats.totalPosts / stats.totalBoards).toFixed(1) : '0';
   stats.avgPostsPerAlter = stats.activeAlters ? (stats.totalPosts / stats.activeAlters).toFixed(1) : '0';

   // Largest board — same underlying counts as "most active," kept
   // separate since the two questions read differently to people even
   // though today they resolve to the same board.
   stats.largestBoard = stats.mostActiveBoard;
   stats.largestBoardPosts = stats.mostActiveBoardPosts;

   // Emptiest (non-archived) board, so people can spot boards that never
   // took off.
   const activeBoardsList = boards.filter(b => !b.archived);
   let emptiestBoard = null, emptiestCount = Infinity;
   activeBoardsList.forEach(b => {
   const count = boardCounts[b.id] || 0;
   if (count < emptiestCount) { emptiestCount = count; emptiestBoard = b; }
  });
   stats.emptiestBoard = emptiestBoard ? emptiestBoard.name : 'None';
   stats.emptiestBoardPosts = emptiestBoard ? emptiestCount : 0;

   // Posting activity in the last 7 / 30 days, so the numbers reflect how
   // active the system actually is right now, not just all-time totals.
   const now = Date.now();
   const DAY = 24 * 60 * 60 * 1000;
   stats.postsLast7Days = posts.filter(p => p.timestamp && now - p.timestamp <= 7 * DAY).length;
   stats.postsLast30Days = posts.filter(p => p.timestamp && now - p.timestamp <= 30 * DAY).length;

   // Most recent post, so "how active are we" has a concrete answer even
   // when the counts above are 0.
   const lastPost = posts.slice().sort((a, b) => (b.timestamp||0) - (a.timestamp||0))[0];
   stats.lastPostAt = lastPost ? lastPost.timestamp : null;
   const lastPostAlter = lastPost ? alters.find(a => a.id === lastPost.alterId) : null;
   stats.lastPostAlter = lastPostAlter ? (lastPostAlter.displayName && lastPostAlter.displayName.trim() ? lastPostAlter.displayName.trim() : lastPostAlter.name) : 'Unknown';

   // Fronting stats, pulled from front-history entries rather than posts —
   // total tracked switches, and cumulative time fronting per alter so
   // "most active" can also mean "fronts the most," not just "posts the
   // most."
   stats.totalSwitches = frontHistory.length;

   const frontMsByAlter = {};
   frontHistory.forEach(entry => {
   const start = entry.startTime;
   const end = entry.endTime || now;
   if (!start || end < start) return;
   const duration = end - start;
   (entry.alterIds || []).forEach(id => {
   frontMsByAlter[id] = (frontMsByAlter[id] || 0) + duration;
   });
  });
   const sortedFronterIds = Object.keys(frontMsByAlter).sort((a, b) => frontMsByAlter[b] - frontMsByAlter[a]);
   const topFronterId = sortedFronterIds[0];
   const topFronter = alters.find(a => a.id === topFronterId);
   stats.mostFrontingAlter = topFronter ? (topFronter.displayName && topFronter.displayName.trim() ? topFronter.displayName.trim() : topFronter.name) : 'None';
   stats.mostFrontingAlterDays = topFronterId ? (frontMsByAlter[topFronterId] / DAY).toFixed(1) : '0';

   // Currently fronting, and for how long, using the open-ended entry (no
   // endTime) if one exists.
   const openEntry = frontHistory.find(e => e.endTime == null);
   if (openEntry && openEntry.startTime) {
   const mainId = openEntry.mainId || (openEntry.alterIds || [])[0];
   const mainAlter = alters.find(a => a.id === mainId);
   stats.currentlyFrontingSince = openEntry.startTime;
   stats.currentlyFrontingAlter = mainAlter ? (mainAlter.displayName && mainAlter.displayName.trim() ? mainAlter.displayName.trim() : mainAlter.name) : (openEntry.alterIds && openEntry.alterIds.length ? `${openEntry.alterIds.length} ${t(openEntry.alterIds.length===1?'alter':'alters')}` : 'Unknown');
  } else {
   stats.currentlyFrontingSince = null;
   stats.currentlyFrontingAlter = 'None tracked';
  }

   // Longest single front-history stretch on record.
   let longestStretchMs = 0, longestStretchAlter = 'None';
   frontHistory.forEach(entry => {
   const start = entry.startTime;
   const end = entry.endTime || now;
   if (!start || end < start) return;
   const duration = end - start;
   if (duration > longestStretchMs) {
   longestStretchMs = duration;
   const mainId = entry.mainId || (entry.alterIds || [])[0];
   const mainAlter = alters.find(a => a.id === mainId);
   longestStretchAlter = mainAlter ? (mainAlter.displayName && mainAlter.displayName.trim() ? mainAlter.displayName.trim() : mainAlter.name) : 'Unknown';
   }
  });
   stats.longestFrontStretchDays = (longestStretchMs / DAY).toFixed(1);
   stats.longestFrontStretchAlter = longestStretchAlter;

   // Groups: which one has the most members currently.
   let topGroup = null, topGroupCount = 0;
   groups.forEach(g => {
   const count = alters.filter(a => (a.groupIds || []).includes(g.id)).length;
   if (count > topGroupCount) { topGroupCount = count; topGroup = g; }
  });
   stats.largestGroup = topGroup ? topGroup.name : 'None';
   stats.largestGroupCount = topGroupCount;
   stats.altersInNoGroup = alters.filter(a => !a.archived && !(a.groupIds || []).length).length;

   // Creation date / system age, unchanged in spirit but always backed by
   // a real timestamp.
   if (!state.createdAt) state.createdAt = Date.now();
   stats.systemCreatedAt = state.createdAt;
   stats.systemAgeDays = Math.max(0, Math.floor((now - state.createdAt) / DAY));

   return stats;
  }
 /* ============================================================
   STATE
  ============================================================ */

  let state = {
   systemName: 'My System',
   systemDescription: '',
   systemTag: '',
   terminology: { ...DEFAULT_TERMINOLOGY },
   settings: {
   darkMode: false,
   font: 'system',
   fontSize: 'md',
   lineHeight: 'normal',
   reducedMotion: false,
   highContrast: false,
   showPronouns: true,
   showRole: true,
   compactPosts: false,
   mainChangeSplitsHistory: false,
   contentPadding: 'normal',
   sidebarCollapsed: false,
   simpleAlterCards: false,
   hideGroupedAlters: false,
   mobileDashboardColumns: 2,
   defaultPage: 'alters',
   showProxyTagsOnCards: true
   },
   alters: [],
   groups: [],
   boards: [],
   posts: [],
   frontHistory: [],
   activeFronterId: null,
   activeFronterIds: [],
   currentBoardId: null,
   systemFields: [],
   lastBackupAt: null,
   backupReminderSnoozedUntil: null,
   alterDensity: 'comfy',
   alterSort: 'manual',
   showArchivedAlters: false,
   unlockedBoards: [],
   lastSeenChangelogVersion: null,
   pluralkit: {
   token: '',
   systemId: null,
   systemName: null,
   lastPushedAt: null,
   lastPulledAt: null
   },
   dashboard: null,
   onboardingComplete: false,

  };
 state.categories = [{ id: 'cat-general', name: 'General', order: 0, collapsed: false }];


  let currentView = 'alters'; // 'alters' | 'board' | 'settings'
  let currentSettingsTab = 'general'; // persists across re-renders so changing a setting doesn't bounce you back to General
  let relationshipViewMode = 'list'; // 'list' | 'graph'
  let relationshipGraphFocus = ''; // '' = show everyone with a relationship

  /* ============================================================
   PERSISTENCE
  ============================================================ */

  function saveState() {
   try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch(e) {}
  }

  function loadState() {
   try {
   const raw = localStorage.getItem(STORAGE_KEY);
   if (raw) {
   const loaded = JSON.parse(raw);
   state = {
   ...state,
   ...loaded,
   terminology: { ...DEFAULT_TERMINOLOGY, ...(loaded.terminology || {}) },
   settings: { ...state.settings, ...(loaded.settings || {}) }
   };
   }
  state.posts.forEach(post => {
   if (!post.reactions)
   post.reactions = {};
   if (!Array.isArray(post.images))
   post.images = [];
  });
  if (!Array.isArray(state.frontHistory)) state.frontHistory = [];
  state.frontHistory.forEach(entry => {
   if (!Array.isArray(entry.alterIds)) entry.alterIds = entry.alterId ? [entry.alterId] : [];
   if (typeof entry.notes !== 'string') entry.notes = '';
   if (entry.endTime === undefined) entry.endTime = null;
   if (!entry.mainId || !entry.alterIds.includes(entry.mainId)) entry.mainId = entry.alterIds[0] || null;
  });
  // Old saves only ever tracked a single fronter (activeFronterId). Derive
  // the new multi-fronter set from it the first time we see such a save.
  if (!Array.isArray(state.activeFronterIds)) {
   state.activeFronterIds = state.activeFronterId ? [state.activeFronterId] : [];
  }
  if (state.settings.mainChangeSplitsHistory === undefined) state.settings.mainChangeSplitsHistory = false;
  if (!Array.isArray(state.systemFields)) state.systemFields = [];
  state.systemFields.forEach(f => {
   if (!f.type) f.type = 'text';
   if (!Array.isArray(f.options)) f.options = [];
   delete f.value;
  });
  (state.alters || []).forEach(a => {
   if (!a.fieldValues || typeof a.fieldValues !== 'object') a.fieldValues = {};
   if (typeof a.displayName !== 'string') a.displayName = '';
   if (typeof a.avatarUrl !== 'string') a.avatarUrl = '';
   if (typeof a.banner !== 'string') a.banner = '';
   if (typeof a.birthday !== 'string') a.birthday = '';
   if (!Array.isArray(a.proxyTags)) a.proxyTags = [];
   a.proxyTags.forEach(tg => { if (typeof tg.prefix !== 'string') tg.prefix = ''; if (typeof tg.suffix !== 'string') tg.suffix = ''; });
   if (typeof a.keepProxy !== 'boolean') a.keepProxy = false;
   if (!Array.isArray(a.groupIds)) a.groupIds = [];
  });
  if (!Array.isArray(state.groups)) state.groups = [];
  state.groups.forEach(g => {
   if (typeof g.name !== 'string') g.name = '';
   if (typeof g.color !== 'string' || !g.color) g.color = '#7c6fcd';
   if (typeof g.description !== 'string') g.description = '';
   if (typeof g.createdAt !== 'number') g.createdAt = Date.now();
   if (g.type !== 'subsystem') g.type = 'group';
   if (typeof g.hasOwnFront !== 'boolean') g.hasOwnFront = false;
  });
  if (!Array.isArray(state.relationships)) state.relationships = [];
  state.relationships.forEach(r => {
   if (typeof r.label !== 'string') r.label = '';
   if (typeof r.notes !== 'string') r.notes = '';
   if (typeof r.mutual !== 'boolean') r.mutual = false;
   if (typeof r.createdAt !== 'number') r.createdAt = Date.now();
  });
  if (state.lastBackupAt === undefined) state.lastBackupAt = null;
  if (state.backupReminderSnoozedUntil === undefined) state.backupReminderSnoozedUntil = null;
  if (!state.pluralkit || typeof state.pluralkit !== 'object') {
   state.pluralkit = { token:'', systemId:null, systemName:null, lastPushedAt:null, lastPulledAt:null };
  }
  if (state.pluralkit.appendPronounsToDisplayName === undefined) state.pluralkit.appendPronounsToDisplayName = false;
  (state.alters || []).forEach(a => { if (a.pkId === undefined) a.pkId = null; });
  (state.frontHistory || []).forEach(e => { if (e.pkSwitchId === undefined) e.pkSwitchId = null; });
  // --- new feature migrations ---
  if (typeof state.alterCardSize === 'number' && !state.alterDensity) {
   // Migrate the old free-form px slider to the nearest density bucket.
   const px = state.alterCardSize;
   state.alterDensity = px <= 130 ? 'tiny' : px <= 180 ? 'mini' : px <= 240 ? 'compact' : 'comfy';
  }
  if (typeof state.alterDensity !== 'string') state.alterDensity = 'comfy';
  if (!ALTER_DENSITY[state.alterDensity]) state.alterDensity = 'comfy';
  if (typeof state.systemDescription !== 'string') state.systemDescription = '';
  if (typeof state.systemTag !== 'string') state.systemTag = '';
  if (typeof state.alterSort !== 'string') state.alterSort = 'manual';
  if (typeof state.showArchivedAlters !== 'boolean') state.showArchivedAlters = false;
  if (!Array.isArray(state.unlockedBoards)) state.unlockedBoards = [];
  if (state.settings.simpleAlterCards === undefined) state.settings.simpleAlterCards = false;
  if (state.settings.hideGroupedAlters === undefined) state.settings.hideGroupedAlters = false;
  if (state.onboardingComplete === undefined) state.onboardingComplete = false;
  (state.alters || []).forEach((a, i) => {
   if (typeof a.archived !== 'boolean') a.archived = false;
   if (typeof a.order !== 'number') a.order = i;
   if (!Array.isArray(a.unreadBoardIds)) a.unreadBoardIds = [];
   if (!Array.isArray(a.lastSeenBoardTimes)) a.lastSeenBoardTimes = [];
  });
  (state.boards || []).forEach(b => {
   if (typeof b.password !== 'string') b.password = '';
   if (!Array.isArray(b.allowedAlterIds)) b.allowedAlterIds = [];
  });
  if (!state.createdAt) { state.createdAt = Date.now(); saveState(); }
  } catch(e) {}
  }

  /* ============================================================
   UUID & HELPERS
  ============================================================ */
  function uid() {
   return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }

  /* ============================================================
   ANALYTICS
   Thin wrapper around gtag so every call site stays one line and
   we never accidentally send free-text (names, notes, pronouns,
   post content, etc) as an event param — only counts/booleans/ids.
  ============================================================ */
  function trackEvent(name, params) {
   if (typeof gtag !== 'function') return;
   try { gtag('event', name, params || {}); } catch (err) { /* analytics should never break the app */ }
  }

  function fmt(ts) {
   const d = new Date(ts);
   const now = new Date();
   const diff = now - d;
   if (diff < 60000) return 'just now';
   if (diff < 3600000) return Math.floor(diff/60000) + 'm ago';
   if (diff < 86400000) return Math.floor(diff/3600000) + 'h ago';
   if (diff < 604800000) return Math.floor(diff/86400000) + 'd ago';
   return d.toLocaleDateString();
  }

  function esc(str) {
   return String(str||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  }

  /* ============================================================
   IMAGE UPLOAD HELPERS
   Reads a File (from the photo library / file picker), downsizes it
   on a canvas so it doesn't blow out localStorage, and resolves to a
   compressed base64 data URL we can store directly on alters/posts.
  ============================================================ */
  function readImageFileAsDataURL(file, maxDim) {
   maxDim = maxDim || 1280;
   return new Promise((resolve, reject) => {
   if (!file || !file.type || !file.type.startsWith('image/')) {
    reject(new Error('Not an image file'));
    return;
   }
   const reader = new FileReader();
   reader.onerror = () => reject(new Error('Could not read file'));
   reader.onload = (e) => {
    const img = new Image();
    img.onerror = () => reject(new Error('Could not decode image'));
    img.onload = () => {
    try {
     let { width, height } = img;
     if (width > maxDim || height > maxDim) {
      if (width >= height) { height = Math.round(height * (maxDim / width)); width = maxDim; }
      else { width = Math.round(width * (maxDim / height)); height = maxDim; }
     }
     const canvas = document.createElement('canvas');
     canvas.width = width; canvas.height = height;
     const ctx = canvas.getContext('2d');
     ctx.drawImage(img, 0, 0, width, height);
     // PNG-with-transparency stays PNG; everything else compresses as JPEG.
     const isPng = file.type === 'image/png';
     const dataUrl = isPng ? canvas.toDataURL('image/png') : canvas.toDataURL('image/jpeg', 0.82);
     resolve(dataUrl);
    } catch (err) { reject(err); }
    };
    img.src = e.target.result;
   };
   reader.readAsDataURL(file);
   });
  }

  // Wires a hidden <input type="file"> (by id) so that picking a file/photo
  // runs it through readImageFileAsDataURL and hands the resulting data URL
  // to onResult(dataUrl). Shows a toast on failure. Used by both the
  // alter avatar/banner pickers and the post composer's image picker.
  function handleImageInputChange(inputEl, onResult) {
   const file = inputEl.files && inputEl.files[0];
   if (!file) return;
   readImageFileAsDataURL(file).then(onResult).catch(() => {
   showToast("Couldn't load that image — try a different file.", 4000);
   }).finally(() => { inputEl.value = ''; });
  }

  function openImageLightbox(src) {
   const existing = document.getElementById('img-lightbox');
   if (existing) existing.remove();
   const wrap = document.createElement('div');
   wrap.id = 'img-lightbox';
   wrap.className = 'img-lightbox-backdrop';
   wrap.onclick = () => wrap.remove();
   const closeBtn = document.createElement('button');
   closeBtn.className = 'img-lightbox-close';
   closeBtn.innerHTML = '✕';
   closeBtn.onclick = (e) => { e.stopPropagation(); wrap.remove(); };
   const img = document.createElement('img');
   img.src = src;
   img.onclick = (e) => e.stopPropagation();
   wrap.appendChild(img);
   wrap.appendChild(closeBtn);
   document.body.appendChild(wrap);
  }

  function t(key) { return state.terminology[key] || DEFAULT_TERMINOLOGY[key] || key; }

  function cap(str) { return str ? str[0].toUpperCase() + str.slice(1) : ''; }

  function showToast(message, duration) {
   const container = document.getElementById('toast-container');
   if (!container) return;
   const el = document.createElement('div');
   el.className = 'toast';
   el.textContent = message;
   container.appendChild(el);
   setTimeout(() => {
   el.style.transition = 'opacity 0.2s ease';
   el.style.opacity = '0';
   setTimeout(() => el.remove(), 200);
   }, duration || 2600);
  }

  function hexToRgb(hex) {
   const r = parseInt(hex.slice(1,3),16), g = parseInt(hex.slice(3,5),16), b = parseInt(hex.slice(5,7),16);
   return `${r},${g},${b}`;
  }

  function luminance(hex) {
   const r = parseInt(hex.slice(1,3),16)/255,
   g = parseInt(hex.slice(3,5),16)/255,
   b = parseInt(hex.slice(5,7),16)/255;
   return 0.2126*r + 0.7152*g + 0.0722*b;
  }

  function accentText(hex) { return luminance(hex) > 0.45 ? '#111118' : '#ffffff'; }

  function getAlter(id) { return state.alters.find(a => a.id === id); }
  function getGroup(id) { return (state.groups || []).find(g => g.id === id); }
  function alterGroups(a) { return ((a && a.groupIds) || []).map(getGroup).filter(Boolean); }
  function alterSubsystems(a) { return alterGroups(a).filter(g => g.type === 'subsystem'); }
  function alterPlainGroups(a) { return alterGroups(a).filter(g => g.type !== 'subsystem'); }

  const RELATIONSHIP_LABEL_PRESETS = [
   'Host','Protector','Caretaker','Persecutor','Little','Age Regressor','Gatekeeper',
   'Introject','Friend','Sibling-like','Parent-like','Romantic','Trauma Holder','Memory Holder','Co-front partner'
  ];

  function getRelationship(id) { return (state.relationships || []).find(r => r.id === id); }
  function relationshipsForAlter(alterId) {
   return (state.relationships || []).filter(r => r.fromAlterId === alterId || r.toAlterId === alterId);
  }
  // Returns a display-ready list from the POV of `alterId`: { rel, otherId, direction, label }
  function relationshipRowsForAlter(alterId) {
   return relationshipsForAlter(alterId).map(r => {
    const outgoing = r.fromAlterId === alterId;
    const otherId = outgoing ? r.toAlterId : r.fromAlterId;
    let direction = 'mutual';
    if (!r.mutual) direction = outgoing ? 'out' : 'in';
    return { rel: r, otherId, direction, label: r.label || 'Connected' };
   }).filter(row => !!getAlter(row.otherId));
  }
  function deleteRelationshipsForAlter(alterId) {
   state.relationships = (state.relationships || []).filter(r => r.fromAlterId !== alterId && r.toAlterId !== alterId);
  }
  function getBoard(id) { return state.boards.find(b => b.id === id); }

  /* ============================================================
   ALTER DISPLAY HELPERS (avatar, proxy tags, birthday)
  ============================================================ */
  function alterAvatarHTML(a, sizePx, extraClass) {
   sizePx = sizePx || 48;
   const initial = esc((a.emoji || (a.name||'?')[0] || '?'));
   const hasUrl = a.avatarUrl && a.avatarUrl.trim();
   return `
   <div class="alter-avatar-wrap ${extraClass||''}" style="width:${sizePx}px;height:${sizePx}px;flex-shrink:0;">
   ${hasUrl ? `<img class="alter-avatar-img" src="${esc(a.avatarUrl)}" alt="" onerror="this.style.display='none';this.nextElementSibling.style.display='flex';">` : ''}
   <div class="alter-avatar-fallback" style="background:${esc(a.color||'#7c6fcd')};font-size:${Math.round(sizePx*0.45)}px;display:${hasUrl ? 'none' : 'flex'};">${initial}</div>
   </div>`;
  }

  // Builds the CSS background for the alter detail modal's banner. If the
  // alter has a banner image set, it's layered on top; either way a soft
  // gradient in the alter's own colour sits underneath, so the banner area
  // always shows *something* even when no banner image has been set or the
  // image fails to load.
  function alterBannerStyle(a) {
   const c = (a && a.color) || '#7c6fcd';
   let rgb = '124,111,205';
   try { rgb = hexToRgb(c); } catch(e) {}
   const grad = `linear-gradient(135deg, ${c} 0%, rgba(${rgb},0.45) 100%)`;
   if (a && a.banner && a.banner.trim()) {
   const safeUrl = esc(a.banner).replace(/'/g, '%27');
   return `background-image:url('${safeUrl}'), ${grad};`;
   }
   return `background-image:${grad};`;
  }

  function proxyTagExample(tag) {
   return `${esc(tag.prefix||'')}<em>text</em>${esc(tag.suffix||'')}`;
  }

  function renderProxyTagChips(tags) {
   return (tags||[]).map(tg => `<span class="proxy-tag-chip">${proxyTagExample(tg)}</span>`).join('');
  }

  const BIRTHDAY_MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];

  function normalizeBirthdayInput(str) {
   str = (str||'').trim();
   if (!str) return '';
   if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return str;
   if (/^\d{2}-\d{2}$/.test(str)) return '0001-' + str;
   return str;
  }

  function birthdayToInputValue(b) {
   if (!b) return '';
   const m = String(b).match(/^0001-(\d{2}-\d{2})$/);
   return m ? m[1] : b;
  }

  function formatBirthday(b) {
   if (!b) return '';
   const m = String(b).match(/^(\d{4})-(\d{2})-(\d{2})$/);
   if (!m) return b;
   const [, y, mo, d] = m;
   const monthName = BIRTHDAY_MONTHS[parseInt(mo,10)-1] || mo;
   if (y === '0001') return `${monthName} ${parseInt(d,10)}`;
   return `${monthName} ${parseInt(d,10)}, ${y}`;
  }

  /* ============================================================
   THEME
  ============================================================ */
  /* ============================================================
   CATEGORY HELPERS
  ============================================================ */
  function getCategory(id) { return state.categories.find(c => c.id === id); }

  function sortedCategories() {
   return [...state.categories].sort((a, b) => (a.order || 0) - (b.order || 0));
  }

  // categoryId === null means "no category" (top-level boards)
  function boardsForCategory(categoryId) {
   return state.boards
    .filter(b => !b.archived && (b.categoryId || null) === (categoryId || null))
    .sort((a, b) => (a.order || 0) - (b.order || 0));
  }

  function reindexCategories() {
   sortedCategories().forEach((c, i) => { c.order = i; });
  }

  function reindexBoardList(list) {
   list.forEach((b, i) => { b.order = i; });
  }

  function moveCategoryUp(categoryId) {
   const cats = sortedCategories();
   const idx = cats.findIndex(c => c.id === categoryId);
   if (idx <= 0) return;
   [cats[idx - 1], cats[idx]] = [cats[idx], cats[idx - 1]];
   cats.forEach((c, i) => { c.order = i; });
   saveState();
   renderSidebar();
  }

  function moveCategoryDown(categoryId) {
   const cats = sortedCategories();
   const idx = cats.findIndex(c => c.id === categoryId);
   if (idx === -1 || idx >= cats.length - 1) return;
   [cats[idx], cats[idx + 1]] = [cats[idx + 1], cats[idx]];
   cats.forEach((c, i) => { c.order = i; });
   saveState();
   renderSidebar();
  }

  function toggleCategoryCollapse(categoryId) {
   const cat = getCategory(categoryId);
   if (!cat) return;
   cat.collapsed = !cat.collapsed;
   saveState();
   renderSidebar();
  }
 function applyTheme() {
   const root = document.documentElement;
   const s = state.settings;

   // Dark mode
   root.dataset.dark = s.darkMode ? 'true' : 'false';
   root.dataset.reduceMotion = s.reducedMotion ? 'true' : 'false';
   root.dataset.highContrast = s.highContrast ? 'true' : 'false';

   // Font
   const font = FONT_OPTIONS.find(f => f.id === s.font) || FONT_OPTIONS[0];
   root.style.setProperty('--font', font.stack);

   // Size
   const size = SIZE_OPTIONS.find(f => f.id === s.fontSize) || SIZE_OPTIONS[2];
   root.style.setProperty('--font-size', size.px);

   // Line height
   const lh = LINE_HEIGHT_OPTIONS.find(f => f.id === s.lineHeight) || LINE_HEIGHT_OPTIONS[1];
   root.style.setProperty('--line-height', lh.val);

   // Accent — fronter color OR board color OR default
   let accent = '#7c6fcd';
   const fronter = getAlter(state.activeFronterId);
   if (fronter) accent = fronter.color || accent;

   root.style.setProperty('--accent', accent);
   root.style.setProperty('--accent-text', accentText(accent));
   root.style.setProperty('--accent-dim', accent + '28');

   // Logo dot
   const dot = document.getElementById('logo-dot');
   if (dot) dot.style.background = accent;

   // Padding
   const pad = PADDING_OPTIONS.find(p => p.id === (s.contentPadding || 'normal')) || PADDING_OPTIONS[2];
   root.style.setProperty('--main-padding', pad.main);
   root.style.setProperty('--card-padding', pad.card);
   root.style.setProperty('--post-padding', pad.post);

   // Fronter select color
   const fsel = document.getElementById('fronter-select');
   if (fsel) {
   fsel.style.borderColor = accent;
   fsel.style.color = accent;
   fsel.style.backgroundColor = accent + '20';
   }
  }

  /* ============================================================
   NAVIGATION
  ============================================================ */
  function navigate(view, boardId) {

   if (view === 'board' && !canAccessBoard(boardId || state.currentBoardId)) {
   promptBoardUnlock(boardId || state.currentBoardId);
   closeSidebar();
   return;
   }

   currentView = view;
   if (boardId) state.currentBoardId = boardId;

   // Hide all
   document.getElementById('view-dashboard').classList.add('hidden');
   document.getElementById('view-alters').classList.add('hidden');
   document.getElementById('view-board').classList.add('hidden');
   document.getElementById('view-settings').classList.add('hidden');
   document.getElementById('view-system').classList.add('hidden');
   document.getElementById('view-archive').classList.add('hidden');
    document.getElementById('view-front').classList.add('hidden');
   document.getElementById('view-shared').classList.add('hidden');

   // Clear nav active states
   document.querySelectorAll('.nav-item, .sidebar-item').forEach(el => el.classList.remove('active'));

   if (view === 'dashboard') {
   document.getElementById('view-dashboard').classList.remove('hidden');
   document.getElementById('nav-dashboard').classList.add('active');
   renderDashboard();
   } else if (view === 'alters') {
   document.getElementById('view-alters').classList.remove('hidden');
   document.getElementById('nav-alters').classList.add('active');
   renderAlters();
   } else if (view === 'board') {

   document.getElementById('view-board').classList.remove('hidden');

   const el = document.getElementById('board-btn-' + boardId);
   if (el) el.classList.add('active');



   renderBoard();
   markBoardSeen(boardId || state.currentBoardId);

  } else if (view === 'settings') {
   document.getElementById('view-settings').classList.remove('hidden');
   document.getElementById('nav-settings').classList.add('active');
   renderSettings();

  } else if (view === 'system') {
   document.getElementById('view-system').classList.remove('hidden');
   document.getElementById('nav-system').classList.add('active');
   renderSystem();
  }
  else if (view === 'archive') {
   document.getElementById('view-archive').classList.remove('hidden');
   document.getElementById('nav-archive').classList.add('active');
   renderArchive();
  }
     else if (view === 'front') {
   document.getElementById('view-front').classList.remove('hidden');
   document.getElementById('nav-front').classList.add('active');
   renderFront();
  }
  else if (view === 'shared') {
   document.getElementById('view-shared').classList.remove('hidden');
   renderSharedView();
  }
   closeSidebar();
  }

  function toggleSidebar() {
   document.getElementById('sidebar').classList.toggle('open');
   document.getElementById('sidebar-overlay').classList.toggle('visible');
  }
  function closeSidebar() {
   document.getElementById('sidebar').classList.remove('open');
   document.getElementById('sidebar-overlay').classList.remove('visible');
  }

  function toggleSidebarRail(force) {
   const collapsed = typeof force === 'boolean' ? force : !document.body.classList.contains('sidebar-rail');
   document.body.classList.toggle('sidebar-rail', collapsed);
   state.settings.sidebarCollapsed = collapsed;
   const btn = document.getElementById('sidebar-rail-toggle');
   if (btn) btn.title = collapsed ? 'Expand sidebar' : 'Collapse sidebar';
   const label = document.getElementById('sidebar-rail-toggle-label');
   if (label) label.textContent = collapsed ? 'Open sidebar' : 'Close sidebar';
   saveState();
  }

  /* ============================================================
   FRONTER
   Any number of alters can be fronting at once (state.activeFronterIds).
   One of them is the "main" fronter (state.activeFronterId) — that's
   who new posts are signed with and whose colour drives the theme.
   Whether changing the main (without changing the fronting set) starts
   a new front-history entry is controlled by
   settings.mainChangeSplitsHistory.
  ============================================================ */
  function getFrontingIds() {
   return Array.isArray(state.activeFronterIds) ? state.activeFronterIds : (state.activeFronterId ? [state.activeFronterId] : []);
  }

  function setsEqual(a, b) {
   if (a.length !== b.length) return false;
   const sa = [...a].sort(), sb = [...b].sort();
   return sa.every((v, i) => v === sb[i]);
  }

  // Central place that changes who's fronting + who's main. Decides
  // whether to close the open front-history entry and start a new one,
  // or just relabel the current one, based on what actually changed.
  function updateFronting(newIds, newMainId) {
   newIds = [...new Set(newIds.filter(Boolean))];
   if (!newIds.length) {
   newMainId = null;
   } else if (!newMainId || !newIds.includes(newMainId)) {
   newMainId = newIds.includes(state.activeFronterId) ? state.activeFronterId : newIds[0];
   }

   const oldIds = getFrontingIds();
   const oldMainId = state.activeFronterId || null;
   const sameSet = setsEqual(oldIds, newIds);
   const sameMain = oldMainId === newMainId;

   if (sameSet && sameMain) return;

   if (!Array.isArray(state.frontHistory)) state.frontHistory = [];
   const now = Date.now();
   const open = state.frontHistory.find(e => e.endTime == null);

   if (sameSet && !sameMain && !state.settings.mainChangeSplitsHistory) {
   // Same group fronting, just relabel who notes post under — keep the
   // ongoing entry instead of splitting it.
   if (open) open.mainId = newMainId;
   } else {
   if (open) open.endTime = now;
   if (newIds.length) {
    state.frontHistory.push({
    id: uid(),
    alterIds: newIds,
    mainId: newMainId,
    startTime: now,
    endTime: null,
    notes: '',
    createdAt: now
    });
   }
   }

   state.activeFronterIds = newIds;
   state.activeFronterId = newMainId;

   saveState();
   applyTheme();
   renderAll();
   checkUnreadToastsForFronting(newIds, oldIds);
  }

  // Add/remove a single alter from the fronting set, keeping main sane.
  function toggleFrontMember(id) {
   const ids = getFrontingIds();
   let newMainId = state.activeFronterId;
   let newIds;
   if (ids.includes(id)) {
   newIds = ids.filter(x => x !== id);
   if (newMainId === id) newMainId = newIds[0] || null;
   } else {
   newIds = [...ids, id];
   if (!newMainId) newMainId = id;
   }
   updateFronting(newIds, newMainId);
  }

  // Make an already-fronting (or newly-added) alter the main fronter.
  function setMainFronter(id) {
   const ids = getFrontingIds();
   const newIds = ids.includes(id) ? ids : [...ids, id];
   updateFronting(newIds, id);
  }

  function stepDownAll() {
   updateFronting([], null);
  }

  function renderFronterSelect() {
   const wrap = document.getElementById('fronter-wrap');
   if (!wrap) return;
   const ids = getFrontingIds();
   const mainAlter = getAlter(state.activeFronterId);
   const others = Math.max(0, ids.length - (mainAlter ? 1 : 0));
   const label = !ids.length
   ? `<span class="text-muted">— no one —</span>`
   : `${esc(mainAlter ? mainAlter.name : '?')}` + (others > 0 ? ` <span class="fronter-extra">+${others}</span>` : '');

   wrap.innerHTML = `
   <span class="fronter-label" id="fronting-label">${cap(t('fronting'))} as</span>
   <button id="fronter-select" type="button" onclick="openFrontManageModal()">${label}</button>
   `;
  }

  /* ---- modal: choose who's fronting + who's main ---- */
  function openFrontManageModal() {
   const ids = getFrontingIds();
   const mainId = state.activeFronterId;

   showModal(`
   <div class="modal-header">
   <h2>Who's ${t('fronting')}?</h2>
   <button class="btn btn-ghost btn-icon" onclick="closeModal()">✕</button>
   </div>
   <div class="modal-body">
   <div class="form-hint mb-2">Check everyone currently ${t('fronting')}. Pick one as <strong>Main</strong> — that's who new ${t('posts')} are signed with.</div>
   ${state.alters.length ? `
   <div class="fm-search-wrap">
   <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
   <input class="form-input" id="fm-search-input" type="text" placeholder="Search ${t('alters')} by name…" oninput="filterFrontManageList(this.value)" />
   </div>
   ` : ''}
   <div class="alter-check-list" id="fm-alter-list">
   ${state.alters.length ? state.alters.map(a => `
    <div class="alter-check-item front-manage-row" data-fm-name="${esc(((a.name||'') + ' ' + (a.displayName||'')).toLowerCase())}">
    <label>
     <input type="checkbox" class="fm-front-cb" value="${esc(a.id)}" ${ids.includes(a.id) ? 'checked' : ''} onchange="onFrontManageCheckChange()" />
     <span class="alter-check-dot" style="background:${esc(a.color)}"></span>
     ${esc(a.name)}
    </label>
    <label class="fm-main-label text-sm text-muted">
     <input type="radio" name="fm-main" class="fm-main-radio" value="${esc(a.id)}" ${a.id===mainId ? 'checked':''} ${ids.includes(a.id) ? '' : 'disabled'} />
     Main
    </label>
    </div>
   `).join('') : `<div class="text-sm text-muted" style="padding:6px;">No ${t('alters')} yet — add one first.</div>`}
   </div>
   <div class="text-sm text-muted" id="fm-no-results" style="display:none;padding:6px;">No matches.</div>
   </div>
   <div class="modal-footer">
   <button class="btn btn-secondary" onclick="closeModal()">Cancel</button>
   <button class="btn btn-primary" onclick="applyFrontManage()">Save</button>
   </div>
   `);

   setTimeout(() => { const el = document.getElementById('fm-search-input'); if (el) el.focus(); }, 50);
  }

  // Filters the fronting checklist by name/display name as the person types —
  // mainly useful for larger systems where scrolling to find someone is slow.
  function filterFrontManageList(query) {
   const q = (query || '').toLowerCase().trim();
   const rows = document.querySelectorAll('#fm-alter-list .front-manage-row');
   let anyVisible = false;
   rows.forEach(row => {
   const name = row.getAttribute('data-fm-name') || '';
   const match = !q || name.includes(q);
   row.style.display = match ? '' : 'none';
   if (match) anyVisible = true;
   });
   const emptyMsg = document.getElementById('fm-no-results');
   if (emptyMsg) emptyMsg.style.display = (anyVisible || !rows.length) ? 'none' : '';
  }

  function onFrontManageCheckChange() {
   document.querySelectorAll('.fm-main-radio').forEach(r => {
   const cb = document.querySelector(`.fm-front-cb[value="${CSS.escape(r.value)}"]`);
   const stillIn = !!(cb && cb.checked);
   r.disabled = !stillIn;
   if (!stillIn && r.checked) r.checked = false;
   });
   const anyMain = Array.from(document.querySelectorAll('.fm-main-radio')).some(r => r.checked);
   if (!anyMain) {
   const firstChecked = document.querySelector('.fm-front-cb:checked');
   if (firstChecked) {
    const r = document.querySelector(`.fm-main-radio[value="${CSS.escape(firstChecked.value)}"]`);
    if (r) r.checked = true;
   }
   }
  }

  function applyFrontManage() {
   const newIds = Array.from(document.querySelectorAll('.fm-front-cb:checked')).map(cb => cb.value);
   const mainRadio = document.querySelector('.fm-main-radio:checked');
   const newMainId = mainRadio ? mainRadio.value : (newIds[0] || null);
   closeModal();
   updateFronting(newIds, newMainId);
  }

  /* ============================================================
   SIDEBAR BOARDS
  ============================================================ */
  function moveBoardUp(boardId) {
   const board = getBoard(boardId);
   if (!board) return;
   const list = boardsForCategory(board.categoryId);
   const idx = list.findIndex(b => b.id === boardId);
   if (idx <= 0) return;
   [list[idx - 1], list[idx]] = [list[idx], list[idx - 1]];
   reindexBoardList(list);
   saveState();
   renderSidebar();
  }
  function moveBoardDown(boardId) {
   const board = getBoard(boardId);
   if (!board) return;
   const list = boardsForCategory(board.categoryId);
   const idx = list.findIndex(b => b.id === boardId);
   if (idx === -1 || idx >= list.length - 1) return;
   [list[idx], list[idx + 1]] = [list[idx + 1], list[idx]];
   reindexBoardList(list);
   saveState();
   renderSidebar();
  }

  /* ============================================================
   DRAG & DROP — boards + categories
  ============================================================ */
  let draggedBoardId = null;
  let draggedCategoryId = null;

  function onBoardDragStart(e, boardId) {
   draggedBoardId = boardId;
   draggedCategoryId = null;
   e.dataTransfer.effectAllowed = 'move';
   e.dataTransfer.setData('text/plain', boardId); // Firefox needs data set to allow drag
   e.currentTarget.classList.add('dragging');
  }

  function onBoardDragOver(e) {
   if (!draggedBoardId) return;
   e.preventDefault();
   e.dataTransfer.dropEffect = 'move';
   const rect = e.currentTarget.getBoundingClientRect();
   const after = (e.clientY - rect.top) > rect.height / 2;
   e.currentTarget.classList.remove('drag-over-top', 'drag-over-bottom');
   e.currentTarget.classList.add(after ? 'drag-over-bottom' : 'drag-over-top');
  }

  function onBoardDragLeave(e) {
   e.currentTarget.classList.remove('drag-over-top', 'drag-over-bottom');
  }

  // Dropped onto a specific board row — insert before/after it depending on which
  // half of the row the cursor is over, within the target's category.
  function onBoardDrop(e, targetCategoryId, targetBoardId) {
   e.preventDefault();
   e.stopPropagation();
   const dropEl = e.currentTarget;
   const insertAfter = dropEl.classList.contains('drag-over-bottom');
   dropEl.classList.remove('drag-over-top', 'drag-over-bottom');
   if (!draggedBoardId || draggedBoardId === targetBoardId) return;

   const dragged = getBoard(draggedBoardId);
   if (!dragged) return;

   dragged.categoryId = targetCategoryId || null;

   const list = boardsForCategory(targetCategoryId).filter(b => b.id !== draggedBoardId);
   let targetIdx = list.findIndex(b => b.id === targetBoardId);
   if (targetIdx === -1) targetIdx = list.length;
   else if (insertAfter) targetIdx += 1;
   list.splice(targetIdx, 0, dragged);
   reindexBoardList(list);

   saveState();
   renderSidebar();
  }

  // Dropped onto empty space within a category's board list (not on a specific board) — append to end
  function onCategoryDropZone(e, categoryId) {
   e.preventDefault();
   e.currentTarget.classList.remove('drag-over');
   if (!draggedBoardId) return;

   const dragged = getBoard(draggedBoardId);
   if (!dragged) return;

   dragged.categoryId = categoryId || null;
   const list = boardsForCategory(categoryId).filter(b => b.id !== draggedBoardId);
   list.push(dragged);
   reindexBoardList(list);

   saveState();
   renderSidebar();
  }

  function onCategoryDragStart(e, categoryId) {
   draggedCategoryId = categoryId;
   draggedBoardId = null;
   e.dataTransfer.effectAllowed = 'move';
   e.dataTransfer.setData('text/plain', categoryId);
   e.currentTarget.classList.add('dragging');
  }

  function onCategoryDragOver(e) {
   if (!draggedCategoryId) return;
   e.preventDefault();
   e.dataTransfer.dropEffect = 'move';
   e.currentTarget.classList.add('drag-over');
  }

  function onCategoryDragLeave(e) {
   e.currentTarget.classList.remove('drag-over');
  }

  function onCategoryDrop(e, targetCategoryId) {
   e.preventDefault();
   e.stopPropagation();
   e.currentTarget.classList.remove('drag-over');
   if (!draggedCategoryId || draggedCategoryId === targetCategoryId) return;

   const cats = sortedCategories();
   const fromIdx = cats.findIndex(c => c.id === draggedCategoryId);
   const toIdx = cats.findIndex(c => c.id === targetCategoryId);
   if (fromIdx === -1 || toIdx === -1) return;

   const [moved] = cats.splice(fromIdx, 1);
   cats.splice(toIdx, 0, moved);
   cats.forEach((c, i) => { c.order = i; });

   saveState();
   renderSidebar();
  }

  let draggedAlterId = null;

  function onAlterDragStart(e, alterId) {
   draggedAlterId = alterId;
   e.dataTransfer.effectAllowed = 'move';
   e.dataTransfer.setData('text/plain', alterId);
   e.currentTarget.classList.add('dragging');
  }

  function onAlterDragOver(e) {
   if (!draggedAlterId) return;
   e.preventDefault();
   e.dataTransfer.dropEffect = 'move';
   const rect = e.currentTarget.getBoundingClientRect();
   const after = (e.clientX - rect.left) > rect.width / 2;
   e.currentTarget.classList.remove('drag-over-top', 'drag-over-bottom');
   e.currentTarget.classList.add(after ? 'drag-over-bottom' : 'drag-over-top');
  }

  function onAlterDragLeave(e) {
   e.currentTarget.classList.remove('drag-over-top', 'drag-over-bottom');
  }

  function onAlterDrop(e, targetAlterId) {
   e.preventDefault();
   e.stopPropagation();
   const dropEl = e.currentTarget;
   const insertAfter = dropEl.classList.contains('drag-over-bottom');
   dropEl.classList.remove('drag-over-top', 'drag-over-bottom');
   if (!draggedAlterId || draggedAlterId === targetAlterId) return;

   // Manual reordering only makes sense in manual sort mode.
   state.alterSort = 'manual';

   const list = sortAlters(state.alters.filter(a => !a.archived)).filter(a => a.id !== draggedAlterId);
   const dragged = getAlter(draggedAlterId);
   if (!dragged) return;
   let targetIdx = list.findIndex(a => a.id === targetAlterId);
   if (targetIdx === -1) targetIdx = list.length;
   else if (insertAfter) targetIdx += 1;
   list.splice(targetIdx, 0, dragged);
   list.forEach((a, i) => { a.order = i; });

   saveState();
   renderAlters();
  }

  function onDragEnd() {
   document.querySelectorAll('.dragging').forEach(el => el.classList.remove('dragging'));
   document.querySelectorAll('.drag-over').forEach(el => el.classList.remove('drag-over'));
   document.querySelectorAll('.drag-over-top').forEach(el => el.classList.remove('drag-over-top'));
   document.querySelectorAll('.drag-over-bottom').forEach(el => el.classList.remove('drag-over-bottom'));
   draggedBoardId = null;
   draggedCategoryId = null;
   draggedAlterId = null;
  }
 function archiveBoard(boardId) {
   const board = state.boards.find(b => b.id === boardId);

   if (!board) return;

   board.archived = true;

   saveState();
   renderAll();
  }

  function unarchiveBoard(boardId) {
   const board = state.boards.find(b => b.id === boardId);

   if (!board) return;

   board.archived = false;

   saveState();
   renderAll();
  }

  /* ============================================================
   BOARD ACCESS: passwords + alter-specific restriction
  ============================================================ */
  function canAccessBoard(boardId) {
   const board = getBoard(boardId);
   if (!board) return false;
   if (board.allowedAlterIds && board.allowedAlterIds.length) {
   const fronting = getFrontingIds();
   const allowed = fronting.some(id => board.allowedAlterIds.includes(id));
   if (!allowed) return false;
   }
   if (board.password) {
   if (!Array.isArray(state.unlockedBoards)) state.unlockedBoards = [];
   if (!state.unlockedBoards.includes(boardId)) return false;
   }
   return true;
  }

  function promptBoardUnlock(boardId) {
   const board = getBoard(boardId);
   if (!board) return;
   const fronting = getFrontingIds();
   const restricted = board.allowedAlterIds && board.allowedAlterIds.length && !fronting.some(id => board.allowedAlterIds.includes(id));
   showModal(`
   <div class="modal-header">
   <h2>🔒 ${esc(board.name)}</h2>
   <button class="btn btn-ghost btn-icon" onclick="closeModal()">✕</button>
   </div>
   <div class="modal-body">
   ${restricted ? `<p class="text-muted">This ${t('board')} is only available to specific ${t('alters')} while they're ${t('fronting')}. None of the currently ${t('fronting')} ${t('alters')} are allowed.</p>` : ''}
   ${(board.password && !restricted) ? `
   <div class="form-group">
   <label class="form-label">This ${t('board')} is password protected</label>
   <input class="form-input" id="board-unlock-pw" type="password" placeholder="Enter password" onkeydown="if(event.key==='Enter')submitBoardUnlock('${esc(boardId)}')" />
   </div>
   ` : ''}
   </div>
   <div class="modal-footer">
   <button class="btn btn-secondary" onclick="closeModal()">Cancel</button>
   ${(board.password && !restricted) ? `<button class="btn btn-primary" onclick="submitBoardUnlock('${esc(boardId)}')">Unlock</button>` : ''}
   </div>
   `);
  }

  function submitBoardUnlock(boardId) {
   const board = getBoard(boardId);
   if (!board) return;
   const input = document.getElementById('board-unlock-pw');
   const val = input ? input.value : '';
   if (val !== board.password) {
   showToast('Incorrect password');
   return;
   }
   if (!Array.isArray(state.unlockedBoards)) state.unlockedBoards = [];
   state.unlockedBoards.push(boardId);
   saveState();
   closeModal();
   navigate('board', boardId);
  }

  // Mark a board as "seen" by whoever's currently fronting, clearing
  // their unread flag for it and recording when they last viewed it.
  function markBoardSeen(boardId) {
   const fronting = getFrontingIds();
   if (!fronting.length || !boardId) return;
   let changed = false;
   fronting.forEach(aid => {
   const a = getAlter(aid);
   if (!a) return;
   if (!Array.isArray(a.unreadBoardIds)) a.unreadBoardIds = [];
   if (a.unreadBoardIds.includes(boardId)) {
    a.unreadBoardIds = a.unreadBoardIds.filter(id => id !== boardId);
    changed = true;
   }
   if (!Array.isArray(a.lastSeenBoardTimes)) a.lastSeenBoardTimes = [];
   const entry = a.lastSeenBoardTimes.find(e => e.boardId === boardId);
   if (entry) entry.time = Date.now();
   else a.lastSeenBoardTimes.push({ boardId, time: Date.now() });
   changed = true;
   });
   if (changed) saveState();
  }

  // Called whenever a post is made: flags every OTHER alter who has this
  // board allowed (or any alter, for unrestricted boards) as having an
  // unread message there. Surfaces as a toast next time they switch in,
  // and a badge on their alter card.
  function flagUnreadForBoard(boardId, exceptAlterId) {
   const board = getBoard(boardId);
   if (!board) return;
   const targets = (board.allowedAlterIds && board.allowedAlterIds.length)
   ? board.allowedAlterIds
   : state.alters.map(a => a.id);
   targets.forEach(aid => {
   if (aid === exceptAlterId) return;
   const a = getAlter(aid);
   if (!a) return;
   if (!Array.isArray(a.unreadBoardIds)) a.unreadBoardIds = [];
   if (!a.unreadBoardIds.includes(boardId)) a.unreadBoardIds.push(boardId);
   });
   saveState();
  }

  // Shows a toast for any newly-fronting alter who has unread board
  // messages waiting. Called from updateFronting whenever the fronting
  // set changes.
  function checkUnreadToastsForFronting(newIds, oldIds) {
   const justSwitchedIn = newIds.filter(id => !oldIds.includes(id));
   justSwitchedIn.forEach(id => {
   const a = getAlter(id);
   if (!a || !Array.isArray(a.unreadBoardIds) || !a.unreadBoardIds.length) return;
   const names = a.unreadBoardIds.map(bid => { const b = getBoard(bid); return b ? b.name : null; }).filter(Boolean);
   if (!names.length) return;
   showToast(`${esc(a.name)}: unread in ${names.map(esc).join(', ')}`, 4500);
   });
  }

  function renderSidebar() {
   const container = document.getElementById('boards-list');
   if (!container) return;

   const boardsLabel = document.getElementById('sidebar-boards-label');
   if (boardsLabel) boardsLabel.textContent = cap(t('boards'));

   const navAlt = document.getElementById('nav-alters-label');
   if (navAlt) navAlt.textContent = cap(t('alters'));

   const activeBoards = state.boards.filter(b => !b.archived);

   if (!activeBoards.length && !state.categories.length) {
    container.innerHTML =
     `<div style="padding:6px 16px 10px;font-size:0.78rem;color:var(--text-2);font-style:italic;">
     No ${t('boards')} yet
     </div>`;
    return;
   }

   const renderBoardItem = (b, categoryId) => `
    <div
     class="sidebar-item ${currentView === 'board' && state.currentBoardId === b.id ? 'active' : ''}"
     id="board-btn-${esc(b.id)}"
     role="button"
     tabindex="0"
     draggable="true"
     ondragstart="onBoardDragStart(event,'${esc(b.id)}')"
     ondragover="onBoardDragOver(event)"
     ondragleave="onBoardDragLeave(event)"
     ondrop="onBoardDrop(event,${categoryId ? `'${esc(categoryId)}'` : 'null'},'${esc(b.id)}')"
     ondragend="onDragEnd()"
     onclick="navigate('board','${esc(b.id)}')"
     onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();navigate('board','${esc(b.id)}')}"
    >
     <div class="sidebar-dot" style="background:${esc(b.color || '#7c6fcd')}"></div>
     <span class="sidebar-item-name">
      <span>${esc(b.name)}</span>
     </span>
     <span class="board-move-buttons">
      <button class="btn btn-ghost btn-icon" title="Move up" onclick="event.stopPropagation();moveBoardUp('${esc(b.id)}')">↑</button>
      <button class="btn btn-ghost btn-icon" title="Move down" onclick="event.stopPropagation();moveBoardDown('${esc(b.id)}')">↓</button>
     </span>
    </div>
   `;

   const uncategorized = boardsForCategory(null);

   let html = '';

   if (uncategorized.length) {
    html += `
     <div class="category-block"
      ondragover="onBoardDragOver(event)"
      ondragleave="onBoardDragLeave(event)"
      ondrop="onCategoryDropZone(event,null)"
     >
      ${uncategorized.map(b => renderBoardItem(b, null)).join('')}
     </div>
    `;
   }

   html += sortedCategories().map(cat => {
    const boards = boardsForCategory(cat.id);
    return `
     <div class="category-block">
      <div class="category-header"
       draggable="true"
       ondragstart="onCategoryDragStart(event,'${esc(cat.id)}')"
       ondragover="onCategoryDragOver(event)"
       ondragleave="onCategoryDragLeave(event)"
       ondrop="onCategoryDrop(event,'${esc(cat.id)}')"
       ondragend="onDragEnd()"
      >
       <button class="category-toggle" onclick="toggleCategoryCollapse('${esc(cat.id)}')">
        <span class="category-caret ${cat.collapsed ? 'collapsed' : ''}">▾</span>
        <span class="category-name">${esc(cat.name)}</span>
        <span class="badge">${boards.length}</span>
       </button>
       <span class="category-actions">
        <button class="btn btn-ghost btn-icon" title="Move category up" onclick="event.stopPropagation();moveCategoryUp('${esc(cat.id)}')">↑</button>
        <button class="btn btn-ghost btn-icon" title="Move category down" onclick="event.stopPropagation();moveCategoryDown('${esc(cat.id)}')">↓</button>
        <button class="sidebar-add" title="New board in ${esc(cat.name)}" onclick="event.stopPropagation();openNewBoardModal('${esc(cat.id)}')">
         <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
        </button>
        <button class="sidebar-add" title="Edit category" onclick="event.stopPropagation();openCategoryModal('${esc(cat.id)}')">✎</button>
       </span>
      </div>
      <div class="category-boards ${cat.collapsed ? 'collapsed' : ''}"
       ondragover="onBoardDragOver(event)"
       ondragleave="onBoardDragLeave(event)"
       ondrop="onCategoryDropZone(event,'${esc(cat.id)}')"
      >
       ${boards.length
         ? boards.map(b => renderBoardItem(b, cat.id)).join('')
         : `<div class="category-empty">Drag a ${t('board')} here</div>`}
      </div>
     </div>
    `;
   }).join('');

   html += `
    <button class="nav-item" onclick="openCategoryModal()">
     <span class="sidebar-item-name">+ New Category</span>
    </button>
   `;

   container.innerHTML = html;
  }

  /* ============================================================
   CHANGELOG / "WHAT'S CHANGED"
   A simple log of updates, shown via the sidebar footer button so
   people don't have to go hunting for release notes. Add a new entry
   to the top of CHANGELOG whenever new features ship.
  ============================================================ */
  const CHANGELOG = [
    
     {
    version: '1.6.0.beta',
    date: 'September 23, 2026',
    changes: [
     'subsystem support (beta)',
     'relationship mapping (beta)',
     'settings page rework',
     'statistics rework',
     'various UI fixes + changes'
    ]
    },
    {
    version: '1.5.0-2',
    date: 'July 4, 2026',
    changes: [
     'added onboarding/tutorial modal',
    'hide alters in groups, simpler alter card'
    ]
    },
   {
   version: '1.5.0-1',
   date: 'June 30, 2026',
   changes: [
    'added dashboard with customizable widgets',
    'collapsable sidebar on desktop',
    'various visual changes',
   ]
   },
  {
   version: '1.4.3',
   date: 'June 29, 2026',
   changes: [
    'added photo upload from device',
    'you can now post images in posts',
    'fixed various visual bugs'
  ]
  }, 
   {
   version: '1.4.0',
   date: 'June 26, 2026',
   changes: [
    `added a search bar in the pick whos fronting modal`,
    `redesigned the alter card.`,
    'changed up the lower buttons; added changelog + sync to pluralkit, also moved the location of the buttons',
    'hint on custom fields page now only shows once instead of under every custom field'
   ]
   }
  ];

  function latestChangelogVersion() { return (CHANGELOG[0] && CHANGELOG[0].version) || ''; }
  function hasUnseenChangelog() { return state.lastSeenChangelogVersion !== latestChangelogVersion(); }

  function updateChangelogBadge() {
   const el = document.getElementById('changelog-badge');
   if (el) el.style.display = hasUnseenChangelog() ? 'inline-block' : 'none';
  }

  function openChangelogModal() {
   showModal(`
   <div class="modal-header">
   <h2>What's Changed</h2>
   <button class="btn btn-ghost btn-icon" onclick="closeModal()">✕</button>
   </div>
   <div class="modal-body">
   ${CHANGELOG.map(entry => `
    <div class="profile-section">
    <div style="display:flex;align-items:center;gap:8px;margin-bottom:8px;">
    <span class="tag">v${esc(entry.version)}</span>
    <span class="text-sm text-muted">${esc(entry.date)}</span>
    </div>
    <ul style="margin:0;padding-left:18px;display:flex;flex-direction:column;gap:6px;">
    ${entry.changes.map(c => `<li class="text-sm">${esc(c)}</li>`).join('')}
    </ul>
    </div>
   `).join('')}
   </div>
   <div class="modal-footer">
   <button class="btn btn-primary" onclick="closeModal()">Got it</button>
   </div>
   `);
   state.lastSeenChangelogVersion = latestChangelogVersion();
   saveState();
   updateChangelogBadge();
  }

   /* ============================================================
   RENDER: SYSTEM VIEW
  ============================================================ */
  function setRelationshipViewMode(mode) {
   relationshipViewMode = mode;
   renderSystem();
  }

  function setRelationshipGraphFocus(id) {
   relationshipGraphFocus = id;
   const el = document.getElementById('relationships-card');
   if (el) {
   const body = el.querySelector('.rel-panel-body');
   if (body) body.outerHTML = renderRelationshipsPanelBody();
   }
  }

  function renderRelationshipsPanel() {
   if (!(state.relationships || []).length && !relationshipGraphFocus) {
   return `
   <div class="empty-state">
   <div class="empty-title">No relationships mapped yet</div>
   <div class="empty-desc">Track how your ${t('alters')} relate to each other — protectors, littles, friendships, and more.</div>
   <button class="btn btn-primary btn-sm mt-2" onclick="openRelationshipModal()">Add your first relationship</button>
   </div>
   `;
   }
   return renderRelationshipsPanelBody();
  }

  function renderRelationshipsPanelBody() {
   const alters = state.alters.filter(a => !a.archived);
   if (relationshipViewMode === 'graph') {
   return `
   <div class="rel-panel-body">
   <div class="form-group" style="max-width:280px;">
   <select class="form-select" onchange="setRelationshipGraphFocus(this.value)">
   <option value="">Everyone with a relationship</option>
   ${alters.map(a => `<option value="${esc(a.id)}" ${relationshipGraphFocus===a.id?'selected':''}>${esc(a.displayName&&a.displayName.trim()?a.displayName.trim():a.name)}</option>`).join('')}
   </select>
   </div>
   <div class="rel-graph-wrap">
   ${renderRelationshipGraph(relationshipGraphFocus || null)}
   </div>
   </div>
   `;
   }
   // list mode: grouped by alter
   const withRels = alters.filter(a => relationshipRowsForAlter(a.id).length);
   if (!withRels.length) {
   return `<div class="rel-panel-body"><div class="empty-state"><div class="empty-title">No relationships mapped yet</div></div></div>`;
   }
   return `
   <div class="rel-panel-body">
   <div class="relationship-groups">
   ${withRels.map(a => `
   <div class="relationship-group-block">
   <div class="relationship-group-header" onclick="openAlterViewModal('${esc(a.id)}')">
   ${alterAvatarHTML(a, 24)}
   <span>${esc(a.displayName && a.displayName.trim() ? a.displayName.trim() : a.name)}</span>
   </div>
   <div class="relationship-list">
   ${relationshipRowsForAlter(a.id).map(row => renderRelationshipRow(row, a.id)).join('')}
   </div>
   </div>
   `).join('')}
   </div>
   </div>
   `;
  }

  function renderSystem() {
  const stats = getSystemStats();
   const container = document.getElementById('view-system');

   container.innerHTML = `
   <div class="page-header">
   <div class="page-title-dot"></div>
   <h1>${esc(state.systemName)} — Information</h1>
   </div>

   <div class="page-stack">

   <div class="card" id="system-details-card">
   <div class="card-header">
   <h2>System Details</h2>
   ${pkConfigured() ? `
   <div style="display:flex;gap:8px;">
   <button class="btn btn-secondary btn-sm" onclick="pkPushSystemInfo()" title="Push name, description, and tag to PluralKit">⤴ Push to PluralKit</button>
   <button class="btn btn-secondary btn-sm" onclick="pkPullSystemInfo()" title="Pull name, description, and tag from PluralKit">⤵ Pull from PluralKit</button>
   </div>
   ` : ''}
   </div>
   <div class="setting-row">
   <div><div class="setting-label">${cap(t('system'))} Name</div><div class="setting-desc">The name used for your ${t('system')}</div></div>
   <div class="setting-control" style="width:220px">
   <input class="form-input" id="sysdet-name-input" value="${esc(state.systemName)}"
   onchange="state.systemName=this.value;saveState();renderAll()" style="width:100%" />
   </div>
   </div>
   <div class="setting-row">
   <div><div class="setting-label">Tag</div><div class="setting-desc">Short tag appended to proxied names (matches PluralKit's system tag)</div></div>
   <div class="setting-control" style="width:220px">
   <input class="form-input" id="sysdet-tag-input" value="${esc(state.systemTag)}" placeholder="e.g. | My System"
   onchange="state.systemTag=this.value;saveState()" style="width:100%" />
   </div>
   </div>
   <div class="setting-row" style="align-items:flex-start;">
   <div><div class="setting-label">Description</div><div class="setting-desc">A short bio or description for your ${t('system')}</div></div>
   <div class="setting-control" style="width:220px">
   <textarea class="form-input" id="sysdet-desc-input" rows="3" style="width:100%;resize:vertical;"
   onchange="state.systemDescription=this.value;saveState()">${esc(state.systemDescription)}</textarea>
   </div>
   </div>
   ${pkConfigured() ? `<p class="text-sm text-muted mt-1">Push writes these three fields to your PluralKit system. Pull overwrites them here with whatever's currently on PluralKit.</p>` : `<p class="text-sm text-muted mt-1">Connect PluralKit in <a href="#" onclick="navigate('settings');setTimeout(()=>showSettingsTab('data'),0);return false;">Settings → Data &amp; Sync</a> to push or pull these fields.</p>`}
   </div>

   <div class="card" id="relationships-card">
   <div class="card-header">
   <h2>Relationships</h2>
   <div style="display:flex;align-items:center;gap:8px;">
   <div class="segmented-control">
   <button type="button" class="segmented-btn ${relationshipViewMode==='list'?'active':''}" onclick="setRelationshipViewMode('list')">List</button>
   <button type="button" class="segmented-btn ${relationshipViewMode==='graph'?'active':''}" onclick="setRelationshipViewMode('graph')">Graph</button>
   </div>
   <button class="btn btn-primary btn-sm" onclick="openRelationshipModal()">Add Relationship</button>
   </div>
   </div>
   ${renderRelationshipsPanel()}
   </div>

   <div class="card">
   <div class="card-header">
   <h2>Custom Fields</h2>
   <button class="btn btn-primary btn-sm" onclick="createField()">Add Field</button>
   </div>

   ${(state.systemFields || []).length ? `<div class="form-hint mb-2">Each ${t('alter')} fills in their own value for this field on their own card.</div>` : ''}

   <div class="custom-fields-list">
   ${(state.systemFields || []).map(field => `
   <div class="custom-field-row">
   <div class="flex gap-2">
   <input
   class="form-input"
   style="flex:2"
   placeholder="Field Name"
   value="${esc(field.name)}"
   oninput="updateFieldName('${field.id}', this.value)"
   >
   <select
   class="form-select"
   style="flex:1;min-width:120px"
   onchange="updateFieldType('${field.id}', this.value)"
   >
   <option value="text" ${field.type === 'text' ? 'selected' : ''}>Text</option>
   <option value="number" ${field.type === 'number' ? 'selected' : ''}>Number</option>
   <option value="date" ${field.type === 'date' ? 'selected' : ''}>Date</option>
   <option value="checkbox" ${field.type === 'checkbox' ? 'selected' : ''}>Yes / No</option>
   <option value="select" ${field.type === 'select' ? 'selected' : ''}>Choice list</option>
   </select>
   </div>

   ${field.type === 'select' ? `
   <input
   class="form-input"
   placeholder="Options, separated by commas"
   value="${esc((field.options || []).join(', '))}"
   onchange="updateFieldOptions('${field.id}', this.value)"
   >
   ` : ''}

   <div class="flex" style="justify-content:flex-end">
   <button class="btn btn-danger btn-sm" onclick="deleteField('${field.id}')">Delete</button>
   </div>
   </div>
   `).join('') || `<div class="form-hint">No custom fields yet — add one to track anything you like per ${t('alter')} (pronouns aside, likes/dislikes, triggers, whatever's useful).</div>`}
   </div>
   </div>

   <div class="card">
   <h2>Statistics</h2>

   <div class="stats-grid">
   <div class="stat-card">
   <div class="stat-value">${stats.activeAlters}</div>
   <div class="stat-label">${cap(t('alters'))}${stats.archivedAlters ? ` <span style="opacity:.7">(+${stats.archivedAlters} archived)</span>` : ''}</div>
   </div>
   <div class="stat-card">
   <div class="stat-value">${stats.activeBoards}</div>
   <div class="stat-label">${cap(t('boards'))}${stats.archivedBoards ? ` <span style="opacity:.7">(+${stats.archivedBoards} archived)</span>` : ''}</div>
   </div>
   <div class="stat-card">
   <div class="stat-value">${stats.totalPosts}</div>
   <div class="stat-label">${cap(t('posts'))}</div>
   </div>
   <div class="stat-card">
   <div class="stat-value">${stats.totalSwitches}</div>
   <div class="stat-label">Tracked Switches</div>
   </div>
   <div class="stat-card">
   <div class="stat-value">${stats.totalRelationships}</div>
   <div class="stat-label">Relationships</div>
   </div>
   <div class="stat-card">
   <div class="stat-value">${stats.systemAgeDays}</div>
   <div class="stat-label">Days Using App</div>
   </div>
   </div>

   <h3 style="margin-top:20px;margin-bottom:4px;font-size:0.85rem;text-transform:uppercase;letter-spacing:0.03em;color:var(--text-2);">Recent Activity</h3>
   <div class="stats-grid">
   <div class="stat-card">
   <div class="stat-value">${stats.postsLast7Days}</div>
   <div class="stat-label">${cap(t('posts'))} · Last 7 Days</div>
   </div>
   <div class="stat-card">
   <div class="stat-value">${stats.postsLast30Days}</div>
   <div class="stat-label">${cap(t('posts'))} · Last 30 Days</div>
   </div>
   <div class="stat-card">
   <div class="stat-value" style="font-size:1.1rem;">${stats.lastPostAt ? fmt(stats.lastPostAt) : 'Never'}</div>
   <div class="stat-label">Last ${cap(t('post'))}${stats.lastPostAt ? ` by ${esc(stats.lastPostAlter)}` : ''}</div>
   </div>
   </div>

   <h3 style="margin-top:20px;margin-bottom:4px;font-size:0.85rem;text-transform:uppercase;letter-spacing:0.03em;color:var(--text-2);">${cap(t('fronting'))}</h3>
   <div class="info-card-grid">
   <div class="info-card">
   <strong>Currently ${cap(t('fronting'))}</strong><br>
   ${esc(stats.currentlyFrontingAlter)}${stats.currentlyFrontingSince ? ` <span class="text-muted">since ${fmt(stats.currentlyFrontingSince)}</span>` : ''}
   </div>
   <div class="info-card">
   <strong>Most Time ${cap(t('fronting'))}</strong><br>
   ${esc(stats.mostFrontingAlter)} (${stats.mostFrontingAlterDays} days total)
   </div>
   <div class="info-card">
   <strong>Longest Single Stretch</strong><br>
   ${esc(stats.longestFrontStretchAlter)} (${stats.longestFrontStretchDays} days)
   </div>
   </div>

   <h3 style="margin-top:20px;margin-bottom:4px;font-size:0.85rem;text-transform:uppercase;letter-spacing:0.03em;color:var(--text-2);">${cap(t('alters'))} &amp; ${cap(t('boards'))}</h3>
   <div class="info-card-grid">
   <div class="info-card">
   <strong>Most Active ${cap(t('alter'))}</strong><br>
   ${esc(stats.mostActiveAlter)} (${stats.mostActiveAlterPosts} ${t('posts')})
   </div>
   <div class="info-card">
   <strong>${cap(t('alters'))} With No ${cap(t('posts'))}</strong><br>
   ${stats.altersWithNoPosts} of ${stats.activeAlters}
   </div>
   <div class="info-card">
   <strong>Average ${cap(t('posts'))} Per ${cap(t('alter'))}</strong><br>
   ${stats.avgPostsPerAlter}
   </div>
   <div class="info-card">
   <strong>Busiest ${cap(t('board'))}</strong><br>
   ${esc(stats.mostActiveBoard)} (${stats.mostActiveBoardPosts} ${t('posts')})
   </div>
   <div class="info-card">
   <strong>Quietest Active ${cap(t('board'))}</strong><br>
   ${esc(stats.emptiestBoard)} (${stats.emptiestBoardPosts} ${t('posts')})
   </div>
   <div class="info-card">
   <strong>Average ${cap(t('posts'))} Per ${cap(t('board'))}</strong><br>
   ${stats.avgPostsPerBoard}
   </div>
   </div>

   ${stats.totalGroups ? `
   <h3 style="margin-top:20px;margin-bottom:4px;font-size:0.85rem;text-transform:uppercase;letter-spacing:0.03em;color:var(--text-2);">Groups</h3>
   <div class="info-card-grid">
   <div class="info-card">
   <strong>Largest Group</strong><br>
   ${esc(stats.largestGroup)} (${stats.largestGroupCount} member${stats.largestGroupCount===1?'':'s'})
   </div>
   <div class="info-card">
   <strong>${cap(t('alters'))} In No Group</strong><br>
   ${stats.altersInNoGroup} of ${stats.activeAlters}
   </div>
   </div>
   ` : ''}
   </div>
   </div>

   </div>
   `;
  }

  /* ============================================================
   RENDER: FRONT HISTORY VIEW
   Each entry = { id, alterIds:[...], startTime, endTime|null, notes }.
   alterIds is an array so co-fronting (multiple alters at once) is
   already supported by the data model and the editor below, even
   though the single fronter-select at the top only tracks one at a
   time today.
  ============================================================ */
  let frontFilterAlterId = '';
  let frontFilterSubsystemId = '';

  function renderFront() {
   const container = document.getElementById('view-front');
   if (!Array.isArray(state.frontHistory)) state.frontHistory = [];

   const filterId = frontFilterAlterId;
   const subFilterId = frontFilterSubsystemId;
   const subMemberIds = subFilterId ? new Set(state.alters.filter(a => (a.groupIds||[]).includes(subFilterId)).map(a=>a.id)) : null;
   const filtered = state.frontHistory.filter(e => {
   if (filterId && !(e.alterIds||[]).includes(filterId)) return false;
   if (subMemberIds && !(e.alterIds||[]).some(id => subMemberIds.has(id))) return false;
   return true;
   });
   const sorted = [...filtered].sort((a,b) => b.startTime - a.startTime);

   const openEntries = sorted.filter(e => e.endTime == null);
   const closedEntries = sorted.filter(e => e.endTime != null);
   const groups = groupFrontEntriesByDay(closedEntries);

   container.innerHTML = `
   <div class="page-header">
   <div class="page-title-dot"></div>
   <h1>Front History</h1>
   <button class="btn btn-primary btn-sm" onclick="openFrontEntryModal()">+ Log Entry</button>
   </div>

   <div class="front-filter-bar mb-2">
   <label class="text-sm text-muted" for="front-filter-select">Filter</label>
   <select class="form-select" id="front-filter-select" style="width:auto;min-width:150px" onchange="updateFrontFilter(this.value)">
    <option value="">All ${t('alters')}</option>
    ${state.alters.map(a => `<option value="${esc(a.id)}" ${filterId===a.id?'selected':''}>${esc(a.name)}</option>`).join('')}
   </select>
   ${(state.groups||[]).some(g=>g.type==='subsystem') ? `
   <select class="form-select" id="front-subsystem-filter-select" style="width:auto;min-width:150px" onchange="updateFrontSubsystemFilter(this.value)">
    <option value="">All subsystems</option>
    ${state.groups.filter(g=>g.type==='subsystem').map(g => `<option value="${esc(g.id)}" ${subFilterId===g.id?'selected':''}>${esc(g.name)}</option>`).join('')}
   </select>
   ` : ''}
   </div>

   ${openEntries.length ? `
   <div class="front-now-section">
   ${openEntries.map(e => renderFrontEntryCard(e, true)).join('')}
   </div>
   ` : `
   <div class="card card-sm mb-2" style="text-align:center;color:var(--text-2);font-size:0.85rem;">
   Nobody is currently logged as ${t('fronting')}.
   </div>
   `}

   ${!closedEntries.length ? `
   ${!openEntries.length ? `
   <div class="empty-state">
    <div class="empty-icon">🕓</div>
    <div class="empty-title">No front history yet</div>
    <div class="empty-desc">Switches are logged automatically when you change who's ${t('fronting')}, or you can add one retroactively.</div>
    <button class="btn btn-primary btn-sm" onclick="openFrontEntryModal()">Log the first entry</button>
   </div>
   ` : ''}
   ` : groups.map(g => `
   <div class="front-day-group">
   <div class="front-day-header">${esc(g.label)}</div>
   <div class="front-entry-list">
    ${g.entries.map(e => renderFrontEntryCard(e, false)).join('')}
   </div>
   </div>
   `).join('')}
   `;
  }

  function updateFrontFilter(value) {
   frontFilterAlterId = value || '';
   renderFront();
  }

  function updateFrontSubsystemFilter(value) {
   frontFilterSubsystemId = value || '';
   renderFront();
  }

  function renderFrontEntryCard(e, isOpen) {
   const alters = (e.alterIds||[]).map(id => getAlter(id)).filter(Boolean);
   const missingCount = (e.alterIds||[]).length - alters.length;
   const mainId = e.mainId || (e.alterIds||[])[0];
   const accent = (getAlter(mainId) || alters[0]) ? (getAlter(mainId) || alters[0]).color : '#9090a0';
   const names = alters.length
   ? alters.map(a => a.id === mainId && alters.length > 1 ? `<span class="front-entry-main-badge">★ ${esc(a.name)}</span>` : esc(a.name)).join(' & ')
   : 'Unknown';
   const activeSubsystems = Array.from(new Set(alters.flatMap(a => alterSubsystems(a).filter(g=>g.hasOwnFront).map(g=>g.id))))
   .map(getGroup).filter(Boolean);
   const endPoint = isOpen ? Date.now() : (e.endTime || Date.now());
   const duration = formatFrontDuration(endPoint - e.startTime);

   return `
   <div class="front-entry-card ${isOpen?'is-ongoing':''}" style="--accent:${esc(accent)};--accent-dim:${esc(accent)}28;">
   <div class="front-avatar-stack">
   ${alters.map(a => `<div class="front-avatar-mini" style="background:${esc(a.color)}" title="${esc(a.name)}">${esc(a.emoji||a.name[0]||'?')}</div>`).join('')}
   ${missingCount > 0 ? `<div class="front-avatar-mini" style="background:#9090a0">?</div>` : ''}
   </div>
   <div class="front-entry-body">
   <div class="front-entry-names">
    <span>${names}</span>
    ${missingCount > 0 ? `<span class="text-muted text-sm">(+${missingCount} removed)</span>` : ''}
    ${isOpen ? `<span class="tag front-ongoing-badge">● Ongoing</span>` : ''}
    ${activeSubsystems.map(g => `<span class="tag" style="background:${esc(g.color)}22;color:${esc(g.color)};">${esc(g.name)}</span>`).join('')}
   </div>
   <div class="front-entry-time text-sm text-muted">
    <span>${isOpen ? formatFrontFull(e.startTime) : formatFrontClock(e.startTime)} – ${isOpen ? 'now' : formatFrontClock(e.endTime)}</span>
    <span class="badge">${duration}</span>
   </div>
   ${e.notes ? `<div class="front-entry-notes text-sm mt-1">${esc(e.notes)}</div>` : ''}
   </div>
   <div class="front-entry-actions">
   ${isOpen ? `<button class="btn btn-ghost btn-sm" onclick="endFrontEntryNow('${esc(e.id)}')">End now</button>` : ''}
   <button class="btn btn-secondary btn-sm" onclick="openFrontEntryModal('${esc(e.id)}')">Edit</button>
   <button class="btn btn-ghost btn-sm" style="color:#ef4444" onclick="deleteFrontEntry('${esc(e.id)}')">Delete</button>
   </div>
   </div>
   `;
  }

  /* ---- modal: add / edit a front-history entry ---- */
  function openFrontEntryModal(id) {
   const existing = id ? state.frontHistory.find(e => e.id === id) : null;
   const isEdit = !!existing;
   const e = existing || {
   id: uid(),
   alterIds: state.activeFronterId ? [state.activeFronterId] : [],
   startTime: Date.now(),
   endTime: null,
   notes: ''
   };
   const ongoing = e.endTime == null;

   showModal(`
   <div class="modal-header">
   <h2>${isEdit ? 'Edit' : 'Log'} Front Entry</h2>
   <button class="btn btn-ghost btn-icon" onclick="closeModal()">✕</button>
   </div>
   <div class="modal-body">
   <div class="form-group">
   <label class="form-label">Who was ${t('fronting')}? *</label>
   <div class="alter-check-list">
    ${state.alters.length ? state.alters.map(a => `
    <label class="alter-check-item">
     <input type="checkbox" value="${esc(a.id)}" ${e.alterIds.includes(a.id) ? 'checked' : ''} />
     <span class="alter-check-dot" style="background:${esc(a.color)}"></span>
     ${esc(a.name)}
    </label>
    `).join('') : `<div class="text-sm text-muted" style="padding:6px;">No ${t('alters')} yet — add one first.</div>`}
   </div>
   <div class="form-hint">Select more than one for co-fronting / simultaneous fronts.</div>
   </div>

   <div class="form-group">
   <label class="form-label">Main (who ${t('posts')} would be signed as)</label>
   <select class="form-select" id="fe-main">
   ${state.alters.map(a => `<option value="${esc(a.id)}" ${ (e.mainId || e.alterIds[0]) === a.id ? 'selected' : ''}>${esc(a.name)}</option>`).join('')}
   </select>
   </div>

   <div class="form-row">
   <div class="form-group">
    <label class="form-label">Start *</label>
    <input type="datetime-local" class="form-input" id="fe-start" value="${frontTsToInput(e.startTime)}" />
   </div>
   <div class="form-group">
    <label class="form-label">End</label>
    <input type="datetime-local" class="form-input" id="fe-end" value="${e.endTime ? frontTsToInput(e.endTime) : ''}" ${ongoing ? 'disabled' : ''} />
   </div>
   </div>

   <label class="form-check mb-2">
   <input type="checkbox" id="fe-ongoing" ${ongoing ? 'checked' : ''} onchange="document.getElementById('fe-end').disabled=this.checked; if(this.checked) document.getElementById('fe-end').value='';" />
   Still ${t('fronting')} (no end time yet)
   </label>

   <div class="form-group">
   <label class="form-label">Notes</label>
   <textarea class="form-textarea" id="fe-notes" placeholder="Optional context, mood, triggers…">${esc(e.notes||'')}</textarea>
   </div>
   </div>
   <div class="modal-footer">
   ${isEdit ? `<button class="btn btn-danger btn-sm" onclick="deleteFrontEntry('${esc(e.id)}')">Delete</button>` : ''}
   <button class="btn btn-secondary" onclick="closeModal()">Cancel</button>
   <button class="btn btn-primary" onclick="saveFrontEntry('${esc(e.id)}',${isEdit})">Save</button>
   </div>
   `);
  }

  function saveFrontEntry(id, isEdit) {
   const checked = Array.from(document.querySelectorAll('.alter-check-item input[type="checkbox"]:checked')).map(cb => cb.value);
   if (!checked.length) { alert(`Select at least one ${t('alter')}.`); return; }

   const startVal = document.getElementById('fe-start').value;
   if (!startVal) { alert('Start time is required.'); return; }
   const startTime = frontInputToTs(startVal);

   const ongoing = document.getElementById('fe-ongoing').checked;
   let endTime = null;
   if (!ongoing) {
   const endVal = document.getElementById('fe-end').value;
   if (endVal) {
    endTime = frontInputToTs(endVal);
    if (endTime <= startTime) { alert('End time must be after the start time.'); return; }
   }
   }

   const notes = document.getElementById('fe-notes').value.trim();
   const prior = isEdit ? state.frontHistory.find(e => e.id === id) : null;

   const mainSel = document.getElementById('fe-main') ? document.getElementById('fe-main').value : null;
   const mainId = checked.includes(mainSel) ? mainSel : checked[0];

   const entry = {
   id,
   alterIds: checked,
   mainId,
   startTime,
   endTime,
   notes,
   createdAt: prior ? (prior.createdAt || Date.now()) : Date.now()
   };

   if (isEdit) {
   const idx = state.frontHistory.findIndex(e => e.id === id);
   if (idx >= 0) state.frontHistory[idx] = entry; else state.frontHistory.push(entry);
   } else {
   // Adding a brand-new ongoing entry should replace whatever was
   // previously marked as the open one, rather than running alongside it.
   if (entry.endTime == null) {
   state.frontHistory.forEach(x => { if (x.endTime == null) x.endTime = entry.startTime; });
   }
   state.frontHistory.push(entry);
   }

   // If we just edited the entry that's currently open, keep the header's
   // notion of who's fronting in sync with it.
   if (entry.endTime == null) {
   state.activeFronterIds = entry.alterIds;
   state.activeFronterId = entry.mainId;
   applyTheme();
   }

   saveState();
   closeModal();
   renderFront();
  }

  function endFrontEntryNow(id) {
   const e = state.frontHistory.find(x => x.id === id);
   if (!e) return;
   e.endTime = Date.now();
   saveState();
   renderFront();
  }

  function deleteFrontEntry(id) {
   if (!confirm('Delete this front history entry? This cannot be undone.')) return;
   state.frontHistory = state.frontHistory.filter(e => e.id !== id);
   saveState();
   closeModal();
   renderFront();
  }

  /* ---- small formatting helpers, scoped to front history ---- */
  function frontTsToInput(ts) {
   const d = new Date(ts);
   const p = n => String(n).padStart(2,'0');
   return `${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
  }
  function frontInputToTs(val) {
   return new Date(val).getTime();
  }
  function formatFrontClock(ts) {
   return new Date(ts).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
  }
  function formatFrontFull(ts) {
   return new Date(ts).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
  }
  function formatFrontDuration(ms) {
   if (ms < 0) ms = 0;
   const mins = Math.floor(ms / 60000);
   const h = Math.floor(mins / 60);
   const m = mins % 60;
   if (h <= 0) return `${m}m`;
   if (h < 24) return `${h}h ${m}m`;
   const d = Math.floor(h / 24), rh = h % 24;
   return `${d}d ${rh}h`;
  }
  function frontDayKey(ts) {
   const d = new Date(ts);
   return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
  }
  function frontDayLabel(ts) {
   const d = new Date(ts);
   const now = new Date();
   const startOfDay = dt => new Date(dt.getFullYear(), dt.getMonth(), dt.getDate()).getTime();
   const diffDays = Math.round((startOfDay(now) - startOfDay(d)) / 86400000);
   if (diffDays === 0) return 'Today';
   if (diffDays === 1) return 'Yesterday';
   return d.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: d.getFullYear() !== now.getFullYear() ? 'numeric' : undefined });
  }
  function groupFrontEntriesByDay(entries) {
   const groups = [];
   let key = null, group = null;
   entries.forEach(e => {
   const k = frontDayKey(e.startTime);
   if (k !== key) {
    group = { label: frontDayLabel(e.startTime), entries: [] };
    groups.push(group);
    key = k;
   }
   group.entries.push(e);
   });
   return groups;
  }

  /* ============================================================
   RENDER: ALTERS VIEW
  ============================================================ */
  function getMostRecentFrontTime(alterId) {
   let latest = 0;
   (state.frontHistory||[]).forEach(e => {
   if ((e.alterIds||[]).includes(alterId)) {
    const tm = e.endTime || e.startTime || 0;
    if (tm > latest) latest = tm;
   }
   });
   return latest;
  }

  function sortAlters(list) {
   const sort = state.alterSort || 'manual';
   const arr = [...list];
   if (sort === 'alpha') {
   arr.sort((a,b) => a.name.localeCompare(b.name));
   } else if (sort === 'recent') {
   arr.sort((a,b) => getMostRecentFrontTime(b.id) - getMostRecentFrontTime(a.id));
   } else {
   arr.sort((a,b) => (a.order||0) - (b.order||0));
   }
   return arr;
  }

  function renderAlters() {
   const container = document.getElementById('view-alters');
   const search = (state.alterSearch || '').toLowerCase().trim();
   const showArchived = !!state.showArchivedAlters;
   const hideGroupedAlters = !!state.settings.hideGroupedAlters;
   let alters = state.alters.filter(a => a.name.toLowerCase().includes(search) && !!a.archived === showArchived);
   const hiddenCount = hideGroupedAlters ? alters.filter(a => (a.groupIds||[]).length).length : 0;
   if (hideGroupedAlters) alters = alters.filter(a => !(a.groupIds||[]).length);
   alters = sortAlters(alters);
   const density = state.alterDensity || 'comfy';
   const DENSITY = ALTER_DENSITY[density] || ALTER_DENSITY.comfy;

   container.innerHTML = `
  <div class="page-header">
  <div class="page-title-dot"></div>
  <h1>${esc(state.systemName)} — ${showArchived ? 'Archived ' : ''}${cap(t('alters'))}</h1>
  <input id="alter-search-input" class="form-input" style="flex:1;min-width:160px;max-width:280px" type="text" placeholder="Search ${cap(t('alters'))}" value="${esc(state.alterSearch || '')}" oninput="updateAlterSearch(this.value)">

  <select class="form-select" style="max-width:160px" onchange="setAlterSort(this.value)">
   <option value="manual" ${state.alterSort==='manual'?'selected':''}>Manual order</option>
   <option value="alpha" ${state.alterSort==='alpha'?'selected':''}>Alphabetical</option>
   <option value="recent" ${state.alterSort==='recent'?'selected':''}>Recently fronting</option>
  </select>

  <div class="density-switch" role="group" aria-label="Card density">
   ${Object.keys(ALTER_DENSITY).map(key => `
   <button class="density-btn ${density===key?'active':''}" title="${esc(ALTER_DENSITY[key].label)} — ${esc(ALTER_DENSITY[key].hint)}" onclick="setAlterDensity('${key}')">${esc(ALTER_DENSITY[key].icon)}</button>
   `).join('')}
  </div>

  <button class="btn btn-secondary btn-sm" onclick="toggleAlterArchiveView()">
  ${showArchived ? '← Back to ' + t('alters') : '🗄 Archive'}
  </button>

  ${!showArchived ? `<button class="btn btn-secondary btn-sm" onclick="openGroupModal()">New Group</button>` : ''}
  ${!showArchived ? `<button class="btn btn-primary btn-sm" onclick="openAlterModal()">New ${t('alter')}</button>` : ''}
  </div>

  ${(!showArchived && state.groups && state.groups.length) ? `
  <div class="group-section">
  <div class="group-grid">
  ${state.groups.filter(g=>g.type!=='subsystem').map(g => renderGroupCard(g)).join('')}
  </div>
  </div>
  ` : ''}

  ${(!showArchived && state.groups && state.groups.some(g=>g.type==='subsystem')) ? `
  <div class="group-section">
  <div class="sidebar-section-label" style="padding-left:0;">Subsystems</div>
  <div class="group-grid">
  ${state.groups.filter(g=>g.type==='subsystem').map(g => renderGroupCard(g)).join('')}
  </div>
  </div>
  ` : ''}

  ${(hideGroupedAlters && hiddenCount) ? `<p class="text-sm text-muted mb-2">${hiddenCount} ${hiddenCount===1?t('alter'):t('alters')} hidden — in one or more groups. Toggle this off in Settings → General to show them here.</p>` : ''}

  ${!alters.length ? `
  <div class="empty-state">
  <div class="empty-title">${showArchived ? `No archived ${t('alters')}` : `No matching ${t('alters')}`}</div>
  </div>
  ` : `
  <div class="card-grid density-${density}" style="grid-template-columns:repeat(auto-fill, minmax(${DENSITY.minWidth}px, 1fr));gap:${DENSITY.gap}px;">
  ${alters.map(a => renderAlterCard(a, DENSITY)).join('')}
  </div>
  `}`;
  }

  // Density presets for the alter grid. Each step down hides progressively
  // more of the card so large systems (50+ alters) can fit a usable
  // overview on screen instead of just shrinking text into illegibility.
  const ALTER_DENSITY = {
   xl:      { label: 'XL',      icon: '▢▢', hint: 'Extra-large cards, big avatars', minWidth: 280, gap: 18, avatarSize: 64,
        showRealname: true, showPronouns: true, showRole: true, showProxy: true, showNotes: true, showActions: true, showPostCount: true, nameSize: '1.15rem' },
   comfy:   { label: 'Comfy',   icon: '▢',  hint: 'Full cards with everything', minWidth: 220, gap: 14, avatarSize: 48,
        showRealname: true, showPronouns: true, showRole: true, showProxy: true, showNotes: true, showActions: true, showPostCount: true, nameSize: '1rem' },
   cozy:    { label: 'Cozy',    icon: '▣',  hint: 'Slightly smaller than Comfy, keeps notes', minWidth: 195, gap: 12, avatarSize: 42,
        showRealname: true, showPronouns: true, showRole: true, showProxy: true, showNotes: true, showActions: true, showPostCount: true, nameSize: '0.96rem' },
   compact: { label: 'Compact', icon: '▦',  hint: 'Drops notes preview, smaller avatar', minWidth: 170, gap: 10, avatarSize: 36,
        showRealname: true, showPronouns: true, showRole: true, showProxy: true, showNotes: false, showActions: true, showPostCount: true, nameSize: '0.92rem' },
   snug:    { label: 'Snug',    icon: '▤',  hint: 'Drops role and proxy tags too', minWidth: 150, gap: 8, avatarSize: 32,
        showRealname: true, showPronouns: true, showRole: false, showProxy: false, showNotes: false, showActions: true, showPostCount: false, nameSize: '0.88rem' },
   mini:    { label: 'Mini',    icon: '▪︎▪︎', hint: 'Icon, name, and pronouns — no buttons', minWidth: 120, gap: 8, avatarSize: 28,
        showRealname: false, showPronouns: true, showRole: false, showProxy: false, showNotes: false, showActions: 'one', showPostCount: false, nameSize: '0.85rem' },
   micro:   { label: 'Micro',   icon: '▫︎▫︎', hint: 'Even smaller, name only, no buttons', minWidth: 100, gap: 6, avatarSize: 24,
        showRealname: false, showPronouns: false, showRole: false, showProxy: false, showNotes: false, showActions: 'one', showPostCount: false, nameSize: '0.78rem' },
   tiny:    { label: 'Tiny',    icon: '·',  hint: 'Just the icon, tap for everything else', minWidth: 84, gap: 6, avatarSize: 22,
        showRealname: false, showPronouns: false, showRole: false, showProxy: false, showNotes: false, showActions: false, showPostCount: false, nameSize: '0.74rem' }
  };

  function toggleAlterArchiveView() {
   state.showArchivedAlters = !state.showArchivedAlters;
   saveState();
   renderAlters();
  }

  function setAlterSort(value) {
   state.alterSort = value;
   saveState();
   renderAlters();
  }

  function setAlterDensity(value) {
   if (!ALTER_DENSITY[value]) return;
   state.alterDensity = value;
   saveState();
   renderAlters();
  }

  function updateAlterSearch(value) {
   state.alterSearch = value;
   const input = document.getElementById('alter-search-input');
   const cursor = input ? input.selectionStart : null;
   renderAlters();
   const newInput = document.getElementById('alter-search-input');
   if (newInput) {
   newInput.focus();
   if (cursor !== null) {
   try { newInput.setSelectionRange(cursor, cursor); } catch(e) {}
   }
   }
  }
  function renderGroupCard(g) {
   const count = state.alters.filter(a => (a.groupIds||[]).includes(g.id) && !a.archived).length;
   const isSub = g.type === 'subsystem';
   return `
   <div class="group-card ${isSub ? 'group-card-subsystem' : ''}" style="--accent:${esc(g.color)};border-left-color:${esc(g.color)};" onclick="openGroupViewModal('${esc(g.id)}')">
   <div class="group-card-name">
   <span class="group-card-dot" style="background:${esc(g.color)}"></span>${esc(g.name || 'Untitled group')}
   ${isSub ? `<span class="tag group-card-type-tag" style="background:${esc(g.color)}22;color:${esc(g.color)};">Subsystem</span>` : ''}
   </div>
   <div class="group-card-count">${count} ${count===1?t('alter'):t('alters')}${isSub && g.hasOwnFront ? ' · tracks its own front' : ''}</div>
   ${g.description ? `<div class="group-card-desc">${esc(g.description)}</div>` : ''}
   </div>
   `;
  }

  function openGroupModal(id, presetType) {
   const group = id ? getGroup(id) : null;
   const isEdit = !!group;
   const g = group || { id: uid(), name: '', color: PRESET_COLORS[Math.floor(Math.random()*PRESET_COLORS.length)], description: '', type: presetType === 'subsystem' ? 'subsystem' : 'group', hasOwnFront: false };
   const isSub = g.type === 'subsystem';

   showModal(`
   <div class="modal-header">
   <h2>${isEdit ? 'Edit' : 'New'} ${isSub ? 'Subsystem' : 'Group'}</h2>
   <button class="btn btn-ghost btn-icon" onclick="closeModal()">✕</button>
   </div>
   <div class="modal-body">
   ${!isEdit ? `
   <div class="form-group">
   <label class="form-label">Type</label>
   <div class="segmented-control">
   <button type="button" class="segmented-btn ${!isSub?'active':''}" onclick="openGroupModal(null,'group')">Group</button>
   <button type="button" class="segmented-btn ${isSub?'active':''}" onclick="openGroupModal(null,'subsystem')">Subsystem</button>
   </div>
   <div class="form-hint">A group is just a label for organising ${t('alters')}. A subsystem is a system-within-the-system — it can optionally track its own front.</div>
   </div>
   ` : ''}
   <input type="hidden" id="g-type" value="${isSub ? 'subsystem' : 'group'}" />
   <div class="form-group">
   <label class="form-label">Name *</label>
   <input class="form-input" id="g-name" value="${esc(g.name)}" placeholder="${isSub ? 'e.g. The Little Space, Old System…' : 'e.g. Protectors, Littles…'}" />
   </div>
   <div class="form-group">
   <label class="form-label">Colour</label>
   <div class="form-color-row">
   <input type="color" class="form-color" id="g-color" value="${esc(g.color)}" oninput="syncGroupColorPresets(this.value)" />
   <div class="color-presets" id="group-presets">
   ${PRESET_COLORS.map(c=>`<div class="color-preset ${c===g.color?'selected':''}" style="background:${c}" onclick="document.getElementById('g-color').value='${c}';syncGroupColorPresets('${c}')"></div>`).join('')}
   </div>
   </div>
   </div>
   <div class="form-group">
   <label class="form-label">Description</label>
   <textarea class="form-textarea" id="g-desc" placeholder="Optional description…">${esc(g.description||'')}</textarea>
   </div>
   ${isSub ? `
   <div class="setting-row" style="padding:10px 0;">
   <div><div class="setting-label">Tracks its own front</div><div class="setting-desc">Mark this subsystem as having a separate front from the main system, for reference on its card.</div></div>
   <label class="toggle"><input type="checkbox" id="g-ownfront" ${g.hasOwnFront ? 'checked' : ''}><span class="toggle-slider"></span></label>
   </div>
   ` : ''}
   ${isEdit ? `
   <div class="form-group">
   <label class="form-label">Members</label>
   <div class="group-checkbox-list">
   ${state.alters.filter(a=>!a.archived).map(a => `
    <label class="group-checkbox-item">
    <input type="checkbox" data-alter-id="${esc(a.id)}" ${ (a.groupIds||[]).includes(g.id) ? 'checked' : '' } onchange="toggleAlterInGroup('${esc(a.id)}','${esc(g.id)}',this.checked)" />
    ${esc(a.displayName && a.displayName.trim() ? a.displayName.trim() : a.name)}
    </label>
   `).join('') || '<span class="text-muted">No alters yet.</span>'}
   </div>
   <div class="form-hint">Toggling here saves immediately. You can also assign groups from each ${t('alter')}'s edit screen.</div>
   </div>
   ` : ''}
   </div>
   <div class="modal-footer">
   ${isEdit ? `<button class="btn btn-danger btn-sm" onclick="deleteGroup('${esc(g.id)}')">Delete</button>` : ''}
   <button class="btn btn-secondary" onclick="closeModal()">Cancel</button>
   <button class="btn btn-primary" onclick="saveGroup('${esc(g.id)}',${isEdit})">Save</button>
   </div>
   `);
  }

  function syncGroupColorPresets(color) {
   document.querySelectorAll('#group-presets .color-preset').forEach(el => {
   const c = el.style.background;
   el.classList.toggle('selected', c === color || el.style.backgroundColor === color);
   });
  }

  function toggleAlterInGroup(alterId, groupId, checked) {
   const a = getAlter(alterId);
   if (!a) return;
   if (!Array.isArray(a.groupIds)) a.groupIds = [];
   if (checked && !a.groupIds.includes(groupId)) a.groupIds.push(groupId);
   if (!checked) a.groupIds = a.groupIds.filter(id => id !== groupId);
   saveState();
  }

  function saveGroup(id, isEdit) {
   const name = document.getElementById('g-name').value.trim();
   if (!name) { alert('Name is required.'); return; }
   const existing = isEdit ? (getGroup(id) || {}) : {};
   const typeEl = document.getElementById('g-type');
   const type = typeEl && typeEl.value === 'subsystem' ? 'subsystem' : 'group';
   const ownFrontEl = document.getElementById('g-ownfront');
   const group = {
   ...existing,
   id,
   name,
   color: document.getElementById('g-color').value,
   description: document.getElementById('g-desc').value.trim(),
   type,
   hasOwnFront: type === 'subsystem' ? !!(ownFrontEl && ownFrontEl.checked) : false,
   createdAt: existing.createdAt || Date.now()
   };
   if (!Array.isArray(state.groups)) state.groups = [];
   if (isEdit) {
   const idx = state.groups.findIndex(g => g.id === id);
   if (idx >= 0) state.groups[idx] = group; else state.groups.push(group);
   } else {
   state.groups.push(group);
   }
   saveState(); closeModal(); renderAll();
  }

  function deleteGroup(id) {
   if (!confirm('Delete this group? This will remove it from any alters in it, but the alters themselves stay.')) return;
   state.groups = (state.groups || []).filter(g => g.id !== id);
   state.alters.forEach(a => { a.groupIds = (a.groupIds || []).filter(gid => gid !== id); });
   saveState(); closeModal(); renderAll();
  }

  function openGroupViewModal(id) {
   const g = getGroup(id);
   if (!g) return;
   const showArchived = false;
   const members = state.alters.filter(a => (a.groupIds||[]).includes(id) && !a.archived);
   const density = ALTER_DENSITY[state.alterDensity || 'comfy'];
   showModal(`
   <div class="modal-header">
   <h2 style="display:flex;align-items:center;gap:8px;"><span class="group-card-dot" style="background:${esc(g.color)}"></span>${esc(g.name)}${g.type==='subsystem' ? `<span class="tag" style="background:${esc(g.color)}22;color:${esc(g.color)};">Subsystem</span>` : ''}</h2>
   <button class="btn btn-ghost btn-icon" onclick="closeModal()">✕</button>
   </div>
   <div class="modal-body">
   ${g.description ? `<p class="text-sm text-muted mb-2">${esc(g.description)}</p>` : ''}
   <p class="text-sm text-muted mb-2">${members.length} ${members.length===1?t('alter'):t('alters')}${g.type==='subsystem' && g.hasOwnFront ? ' · tracks its own front' : ''}</p>
   ${members.length ? `
   <div class="card-grid density-${state.alterDensity||'comfy'}" style="grid-template-columns:repeat(auto-fill, minmax(${density.minWidth}px, 1fr));gap:${density.gap}px;">
   ${members.map(a => renderAlterCard(a, density)).join('')}
   </div>
   ` : `<div class="empty-state"><div class="empty-title">No ${t('alters')} in this group yet.</div></div>`}
   </div>
   <div class="modal-footer">
   <button class="btn btn-danger btn-sm" onclick="deleteGroup('${esc(g.id)}')">Delete</button>
   <button class="btn btn-secondary" onclick="closeModal()">Close</button>
   <button class="btn btn-primary" onclick="openGroupModal('${esc(g.id)}')">Edit</button>
   </div>
   `, 'modal-lg');
  }

  /* ============================================================
   RELATIONSHIPS
  ============================================================ */
  function openRelationshipModal(id, presetAlterId) {
   const rel = id ? getRelationship(id) : null;
   const isEdit = !!rel;
   const r = rel || { id: uid(), fromAlterId: presetAlterId || '', toAlterId: '', label: '', notes: '', mutual: false };
   const alters = state.alters.filter(a => !a.archived);
   if (!alters.length) { alert(`Add at least one more ${t('alter')} first.`); return; }

   showModal(`
   <div class="modal-header">
   <h2>${isEdit ? 'Edit' : 'New'} Relationship</h2>
   <button class="btn btn-ghost btn-icon" onclick="closeModal()">✕</button>
   </div>
   <div class="modal-body">
   <div class="relationship-picker-row">
   <div class="form-group" style="flex:1;">
   <label class="form-label">From</label>
   <select class="form-select" id="r-from">
   ${alters.map(a => `<option value="${esc(a.id)}" ${r.fromAlterId===a.id?'selected':''}>${esc(a.displayName&&a.displayName.trim()?a.displayName.trim():a.name)}</option>`).join('')}
   </select>
   </div>
   <div class="relationship-arrow" id="r-arrow-icon">→</div>
   <div class="form-group" style="flex:1;">
   <label class="form-label">To</label>
   <select class="form-select" id="r-to">
   ${alters.map(a => `<option value="${esc(a.id)}" ${r.toAlterId===a.id?'selected':''}>${esc(a.displayName&&a.displayName.trim()?a.displayName.trim():a.name)}</option>`).join('')}
   </select>
   </div>
   </div>
   <div class="form-group">
   <label class="form-label">Relationship label</label>
   <input class="form-input" id="r-label" list="r-label-presets" value="${esc(r.label)}" placeholder="e.g. Protector, Little, Friend…" />
   <datalist id="r-label-presets">
   ${RELATIONSHIP_LABEL_PRESETS.map(l => `<option value="${esc(l)}">`).join('')}
   </datalist>
   </div>
   <div class="setting-row" style="padding:10px 0;">
   <div><div class="setting-label">Mutual</div><div class="setting-desc">Shows the same way from both sides, rather than as a one-way arrow.</div></div>
   <label class="toggle"><input type="checkbox" id="r-mutual" ${r.mutual?'checked':''} onchange="document.getElementById('r-arrow-icon').textContent=this.checked?'↔':'→'"><span class="toggle-slider"></span></label>
   </div>
   <div class="form-group">
   <label class="form-label">Notes</label>
   <textarea class="form-textarea" id="r-notes" placeholder="Optional context…">${esc(r.notes||'')}</textarea>
   </div>
   </div>
   <div class="modal-footer">
   ${isEdit ? `<button class="btn btn-danger btn-sm" onclick="deleteRelationship('${esc(r.id)}')">Delete</button>` : ''}
   <button class="btn btn-secondary" onclick="closeModal()">Cancel</button>
   <button class="btn btn-primary" onclick="saveRelationship('${esc(r.id)}',${isEdit})">Save</button>
   </div>
   `);
   setTimeout(() => { const el = document.getElementById('r-arrow-icon'); if (el) el.textContent = r.mutual ? '↔' : '→'; }, 0);
  }

  function saveRelationship(id, isEdit) {
   const fromAlterId = document.getElementById('r-from').value;
   const toAlterId = document.getElementById('r-to').value;
   if (!fromAlterId || !toAlterId) { alert(`Both ${t('alters')} are required.`); return; }
   if (fromAlterId === toAlterId) { alert(`Choose two different ${t('alters')}.`); return; }
   const label = document.getElementById('r-label').value.trim();
   const notes = document.getElementById('r-notes').value.trim();
   const mutual = document.getElementById('r-mutual').checked;
   const existing = isEdit ? (getRelationship(id) || {}) : {};
   const rel = { ...existing, id, fromAlterId, toAlterId, label, notes, mutual, createdAt: existing.createdAt || Date.now() };
   if (!Array.isArray(state.relationships)) state.relationships = [];
   if (isEdit) {
   const idx = state.relationships.findIndex(r => r.id === id);
   if (idx >= 0) state.relationships[idx] = rel; else state.relationships.push(rel);
   } else {
   state.relationships.push(rel);
   }
   saveState(); closeModal(); renderAll();
  }

  function deleteRelationship(id) {
   if (!confirm('Delete this relationship?')) return;
   state.relationships = (state.relationships || []).filter(r => r.id !== id);
   saveState(); closeModal(); renderAll();
  }

  function renderRelationshipRow(row, forAlterId, inModal) {
   const other = getAlter(row.otherId);
   if (!other) return '';
   const arrow = row.direction === 'mutual' ? '↔' : (row.direction === 'out' ? '→' : '←');
   const otherName = other.displayName && other.displayName.trim() ? other.displayName.trim() : other.name;
   const closePrefix = inModal ? 'closeModal();' : '';
   return `
   <div class="relationship-row" onclick="${closePrefix}openAlterViewModal('${esc(other.id)}')">
   <span class="relationship-row-avatar">${alterAvatarHTML(other, 28)}</span>
   <span class="relationship-row-text">
   <span class="relationship-row-label">${esc(row.label)}</span>
   <span class="relationship-row-arrow">${arrow}</span>
   <span class="relationship-row-name">${esc(otherName)}</span>
   </span>
   <button class="btn btn-ghost btn-icon relationship-row-edit" title="Edit" onclick="event.stopPropagation();${closePrefix}openRelationshipModal('${esc(row.rel.id)}')">✎</button>
   </div>
   `;
  }

  // Simple force-free radial layout: `focusId` alter (if any) in the centre,
  // everyone with at least one relationship arranged in a ring around it.
  // With no focus, lays out every alter that has relationships in a ring.
  function renderRelationshipGraph(focusId) {
   const rels = state.relationships || [];
   if (!rels.length) {
   return `<div class="empty-state"><div class="empty-title">No relationships yet.</div><div class="empty-desc">Add one to see it mapped here.</div></div>`;
   }
   const involvedIds = focusId
   ? Array.from(new Set(relationshipsForAlter(focusId).flatMap(r => [r.fromAlterId, r.toAlterId])))
   : Array.from(new Set(rels.flatMap(r => [r.fromAlterId, r.toAlterId])));
   const nodes = involvedIds.map(getAlter).filter(Boolean);
   if (!nodes.length) return `<div class="empty-state"><div class="empty-title">Nothing to show.</div></div>`;

   const W = 560, H = 420, cx = W/2, cy = H/2;
   const positions = {};
   if (focusId && nodes.some(n => n.id === focusId)) {
   positions[focusId] = { x: cx, y: cy };
   const ring = nodes.filter(n => n.id !== focusId);
   const R = Math.min(W, H) * 0.36;
   ring.forEach((n, i) => {
    const angle = (2 * Math.PI * i) / Math.max(ring.length, 1) - Math.PI/2;
    positions[n.id] = { x: cx + R * Math.cos(angle), y: cy + R * Math.sin(angle) };
   });
   } else {
   const R = Math.min(W, H) * 0.38;
   nodes.forEach((n, i) => {
    const angle = (2 * Math.PI * i) / nodes.length - Math.PI/2;
    positions[n.id] = { x: cx + R * Math.cos(angle), y: cy + R * Math.sin(angle) };
   });
   }

   const relevantRels = focusId ? relationshipsForAlter(focusId) : rels.filter(r => positions[r.fromAlterId] && positions[r.toAlterId]);

   // Group relationships by unordered node pair so multiple relationships
   // between the same two alters can be fanned out instead of drawing
   // exactly on top of each other.
   const pairGroups = {};
   relevantRels.forEach(r => {
   const a = r.fromAlterId, b = r.toAlterId;
   if (!positions[a] || !positions[b]) return;
   const key = [a, b].sort().join('::');
   (pairGroups[key] = pairGroups[key] || []).push(r);
   });

   const NODE_R = (id) => (id === focusId ? 26 : 20);

   const lines = Object.keys(pairGroups).map(key => {
   const group = pairGroups[key];
   const [idA, idB] = key.split('::');
   const p1base = positions[idA], p2base = positions[idB];
   const dx = p2base.x - p1base.x, dy = p2base.y - p1base.y;
   const dist = Math.sqrt(dx*dx + dy*dy) || 1;
   // Unit perpendicular vector, used to offset curves for parallel edges.
   const nx = -dy / dist, ny = dx / dist;
   const n = group.length;

   return group.map((r, i) => {
   // Spread offsets symmetrically around 0: e.g. for 3 edges -> [-1,0,1]
   const offsetIndex = i - (n - 1) / 2;
   const curveAmount = offsetIndex * 26; // px of bow per edge
   const flip = r.fromAlterId === idA ? 1 : -1;
   const p1 = positions[r.fromAlterId], p2 = positions[r.toAlterId];
   const midX = (p1.x + p2.x) / 2 + nx * curveAmount * flip;
   const midY = (p1.y + p2.y) / 2 + ny * curveAmount * flip;

   // Pull the label/curve endpoints in slightly so they don't get hidden
   // under node circles, and pull the arrowhead back off the target node.
   const path = curveAmount === 0
    ? `M${p1.x},${p1.y} L${p2.x},${p2.y}`
    : `M${p1.x},${p1.y} Q${midX},${midY} ${p2.x},${p2.y}`;

   const labelX = midX;
   const labelY = midY - 6;

   return `
   <path d="${path}" fill="none" stroke="var(--border)" stroke-width="1.5" marker-end="${r.mutual ? '' : 'url(#rel-arrow)'}" />
   ${r.label ? `<text x="${labelX}" y="${labelY}" text-anchor="middle" class="rel-graph-edge-label">${esc(r.label)}</text>` : ''}
   `;
   }).join('');
   }).join('');

   const nodeEls = nodes.map(n => {
   const p = positions[n.id];
   if (!p) return '';
   const isFocus = n.id === focusId;
   const r = NODE_R(n.id);
   const name = n.displayName && n.displayName.trim() ? n.displayName.trim() : n.name;
   const hasUrl = n.avatarUrl && n.avatarUrl.trim();
   const clipId = 'rel-clip-' + n.id.replace(/[^a-zA-Z0-9_-]/g, '');
   return `
   <g class="rel-graph-node" onclick="openAlterViewModal('${esc(n.id)}')" style="cursor:pointer;">
   ${hasUrl ? `
   <defs><clipPath id="${clipId}"><circle cx="${p.x}" cy="${p.y}" r="${r}" /></clipPath></defs>
   <circle cx="${p.x}" cy="${p.y}" r="${r}" fill="${esc(n.color)}" stroke="var(--bg-1)" stroke-width="3" />
   <image href="${esc(n.avatarUrl)}" xlink:href="${esc(n.avatarUrl)}" x="${p.x - r}" y="${p.y - r}" width="${r*2}" height="${r*2}" clip-path="url(#${clipId})" preserveAspectRatio="xMidYMid slice" onerror="this.style.display='none'" />
   <circle cx="${p.x}" cy="${p.y}" r="${r}" fill="none" stroke="var(--bg-1)" stroke-width="3" />
   ` : `
   <circle cx="${p.x}" cy="${p.y}" r="${r}" fill="${esc(n.color)}" opacity="${isFocus ? '1' : '0.85'}" stroke="var(--bg-1)" stroke-width="3" />
   <text x="${p.x}" y="${p.y+4}" text-anchor="middle" class="rel-graph-node-emoji">${n.emoji ? esc(n.emoji) : esc(name.charAt(0).toUpperCase())}</text>
   `}
   <text x="${p.x}" y="${p.y + r + 14}" text-anchor="middle" class="rel-graph-node-label">${esc(name)}</text>
   </g>
   `;
   }).join('');

   return `
   <svg viewBox="0 0 ${W} ${H}" class="rel-graph-svg" xmlns="http://www.w3.org/2000/svg">
   <defs>
   <marker id="rel-arrow" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
   <path d="M0,0 L8,4 L0,8 Z" fill="var(--text-2)" />
   </marker>
   </defs>
   ${lines}
   ${nodeEls}
   </svg>
   `;
  }

  function renderAlterCard(a, density) {
   density = density || ALTER_DENSITY[state.alterDensity || 'comfy'];
   const frontIds = getFrontingIds();
   const isFronting = frontIds.includes(a.id);
   const isMain = a.id === state.activeFronterId;
   const postCount = state.posts.filter(p => p.alterId === a.id).length;
   const hasDisplayName = a.displayName && a.displayName.trim() && a.displayName.trim() !== a.name;
   const unreadCount = (a.unreadBoardIds || []).length;
   const draggable = state.alterSort === 'manual' && !a.archived;
   const isTiny = !density.showRole && !density.showActions;

   // Tiny mode: no action buttons rendered at all, no head/name split —
   // just an avatar stack and name, click still opens the full detail modal.
   if (isTiny) {
   return `
   <div class="alter-card alter-card-tiny ${isFronting ? 'fronting' : ''}" style="--accent:${esc(a.color)};--accent-dim:${esc(a.color)}28;--accent-text:${accentText(a.color)};"
   draggable="${draggable}"
   ondragstart="onAlterDragStart(event,'${esc(a.id)}')"
   ondragover="onAlterDragOver(event)"
   ondragleave="onAlterDragLeave(event)"
   ondrop="onAlterDrop(event,'${esc(a.id)}')"
   ondragend="onDragEnd()"
   onclick="openAlterViewModal('${esc(a.id)}')" title="${esc(hasDisplayName ? a.displayName.trim() : a.name)}">
   ${unreadCount ? `<div class="alter-unread-badge alter-unread-badge-tiny" title="Unread in ${unreadCount} board${unreadCount>1?'s':''}">${unreadCount}</div>` : ''}
   ${isFronting ? `<div class="alter-tiny-front-dot" title="${cap(t('fronting'))}${isMain ? ' · Main' : ''}"></div>` : ''}
   ${alterAvatarHTML(a, density.avatarSize)}
   </div>
   `;
   }

   const isMini = density.showActions === 'one';
   if (isMini) {
   return `
   <div class="alter-card alter-card-mini ${isFronting ? 'fronting' : ''}" style="--accent:${esc(a.color)};--accent-dim:${esc(a.color)}28;--accent-text:${accentText(a.color)};display:flex;align-items:center;gap:10px;"
   draggable="${draggable}"
   ondragstart="onAlterDragStart(event,'${esc(a.id)}')"
   ondragover="onAlterDragOver(event)"
   ondragleave="onAlterDragLeave(event)"
   ondrop="onAlterDrop(event,'${esc(a.id)}')"
   ondragend="onDragEnd()"
   onclick="openAlterViewModal('${esc(a.id)}')">
   ${isFronting ? `<div class="tag alter-fronting-badge">${cap(t('fronting'))}${isMain ? ' · Main' : ''}</div>` : ''}
   ${unreadCount ? `<div class="alter-unread-badge" title="Unread in ${unreadCount} board${unreadCount>1?'s':''}">${unreadCount}</div>` : ''}
   ${alterAvatarHTML(a, density.avatarSize)}
   <div style="min-width:0;">
   <div class="alter-name" style="font-size:${density.nameSize};">${esc(hasDisplayName ? a.displayName.trim() : a.name)}</div>
   ${state.settings.showPronouns && a.pronouns ? `<div class="alter-pronouns">${esc(a.pronouns)}</div>` : ''}
   </div>
   </div>
   `;
   }

   const actionsHTML = (() => {
   if (!density.showActions) return '';
   if (a.archived) {
    return `<button class="btn btn-secondary btn-sm" onclick="event.stopPropagation();unarchiveAlter('${esc(a.id)}')">Restore</button>`;
   }
   if (density.showActions === 'one') {
    // Mini mode: collapse to a single context-appropriate action.
    return isFronting
    ? `<button class="btn btn-sm btn-ghost" onclick="event.stopPropagation();toggleFrontMember('${esc(a.id)}')">Step down</button>`
    : `<button class="btn btn-sm" style="background:${esc(a.color)}1a;color:${esc(a.color)};border:1px solid ${esc(a.color)}40;" onclick="event.stopPropagation();toggleFrontMember('${esc(a.id)}')">${cap(t('fronting'))}</button>`;
   }
   return `
    <button class="btn btn-secondary btn-sm" onclick="event.stopPropagation();openAlterModal('${esc(a.id)}')">Edit</button>
    ${isFronting
    ? `<button class="btn btn-sm btn-ghost" onclick="event.stopPropagation();toggleFrontMember('${esc(a.id)}')">Step down</button>` +
     (isMain ? '' : `<button class="btn btn-sm" style="background:${esc(a.color)}1a;color:${esc(a.color)};border:1px solid ${esc(a.color)}40;" onclick="event.stopPropagation();setMainFronter('${esc(a.id)}')">Make main</button>`)
    : `<button class="btn btn-sm" style="background:${esc(a.color)}1a;color:${esc(a.color)};border:1px solid ${esc(a.color)}40;" onclick="event.stopPropagation();toggleFrontMember('${esc(a.id)}')">Set ${cap(t('fronting'))}</button>`}
   `;
   })();

   const simple = !!state.settings.simpleAlterCards;

   return `
   <div class="alter-card ${isFronting ? 'fronting' : ''}" style="--accent:${esc(a.color)};--accent-dim:${esc(a.color)}28;--accent-text:${accentText(a.color)};"
   draggable="${draggable}"
   ondragstart="onAlterDragStart(event,'${esc(a.id)}')"
   ondragover="onAlterDragOver(event)"
   ondragleave="onAlterDragLeave(event)"
   ondrop="onAlterDrop(event,'${esc(a.id)}')"
   ondragend="onDragEnd()"
   onclick="openAlterViewModal('${esc(a.id)}')">
   <div style="position:absolute;top:0;left:0;right:0;height:4px;background:${esc(a.color)};border-radius:var(--radius) var(--radius) 0 0;"></div>
   ${isFronting ? `<div class="tag alter-fronting-badge">${cap(t('fronting'))}${isMain ? ' · Main' : ''}</div>` : ''}
   ${unreadCount ? `<div class="alter-unread-badge" title="Unread in ${unreadCount} board${unreadCount>1?'s':''}">${unreadCount}</div>` : ''}
   <div class="alter-card-head">
   ${alterAvatarHTML(a, density.avatarSize)}
   <div style="min-width:0;padding-top:1px;">
   <div class="alter-name" style="font-size:${density.nameSize};">${esc(hasDisplayName ? a.displayName.trim() : a.name)}</div>
   ${density.showRealname && hasDisplayName ? `<div class="alter-realname">${esc(a.name)}</div>` : ''}
   ${density.showPronouns && state.settings.showPronouns && a.pronouns ? `<div class="alter-pronouns">${esc(a.pronouns)}</div>` : ''}
   </div>
   </div>
   ${!simple && density.showRole && state.settings.showRole && a.role ? `<div class="alter-role" style="color:${esc(a.color)}">${esc(a.role)}</div>` : ''}
   ${!simple && density.showProxy && state.settings.showProxyTagsOnCards!==false && (a.proxyTags && a.proxyTags.length) ? `<div class="alter-proxy-tags">${renderProxyTagChips(a.proxyTags)}</div>` : ''}
   ${!simple && density.showNotes && a.notes ? `<div class="text-sm text-muted mt-1" style="display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden">${esc(a.notes)}</div>` : ''}
   ${actionsHTML ? `
   <div class="post-actions mt-2">
   ${actionsHTML}
   ${!simple && density.showPostCount ? `<span class="badge">${postCount} ${t('posts')}</span>` : ''}
   </div>
   ` : ''}   </div>
   `;
  }

  /* ============================================================
   ALTER VIEW (READ-ONLY DETAIL) MODAL
   Clicking an alter card opens this — everything PluralKit-style
   that's stored about the alter, with no risk of accidentally
   editing it. Edit/Delete still live one tap away.
  ============================================================ */
  function openAlterViewModal(id) {
   const a = getAlter(id);
   if (!a) return;
   const frontIds = getFrontingIds();
   const isFronting = frontIds.includes(a.id);
   const isMain = a.id === state.activeFronterId;
   const postCount = state.posts.filter(p => p.alterId === a.id).length;
   const hasDisplayName = a.displayName && a.displayName.trim() && a.displayName.trim() !== a.name;
   const displayTitle = hasDisplayName ? a.displayName.trim() : a.name;
   const simple = !!state.settings.simpleAlterCards;

   showModal(`
   <div class="profile-modal-banner" style="${alterBannerStyle(a)}">
   <button class="profile-modal-close" onclick="closeModal()" title="Close" aria-label="Close">✕</button>
   ${a.archived ? `<span class="profile-modal-archived-tag">Archived</span>` : ''}
   </div>
   <div class="profile-modal-header">
   <div class="profile-modal-avatar-ring">${alterAvatarHTML(a, 64)}</div>
   <div class="profile-modal-titles">
   <div class="profile-modal-name">${esc(displayTitle)}</div>
   ${hasDisplayName ? `<div class="profile-modal-realname">${esc(a.name)}</div>` : ''}
   </div>
   ${isFronting ? `<span class="tag profile-modal-front-pill" style="background:${esc(a.color)}28;color:${esc(a.color)};">${isMain ? '⭐ Main' : '🟢 ' + cap(t('fronting'))}</span>` : ''}
   </div>

   <div class="modal-body" style="padding-top:0;">
   <div class="profile-pills">
   ${a.pronouns ? `<span class="profile-pill">${esc(a.pronouns)}</span>` : ''}
   ${!simple && a.role ? `<span class="profile-pill" style="background:${esc(a.color)}1f;color:${esc(a.color)};">🎭 ${esc(a.role)}</span>` : ''}
   ${!simple && a.birthday ? `<span class="profile-pill">🎂 ${esc(formatBirthday(a.birthday))}</span>` : ''}
   <span class="profile-pill"><span class="profile-pill-swatch" style="background:${esc(a.color)}"></span>${esc((a.color||'').toUpperCase())}</span>
   </div>

   ${(!simple && a.unreadBoardIds && a.unreadBoardIds.length) ? `
   <div class="profile-section">
   <div class="profile-section-label">Unread</div>
   ${a.unreadBoardIds.map(bid => { const b = getBoard(bid); return b ? `<span class="tag" style="margin:2px 4px 2px 0;cursor:pointer;" onclick="closeModal();navigate('board','${esc(bid)}')">${esc(b.name)}</span>` : ''; }).join('')}
   </div>
   ` : ''}

   ${!simple ? `
   <div class="profile-section">
   <div class="profile-section-label">Proxy Tags</div>
   ${(a.proxyTags && a.proxyTags.length) ? `
   <div class="alter-proxy-tags" style="margin-top:0;">${renderProxyTagChips(a.proxyTags)}</div>
   <div class="form-hint mt-1">${a.keepProxy ? 'Keeps' : 'Strips'} the proxy tags in the proxied message.</div>
   ` : `<span class="text-muted text-sm">None set</span>`}
   </div>
   ` : ''}

   ${(!simple && a.notes) ? `
   <div class="profile-section">
   <div class="profile-section-label">Description</div>
   <div class="profile-section-body">${esc(a.notes)}</div>
   </div>` : ''}

   ${(!simple && state.systemFields && state.systemFields.length) ? `
   <div class="profile-section">
   <div class="profile-section-label">Custom Fields</div>
   <div class="profile-field-grid">
   ${state.systemFields.map(field => {
    const val = getAlterFieldValue(a, field.id);
    const display = field.type === 'checkbox' ? (val === 'true' ? 'Yes' : 'No') : (val ? esc(val) : '—');
    return `<div class="profile-field-chip"><div class="profile-field-chip-label">${esc(field.name || 'Untitled field')}</div><div class="profile-field-chip-value">${display}</div></div>`;
   }).join('')}
   </div>
   </div>` : ''}

   ${(!simple && a.groupIds && alterPlainGroups(a).length) ? `
   <div class="profile-section">
   <div class="profile-section-label">Groups</div>
   <div class="alter-group-tags">
   ${alterPlainGroups(a).map(g => `<span class="tag alter-group-tag" style="background:${esc(g.color)}28;color:${esc(g.color)};" onclick="closeModal();openGroupViewModal('${esc(g.id)}')">${esc(g.name)}</span>`).join('')}
   </div>
   </div>
   ` : ''}

   ${(!simple && alterSubsystems(a).length) ? `
   <div class="profile-section">
   <div class="profile-section-label">Subsystems</div>
   <div class="alter-group-tags">
   ${alterSubsystems(a).map(g => `<span class="tag alter-group-tag" style="background:${esc(g.color)}28;color:${esc(g.color)};" onclick="closeModal();openGroupViewModal('${esc(g.id)}')">${esc(g.name)}${g.hasOwnFront?' 🔀':''}</span>`).join('')}
   </div>
   </div>
   ` : ''}

   ${!simple ? `
   <div class="profile-section">
   <div class="profile-section-label" style="display:flex;align-items:center;justify-content:space-between;">
   <span>Relationships</span>
   <button class="sidebar-add" title="Add relationship" onclick="closeModal();openRelationshipModal(null,'${esc(a.id)}')">+</button>
   </div>
   ${relationshipRowsForAlter(a.id).length ? `
   <div class="relationship-list">
   ${relationshipRowsForAlter(a.id).map(row => renderRelationshipRow(row, a.id, true)).join('')}
   </div>
   ` : `<span class="text-muted text-sm">None yet.</span>`}
   </div>
   ` : ''}

   <div class="profile-section">
   <div class="profile-footnote">${simple ? '' : `${postCount} ${t('posts')} · `}created ${fmt(a.createdAt)}${(!simple && a.pkId) ? ` · linked to PluralKit member <code>${esc(a.pkId)}</code>` : ''}</div>
   </div>
   </div>
   <div class="modal-footer" style="justify-content:space-between;flex-wrap:wrap;">
   <div style="display:flex;gap:8px;flex-wrap:wrap;">
   ${a.archived ? '' : (isFronting
    ? `<button class="btn btn-sm btn-ghost" onclick="toggleFrontMember('${esc(a.id)}');closeModal();">Step down</button>` +
     (isMain ? '' : `<button class="btn btn-sm" style="background:${esc(a.color)}1a;color:${esc(a.color)};border:1px solid ${esc(a.color)}40;" onclick="setMainFronter('${esc(a.id)}');closeModal();">Make main</button>`)
    : `<button class="btn btn-sm" style="background:${esc(a.color)}1a;color:${esc(a.color)};border:1px solid ${esc(a.color)}40;" onclick="toggleFrontMember('${esc(a.id)}');closeModal();">Set ${cap(t('fronting'))}</button>`)}
   ${a.archived
    ? `<button class="btn btn-sm btn-secondary" onclick="unarchiveAlter('${esc(a.id)}')">Restore from archive</button>`
    : `<button class="btn btn-sm btn-ghost" onclick="archiveAlter('${esc(a.id)}')">Archive</button>`}
   </div>
   <div style="display:flex;gap:8px;">
   <button class="btn btn-secondary" onclick="closeModal()">Close</button>
   <button class="btn btn-primary" onclick="openAlterModal('${esc(a.id)}')">Edit</button>
   </div>
   </div>
   `, 'modal-lg');
  }

  /* ============================================================
   POST SEARCH
  ============================================================ */
  function togglePostSearch() {
   postSearch.open = !postSearch.open;
   renderBoard();
   if (postSearch.open) {
   setTimeout(() => { const el = document.getElementById('ps-query'); if (el) el.focus(); }, 50);
   }
  }

  function applyPostSearch() {
   postSearch.query   = (document.getElementById('ps-query')   || {}).value || '';
   postSearch.alterId = (document.getElementById('ps-alter')   || {}).value || '';
   postSearch.dateFrom= (document.getElementById('ps-datefrom')|| {}).value || '';
   postSearch.dateTo  = (document.getElementById('ps-dateto')  || {}).value || '';
   renderBoard();
  }

  function clearPostSearch() {
   postSearch = { query: '', alterId: '', dateFrom: '', dateTo: '', open: false };
   renderBoard();
  }

  function filterPostsBySearch(posts) {
   let list = [...posts];
   const q = postSearch.query.trim().toLowerCase();
   if (q) list = list.filter(p => p.content && p.content.toLowerCase().includes(q));
   if (postSearch.alterId) list = list.filter(p => p.alterId === postSearch.alterId);
   if (postSearch.dateFrom) {
   const from = new Date(postSearch.dateFrom).getTime();
   if (!isNaN(from)) list = list.filter(p => p.timestamp >= from);
   }
   if (postSearch.dateTo) {
   const to = new Date(postSearch.dateTo).getTime() + 86399999; // end of that day
   if (!isNaN(to)) list = list.filter(p => p.timestamp <= to);
   }
   return list;
  }

  function hasActivePostSearch() {
   return !!(postSearch.query || postSearch.alterId || postSearch.dateFrom || postSearch.dateTo);
  }

  function renderPostSearchBar(board) {
   const boardAlters = [...new Set(state.posts.filter(p=>p.boardId===board.id).map(p=>p.alterId))].map(id=>getAlter(id)).filter(Boolean);
   const isActive = hasActivePostSearch();
   return `
   <div class="post-search-bar ${isActive ? 'active' : ''}" id="post-search-panel">
   <div class="post-search-field">
    <span class="post-search-label">Contains</span>
    <input class="form-input" id="ps-query" placeholder="Search text…" value="${esc(postSearch.query)}" oninput="applyPostSearch()" />
   </div>
   <div class="post-search-field" style="min-width:130px;max-width:180px;">
    <span class="post-search-label">${cap(t('alter'))}</span>
    <select class="form-select" id="ps-alter" onchange="applyPostSearch()">
    <option value="">Any</option>
    ${boardAlters.map(a=>`<option value="${esc(a.id)}" ${postSearch.alterId===a.id?'selected':''}>${esc(a.name)}</option>`).join('')}
    </select>
   </div>
   <div class="post-search-field" style="min-width:130px;max-width:160px;">
    <span class="post-search-label">From date</span>
    <input class="form-input" type="date" id="ps-datefrom" value="${esc(postSearch.dateFrom)}" onchange="applyPostSearch()" />
   </div>
   <div class="post-search-field" style="min-width:130px;max-width:160px;">
    <span class="post-search-label">To date</span>
    <input class="form-input" type="date" id="ps-dateto" value="${esc(postSearch.dateTo)}" onchange="applyPostSearch()" />
   </div>
   <div style="display:flex;align-items:flex-end;gap:6px;padding-bottom:1px;">
    ${isActive ? `<button class="btn btn-secondary btn-sm" onclick="clearPostSearch()">Clear</button>` : ''}
    <button class="btn btn-ghost btn-sm" onclick="togglePostSearch()">✕ Close</button>
   </div>
   </div>
   `;
  }

  /* ============================================================
   RENDER: BOARD VIEW
  ============================================================ */
  function renderBoard() {
   const container = document.getElementById('view-board');
   const board = getBoard(state.currentBoardId);
   if (!board) { container.innerHTML = '<p class="text-muted">Board not found.</p>'; return; }

   const fronter = getAlter(state.activeFronterId);
   const boardPosts = state.posts.filter(p => p.boardId === board.id);
   const isSearching = hasActivePostSearch();
   let postsToShow;
   if (isSearching) {
   // In search mode: flat list of matching posts (no threading), newest first
   postsToShow = filterPostsBySearch(boardPosts).sort((a,b) => b.timestamp - a.timestamp);
   } else {
   const topLevel = boardPosts
   .filter(p => !p.parentId)
   .sort((a,b) => {
   if (a.pinned !== b.pinned) return b.pinned ? 1 : -1;
   return b.timestamp - a.timestamp;
   });
   const repliesOf = (id) => boardPosts
   .filter(p => p.parentId === id)
   .sort((a,b) => a.timestamp - b.timestamp);
   postsToShow = buildThreadedPostList(topLevel, boardPosts);
   }

   const boardColor = board.color || '#7c6fcd';

   container.innerHTML = `
   <div style="background:${boardColor}18;border-radius:var(--radius-lg) var(--radius-lg) 0 0;border-bottom:3px solid ${boardColor};padding:18px 20px 14px;margin:-24px -24px 24px;">
   <div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap;">
   <div style="width:12px;height:12px;border-radius:50%;background:${boardColor};flex-shrink:0;"></div>
   <h1 style="flex:1">${esc(board.name)}</h1>
   <div class="board-header-actions-primary" style="display:flex;gap:8px;flex-wrap:wrap;">
   <button class="btn btn-ghost btn-sm ${hasActivePostSearch()?'':''}${postSearch.open?' btn-primary':''}" onclick="togglePostSearch()" title="Search posts">
    🔍 Search${hasActivePostSearch() ? ' ●' : ''}
   </button>
   <button class="btn btn-ghost btn-sm" onclick="openBoardModal('${esc(board.id)}')">Edit ${cap(t('board'))}</button>
   </div>
   <div class="board-header-actions-secondary" style="display:flex;gap:8px;flex-wrap:wrap;">
  <button
   class="btn btn-ghost btn-sm"
   onclick="archiveBoard('${board.id}')"
  >
   Archive
  </button>  <button class="btn btn-danger btn-sm" onclick="deleteBoard('${esc(board.id)}')">Delete</button>
   </div>
   </div>
   ${board.description ? `<p class="text-sm text-muted mt-1">${esc(board.description)}</p>` : ''}
   </div>

   ${postSearch.open ? renderPostSearchBar(board) : ''}

   ${fronter ? `
   <div class="compose-box">
   <div class="compose-header">
   ${alterAvatarHTML(fronter, 28, 'post-avatar')}
   <span class="compose-as">Posting as <strong style="color:${esc(fronter.color)}">${esc(fronter.name)}</strong></span>
   ${getFrontingIds().length > 1 ? `<span class="text-sm text-muted">· also ${t('fronting')}: ${getFrontingIds().filter(id=>id!==fronter.id).map(id=>esc((getAlter(id)||{}).name||'?')).join(', ')}</span>` : ''}
   </div>
   <textarea id="compose-input" placeholder="Write a ${t('post')}..." rows="3"></textarea>
   <div id="compose-img-stage" class="compose-img-stage"></div>
   <input type="file" id="compose-img-file" accept="image/*" multiple class="hidden" onchange="handleComposeImagesSelected(event)" />
   <div class="compose-footer">
   <div class="compose-footer-left">
   <button type="button" class="img-upload-btn" onclick="document.getElementById('compose-img-file').click()" title="Add image(s)">📷 Add image</button>
   </div>
   <button class="btn btn-primary btn-sm" onclick="submitPost()">Post</button>
   </div>
   </div>
   ` : `
   <div class="card card-sm mb-2" style="text-align:center;color:var(--text-2);font-size:0.85rem;">
   Select who is ${t('fronting')} to post a message.
   </div>
   `}

   ${!postsToShow.length ? `
   <div class="empty-state">
   <div class="empty-icon">◈</div>
   <div class="empty-title">${isSearching ? 'No matching posts' : `No ${t('posts')} yet`}</div>
   <div class="empty-desc">${isSearching ? 'Try adjusting your search filters.' : (fronter ? 'Be the first to post something.' : `Set who is ${t('fronting')} and start posting.`)}</div>
   ${isSearching ? `<button class="btn btn-secondary btn-sm" onclick="clearPostSearch()">Clear search</button>` : ''}
   </div>
   ` : `
   ${isSearching ? `<div class="post-search-results-banner">Showing <strong>${postsToShow.length}</strong> matching ${postsToShow.length===1?t('post'):t('posts')} <button class="btn btn-ghost btn-sm" onclick="clearPostSearch()">Clear</button></div>` : ''}
   <div class="post-list">
   ${postsToShow.map(item => renderPost(item.post, item.depth)).join('')}
   </div>
   `}
   `;
   renderComposeImageStage();
  }

  /* ============================================================
   THREADED POST BUILDER
   Recursively builds a flat list of { post, depth } objects
   for Reddit-style nesting. Depth caps visual treatment at 3+.
  ============================================================ */
  function buildThreadedPostList(topLevelPosts, allBoardPosts) {
   const result = [];
   function walk(posts, depth) {
   posts.forEach(p => {
    result.push({ post: p, depth });
    const children = allBoardPosts
    .filter(c => c.parentId === p.id)
    .sort((a,b) => a.timestamp - b.timestamp);
    if (children.length) walk(children, depth + 1);
   });
   }
   walk(topLevelPosts, 0);
   return result;
  }

  // Renders a post's images. A single image is shown large; 2+ become a
  // horizontally scrollable little gallery so posts with several photos
  // don't blow up the feed's vertical rhythm.
  function renderPostGallery(p) {
   const images = Array.isArray(p.images) ? p.images.filter(Boolean) : [];
   if (!images.length) return '';
   const single = images.length === 1;
   return `
   <div class="post-gallery ${single ? 'single-image' : ''}">
   ${images.map((src) => `
   <div class="post-gallery-img-wrap" onclick="openImageLightbox('${src.replace(/'/g, "\\'")}')">
   <img src="${esc(src)}" alt="" loading="lazy" />
   </div>
   `).join('')}
   </div>
   ${!single ? `<div class="post-gallery-count">${images.length} images — swipe to see more</div>` : ''}
   `;
  }

  function renderPost(p, depth) {
   depth = depth || 0;
   const alter = getAlter(p.alterId);
   const name = alter ? alter.name : 'Unknown';
   const color = alter ? (alter.color || '#7c6fcd') : '#7c6fcd';
   const emoji = alter ? (alter.emoji || alter.name[0]) : '?';
   const pronouns = alter ? alter.pronouns : '';
   const compact = state.settings.compactPosts;
   const nestClass = depth === 0 ? 'post-nest-0' : depth === 1 ? 'post-nest-1' : depth === 2 ? 'post-nest-2' : depth === 3 ? 'post-nest-3' : 'post-nest-deep';
   const avatarSize = depth > 0 ? 26 : 32;
   const avatarSource = alter || { color, emoji, name, avatarUrl: '' };
     return `
   <div class="post ${p.pinned ? 'pinned' : ''} ${nestClass}" style="${p.pinned ? `border-color:${color};` : ''}${depth>0?'margin-top:6px;':''}">
   <div class="post-header">
   ${alterAvatarHTML(avatarSource, avatarSize, 'post-avatar')}
   <div class="post-meta">
   <div class="post-author" style="color:${esc(color)}">${esc(name)}${p.pinned ? ' <span class="post-pin-icon">📌</span>' : ''}${depth>0?` <span class="text-muted" style="font-weight:400;font-size:0.75rem;">↩ reply</span>`:''}</div>
   ${!compact && pronouns && state.settings.showPronouns ? `<div class="post-pronouns">${esc(pronouns)}</div>` : ''}
   </div>
   <span class="post-time">${fmt(p.timestamp)}${p.editedAt ? ' · <span class="text-muted italic">edited</span>' : ''}</span>
   </div>
   <div class="post-content">${esc(p.content)}</div>
   ${renderPostGallery(p)}
  <div class="post-actions">
   <button class="btn btn-ghost btn-sm"
   onclick="togglePin('${esc(p.id)}')">
   ${p.pinned ? 'Unpin' : 'Pin'}
   </button>

   <button class="btn btn-ghost btn-sm"
   onclick="openEditPostModal('${esc(p.id)}')">
   Edit
   </button>

   <div class="post-reactions">
   ${renderReactions(p)}

   <button
   class="reaction-chip reaction-add btn btn-primary btn-sm"
   onclick="showReactionPicker('${p.id}')"
   >
   +
   </button>
  </div>

   <button class="btn btn-ghost btn-sm"
   style="color:#ef4444"
   onclick="deletePost('${esc(p.id)}')">
   Delete
   </button>
   <button class="btn btn-ghost btn-sm" 
   onclick="openReplyComposer('${esc(p.id)}','${esc(name)}');">
   ↩ Reply
   </button>
  </div>
   </div>
   `;
  }
  let currentReplyParentId = null;

  // Images the user has picked in the composer but not yet posted.
  // Cleared on successful post, on reply-cancel, and whenever the board re-renders.
  let composeStagedImages = [];

  function handleComposeImagesSelected(event) {
   const files = Array.from(event.target.files || []);
   event.target.value = '';
   if (!files.length) return;
   Promise.all(files.map(f => readImageFileAsDataURL(f).catch(() => null)))
   .then(results => {
   const ok = results.filter(Boolean);
   if (ok.length < results.length) showToast('One or more files could not be added.', 3500);
   composeStagedImages = composeStagedImages.concat(ok);
   renderComposeImageStage();
   });
  }

  function removeComposeStagedImage(idx) {
   composeStagedImages.splice(idx, 1);
   renderComposeImageStage();
  }

  function renderComposeImageStage() {
   const stage = document.getElementById('compose-img-stage');
   if (!stage) return;
   stage.innerHTML = composeStagedImages.map((src, i) => `
   <div class="compose-img-thumb">
   <img src="${esc(src)}" alt="" />
   <button type="button" class="compose-img-remove" onclick="removeComposeStagedImage(${i})" title="Remove">✕</button>
   </div>
   `).join('');
  }

  // Post search state
  let postSearch = { query: '', alterId: '', dateFrom: '', dateTo: '', open: false };

function openReplyComposer(parentId, parentAuthor) {
    currentReplyParentId = parentId;

    const composeBox = document.querySelector('.compose-box');
    if (!composeBox) {
        alert('Set who is fronting before replying.');
        return;
    }

    const composerInput = document.getElementById('compose-input');
    if (composerInput) {
        composerInput.focus();
        composerInput.placeholder = `Replying to ${parentAuthor}...`;
    }

    // Show reply context banner inside compose box
    let banner = document.getElementById('reply-banner');
    if (!banner) {
        banner = document.createElement('div');
        banner.id = 'reply-banner';
        banner.style.cssText = 'font-size:0.82rem;color:var(--text-2);padding:4px 0 6px;display:flex;align-items:center;gap:8px;';
        composeBox.insertBefore(banner, composerInput);
    }
    banner.innerHTML = `↩ Replying to <strong>${esc(parentAuthor)}</strong> <button class="reply-cancel-btn" onclick="cancelReply()">✕ Cancel</button>`;

    composeBox.scrollIntoView({ behavior: 'smooth' });
}

function cancelReply() {
    currentReplyParentId = null;
    const banner = document.getElementById('reply-banner');
    if (banner) banner.remove();
    const input = document.getElementById('compose-input');
    if (input) { input.placeholder = `Write a post...`; input.focus(); }
}

  function showReactionPicker(postId) {
   const emojis = [
   '❤️',
   '😂',
   '⭐',
   '🫂',
   '😭',
   '🔥',
   '👍',
   '👎'
   ];

   showModal(`
   <div class="modal-header">
   <h2>Add reaction</h2>
   <button class="btn btn-ghost btn-icon" onclick="closeModal()">✕</button>
   </div>
   <div class="modal-body">
   <div class="reaction-picker-grid">
   ${emojis.map(e => `<button class="reaction-picker-btn" onclick="toggleReaction('${postId}','${e}');closeModal();">${e}</button>`).join('')}
   </div>
   </div>
   `);
  }function renderReactions(post) {
   if (!post.reactions)
   post.reactions = {};

   return Object.entries(post.reactions)
   .map(([emoji, users]) => `
   <button
   class="reaction-chip"
   onclick="toggleReaction('${post.id}','${emoji}')"
   >
   ${emoji} ${users.length}
   </button>
   `)
   .join('');
  }
  function toggleReaction(postId, emoji) {
   const post =
   state.posts.find(p => p.id === postId);

   if (!post)
   return;

   if (!post.reactions)
   post.reactions = {};

   if (!post.reactions[emoji])
   post.reactions[emoji] = [];

   const users =
   post.reactions[emoji];

   const idx =
   users.indexOf(state.activeFronterId);

   if (idx >= 0)
   users.splice(idx, 1);
   else
   users.push(state.activeFronterId);

   if (users.length === 0)
   delete post.reactions[emoji];

   saveState();
   renderBoard();
  }

  function submitPost() {
   const input = document.getElementById('compose-input');
   const content = input ? input.value.trim() : '';
   const images = composeStagedImages.slice();

   if (
   (!content && !images.length) ||
   !state.activeFronterId ||
   !state.currentBoardId
   ) {
   return;
   }

   const post = {
   id: uid(),
   boardId: state.currentBoardId,
   alterId: state.activeFronterId,
   content,
   images,
   timestamp: Date.now(),
   reactions: {},
   pinned: false,
   parentId: currentReplyParentId
   };

   state.posts.unshift(post);

   flagUnreadForBoard(state.currentBoardId, state.activeFronterId);
   markBoardSeen(state.currentBoardId);

   saveState();
   trackEvent('post_on_board', {
   has_images: images.length > 0,
   is_reply: !!post.parentId
   });

   input.value = '';
   input.placeholder = `Write a ${t('post')}...`;
   composeStagedImages = [];
   currentReplyParentId = null;
   const banner = document.getElementById('reply-banner');
   if (banner) banner.remove();

   renderBoard();
   renderSidebar();
  }

  function togglePin(id) {
   const p = state.posts.find(p => p.id === id);
   if (p) { p.pinned = !p.pinned; saveState(); renderBoard(); }
  }

  let editPostStagedImages = [];

  function openEditPostModal(id) {
   const p = state.posts.find(p => p.id === id);
   if (!p) return;
   editPostStagedImages = Array.isArray(p.images) ? p.images.slice() : [];
   showModal(`
   <div class="modal-header">
   <h2>Edit ${cap(t('post'))}</h2>
   <button class="btn btn-ghost btn-icon" onclick="closeModal()">✕</button>
   </div>
   <div class="modal-body">
   <div class="form-group">
   <textarea class="form-textarea" id="edit-post-content" style="min-height:120px">${esc(p.content)}</textarea>
   </div>
   <div class="form-group">
   <div id="edit-post-img-stage" class="compose-img-stage"></div>
   <div class="img-upload-row">
   <button type="button" class="img-upload-btn" onclick="document.getElementById('edit-post-img-file').click()">📷 Add image</button>
   </div>
   <input type="file" id="edit-post-img-file" accept="image/*" multiple class="hidden" onchange="handleEditPostImagesSelected(event)" />
   </div>
   </div>
   <div class="modal-footer">
   <button class="btn btn-secondary" onclick="closeModal()">Cancel</button>
   <button class="btn btn-primary" onclick="saveEditedPost('${esc(id)}')">Save</button>
   </div>
   `);
   const ta = document.getElementById('edit-post-content');
   if (ta) { ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); }
   renderEditPostImageStage();
  }

  function handleEditPostImagesSelected(event) {
   const files = Array.from(event.target.files || []);
   event.target.value = '';
   if (!files.length) return;
   Promise.all(files.map(f => readImageFileAsDataURL(f).catch(() => null)))
   .then(results => {
   const ok = results.filter(Boolean);
   if (ok.length < results.length) showToast('One or more files could not be added.', 3500);
   editPostStagedImages = editPostStagedImages.concat(ok);
   renderEditPostImageStage();
   });
  }

  function removeEditPostStagedImage(idx) {
   editPostStagedImages.splice(idx, 1);
   renderEditPostImageStage();
  }

  function renderEditPostImageStage() {
   const stage = document.getElementById('edit-post-img-stage');
   if (!stage) return;
   stage.innerHTML = editPostStagedImages.map((src, i) => `
   <div class="compose-img-thumb">
   <img src="${esc(src)}" alt="" />
   <button type="button" class="compose-img-remove" onclick="removeEditPostStagedImage(${i})" title="Remove">✕</button>
   </div>
   `).join('');
  }

  function saveEditedPost(id) {
   const p = state.posts.find(p => p.id === id);
   if (!p) return;
   const ta = document.getElementById('edit-post-content');
   const val = ta ? ta.value.trim() : '';
   const existingImages = Array.isArray(p.images) ? p.images : [];
   const imagesChanged = JSON.stringify(existingImages) !== JSON.stringify(editPostStagedImages);
   if (!val && !editPostStagedImages.length) { alert(`${cap(t('post'))} can't be empty.`); return; }
   if (val === p.content && !imagesChanged) { closeModal(); return; }
   p.content = val;
   p.images = editPostStagedImages.slice();
   p.editedAt = Date.now();
   saveState();
   closeModal();
   renderBoard();
   showToast(`${cap(t('post'))} updated`);
  }

  function deletePost(id) {
   if (!confirm('Delete this post?')) return;
   state.posts = state.posts.filter(p => p.id !== id);
   saveState(); renderBoard();
  }

  /* ============================================================
   RENDER: SETTINGS VIEW
  ============================================================ */
  function renderSettings() {
   const s = state.settings;
   const tm = state.terminology;
   const pk = state.pluralkit || {};

   const fontSwatches = FONT_OPTIONS.map(f =>
   `<span class="font-swatch ${s.font===f.id?'selected':''}" style="font-family:${f.stack}" onclick="changeSetting('font','${f.id}');renderSettings()">${f.label}</span>`
   ).join('');

   const sizeSwatches = SIZE_OPTIONS.map(f =>
   `<span class="size-swatch ${s.fontSize===f.id?'selected':''}" style="font-size:${f.px}" onclick="changeSetting('fontSize','${f.id}');renderSettings()">${f.label}</span>`
   ).join('');

   const lhSwatches = LINE_HEIGHT_OPTIONS.map(f =>
   `<span class="size-swatch ${s.lineHeight===f.id?'selected':''}" onclick="changeSetting('lineHeight','${f.id}');renderSettings()">${f.label}</span>`
   ).join('');

   const padSwatches = PADDING_OPTIONS.map(f =>
   `<span class="size-swatch ${(s.contentPadding||'normal')===f.id?'selected':''}" onclick="changeSetting('contentPadding','${f.id}');applyTheme();renderSettings()">${f.label}</span>`
   ).join('');

   const termFields = [
   ['alter','Singular term for a system member'],
   ['alters','Plural term for system members'],
   ['system','Term for the system as a whole'],
   ['fronting','Term for being active/present'],
   ['board','Singular term for a message board'],
   ['boards','Plural term for message boards'],
   ['post','Singular term for a message'],
   ['posts','Plural term for messages'],
   ['role','Label for a member\'s function'],
   ['pronouns','Label for pronoun field']
   ];

   // Tabs are grouped by intent rather than by feature area, so there are
   // fewer of them and each holds related settings together:
   //  - General        system info, alter cards, terminology
   //  - Appearance      theme, layout, text/accessibility
   //  - Data & Sync     export/import, share, PluralKit, danger zone
   const TABS = [
   ['general', 'General'],
   ['appearance', 'Appearance'],
   ['data', 'Data & Sync']
   ];
   // Guard against a stale/unknown tab (e.g. old saved value) so the page
   // always has something valid selected instead of rendering blank.
   if (!TABS.some(([id]) => id === currentSettingsTab)) currentSettingsTab = 'general';

   document.getElementById('view-settings').innerHTML = `
   <div class="page-header">
   <div class="page-title-dot"></div>
   <h1>Settings</h1>
   </div>

   <div class="tab-bar" id="settings-tabs">
   ${TABS.map(([id,label]) => `<button class="tab-btn ${currentSettingsTab===id?'active':''}" onclick="showSettingsTab('${id}',this)">${label}</button>`).join('')}
   </div>

   <!-- GENERAL -->
   <div id="stab-general" class="${currentSettingsTab==='general'?'':'hidden'}">
   <div class="settings-section">
   <h2>${cap(t('system'))} Info</h2>
   <p class="text-sm text-muted mb-2">Your ${t('system')} name, tag, and description now live on the <a href="#" onclick="navigate('system');return false;">${cap(t('system'))} page</a>, alongside PluralKit sync for those fields.</p>
   <div class="setting-row">
   <div><div class="setting-label">Show ${cap(t('pronouns'))}</div><div class="setting-desc">Display pronouns on posts and cards</div></div>
   <label class="toggle"><input type="checkbox" ${s.showPronouns?'checked':''} onchange="changeSetting('showPronouns',this.checked);renderAll()"><span class="toggle-slider"></span></label>
   </div>
   <div class="setting-row">
   <div><div class="setting-label">Show ${cap(t('role'))}</div><div class="setting-desc">Display role on alter cards</div></div>
   <label class="toggle"><input type="checkbox" ${s.showRole?'checked':''} onchange="changeSetting('showRole',this.checked);renderAll()"><span class="toggle-slider"></span></label>
   </div>
   <div class="setting-row">
   <div><div class="setting-label">Compact Posts</div><div class="setting-desc">Reduce post padding and hide extra info</div></div>
   <label class="toggle"><input type="checkbox" ${s.compactPosts?'checked':''} onchange="changeSetting('compactPosts',this.checked)"><span class="toggle-slider"></span></label>
   </div>
   <div class="setting-row">
   <div><div class="setting-label">Changing Main Affects History</div><div class="setting-desc">When ON, switching who ${t('posts')} are signed as (while the same group keeps ${t('fronting')}) starts a new front-history entry. When OFF, it just relabels the current one.</div></div>
   <label class="toggle"><input type="checkbox" ${s.mainChangeSplitsHistory?'checked':''} onchange="changeSetting('mainChangeSplitsHistory',this.checked)"><span class="toggle-slider"></span></label>
   </div>
   </div>

   <div class="settings-section">
   <h2>${cap(t('alter'))} Cards</h2>
   <div class="setting-row">
   <div><div class="setting-label">Simple ${cap(t('alter'))} Cards</div><div class="setting-desc">Store and show only name, icon, banner, and ${t('pronouns')} for each ${t('alter')}. Useful if you'd rather not keep extra information on record. Existing data for hidden fields is kept, just not shown.</div></div>
   <label class="toggle"><input type="checkbox" ${s.simpleAlterCards?'checked':''} onchange="changeSetting('simpleAlterCards',this.checked);renderAll()"><span class="toggle-slider"></span></label>
   </div>
   <div class="setting-row">
   <div><div class="setting-label">Hide ${cap(t('alters'))} in Groups</div><div class="setting-desc">Hide ${t('alters')} from the main ${t('alters')} view if they belong to one or more groups, to help keep large rosters organised. View them by opening the group instead.</div></div>
   <label class="toggle"><input type="checkbox" ${s.hideGroupedAlters?'checked':''} onchange="changeSetting('hideGroupedAlters',this.checked);renderAll()"><span class="toggle-slider"></span></label>
   </div>
   <div class="setting-row">
   <div><div class="setting-label">Show Proxy Tags</div><div class="setting-desc">Display proxy tags on ${t('alter')} cards on the ${t('alters')} page</div></div>
   <label class="toggle"><input type="checkbox" ${s.showProxyTagsOnCards!==false?'checked':''} onchange="changeSetting('showProxyTagsOnCards',this.checked);renderAll()"><span class="toggle-slider"></span></label>
   </div>
   </div>

   <div class="settings-section">
   <h2>Custom Terminology</h2>
   <p class="text-sm text-muted mb-2">Customise the language Paracosm uses throughout the app.</p>
   ${termFields.map(([key, desc]) => `
   <div class="setting-row">
   <div>
   <div class="setting-label">${cap(key)}</div>
   <div class="setting-desc">${desc}</div>
   </div>
   <div class="setting-control" style="width:140px">
   <input class="form-input" value="${esc(tm[key]||DEFAULT_TERMINOLOGY[key])}"
   placeholder="${DEFAULT_TERMINOLOGY[key]}"
   onchange="state.terminology['${key}']=this.value;saveState();renderAll()" style="width:100%" />
   </div>
   </div>
   `).join('')}
   <div class="mt-2">
   <button class="btn btn-secondary btn-sm" onclick="resetTerminology()">Reset to defaults</button>
   </div>
   </div>
   </div>

   <!-- APPEARANCE -->
   <div id="stab-appearance" class="${currentSettingsTab==='appearance'?'':'hidden'}">
   <div class="settings-section">
   <h2>Theme &amp; Layout</h2>
   <div class="setting-row">
   <div><div class="setting-label">Dark Mode</div><div class="setting-desc">Switch to a darker interface</div></div>
   <label class="toggle"><input type="checkbox" ${s.darkMode?'checked':''} onchange="changeSetting('darkMode',this.checked);applyTheme()"><span class="toggle-slider"></span></label>
   </div>
   <div class="setting-row">
   <div><div class="setting-label">Default Page</div><div class="setting-desc">The page that loads when you open the app</div></div>
   <select class="form-select" onchange="changeSetting('defaultPage',this.value)">
   <option value="dashboard" ${s.defaultPage==='dashboard'?'selected':''}>Dashboard</option>
   <option value="alters" ${s.defaultPage==='alters'||!s.defaultPage?'selected':''}>${cap(t('alters'))}</option>
   <option value="front" ${s.defaultPage==='front'?'selected':''}>${cap(t('fronting'))} History</option>
   <option value="settings" ${s.defaultPage==='settings'?'selected':''}>Settings</option>
   </select>
   </div>
   <div class="setting-row">
   <div><div class="setting-label">Mobile Dashboard Columns</div><div class="setting-desc">Number of columns for dashboard widgets on mobile screens</div></div>
   <select class="form-select" onchange="changeSetting('mobileDashboardColumns',parseInt(this.value));renderDashboard()">
   <option value="1" ${(s.mobileDashboardColumns||2)===1?'selected':''}>1 Column</option>
   <option value="2" ${(s.mobileDashboardColumns||2)===2?'selected':''}>2 Columns</option>
   </select>
   </div>
   </div>

   <div class="settings-section">
   <h2>Default Accent Colour</h2>
   <p class="text-sm text-muted mb-2">This is overridden by the fronting ${t('alter')}'s colour.</p>
   <div class="color-presets" id="default-presets">
   ${PRESET_COLORS.map(c=>`<div class="color-preset" style="background:${c}" onclick="setDefaultAccent('${c}')" title="${c}"></div>`).join('')}
   </div>
   </div>

   <div class="settings-section">
   <h2>Text &amp; Font</h2>
   <div class="form-group">
   <div class="form-label">Font Family</div>
   <div>${fontSwatches}</div>
   </div>
   <div class="form-group">
   <div class="form-label">Text Size</div>
   <div>${sizeSwatches}</div>
   </div>
   <div class="form-group">
   <div class="form-label">Line Spacing</div>
   <div>${lhSwatches}</div>
   </div>
   <div class="form-group">
   <div class="form-label">Content Padding</div>
   <div>${padSwatches}</div>
   <div class="form-hint">Controls how much breathing room cards, posts, and the main area get.</div>
   </div>
   </div>

   <div class="settings-section">
   <h2>Motion &amp; Contrast</h2>
   <div class="setting-row">
   <div><div class="setting-label">Reduce Motion</div><div class="setting-desc">Disables transitions and animations</div></div>
   <label class="toggle"><input type="checkbox" ${s.reducedMotion?'checked':''} onchange="changeSetting('reducedMotion',this.checked);applyTheme()"><span class="toggle-slider"></span></label>
   </div>
   <div class="setting-row">
   <div><div class="setting-label">High Contrast</div><div class="setting-desc">Stronger borders for easier visibility</div></div>
   <label class="toggle"><input type="checkbox" ${s.highContrast?'checked':''} onchange="changeSetting('highContrast',this.checked);applyTheme()"><span class="toggle-slider"></span></label>
   </div>
   </div>
   </div>

   <!-- DATA & SYNC -->
   <div id="stab-data" class="${currentSettingsTab==='data'?'':'hidden'}">
   <div class="settings-section">
   <h2>Backup: Export &amp; Import</h2>
   <p class="text-sm text-muted mb-2">All your data is stored in your browser. Export a full JSON backup to keep it safe or move it to another browser.</p>
   <p class="text-sm mb-2">Last backup: <strong>${state.lastBackupAt ? fmt(state.lastBackupAt) : 'Never'}</strong></p>
   <div class="flex gap-2" style="flex-wrap:wrap">
   <button class="btn btn-primary" onclick="exportData()">
   <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7,10 12,15 17,10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
   Export Full Backup
   </button>
   <button class="btn btn-secondary" onclick="document.getElementById('import-input').click()">
   <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17,8 12,3 7,8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
   Import Full Backup
   </button>
   <input type="file" id="import-input" accept=".json" class="hidden" onchange="importData(event)" />
   </div>
   </div>

   <div class="settings-section">
   <h2>Share a Read-Only Copy</h2>
   <p class="text-sm text-muted mb-2">Pick exactly which data to share — ${t('alters')}, ${t('posts')}, relationships, and more — and export it to a file. Whoever opens that file in Paracosm sees a locked, read-only view of just what you chose to share; they can't edit it, and it never touches your live data.</p>
   <div class="flex gap-2" style="flex-wrap:wrap">
   <button class="btn btn-primary" onclick="openShareExportModal()">
   <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.6" y1="10.6" x2="15.4" y2="6.4"/><line x1="8.6" y1="13.4" x2="15.4" y2="17.6"/></svg>
   Create Shared File…
   </button>
   <button class="btn btn-secondary" onclick="document.getElementById('shared-import-input').click()">
   <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="M12 19V5"/><path d="M5 12l7-7 7 7"/><rect x="4" y="19" width="16" height="2"/></svg>
   Open Shared File…
   </button>
   <input type="file" id="shared-import-input" accept=".json" class="hidden" onchange="openSharedFile(event)" />
   </div>
   </div>

   <div class="settings-section">
   <h2>PluralKit Sync</h2>
   ${pk.token ? `
   <div class="setting-row">
   <div>
   <div class="setting-label">✅ Connected</div>
   <div class="setting-desc">Linked to <strong>${esc(pk.systemName || pk.systemId || '')}</strong>${pk.systemId ? ' (' + esc(pk.systemId) + ')' : ''}</div>
   </div>
   <div class="setting-control">
   <button class="btn btn-secondary btn-sm" onclick="pkDisconnect()">Disconnect</button>
   </div>
   </div>
   ` : `
   <p class="text-sm text-muted mb-2">Paste your PluralKit <strong>system token</strong> below to push and pull your ${t('alters')} and ${t('fronting')} history with PluralKit.</p>
   <p class="text-sm text-muted mb-2">Don't have a token? Send <code>pk;token</code> to the PluralKit bot in a Discord DM and it'll send one back. The token is saved only in this browser (same as the rest of your Paracosm data) and is only ever sent to <code>api.pluralkit.me</code>.</p>
   <div class="form-group">
   <label class="form-label">System token</label>
   <div style="display:flex;gap:8px;">
   <input class="form-input" id="pk-token-input" type="password" autocomplete="off" placeholder="paste your token here" onkeydown="if(event.key==='Enter')pkConnect()" />
   <button class="btn btn-ghost btn-icon" type="button" onclick="pkToggleTokenVisibility()" title="Show/hide token">👁</button>
   </div>
   </div>
   <button class="btn btn-primary" id="pk-connect-btn" type="button" onclick="pkConnect()">Connect</button>
   `}
   <div class="text-sm text-muted mt-2" id="pk-status-line"></div>
   ${pk.token ? `
   <div class="mt-2">
   <div class="setting-row">
   <div>
    <div class="setting-label">Append pronouns to display name</div>
    <div class="setting-desc">When pushing, formats the PluralKit display name as <strong>Name (pronouns)</strong> — e.g. Ezra (he/him). Only affects the PluralKit display name; local data is unchanged.</div>
   </div>
   <label class="toggle">
    <input type="checkbox" ${pk.appendPronounsToDisplayName ? 'checked' : ''} onchange="state.pluralkit.appendPronounsToDisplayName=this.checked;saveState();">
    <span class="toggle-slider"></span>
   </label>
   </div>
   <p class="text-sm text-muted mb-1 mt-2">${cap(t('alters'))} are matched to PluralKit members by ID once synced, so repeated pushes/pulls update the same record instead of duplicating it.</p>
   <div class="flex gap-2" style="flex-wrap:wrap;margin-top:6px;">
   <button class="btn btn-secondary" onclick="pkPushAlters()">⤴ Push ${cap(t('alters'))}</button>
   <button class="btn btn-secondary" onclick="pkPullAlters()">⤵ Pull ${cap(t('alters'))}</button>
   <button class="btn btn-secondary" onclick="pkPushCurrentFront()">⤴ Push current ${t('fronting')}</button>
   <button class="btn btn-secondary" onclick="pkPushFrontHistory()">⤴ Push all unsynced history</button>
   <button class="btn btn-secondary" onclick="pkPullFrontHistory()">⤵ Pull history</button>
   </div>
   <p class="text-sm text-muted mt-2">Last pushed: <strong>${pk.lastPushedAt ? fmt(pk.lastPushedAt) : 'Never'}</strong> &nbsp;·&nbsp; Last pulled: <strong>${pk.lastPulledAt ? fmt(pk.lastPulledAt) : 'Never'}</strong></p>
   <p class="text-sm text-muted mt-1">Deleting an ${t('alter')} or front-history entry in Paracosm never deletes anything on PluralKit — sync only ever adds or updates, in whichever direction you click.</p>
   </div>
   ` : ''}
   </div>

   <div class="settings-section">
   <h2>Import from Other Apps</h2>
   <p class="text-sm text-muted mb-2">Bring member data in from another plural-tracking app. Choose exactly which fields to bring across — nothing is overwritten unless you tick it.</p>
   <div class="flex gap-2" style="flex-wrap:wrap">
   <button class="btn btn-secondary" onclick="document.getElementById('sp-import-input').click()">
   <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17,8 12,3 7,8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
   Import from Simply Plural
   </button>
   <input type="file" id="sp-import-input" accept=".json" class="hidden" onchange="openSpImportModal(event)" />
   <button class="btn btn-secondary" onclick="document.getElementById('ps-import-input').click()">
   <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17,8 12,3 7,8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
   Import from Pluralspace
   </button>
   <input type="file" id="ps-import-input" accept=".json" class="hidden" onchange="openPsImportModal(event)" />
   </div>
   </div>

   <div class="settings-section">
   <h2>Danger Zone</h2>
   <div class="card" style="border-color:#ef444440;background:#ef444408;">
   <p class="text-sm mb-2" style="color:#ef4444">Permanently delete all data. This cannot be undone.</p>
   <button class="btn btn-danger btn-sm" onclick="clearAllData()">Clear All Data</button>
   </div>
   </div>
   </div>
   `;
  }

  function showSettingsTab(tab, btn) {
   currentSettingsTab = tab;
   ['general','appearance','data'].forEach(t => {
   const el = document.getElementById('stab-'+t);
   if (el) el.classList.toggle('hidden', t !== tab);
   });
   document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
   if (btn) btn.classList.add('active');
  }

  function changeSetting(key, val) {
   state.settings[key] = val;
   saveState();
   applyTheme();
  }

  function toggleMobileDashboardColumns() {
   state.settings.mobileDashboardColumns = (state.settings.mobileDashboardColumns||2) === 1 ? 2 : 1;
   saveState();
   renderDashboard();
  }

  function setDefaultAccent(color) {
   // Only applies if no fronter
   if (!state.activeFronterId) {
   document.documentElement.style.setProperty('--accent', color);
   document.documentElement.style.setProperty('--accent-text', accentText(color));
   document.documentElement.style.setProperty('--accent-dim', color+'28');
   }
   document.querySelectorAll('#default-presets .color-preset').forEach(el => {
   el.classList.toggle('selected', el.style.background === color || el.getAttribute('style').includes(color));
   });
  }

  function resetTerminology() {
   if (!confirm('Reset all terminology to defaults?')) return;
   state.terminology = { ...DEFAULT_TERMINOLOGY };
   saveState(); renderAll();
  }

  /* ============================================================
   PLURALKIT INTEGRATION
   Talks directly to the PluralKit v2 API so a system token entered
   in Settings can push/pull alters and front history. The token is
   stored the same way as everything else in Paracosm (localStorage,
   this browser only) and is only ever sent to api.pluralkit.me.
  ============================================================ */
  const PK_API_BASE = 'https://api.pluralkit.me/v2';
  let pkBusy = false;

  function pkConfigured() { return !!(state.pluralkit && state.pluralkit.token); }

  async function pkFetch(path, opts) {
   opts = opts || {};
   const headers = { 'Authorization': state.pluralkit.token };
   if (opts.body) headers['Content-Type'] = 'application/json';
   let res;
   try {
   res = await fetch(PK_API_BASE + path, {
    method: opts.method || 'GET',
    headers,
    body: opts.body ? JSON.stringify(opts.body) : undefined
   });
   } catch (networkErr) {
   throw new Error('Could not reach the PluralKit API. Check your connection.');
   }
   if (res.status === 204) return null;
   const text = await res.text();
   let data = null;
   if (text) { try { data = JSON.parse(text); } catch(e) { data = text; } }
   if (!res.ok) {
   const msg = (data && data.message) ? data.message : (res.status + ' ' + res.statusText);
   const err = new Error(msg);
   err.status = res.status;
   throw err;
   }
   return data;
  }

  function pkFriendlyError(err) {
   if (err.status === 401 || err.status === 403) return 'That token was rejected. Double-check it and try again.';
   if (err.status === 429) return 'Rate limited by PluralKit. Wait a moment and try again.';
   if (err.status === 404) return 'Not found.';
   return err.message || 'Something went wrong.';
  }

  function pkDelay() { return new Promise(r => setTimeout(r, 350)); }

  function pkProxyTagsFromApi(tags) {
   return Array.isArray(tags) ? tags.map(tg => ({ prefix: tg.prefix || '', suffix: tg.suffix || '' })) : [];
  }

  function setPkStatus(msg) {
   const el = document.getElementById('pk-status-line');
   if (el) el.textContent = msg || '';
  }

  function pkToggleTokenVisibility() {
   const inp = document.getElementById('pk-token-input');
   if (!inp) return;
   inp.type = inp.type === 'password' ? 'text' : 'password';
  }

  async function pkConnect() {
   const tokenEl = document.getElementById('pk-token-input');
   const tok = tokenEl ? tokenEl.value.trim() : '';
   if (!tok) { showToast('Enter your PluralKit token first.'); return; }
   const btn = document.getElementById('pk-connect-btn');
   if (btn) { btn.disabled = true; btn.textContent = 'Connecting…'; }
   const prevToken = state.pluralkit.token;
   state.pluralkit.token = tok;
   try {
   const sys = await pkFetch('/systems/@me');
   state.pluralkit.systemId = sys.id;
   state.pluralkit.systemName = sys.name || sys.id;
   saveState();
   showToast('Connected to PluralKit as ' + (sys.name || sys.id) + '.');
   } catch (err) {
   state.pluralkit.token = prevToken;
   showToast('PluralKit: ' + pkFriendlyError(err), 4200);
   } finally {
   if (btn) { btn.disabled = false; btn.textContent = 'Connect'; }
   renderSettings();
   }
  }

  function pkDisconnect() {
   if (!confirm('Disconnect from PluralKit? This only removes the saved token from this browser — nothing on PluralKit itself is changed or deleted.')) return;
   state.pluralkit = { token:'', systemId:null, systemName:null, lastPushedAt:null, lastPulledAt:null };
   saveState();
   renderSettings();
   showToast('Disconnected from PluralKit.');
  }

  /* ---- system details <-> PluralKit ---- */

  async function pkPushSystemInfo() {
   if (!pkConfigured()) { showToast('Connect to PluralKit first.'); return; }
   if (pkBusy) return;
   pkBusy = true;
   setPkStatus('Pushing system details…');
   try {
   const sys = await pkFetch('/systems/@me', {
    method: 'PATCH',
    body: {
    name: state.systemName || null,
    description: state.systemDescription || null,
    tag: state.systemTag || null
    }
   });
   state.pluralkit.systemName = sys.name || sys.id;
   state.pluralkit.lastPushedAt = Date.now();
   saveState();
   showToast('System details pushed to PluralKit.');
   trackEvent('sync_to_pluralkit', { direction: 'push', target: 'system_info' });
   } catch (err) {
   showToast('PluralKit: ' + pkFriendlyError(err), 4200);
   trackEvent('sync_to_pluralkit_failed', { direction: 'push', target: 'system_info' });
   } finally {
   pkBusy = false;
   setPkStatus('');
   renderSystem();
   }
  }

  async function pkPullSystemInfo() {
   if (!pkConfigured()) { showToast('Connect to PluralKit first.'); return; }
   if (pkBusy) return;
   if (!confirm('Pull system details from PluralKit? This will overwrite the name, tag, and description currently saved here.')) return;
   pkBusy = true;
   setPkStatus('Pulling system details…');
   try {
   const sys = await pkFetch('/systems/@me');
   state.systemName = sys.name || state.systemName;
   state.systemDescription = sys.description || '';
   state.systemTag = sys.tag || '';
   state.pluralkit.systemName = sys.name || sys.id;
   state.pluralkit.lastPulledAt = Date.now();
   saveState();
   showToast('System details pulled from PluralKit.');
   trackEvent('sync_to_pluralkit', { direction: 'pull', target: 'system_info' });
   } catch (err) {
   showToast('PluralKit: ' + pkFriendlyError(err), 4200);
   trackEvent('sync_to_pluralkit_failed', { direction: 'pull', target: 'system_info' });
   } finally {
   pkBusy = false;
   setPkStatus('');
   renderSystem();
   renderAll();
   }
  }

  /* ---- alters <-> PluralKit members ---- */

  async function pkPushAlters() {
   if (!pkConfigured()) { showToast('Connect to PluralKit first.'); return; }
   if (pkBusy) return;
   pkBusy = true;
   setPkStatus('Pushing ' + t('alters') + '…');
   let created = 0, updated = 0, failed = 0;
   const appendPronouns = !!(state.pluralkit && state.pluralkit.appendPronounsToDisplayName);
   try {
   for (const a of state.alters) {
    // Build the PK display name. Strip any previously-appended " (pronouns)"
    // suffix first so repeated pushes don't stack them.
    const PRONOUN_SUFFIX_RE = /\s*\([^)]+\)\s*$/;
    let baseName = (a.displayName && a.displayName.trim()) ? a.displayName.trim() : a.name;
    baseName = baseName.replace(PRONOUN_SUFFIX_RE, '').trim(); // strip old suffix if any
    let displayName = (a.displayName && a.displayName.trim()) ? a.displayName.trim().replace(PRONOUN_SUFFIX_RE, '').trim() : null;
    if (appendPronouns && a.pronouns && a.pronouns.trim()) {
    displayName = `${baseName} (${a.pronouns.trim()})`;
    }
    const payload = {
    name: a.name,
    display_name: displayName,
    pronouns: a.pronouns || null,
    color: /^#?[0-9a-fA-F]{6}$/.test(a.color || '') ? a.color.replace('#','').toLowerCase() : null,
    description: a.notes || null,
    avatar_url: a.avatarUrl || null,
    banner: a.banner || null,
    birthday: a.birthday || null,
    proxy_tags: (a.proxyTags || []).map(tg => ({ prefix: tg.prefix || null, suffix: tg.suffix || null })),
    keep_proxy: !!a.keepProxy
    };
    try {
    if (a.pkId) {
     await pkFetch('/members/' + a.pkId, { method:'PATCH', body:payload });
     updated++;
    } else {
     const m = await pkFetch('/members', { method:'POST', body:payload });
     a.pkId = m.id;
     created++;
    }
    } catch (err) { failed++; }
    saveState();
    await pkDelay();
   }
   state.pluralkit.lastPushedAt = Date.now();
   saveState();
   showToast(`Pushed ${t('alters')}: ${created} created, ${updated} updated${failed ? ', ' + failed + ' failed' : ''}.`, 4200);
   trackEvent('sync_to_pluralkit', { direction: 'push', target: 'alters', created, updated, failed });
   } finally {
   pkBusy = false;
   setPkStatus('');
   renderSettings();
   }
  }

  async function pkPullAlters() {
   if (!pkConfigured()) { showToast('Connect to PluralKit first.'); return; }
   if (pkBusy) return;
   pkBusy = true;
   setPkStatus('Pulling ' + t('alters') + '…');
   try {
   const pkMembers = await pkFetch('/systems/@me/members');
   let created = 0, updated = 0;
   pkMembers.forEach(m => {
    const local = state.alters.find(a => a.pkId === m.id);
    if (local) {
    local.name = m.name || local.name;
    if (m.pronouns) local.pronouns = m.pronouns;
    if (m.color) local.color = '#' + m.color;
    if (m.description) local.notes = m.description;
    local.displayName = m.display_name || '';
    local.avatarUrl = m.avatar_url || '';
    local.banner = m.banner || '';
    local.birthday = m.birthday || '';
    local.proxyTags = pkProxyTagsFromApi(m.proxy_tags);
    local.keepProxy = !!m.keep_proxy;
    updated++;
    } else {
    state.alters.push({
     id: uid(), pkId: m.id, name: m.name || 'Unnamed', displayName: m.display_name || '', pronouns: m.pronouns || '', role: '',
     color: m.color ? ('#' + m.color) : PRESET_COLORS[Math.floor(Math.random()*PRESET_COLORS.length)],
     emoji: '', avatarUrl: m.avatar_url || '', banner: m.banner || '', birthday: m.birthday || '',
     proxyTags: pkProxyTagsFromApi(m.proxy_tags), keepProxy: !!m.keep_proxy,
     notes: m.description || '', fieldValues: {}, createdAt: Date.now()
    });
    created++;
    }
   });
   state.pluralkit.lastPulledAt = Date.now();
   saveState();
   renderAll();
   showToast(`Pulled ${t('alters')}: ${created} new, ${updated} updated.`, 4200);
   trackEvent('sync_to_pluralkit', { direction: 'pull', target: 'alters', created, updated });
   } catch (err) {
   showToast('PluralKit: ' + pkFriendlyError(err), 4200);
   trackEvent('sync_to_pluralkit_failed', { direction: 'pull', target: 'alters' });
   } finally {
   pkBusy = false;
   setPkStatus('');
   renderSettings();
   }
  }

  /* ---- fronting / switches ---- */

  function pkMappedMemberIds(alterIds) {
   return (alterIds || []).map(id => { const a = getAlter(id); return a && a.pkId; }).filter(Boolean);
  }

  async function pkPushEntryAsSwitch(entry) {
   const members = pkMappedMemberIds(entry.alterIds);
   const sw = await pkFetch('/systems/@me/switches', {
   method: 'POST',
   body: { timestamp: new Date(entry.startTime).toISOString(), members }
   });
   entry.pkSwitchId = sw.id;
   return sw;
  }

  async function pkPushCurrentFront() {
   if (!pkConfigured()) { showToast('Connect to PluralKit first.'); return; }
   const open = state.frontHistory.find(e => e.endTime == null);
   if (!open) { showToast('No one is currently logged as ' + t('fronting') + '.'); return; }
   if (pkBusy) return;
   pkBusy = true;
   setPkStatus('Pushing current ' + t('fronting') + '…');
   try {
   await pkPushEntryAsSwitch(open);
   state.pluralkit.lastPushedAt = Date.now();
   saveState();
   showToast('Current ' + t('fronting') + ' pushed to PluralKit.');
   trackEvent('sync_to_pluralkit', { direction: 'push', target: 'current_front' });
   } catch (err) {
   showToast('PluralKit: ' + pkFriendlyError(err), 4200);
   trackEvent('sync_to_pluralkit_failed', { direction: 'push', target: 'current_front' });
   } finally {
   pkBusy = false;
   setPkStatus('');
   renderSettings();
   }
  }

  async function pkPushFrontHistory() {
   if (!pkConfigured()) { showToast('Connect to PluralKit first.'); return; }
   if (pkBusy) return;
   const unsynced = state.frontHistory.filter(e => !e.pkSwitchId).sort((a,b) => a.startTime - b.startTime);
   if (!unsynced.length) { showToast('Front history is already up to date with PluralKit.'); return; }
   pkBusy = true;
   setPkStatus(`Pushing ${unsynced.length} front history entries…`);
   let ok = 0, failed = 0;
   try {
   for (const entry of unsynced) {
    try { await pkPushEntryAsSwitch(entry); ok++; }
    catch (err) { failed++; }
    saveState();
    await pkDelay();
   }
   state.pluralkit.lastPushedAt = Date.now();
   saveState();
   showToast(`Pushed ${ok} front history entries${failed ? ', ' + failed + ' failed' : ''}.`, 4200);
   trackEvent('sync_to_pluralkit', { direction: 'push', target: 'front_history', ok, failed });
   } finally {
   pkBusy = false;
   setPkStatus('');
   renderSettings();
   }
  }

  async function pkPullFrontHistory() {
   if (!pkConfigured()) { showToast('Connect to PluralKit first.'); return; }
   if (pkBusy) return;
   pkBusy = true;
   setPkStatus('Pulling front history…');
   try {
   // Make sure every PluralKit member has a local alter to resolve switch
   // members against — auto-creates any that are missing.
   const pkMembers = await pkFetch('/systems/@me/members');
   pkMembers.forEach(m => {
    if (!state.alters.some(a => a.pkId === m.id)) {
    state.alters.push({
     id: uid(), pkId: m.id, name: m.name || 'Unnamed', displayName: m.display_name || '', pronouns: m.pronouns || '', role: '',
     color: m.color ? ('#' + m.color) : PRESET_COLORS[Math.floor(Math.random()*PRESET_COLORS.length)],
     emoji: '', avatarUrl: m.avatar_url || '', banner: m.banner || '', birthday: m.birthday || '',
     proxyTags: pkProxyTagsFromApi(m.proxy_tags), keepProxy: !!m.keep_proxy,
     notes: m.description || '', fieldValues: {}, createdAt: Date.now()
    });
    }
   });

   let switches = [];
   let before = null;
   for (let page = 0; page < 50; page++) {
    const qs = before ? ('?before=' + encodeURIComponent(before)) : '';
    const batch = await pkFetch('/systems/@me/switches' + qs);
    if (!batch || !batch.length) break;
    switches = switches.concat(batch);
    before = batch[batch.length - 1].timestamp;
    if (batch.length < 100) break;
   }

   // PluralKit returns switches newest-first. Each entry's end time is the
   // start time of the switch immediately before it in this list (i.e. the
   // next one chronologically) — the most recent switch has no end time.
   let imported = 0, skipped = 0;
   for (let i = 0; i < switches.length; i++) {
    const sw = switches[i];
    if (state.frontHistory.some(e => e.pkSwitchId === sw.id)) { skipped++; continue; }
    const alterIds = (sw.members || []).map(mid => {
    const a = state.alters.find(x => x.pkId === mid);
    return a ? a.id : null;
    }).filter(Boolean);
    const startTime = new Date(sw.timestamp).getTime();
    const endTime = i === 0 ? null : new Date(switches[i-1].timestamp).getTime();
    state.frontHistory.push({
    id: uid(), pkSwitchId: sw.id, alterIds, mainId: alterIds[0] || null,
    startTime, endTime, notes: '', createdAt: Date.now()
    });
    imported++;
   }

   // Only take over "who's currently fronting" if nothing is set locally —
   // never silently clobber a live local session.
   if (imported && switches.length && !state.activeFronterIds.length) {
    const latest = switches[0];
    const latestIds = (latest.members || []).map(mid => {
    const a = state.alters.find(x => x.pkId === mid);
    return a ? a.id : null;
    }).filter(Boolean);
    state.activeFronterIds = latestIds;
    state.activeFronterId = latestIds[0] || null;
    applyTheme();
   }

   state.pluralkit.lastPulledAt = Date.now();
   saveState();
   renderAll();
   showToast(`Pulled front history: ${imported} new entries${skipped ? ', ' + skipped + ' already synced' : ''}.`, 4200);
   } catch (err) {
   showToast('PluralKit: ' + pkFriendlyError(err), 4200);
   } finally {
   pkBusy = false;
   setPkStatus('');
   renderSettings();
   }
  }

  // One-click sidebar shortcut so people don't have to dig into Settings
  // every time. Chains the same push/pull operations available individually
  // on the PluralKit settings tab — each one only ever creates or updates,
  // never deletes, and skips anything already in sync, so it's safe to run
  // repeatedly back-to-back like this.
  async function pkQuickSync() {
   if (!pkConfigured()) {
   navigate('settings');
   setTimeout(() => {
    const btn = document.querySelector('.tab-btn[onclick*="pluralkit"]');
    showSettingsTab('pluralkit', btn);
   }, 30);
   showToast('Connect to PluralKit first, then try Sync again.', 4000);
   return;
   }
   if (pkBusy) { showToast('A sync is already in progress…'); return; }
   showToast('Syncing with PluralKit…', 2200);
   trackEvent('sync_to_pluralkit_quick_sync_started');
   await pkPushAlters();
   await pkPullAlters();
   await pkPushCurrentFront();
   await pkPushFrontHistory();
   await pkPullFrontHistory();
   showToast('Sync with PluralKit complete ✓', 3000);
  }

  /* ============================================================
   ALTER MODAL
  ============================================================ */
  function createField() {
 if (!state.systemFields) {
 state.systemFields = [];
 }

 state.systemFields.push({
 id: crypto.randomUUID(),
 name: '',
 type: 'text',
 options: []
 });

 saveState();
 renderSystem();
 }
 function deleteField(fieldId) {
 state.systemFields =
 state.systemFields.filter(
 field => field.id !== fieldId
 );

 saveState();
 renderSystem();
 }
 function updateFieldName(fieldId, value) {
 const field =
 state.systemFields.find(
 f => f.id === fieldId
 );

 if (!field) return;

 field.name = value;

 saveState();
 }

 function updateFieldType(fieldId, type) {
 const field = state.systemFields.find(f => f.id === fieldId);
 if (!field) return;

 field.type = type;
 if (type === 'select' && !Array.isArray(field.options)) field.options = [];

 saveState();
 renderSystem();
 }

 function updateFieldOptions(fieldId, value) {
 const field = state.systemFields.find(f => f.id === fieldId);
 if (!field) return;

 field.options = value.split(',').map(s => s.trim()).filter(Boolean);

 saveState();
 renderSystem();
 }

 function getAlterFieldValue(alter, fieldId) {
 return (alter.fieldValues && alter.fieldValues[fieldId] !== undefined) ? alter.fieldValues[fieldId] : '';
 }

 function toggleAlterFieldCheckbox(checkboxEl) {
 const wrap = checkboxEl.closest('.toggle-wrap');
 const label = wrap ? wrap.querySelector('.toggle-label') : null;
 if (label) label.textContent = checkboxEl.checked ? 'Yes' : 'No';
 }

 function renderAlterFieldInput(field, alter) {
 const type = field.type || 'text';
 const id = 'af-field-' + field.id;
 const value = getAlterFieldValue(alter, field.id);

 if (type === 'number') {
 return `<input type="number" class="form-input" id="${id}" placeholder="Value" value="${esc(value)}">`;
 }
 if (type === 'date') {
 return `<input type="date" class="form-input" id="${id}" value="${esc(value)}">`;
 }
 if (type === 'checkbox') {
 const isYes = value === 'true';
 return `
 <div class="toggle-wrap">
 <label class="toggle">
 <input type="checkbox" id="${id}" ${isYes ? 'checked' : ''} onchange="toggleAlterFieldCheckbox(this)">
 <span class="toggle-slider"></span>
 </label>
 <span class="text-sm text-muted toggle-label">${isYes ? 'Yes' : 'No'}</span>
 </div>`;
 }
 if (type === 'select') {
 const options = field.options || [];
 if (!options.length) return `<div class="form-hint">No options have been set for this field yet — add some on the ${t('system')} page.</div>`;
 return `<select class="form-select" id="${id}">${options.map(o => `<option value="${esc(o)}" ${o === value ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select>`;
 }
 return `<textarea class="form-textarea" id="${id}" placeholder="Value">${esc(value)}</textarea>`;
 }

  let alterModalProxyTagsDraft = [];

  function renderProxyTagsEditor() {
   if (!alterModalProxyTagsDraft.length) {
   return `<div class="form-hint" style="margin-bottom:8px;">No proxy tags yet.</div><button type="button" class="btn btn-secondary btn-sm" onclick="addProxyTagRow()">+ Add proxy tag</button>`;
   }
   return `
   <div style="display:flex;flex-direction:column;gap:8px;margin-bottom:8px;">
   ${alterModalProxyTagsDraft.map((tag, i) => `
   <div class="proxy-tag-row">
   <input class="form-input" placeholder="Prefix (e.g. J:)" value="${esc(tag.prefix||'')}" oninput="alterModalProxyTagsDraft[${i}].prefix=this.value">
   <span class="proxy-tag-placeholder">text</span>
   <input class="form-input" placeholder="Suffix" value="${esc(tag.suffix||'')}" oninput="alterModalProxyTagsDraft[${i}].suffix=this.value">
   <button type="button" class="btn btn-ghost btn-icon" title="Remove proxy tag" onclick="removeProxyTagRow(${i})">✕</button>
   </div>
   `).join('')}
   </div>
   <button type="button" class="btn btn-secondary btn-sm" onclick="addProxyTagRow()">+ Add proxy tag</button>
   `;
  }

  function addProxyTagRow() {
   alterModalProxyTagsDraft.push({ prefix: '', suffix: '' });
   const el = document.getElementById('proxy-tags-editor');
   if (el) el.innerHTML = renderProxyTagsEditor();
  }

  function removeProxyTagRow(i) {
   alterModalProxyTagsDraft.splice(i, 1);
   const el = document.getElementById('proxy-tags-editor');
   if (el) el.innerHTML = renderProxyTagsEditor();
  }

  function updateAlterAvatarPreview(url) {
   const wrap = document.getElementById('alter-avatar-preview-wrap');
   if (!wrap) return;
   const colorEl = document.getElementById('a-color');
   const emojiEl = document.getElementById('a-emoji');
   const nameEl = document.getElementById('a-name');
   wrap.innerHTML = alterAvatarHTML({
   avatarUrl: url,
   color: colorEl ? colorEl.value : '#7c6fcd',
   emoji: emojiEl ? emojiEl.value : '',
   name: nameEl ? nameEl.value : ''
   }, 44);
  }

  function updateAlterBannerPreview(url) {
   const preview = document.getElementById('a-banner-preview');
   if (!preview) return;
   if (url && url.trim()) {
   preview.style.backgroundImage = `url('${url.replace(/'/g, "\\'")}')`;
   preview.style.display = 'block';
   } else {
   preview.style.display = 'none';
   }
  }

 function openAlterModal(id) {
   const alter = id ? getAlter(id) : null;
   const isEdit = !!alter;
   const a = alter || { id: uid(), name: '', displayName: '', pronouns: '', role: '', color: PRESET_COLORS[Math.floor(Math.random()*PRESET_COLORS.length)], emoji: '', avatarUrl: '', banner: '', birthday: '', proxyTags: [], keepProxy: false, notes: '', fieldValues: {}, groupIds: [] };
   alterModalProxyTagsDraft = JSON.parse(JSON.stringify(a.proxyTags || []));
   const simple = !!state.settings.simpleAlterCards;

   showModal(`
   <div class="modal-header">
   <h2>${isEdit ? 'Edit' : 'New'} ${cap(t('alter'))}</h2>
   <button class="btn btn-ghost btn-icon" onclick="closeModal()">✕</button>
   </div>
   <div class="modal-body">
   ${simple ? `<p class="text-sm text-muted mb-2">Simple cards are on — only name, icon, banner, and ${t('pronouns')} are shown. Turn this off in Settings → General to use every field.</p>` : ''}
   <div class="form-row">
   <div class="form-group">
   <label class="form-label">Name *</label>
   <input class="form-input" id="a-name" value="${esc(a.name)}" placeholder="${cap(t('alter'))} name" oninput="updateAlterAvatarPreview(document.getElementById('a-avatar').value)" />
   </div>
   <div class="form-group" style="max-width:80px">
   <label class="form-label">Emoji</label>
   <input class="form-input" id="a-emoji" value="${esc(a.emoji)}" placeholder="✨" maxlength="4" style="text-align:center;font-size:1.2rem" oninput="updateAlterAvatarPreview(document.getElementById('a-avatar').value)" />
   </div>
   </div>

   ${!simple ? `
   <div class="form-group">
   <label class="form-label">Display Name <span class="badge" style="font-size:0.7rem;vertical-align:middle;">Paracosm only</span></label>
   <input class="form-input" id="a-displayname" value="${esc(a.displayName||'')}" placeholder="Shown instead of the name above, if set" />
   <div class="form-hint">Optional — shown on alter cards and posts in Paracosm instead of the name above. Leave blank to just use the name. If the PluralKit "append pronouns" setting is on, the PK display name is built separately and never affects what you see here.</div>
   </div>
   ` : `<input type="hidden" id="a-displayname" value="${esc(a.displayName||'')}" />`}

   <div class="form-row">
   <div class="form-group">
   <label class="form-label">${cap(t('pronouns'))}</label>
   <input class="form-input" id="a-pronouns" value="${esc(a.pronouns)}" placeholder="they/them" />
   </div>
   ${!simple ? `
   <div class="form-group">
   <label class="form-label">${cap(t('role'))}</label>
   <input class="form-input" id="a-role" value="${esc(a.role)}" placeholder="e.g. host, protector…" />
   </div>
   ` : `<input type="hidden" id="a-role" value="${esc(a.role)}" />`}
   </div>

   <div class="form-group">
   <label class="form-label">Colour</label>
   <div class="form-color-row">
   <input type="color" class="form-color" id="a-color" value="${esc(a.color)}" oninput="syncColorPresets(this.value);updateAlterAvatarPreview(document.getElementById('a-avatar').value)" />
   <div class="color-presets" id="alter-presets">
   ${PRESET_COLORS.map(c=>`<div class="color-preset ${c===a.color?'selected':''}" style="background:${c}" onclick="document.getElementById('a-color').value='${c}';syncColorPresets('${c}');updateAlterAvatarPreview(document.getElementById('a-avatar').value)"></div>`).join('')}
   </div>
   </div>
   <div class="form-hint">This colour will theme the entire app when this ${t('alter')} is ${t('fronting')}.</div>
   </div>

   <div class="form-row">
   <div class="form-group">
   <label class="form-label">Avatar</label>
   <input class="form-input" id="a-avatar" value="${esc(a.avatarUrl||'')}" placeholder="https://…" oninput="updateAlterAvatarPreview(this.value)" />
   <div class="img-upload-row">
   <button type="button" class="img-upload-btn" onclick="document.getElementById('a-avatar-file').click()">📷 Upload photo</button>
   <span class="img-upload-or">or paste a URL above</span>
   <input type="file" id="a-avatar-file" accept="image/*" class="hidden" onchange="handleImageInputChange(this, function(dataUrl){ document.getElementById('a-avatar').value = dataUrl; updateAlterAvatarPreview(dataUrl); })" />
   </div>
   <div class="form-hint">Falls back to the emoji + colour if left blank or it fails to load.</div>
   </div>
   <div id="alter-avatar-preview-wrap" style="flex:0 0 auto;display:flex;align-items:flex-end;padding-bottom:2px;">
   ${alterAvatarHTML(a, 44)}
   </div>
   </div>

   <div class="form-group">
   <label class="form-label">Banner</label>
   <input class="form-input" id="a-banner" value="${esc(a.banner||'')}" placeholder="https://…" oninput="updateAlterBannerPreview(this.value)" />
   <div class="img-upload-row">
   <button type="button" class="img-upload-btn" onclick="document.getElementById('a-banner-file').click()">📷 Upload photo</button>
   <span class="img-upload-or">or paste a URL above</span>
   <input type="file" id="a-banner-file" accept="image/*" class="hidden" onchange="handleImageInputChange(this, function(dataUrl){ document.getElementById('a-banner').value = dataUrl; updateAlterBannerPreview(dataUrl); })" />
   </div>
   <div id="alter-banner-preview-wrap">
   ${a.banner && a.banner.trim() ? `<div class="alter-upload-preview-banner" id="a-banner-preview" style="background-image:url('${esc(a.banner)}')"></div>` : `<div class="alter-upload-preview-banner" id="a-banner-preview" style="display:none;"></div>`}
   </div>
   <div class="form-hint">Optional — shown at the top of this ${t('alter')}'s detail view.</div>
   </div>

   ${!simple ? `
   <div class="form-group">
   <label class="form-label">Birthday</label>
   <input class="form-input" id="a-birthday" value="${esc(birthdayToInputValue(a.birthday))}" placeholder="YYYY-MM-DD or MM-DD" />
   <div class="form-hint">Use YYYY-MM-DD, or just MM-DD to keep the birth year private — same as PluralKit.</div>
   </div>

   <div class="form-group">
   <label class="form-label">Proxy Tags</label>
   <div id="proxy-tags-editor">${renderProxyTagsEditor()}</div>
   <div class="form-hint">"text" stands in for the actual message — a prefix of <code>J:</code> would proxy <code>J:hello</code> as a message saying "hello".</div>
   </div>

   <div class="form-group">
   <label class="form-check">
   <input type="checkbox" id="a-keepproxy" ${a.keepProxy ? 'checked' : ''} />
   Keep proxy tags in the proxied message
   </label>
   </div>

   <div class="form-group">
   <label class="form-label">Description</label>
   <textarea class="form-textarea" id="a-notes" placeholder="Optional description…">${esc(a.notes)}</textarea>
   </div>
   ${(state.groups && state.groups.length) ? `
   <div class="form-group">
   <label class="form-label">Groups</label>
   <div class="group-checkbox-list" id="alter-groups-editor">
   ${state.groups.map(g => `
   <label class="group-checkbox-item">
   <input type="checkbox" data-group-id="${esc(g.id)}" ${ (a.groupIds||[]).includes(g.id) ? 'checked' : '' } />
   <span class="group-card-dot" style="background:${esc(g.color)}"></span>${esc(g.name)}
   </label>
   `).join('')}
   </div>
   <div class="form-hint">Select which groups this ${t('alter')} belongs to.</div>
   </div>
   ` : ''}
   ${(state.systemFields && state.systemFields.length) ? `
   <div class="form-group">
   <label class="form-label">Custom Fields</label>
   <div class="custom-fields-list">
   ${state.systemFields.map(field => `
   <div class="custom-field-row">
   <label class="form-label" style="font-size:0.85rem;font-weight:600;">${esc(field.name || 'Untitled field')}</label>
   ${renderAlterFieldInput(field, a)}
   </div>
   `).join('')}
   </div>
   <div class="form-hint">Manage which fields exist on the ${t('system')} page — fill in this ${t('alter')}'s own value for each one here.</div>
   </div>
   ` : ''}
   ` : `
   <input type="hidden" id="a-birthday" value="${esc(birthdayToInputValue(a.birthday))}" />
   <input type="checkbox" id="a-keepproxy" ${a.keepProxy ? 'checked' : ''} class="hidden" />
   <input type="hidden" id="a-notes" value="${esc(a.notes||'')}" />
   `}
   </div>
   <div class="modal-footer">
   ${isEdit ? `<button class="btn btn-danger btn-sm" onclick="deleteAlter('${esc(a.id)}')">Delete</button>` : ''}
   <button class="btn btn-secondary" onclick="closeModal()">Cancel</button>
   <button class="btn btn-primary" onclick="saveAlter('${esc(a.id)}',${isEdit})">Save</button>
   </div>
   `, 'modal-lg');
  }

  function syncColorPresets(color) {
   document.querySelectorAll('#alter-presets .color-preset').forEach(el => {
   const c = el.style.background;
   el.classList.toggle('selected', c === color || el.style.backgroundColor === color);
   });
  }

  function saveAlter(id, isEdit) {
   const name = document.getElementById('a-name').value.trim();
   if (!name) { alert('Name is required.'); return; }
   const existing = isEdit ? (getAlter(id) || {}) : {};
   const fieldValues = {};
   (state.systemFields || []).forEach(field => {
   const el = document.getElementById('af-field-' + field.id);
   if (!el) return;
   if (field.type === 'checkbox') fieldValues[field.id] = el.checked ? 'true' : 'false';
   else fieldValues[field.id] = el.value;
   });
   const proxyTags = (alterModalProxyTagsDraft || [])
   .map(tg => ({ prefix: (tg.prefix||'').trim(), suffix: (tg.suffix||'').trim() }))
   .filter(tg => tg.prefix || tg.suffix);
   const groupIds = Array.from(document.querySelectorAll('#alter-groups-editor input[type="checkbox"]:checked')).map(el => el.getAttribute('data-group-id'));
   const alter = {
   ...existing,
   id,
   name,
   displayName: document.getElementById('a-displayname').value.trim(),
   pronouns: document.getElementById('a-pronouns').value.trim(),
   role: document.getElementById('a-role').value.trim(),
   color: document.getElementById('a-color').value,
   emoji: document.getElementById('a-emoji').value.trim(),
   avatarUrl: document.getElementById('a-avatar').value.trim(),
   banner: document.getElementById('a-banner').value.trim(),
   birthday: normalizeBirthdayInput(document.getElementById('a-birthday').value),
   proxyTags,
   keepProxy: document.getElementById('a-keepproxy').checked,
   notes: document.getElementById('a-notes').value.trim(),
   fieldValues,
   groupIds,
   archived: existing.archived || false,
   order: existing.order !== undefined ? existing.order : state.alters.length,
   unreadBoardIds: Array.isArray(existing.unreadBoardIds) ? existing.unreadBoardIds : [],
   lastSeenBoardTimes: Array.isArray(existing.lastSeenBoardTimes) ? existing.lastSeenBoardTimes : [],
   createdAt: existing.createdAt || Date.now()
   };
   if (isEdit) {
   const idx = state.alters.findIndex(a => a.id === id);
   if (idx >= 0) state.alters[idx] = alter; else state.alters.push(alter);
   } else {
   state.alters.push(alter);
   }
   saveState(); closeModal(); renderAll();
   if (state.activeFronterId === id) applyTheme();
   trackEvent(isEdit ? 'edit_alter' : 'create_alter', {
   has_avatar: !!alter.avatarUrl,
   has_proxy_tags: proxyTags.length > 0,
   group_count: groupIds.length
   });
  }

  function deleteAlter(id) {
   if (!confirm(`Delete this ${t('alter')}? Their ${t('posts')} will remain.`)) return;
   state.alters = state.alters.filter(a => a.id !== id);
   deleteRelationshipsForAlter(id);
   state.activeFronterIds = getFrontingIds().filter(x => x !== id);
   if (state.activeFronterId === id) state.activeFronterId = state.activeFronterIds[0] || null;
   (state.frontHistory||[]).forEach(e => {
   if (e.endTime == null && (e.alterIds||[]).includes(id)) {
    e.alterIds = e.alterIds.filter(x => x !== id);
    if (e.mainId === id) e.mainId = e.alterIds[0] || null;
    if (!e.alterIds.length) e.endTime = Date.now();
   }
   });
   saveState(); closeModal(); renderAll();
   trackEvent('delete_alter');
  }

  function archiveAlter(id) {
   const a = getAlter(id);
   if (!a) return;
   a.archived = true;
   // step them down from fronting if they were
   if (getFrontingIds().includes(id)) toggleFrontMember(id);
   saveState(); closeModal(); renderAll();
  }

  function unarchiveAlter(id) {
   const a = getAlter(id);
   if (!a) return;
   a.archived = false;
   saveState(); closeModal(); renderAll();
  }

  /* ============================================================
   BOARD MODAL
  ============================================================ */
  function openNewBoardModal(presetCategoryId) { openBoardModal(null, presetCategoryId || null); }

  function openBoardModal(id, presetCategoryId) {
   const board = id ? getBoard(id) : null;
   const isEdit = !!board;
   const b = board || {
    id: uid(),
    name: '',
    description: '',
    archived: false,
    order: 0,
    categoryId: presetCategoryId || null,
    color: PRESET_COLORS[Math.floor(Math.random()*PRESET_COLORS.length)]
   };

   showModal(`
   <div class="modal-header">
   <h2>${isEdit ? 'Edit' : 'New'} ${cap(t('board'))}</h2>
   <button class="btn btn-ghost btn-icon" onclick="closeModal()">✕</button>
   </div>
   <div class="modal-body">
   <div class="form-group">
   <label class="form-label">${cap(t('board'))} Name *</label>
   <input class="form-input" id="b-name" value="${esc(b.name)}" placeholder="e.g. General, Journal, Daily…" />
   </div>
   <div class="form-group">
   <label class="form-label">Description</label>
   <input class="form-input" id="b-desc" value="${esc(b.description)}" placeholder="What is this ${t('board')} for?" />
   </div>

   <div class="form-group">
   <label class="form-label">Category</label>
   <select class="form-select" id="b-category">
    <option value="" ${!b.categoryId ? 'selected' : ''}>No category</option>
    ${sortedCategories().map(c => `<option value="${esc(c.id)}" ${b.categoryId === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}
   </select>
   </div>

   <div class="form-group">
   <label class="form-label">Colour</label>
   <div class="form-color-row">
   <input type="color" class="form-color" id="b-color" value="${esc(b.color)}" oninput="syncBoardPresets(this.value)" />
   <div class="color-presets" id="board-presets">
   ${PRESET_COLORS.map(c=>`<div class="color-preset ${c===b.color?'selected':''}" style="background:${c}" onclick="document.getElementById('b-color').value='${c}';syncBoardPresets('${c}')"></div>`).join('')}
   </div>
   </div>
   </div>

   <div class="form-group">
   <label class="form-label">Password (optional)</label>
   <input class="form-input" id="b-password" type="text" value="${esc(b.password||'')}" placeholder="Leave blank for no password" />
   <div class="form-hint">If set, anyone (including alters not on the allow-list below) must enter this password once per session before viewing this ${t('board')}.</div>
   </div>

   <div class="form-group">
   <label class="form-label">Restrict to specific ${t('alters')} (optional)</label>
   <div class="custom-fields-list" style="max-height:160px;overflow-y:auto;">
   ${state.alters.map(al => `
    <label class="form-check">
    <input type="checkbox" class="b-allowed-alter" value="${esc(al.id)}" ${(b.allowedAlterIds||[]).includes(al.id) ? 'checked' : ''} />
    ${esc(al.name)}
    </label>
   `).join('') || '<div class="form-hint">No alters yet.</div>'}
   </div>
   <div class="form-hint">If any are checked, only those ${t('alters')} can open this ${t('board')} while fronting (others will be blocked even with the password).</div>
   </div>
   </div>
   <div class="modal-footer">
   <button class="btn btn-secondary" onclick="closeModal()">Cancel</button>
   <button class="btn btn-primary" onclick="saveBoard('${esc(b.id)}',${isEdit})">Save</button>
   </div>
   `);
  }

  function syncBoardPresets(color) {
   document.querySelectorAll('#board-presets .color-preset').forEach(el => {
   el.classList.toggle('selected', el.style.backgroundColor === color || el.style.background === color);
   });
  }

  function saveBoard(id, isEdit) {
   const name = document.getElementById('b-name').value.trim();

   if (!name) {
   alert('Name is required.');
   return;
   }

   const existing = isEdit ? getBoard(id) : null;
   const categoryId = document.getElementById('b-category').value || null;

   // Spread the existing board first so fields this form doesn't know about
   // (categoryId, order, archived, etc.) survive an edit instead of being wiped.
   const board = {
   ...(existing || {}),
   id,
   name,
   description: document.getElementById('b-desc').value.trim(),
   color: document.getElementById('b-color').value,
   categoryId,
   password: (document.getElementById('b-password').value || '').trim(),
   allowedAlterIds: Array.from(document.querySelectorAll('.b-allowed-alter:checked')).map(el => el.value),
   archived: existing ? !!existing.archived : false,
   createdAt: existing ? (existing.createdAt || Date.now()) : Date.now()
   };

   if (existing) {
   // Category changed — re-rank within the destination category so it
   // doesn't keep a stale order value from its old category.
   if ((existing.categoryId || null) !== categoryId) {
    board.order = boardsForCategory(categoryId).length;
   }
   const idx = state.boards.findIndex(b => b.id === id);
   if (idx >= 0) {
    state.boards[idx] = board;
   } else {
    state.boards.push(board);
   }
   } else {
   board.order = boardsForCategory(categoryId).length;
   state.boards.push(board);
   }

   saveState();
   closeModal();
   renderAll();

   if (!isEdit) {
   navigate('board', id);
   }
  }

  function deleteBoard(id) {
   if (!confirm(`Delete this ${t('board')} and all its ${t('posts')}?`)) return;
   state.boards = state.boards.filter(b => b.id !== id);
   boards = state.boards.filter(b => !b.archived);
   state.posts = state.posts.filter(p => p.boardId !== id);
   if (state.currentBoardId === id) state.currentBoardId = null;
   saveState();
   renderSidebar();
   navigate('alters');
  }

  /* ============================================================
   CATEGORY MODAL
  ============================================================ */
  function openCategoryModal(id) {
   const cat = id ? getCategory(id) : null;
   const isEdit = !!cat;
   const c = cat || { id: uid(), name: '' };

   showModal(`
   <div class="modal-header">
   <h2>${isEdit ? 'Edit' : 'New'} Category</h2>
   <button class="btn btn-ghost btn-icon" onclick="closeModal()">✕</button>
   </div>
   <div class="modal-body">
   <div class="form-group">
   <label class="form-label">Category Name *</label>
   <input class="form-input" id="cat-name" value="${esc(c.name)}" placeholder="e.g. Daily Logs, Memories…" />
   </div>
   </div>
   <div class="modal-footer">
   ${isEdit ? `<button class="btn btn-danger" style="margin-right:auto" onclick="deleteCategory('${esc(c.id)}')">Delete</button>` : ''}
   <button class="btn btn-secondary" onclick="closeModal()">Cancel</button>
   <button class="btn btn-primary" onclick="saveCategory('${esc(c.id)}',${isEdit})">Save</button>
   </div>
   `);
  }

  function saveCategory(id, isEdit) {
   const name = document.getElementById('cat-name').value.trim();
   if (!name) {
   alert('Name is required.');
   return;
   }

   if (isEdit) {
   const cat = getCategory(id);
   if (cat) cat.name = name;
   } else {
   state.categories.push({ id, name, order: state.categories.length, collapsed: false });
   }

   saveState();
   closeModal();
   renderSidebar();
  }

  function deleteCategory(id) {
   const boardCount = state.boards.filter(b => b.categoryId === id && !b.archived).length;
   const msg = boardCount
   ? `Delete this category? Its ${boardCount} ${boardCount === 1 ? t('board') : t('boards')} will move to "No category" — they won't be deleted.`
   : 'Delete this category?';
   if (!confirm(msg)) return;

   state.boards.forEach(b => { if (b.categoryId === id) b.categoryId = null; });
   state.categories = state.categories.filter(c => c.id !== id);
   reindexCategories();

   saveState();
   closeModal();
   renderSidebar();
  }



  /* ============================================================
   MODAL SYSTEM
  ============================================================ */
  function showModal(html, extraClass) {
   const container = document.getElementById('modal-container');
   container.innerHTML = `<div class="modal-backdrop" onclick="handleBackdropClick(event)"><div class="modal ${extraClass||''}">${html}</div></div>`;
  }

  function closeModal() {
   document.getElementById('modal-container').innerHTML = '';
  }

  function handleBackdropClick(e) {
   if (e.target.classList.contains('modal-backdrop')) closeModal();
  }

  /* ============================================================
   DATA EXPORT / IMPORT
  ============================================================ */
  function exportData() {
   const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
   const url = URL.createObjectURL(blob);
   const a = document.createElement('a');
   a.href = url;
   a.download = `paracosm-${new Date().toISOString().slice(0,10)}.json`;
   a.click();
   URL.revokeObjectURL(url);

   state.lastBackupAt = Date.now();
   state.backupReminderSnoozedUntil = null;
   saveState();
   renderBackupBanner();
   if (currentView === 'settings') renderSettings();
   showToast('Backup downloaded');
  }

  /* ============================================================
   READ-ONLY SHARE EXPORT / IMPORT
   Lets the system owner choose exactly which categories of data to
   hand someone else, packages it into a marked, versioned JSON file,
   and lets the recipient open that file into a locked-down read-only
   viewer inside Paracosm — no editing, no writing to their own data.
  ============================================================ */
  const SHARE_FILE_MARKER = 'paracosm-share';
  const SHARE_FILE_VERSION = 1;

  const SHARE_CATEGORIES = [
   { id: 'systemInfo', label: 'System Info', desc: `${cap(t('system'))} name, terminology`, default: true },
   { id: 'alters', label: cap(t('alters')), desc: `${cap(t('alter'))} profiles (name, pronouns, role, colour, icon, notes, custom fields)`, default: true },
   { id: 'groups', label: 'Groups & Subsystems', desc: 'Group/subsystem names, colours, and membership', default: true },
   { id: 'relationships', label: 'Relationships', desc: `How ${t('alters')} relate to each other`, default: false },
   { id: 'boardsPosts', label: `${cap(t('boards'))} & ${cap(t('posts'))}`, desc: `${cap(t('boards'))} and the ${t('posts')} in them`, default: false },
   { id: 'frontHistory', label: `${cap(t('fronting'))} History`, desc: `Log of who has been ${t('fronting')} and when`, default: false }
  ];

  function openShareExportModal() {
   showModal(`
   <div class="modal-header">
   <h2>Create Shared File</h2>
   <button class="btn btn-ghost btn-icon" onclick="closeModal()">✕</button>
   </div>
   <div class="modal-body">
   <p class="text-sm text-muted mb-2">Choose what to include. The recipient opens the resulting file with <strong>Open Shared File</strong> in Paracosm and gets a read-only view of just what you pick here — they can't edit it, and it's never merged into their own data.</p>
   <div id="share-cat-list">
   ${SHARE_CATEGORIES.map(c => `
   <div class="setting-row">
   <div>
   <div class="setting-label">${esc(c.label)}</div>
   <div class="setting-desc">${esc(c.desc)}</div>
   </div>
   <label class="toggle"><input type="checkbox" id="share-cat-${c.id}" ${c.default?'checked':''}><span class="toggle-slider"></span></label>
   </div>
   `).join('')}
   </div>
   <p class="text-sm text-muted mt-2" id="share-dep-note" style="display:none;"></p>
   </div>
   <div class="modal-footer">
   <button class="btn btn-secondary" onclick="closeModal()">Cancel</button>
   <button class="btn btn-primary" onclick="doShareExport()">Export Shared File</button>
   </div>
   `);
  }

  function buildShareExport(selection) {
   const share = {
   __paracosmFile: SHARE_FILE_MARKER,
   version: SHARE_FILE_VERSION,
   exportedAt: Date.now(),
   systemName: selection.systemInfo ? state.systemName : '',
   terminology: selection.systemInfo ? { ...state.terminology } : { ...DEFAULT_TERMINOLOGY },
   included: { ...selection },
   alters: [],
   groups: [],
   boards: [],
   posts: [],
   relationships: [],
   frontHistory: []
  };

   // Boards & posts pull in the alters who authored those posts even if
   // "Alters" itself wasn't picked, so post authorship still makes sense —
   // but only the minimal identity fields needed to label a post, unless
   // the full alter category was also selected.
   const neededAlterIds = new Set();

   if (selection.boardsPosts) {
   share.boards = (state.boards || []).map(b => ({ ...b }));
   share.posts = (state.posts || []).map(p => ({ ...p }));
   share.posts.forEach(p => { if (p.alterId) neededAlterIds.add(p.alterId); });
   }

   if (selection.relationships) {
   share.relationships = (state.relationships || []).map(r => ({ ...r }));
   share.relationships.forEach(r => {
   if (r.fromAlterId) neededAlterIds.add(r.fromAlterId);
   if (r.toAlterId) neededAlterIds.add(r.toAlterId);
   });
   }

   if (selection.alters) {
   share.alters = (state.alters || []).map(a => ({ ...a }));
   } else if (neededAlterIds.size) {
   // Minimal stand-ins: just enough to render a name/avatar/colour for
   // context, without exposing notes, birthday, custom fields, etc.
   share.alters = (state.alters || [])
    .filter(a => neededAlterIds.has(a.id))
    .map(a => ({ id: a.id, name: a.name, displayName: a.displayName || '', pronouns: '', role: '', color: a.color, emoji: a.emoji || '', avatarUrl: a.avatarUrl || '', archived: !!a.archived }));
   share.alterFieldsLimited = true;
   }

   if (selection.groups) {
   share.groups = (state.groups || []).map(g => ({ ...g }));
   }

   if (selection.frontHistory) {
   share.frontHistory = (state.frontHistory || []).map(f => ({ ...f }));
   (state.alters || []).forEach(a => {
    if (share.frontHistory.some(f => (f.alterIds||[]).includes(a.id)) && !neededAlterIds.has(a.id) && !selection.alters) {
    neededAlterIds.add(a.id);
    }
   });
   if (!selection.alters) {
    const already = new Set(share.alters.map(a => a.id));
    (state.alters || []).forEach(a => {
    if (neededAlterIds.has(a.id) && !already.has(a.id)) {
     share.alters.push({ id: a.id, name: a.name, displayName: a.displayName || '', pronouns: '', role: '', color: a.color, emoji: a.emoji || '', avatarUrl: a.avatarUrl || '', archived: !!a.archived });
    }
    });
   }
   }

   return share;
  }

  function doShareExport() {
   const selection = {};
   SHARE_CATEGORIES.forEach(c => {
   const el = document.getElementById('share-cat-' + c.id);
   selection[c.id] = !!(el && el.checked);
  });

   if (!selection.alters && !selection.groups && !selection.boardsPosts && !selection.relationships && !selection.frontHistory && !selection.systemInfo) {
   showToast('Pick at least one thing to share');
   return;
  }

   const share = buildShareExport(selection);
   const blob = new Blob([JSON.stringify(share, null, 2)], { type: 'application/json' });
   const url = URL.createObjectURL(blob);
   const a = document.createElement('a');
   a.href = url;
   a.download = `paracosm-shared-${new Date().toISOString().slice(0,10)}.json`;
   a.click();
   URL.revokeObjectURL(url);
   closeModal();
   showToast('Shared file downloaded');
  }

  // Holds the currently-loaded read-only shared data (kept out of `state`
  // entirely so it can never be saved over the person's own data).
  let sharedViewData = null;
  let sharedViewTab = '';

  function openSharedFile(event) {
   const file = event.target.files[0];
   if (!file) return;
   const reader = new FileReader();
   reader.onload = function(e) {
   try {
   const data = JSON.parse(e.target.result);
   if (data.__paracosmFile !== SHARE_FILE_MARKER) {
    throw new Error('Not a Paracosm shared file');
   }
   sharedViewData = data;
   navigate('shared');
   } catch (err) {
   alert('Couldn\'t open this file — it doesn\'t look like a Paracosm shared file.');
  }
  };
   reader.readAsText(file);
   event.target.value = '';
  }

  function closeSharedView() {
   sharedViewData = null;
   navigate(state.settings.defaultPage || 'dashboard');
  }

  function renderSharedView() {
   const container = document.getElementById('view-shared');
   const data = sharedViewData;
   if (!data) {
   container.innerHTML = `<div class="empty-state"><div class="empty-title">No shared file loaded.</div></div>`;
   return;
  }

   const tm = data.terminology || DEFAULT_TERMINOLOGY;
   const stm = (key) => tm[key] || DEFAULT_TERMINOLOGY[key] || key;
   const included = data.included || {};
   const alters = data.alters || [];
   const groups = data.groups || [];
   const boards = data.boards || [];
   const posts = data.posts || [];
   const relationships = data.relationships || [];
   const frontHistory = data.frontHistory || [];

   const findAlter = (id) => alters.find(a => a.id === id);
   const alterLabel = (a) => a ? (a.displayName && a.displayName.trim() ? a.displayName.trim() : a.name) : 'Unknown';

   const sharedTabs = [];
   if (included.systemInfo || included.alters) sharedTabs.push(['overview','Overview']);
   if (included.alters) sharedTabs.push(['alters', cap(stm('alters'))]);
   if (included.groups) sharedTabs.push(['groups','Groups']);
   if (included.relationships) sharedTabs.push(['relationships','Relationships']);
   if (included.boardsPosts) sharedTabs.push(['posts', cap(stm('posts'))]);
   if (included.frontHistory) sharedTabs.push(['front', cap(stm('fronting')) + ' History']);
   if (!sharedTabs.length) sharedTabs.push(['overview','Overview']);

   if (!sharedViewTab || !sharedTabs.some(([id]) => id === sharedViewTab)) {
   sharedViewTab = sharedTabs[0][0];
  }

   const alterCardHTML = (a) => `
   <div class="card" style="border-left:4px solid ${esc(a.color||'#7c6fcd')};">
   <div style="display:flex;align-items:center;gap:12px;">
   ${a.avatarUrl ? `<img src="${esc(a.avatarUrl)}" alt="" style="width:44px;height:44px;border-radius:50%;object-fit:cover;flex-shrink:0;" onerror="this.style.display='none'">` :
    `<div style="width:44px;height:44px;border-radius:50%;background:${esc(a.color||'#7c6fcd')};display:flex;align-items:center;justify-content:center;color:#fff;flex-shrink:0;font-size:1.1rem;">${esc(a.emoji || (a.name||'?')[0] || '?')}</div>`}
   <div style="min-width:0;">
   <div style="font-weight:600;">${esc(alterLabel(a))}</div>
   ${a.pronouns ? `<div class="text-sm text-muted">${esc(a.pronouns)}</div>` : ''}
   ${a.role ? `<div class="text-sm text-muted">${esc(a.role)}</div>` : ''}
   </div>
   </div>
   ${a.notes ? `<p class="text-sm mt-2">${esc(a.notes)}</p>` : ''}
   </div>
  `;

   const panels = {
   overview: `
   <div class="settings-section">
   <h2>${esc(data.systemName || 'Shared System')}</h2>
   <p class="text-sm text-muted">Shared on ${fmt(data.exportedAt)} &nbsp;·&nbsp; ${alters.length} ${stm(alters.length===1?'alter':'alters')} included</p>
   <p class="text-sm text-muted mt-2">This is a read-only snapshot — nothing here can be edited, and opening it never changes your own Paracosm data.</p>
   </div>
   `,
   alters: `
   <div class="grid" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:12px;">
   ${alters.filter(a=>!a.archived).map(alterCardHTML).join('') || '<div class="empty-state"><div class="empty-title">None shared.</div></div>'}
   </div>
   `,
   groups: `
   <div class="grid" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:12px;">
   ${groups.map(g => `
   <div class="card" style="border-left:4px solid ${esc(g.color||'#7c6fcd')};">
   <div style="font-weight:600;">${esc(g.name)}</div>
   ${g.description ? `<p class="text-sm text-muted mt-1">${esc(g.description)}</p>` : ''}
   <p class="text-sm text-muted mt-1">${alters.filter(a => (a.groupIds||[]).includes(g.id)).length} member(s)</p>
   </div>
   `).join('') || '<div class="empty-state"><div class="empty-title">None shared.</div></div>'}
   </div>
   `,
   relationships: `
   <div class="card">
   ${relationships.length ? relationships.map(r => `
   <div class="setting-row">
   <div class="setting-label">${esc(alterLabel(findAlter(r.fromAlterId)))} → ${esc(alterLabel(findAlter(r.toAlterId)))}${r.mutual?' (mutual)':''}</div>
   <div class="setting-desc">${esc(r.label||'')}</div>
   </div>
   `).join('') : '<div class="empty-state"><div class="empty-title">None shared.</div></div>'}
   </div>
   `,
   posts: boards.map(b => `
   <div class="settings-section">
   <h2>${esc(b.name)}</h2>
   ${posts.filter(p => p.boardId === b.id).map(p => `
    <div class="card mb-2">
    <div class="text-sm text-muted">${esc(alterLabel(findAlter(p.alterId)))} · ${fmt(p.timestamp)}</div>
    <p class="mt-1">${esc(p.content||'')}</p>
    </div>
   `).join('') || `<p class="text-sm text-muted">No ${stm('posts')} shared in this ${stm('board')}.</p>`}
   </div>
   `).join('') || `<div class="empty-state"><div class="empty-title">None shared.</div></div>`,
   front: `
   <div class="card">
   ${frontHistory.length ? frontHistory.slice().sort((x,y)=>y.startTime-x.startTime).map(f => `
   <div class="setting-row">
   <div class="setting-label">${(f.alterIds||[]).map(id => esc(alterLabel(findAlter(id)))).join(', ') || 'Unknown'}</div>
   <div class="setting-desc">${fmt(f.startTime)}${f.endTime ? ' – ' + fmt(f.endTime) : ' – present'}</div>
   </div>
   `).join('') : '<div class="empty-state"><div class="empty-title">None shared.</div></div>'}
   </div>
   `
  };

   container.innerHTML = `
   <div class="page-header">
   <div class="page-title-dot"></div>
   <h1>Shared: ${esc(data.systemName || 'Untitled')}</h1>
   <span class="tag" style="margin-left:10px;">Read-only</span>
   <button class="btn btn-secondary btn-sm" style="margin-left:auto;" onclick="closeSharedView()">Close shared file</button>
   </div>
   <div class="tab-bar">
   ${sharedTabs.map(([id,label]) => `<button class="tab-btn ${sharedViewTab===id?'active':''}" onclick="sharedViewTab='${id}';renderSharedView()">${label}</button>`).join('')}
   </div>
   ${panels[sharedViewTab] || ''}
   `;
  }



  /* ============================================================
   BACKUP REMINDER
   Paracosm only stores data in this browser, so we gently nag people
   to export a JSON backup periodically — see GitHub issue #17.
  ============================================================ */
  function shouldShowBackupReminder() {
   const now = Date.now();
   if (state.backupReminderSnoozedUntil && now < state.backupReminderSnoozedUntil) return false;

   const hasData = state.alters.length > 0 || state.posts.length > 5;
   if (!hasData) return false;

   const DAY = 24 * 60 * 60 * 1000;
   if (!state.lastBackupAt) {
   // Never backed up — give people a few days before nagging on a fresh system.
   return (now - (state.createdAt || now)) > 3 * DAY;
   }
   return (now - state.lastBackupAt) > 30 * DAY;
  }

  function renderBackupBanner() {
   const el = document.getElementById('backup-banner');
   if (!el) return;

   if (!shouldShowBackupReminder()) { el.innerHTML = ''; return; }

   const never = !state.lastBackupAt;
   el.innerHTML = `
   <div class="backup-banner-text">
   <strong>Back up your data</strong> — ${never ? `you haven't exported a backup yet` : `it's been over a month since your last backup (${fmt(state.lastBackupAt)})`}. Everything lives only in this browser, so a crash or a clear-data tap could lose it for good.
   </div>
   <div class="backup-banner-actions">
   <button class="btn btn-primary btn-sm" onclick="exportData()">Back up now</button>
   <button class="btn btn-ghost btn-sm" onclick="snoozeBackupReminder()">Remind me later</button>
   </div>
   `;
  }

  function snoozeBackupReminder() {
   state.backupReminderSnoozedUntil = Date.now() + 7 * 24 * 60 * 60 * 1000;
   saveState();
   renderBackupBanner();
   showToast("Okay — we'll remind you again in a week.");
  }

  /* ============================================================
   SIMPLY PLURAL IMPORT
  ============================================================ */

  let _spImportData = null; // holds parsed SP JSON while modal is open

  function openSpImportModal(event) {
   const file = event.target.files[0];
   if (!file) return;
   event.target.value = '';
   const reader = new FileReader();
   reader.onload = function(e) {
   try {
    const raw = JSON.parse(e.target.result);
    // Accept either a bare array of members or the full SP export object
    let members = [];
    if (Array.isArray(raw)) {
    members = raw;
    } else if (raw && Array.isArray(raw.members)) {
    members = raw.members;
    } else {
    showToast('Could not find members in this file. Make sure you exported from Simply Plural → Settings → Export Data.', 5000);
    return;
    }
    if (!members.length) {
    showToast('No members found in the Simply Plural export.', 4000);
    return;
    }
    _spImportData = members;
    renderSpImportModal(members);
   } catch(err) {
    showToast('Could not read file — make sure it is a valid JSON export from Simply Plural.', 4000);
   }
   };
   reader.readAsText(file);
  }

  function renderSpImportModal(members) {
   // Summarise what fields are available across all members
   const hasName     = members.some(m => m.name);
   const hasDesc     = members.some(m => m.desc);
   const hasPronouns = members.some(m => m.pronouns);
   const hasColor    = members.some(m => m.color);
   const hasAvatar   = members.some(m => m.avatarUrl);

   const fieldRow = (id, label, hint, available) => available ? `
   <div class="setting-row" style="padding:10px 0">
    <div>
    <div class="setting-label">${label}</div>
    ${hint ? `<div class="setting-desc">${hint}</div>` : ''}
    </div>
    <div class="setting-control">
    <label class="toggle">
     <input type="checkbox" id="sp-field-${id}" checked>
     <span class="toggle-slider"></span>
    </label>
    </div>
   </div>` : '';

   const existingCount = members.filter(m => {
   const name = (m.name || '').trim();
   return name && state.alters.some(a => a.name.toLowerCase() === name.toLowerCase());
   }).length;
   const newCount = members.length - existingCount;

   showModal(`
   <div class="modal-header">
    <h2>Import from Simply Plural</h2>
    <button class="btn btn-ghost btn-icon" onclick="closeModal()">✕</button>
   </div>
   <div class="modal-body">
    <p class="text-sm text-muted mb-2">Found <strong>${members.length} member${members.length !== 1 ? 's' : ''}</strong> in this export${existingCount ? ` — <strong>${existingCount}</strong> already exist here (matched by name, will be updated) and <strong>${newCount}</strong> will be created new` : ', all new'}.</p>

    <div class="form-group">
    <label class="form-label">Fields to import</label>
    <div class="card card-sm" style="padding:0 14px">
     ${fieldRow('name',     'Name',        'Always imported — required to create or match a member.', hasName)}
     ${fieldRow('desc',     'Description', 'Maps to the Notes / Description field in Paracosm.',      hasDesc)}
     ${fieldRow('pronouns', 'Pronouns',    null,                                                       hasPronouns)}
     ${fieldRow('color',    'Colour',      'Hex colour from Simply Plural.',                            hasColor)}
     ${fieldRow('avatar',   'Avatar URL',  null,                                                       hasAvatar)}
    </div>
    </div>

    <div class="form-group">
    <label class="form-label">If a member already exists (matched by name)</label>
    <select class="form-select" id="sp-conflict">
     <option value="update">Update — overwrite the ticked fields</option>
     <option value="skip">Skip — leave existing members untouched</option>
    </select>
    </div>

    <details style="margin-top:8px">
    <summary class="text-sm text-muted" style="cursor:pointer">Preview members (${members.length})</summary>
    <div style="margin-top:8px;max-height:180px;overflow-y:auto;display:flex;flex-direction:column;gap:6px;">
     ${members.map(m => `
     <div class="card card-sm" style="display:flex;align-items:center;gap:10px;padding:8px 12px">
      <div class="sidebar-dot" style="background:${m.color && /^#?[0-9a-fA-F]{6}$/.test(m.color) ? m.color : '#7c6fcd'}; flex-shrink:0"></div>
      <div style="flex:1;min-width:0">
      <div style="font-weight:600;font-size:0.88rem;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(m.name || '(unnamed)')}</div>
      ${m.pronouns ? `<div class="text-sm text-muted">${esc(m.pronouns)}</div>` : ''}
      </div>
     </div>
     `).join('')}
    </div>
    </details>
   </div>
   <div class="modal-footer">
    <button class="btn btn-secondary" onclick="closeModal()">Cancel</button>
    <button class="btn btn-primary" onclick="runSpImport()">Import</button>
   </div>
   `, 'modal-lg');
  }

  function runSpImport() {
   if (!_spImportData) return;
   const members  = _spImportData;
   const conflict = document.getElementById('sp-conflict').value; // 'update' | 'skip'

   // Which fields are ticked? (only tick UI elements that exist = available in file)
   const want = {
   name:     true, // always
   desc:     !!document.getElementById('sp-field-desc')     ?.checked,
   pronouns: !!document.getElementById('sp-field-pronouns') ?.checked,
   color:    !!document.getElementById('sp-field-color')    ?.checked,
   avatar:   !!document.getElementById('sp-field-avatar')   ?.checked,
   };

   let created = 0, updated = 0, skipped = 0;

   members.forEach(m => {
   const rawName = (m.name || '').trim();
   if (!rawName) return; // skip nameless members

   // Try to match an existing alter by name (case-insensitive)
   const existing = state.alters.find(a => a.name.toLowerCase() === rawName.toLowerCase());

   if (existing) {
    if (conflict === 'skip') { skipped++; return; }
    // update
    if (want.desc     && m.desc)     existing.notes    = m.desc;
    if (want.pronouns && m.pronouns) existing.pronouns = m.pronouns;
    if (want.color    && m.color && /^#?[0-9a-fA-F]{6}$/.test(m.color)) {
    existing.color = m.color.startsWith('#') ? m.color : '#' + m.color;
    }
    if (want.avatar   && m.avatarUrl) existing.avatarUrl = m.avatarUrl;
    existing.lastOperationTime = Date.now();
    updated++;
   } else {
    // create new alter
    const color = (want.color && m.color && /^#?[0-9a-fA-F]{6}$/.test(m.color))
    ? (m.color.startsWith('#') ? m.color : '#' + m.color)
    : PRESET_COLORS[Math.floor(Math.random() * PRESET_COLORS.length)];

    const newAlter = {
    id:          uid(),
    name:        rawName,
    displayName: '',
    pronouns:    (want.pronouns && m.pronouns) ? m.pronouns : '',
    role:        '',
    color,
    emoji:       '',
    avatarUrl:   (want.avatar && m.avatarUrl) ? m.avatarUrl : '',
    banner:      '',
    birthday:    '',
    proxyTags:   [],
    keepProxy:   false,
    notes:       (want.desc && m.desc) ? m.desc : '',
    fieldValues: {},
    createdAt:   Date.now(),
    archived:    false,
    order:       state.alters.length,
    unreadBoardIds: [],
    lastSeenBoardTimes: [],
    };
    state.alters.push(newAlter);
    created++;
   }
   });

   saveState();
   renderAll();
   closeModal();
   _spImportData = null;

   const parts = [];
   if (created)  parts.push(`${created} created`);
   if (updated)  parts.push(`${updated} updated`);
   if (skipped)  parts.push(`${skipped} skipped`);
   showToast('Simply Plural import done — ' + parts.join(', ') + '.', 4500);
  }

  /* ============================================================
   PLURALSPACE IMPORT
  ============================================================ */

  let _psImportData = null;

  function openPsImportModal(event) {
   const file = event.target.files[0];
   if (!file) return;
   event.target.value = '';
   const reader = new FileReader();
   reader.onload = function(e) {
   try {
    const raw = JSON.parse(e.target.result);
    // Pluralspace export has a top-level "members" array and optional "custom_fields"
    if (!raw || !Array.isArray(raw.members)) {
    showToast('Could not find members in this file. Make sure it is a Pluralspace export.', 5000);
    return;
    }
    if (!raw.members.length) {
    showToast('No members found in the Pluralspace export.', 4000);
    return;
    }
    _psImportData = raw;
    renderPsImportModal(raw);
   } catch(err) {
    showToast('Could not read file — make sure it is a valid JSON export from Pluralspace.', 4000);
   }
   };
   reader.readAsText(file);
  }

  function renderPsImportModal(raw) {
   const members      = raw.members || [];
   const customFields = (raw.custom_fields || []).filter(f => f.name);
   const systemName   = raw.system && raw.system.name ? raw.system.name : null;

   // Detect which standard fields are populated
   const hasDisplayName = members.some(m => m.display_name);
   const hasDesc        = members.some(m => m.description);
   const hasPronouns    = members.some(m => m.pronouns);
   const hasColor       = members.some(m => m.color);
   const hasRole        = members.some(m => m.role);
   const hasPrefix      = members.some(m => m.message_prefix || m.message_suffix);
   const hasAvatar      = members.some(m => m.avatar_path || m.avatar_media_path);

   const existingNames = new Set(state.alters.map(a => a.name.toLowerCase()));
   const existingCount = members.filter(m => existingNames.has((m.name || '').toLowerCase())).length;
   const newCount = members.length - existingCount;

   const fieldRow = (id, label, hint, available) => available ? `
   <div class="setting-row" style="padding:10px 0">
    <div>
    <div class="setting-label">${label}</div>
    ${hint ? `<div class="setting-desc">${hint}</div>` : ''}
    </div>
    <div class="setting-control">
    <label class="toggle">
     <input type="checkbox" id="ps-field-${id}" checked>
     <span class="toggle-slider"></span>
    </label>
    </div>
   </div>` : '';

   const customFieldsSection = customFields.length ? `
   <div class="form-group" style="margin-top:4px">
    <label class="form-label">Custom fields</label>
    <div class="card card-sm" style="padding:0 14px">
    <div class="setting-row" style="padding:10px 0">
     <div>
     <div class="setting-label">Import custom field definitions</div>
     <div class="setting-desc">Creates these as system fields in Paracosm: ${customFields.map(f => `<em>${esc(f.name)}</em>`).join(', ')}</div>
     </div>
     <div class="setting-control">
     <label class="toggle">
      <input type="checkbox" id="ps-field-customfields" checked>
      <span class="toggle-slider"></span>
     </label>
     </div>
    </div>
    <div class="setting-row" style="padding:10px 0">
     <div>
     <div class="setting-label">Import custom field values</div>
     <div class="setting-desc">Fills in each member's values for the above fields (only applies if field definitions are also imported).</div>
     </div>
     <div class="setting-control">
     <label class="toggle">
      <input type="checkbox" id="ps-field-customvalues" checked>
      <span class="toggle-slider"></span>
     </label>
     </div>
    </div>
    </div>
   </div>` : '';

   const systemSection = systemName ? `
   <div class="form-group" style="margin-top:4px">
    <label class="form-label">System info</label>
    <div class="card card-sm" style="padding:0 14px">
    <div class="setting-row" style="padding:10px 0">
     <div>
     <div class="setting-label">Set system name to "${esc(systemName)}"</div>
     <div class="setting-desc">Overwrites your current system name.</div>
     </div>
     <div class="setting-control">
     <label class="toggle">
      <input type="checkbox" id="ps-field-sysname">
      <span class="toggle-slider"></span>
     </label>
     </div>
    </div>
    </div>
   </div>` : '';

   showModal(`
   <div class="modal-header">
    <h2>Import from Pluralspace</h2>
    <button class="btn btn-ghost btn-icon" onclick="closeModal()">✕</button>
   </div>
   <div class="modal-body">
    <p class="text-sm text-muted mb-2">Found <strong>${members.length} member${members.length !== 1 ? 's' : ''}</strong>${systemName ? ` in <strong>${esc(systemName)}</strong>` : ''}${existingCount ? ` — <strong>${existingCount}</strong> already exist here (matched by name, will be updated) and <strong>${newCount}</strong> are new` : ', all new'}.</p>

    <div class="form-group">
    <label class="form-label">Member fields to import</label>
    <div class="card card-sm" style="padding:0 14px">
     ${fieldRow('displayname', 'Display Name',  'Shown instead of the name when set.',           hasDisplayName)}
     ${fieldRow('desc',        'Description',   'Maps to the Notes field in Paracosm.',          hasDesc)}
     ${fieldRow('pronouns',    'Pronouns',      null,                                            hasPronouns)}
     ${fieldRow('color',       'Colour',        'Hex colour from Pluralspace.',                   hasColor)}
     ${fieldRow('role',        'Role',          null,                                            hasRole)}
     ${fieldRow('proxy',       'Proxy tags',    'message_prefix/suffix become a proxy tag pair.', hasPrefix)}
     ${fieldRow('avatar',      'Avatar URL',    null,                                            hasAvatar)}
    </div>
    </div>

    ${customFieldsSection}
    ${systemSection}

    <div class="form-group" style="margin-top:4px">
    <label class="form-label">If a member already exists (matched by name)</label>
    <select class="form-select" id="ps-conflict">
     <option value="update">Update — overwrite the ticked fields</option>
     <option value="skip">Skip — leave existing members untouched</option>
    </select>
    </div>

    <details style="margin-top:8px">
    <summary class="text-sm text-muted" style="cursor:pointer">Preview members (${members.length})</summary>
    <div style="margin-top:8px;max-height:180px;overflow-y:auto;display:flex;flex-direction:column;gap:6px;">
     ${members.map(m => `
     <div class="card card-sm" style="display:flex;align-items:center;gap:10px;padding:8px 12px">
      <div class="sidebar-dot" style="background:${m.color && /^#?[0-9a-fA-F]{6}$/.test(m.color) ? m.color : '#7c6fcd'};flex-shrink:0"></div>
      <div style="flex:1;min-width:0">
      <div style="font-weight:600;font-size:0.88rem;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(m.display_name || m.name || '(unnamed)')}</div>
      ${m.pronouns ? `<div class="text-sm text-muted">${esc(m.pronouns)}</div>` : ''}
      ${m.role     ? `<div class="text-sm text-muted">${esc(m.role)}</div>`     : ''}
      </div>
     </div>
     `).join('')}
    </div>
    </details>
   </div>
   <div class="modal-footer">
    <button class="btn btn-secondary" onclick="closeModal()">Cancel</button>
    <button class="btn btn-primary" onclick="runPsImport()">Import</button>
   </div>
   `, 'modal-lg');
  }

  function runPsImport() {
   if (!_psImportData) return;
   const raw          = _psImportData;
   const members      = raw.members || [];
   const customFields = (raw.custom_fields || []).filter(f => f.name);
   const conflict     = document.getElementById('ps-conflict').value;

   const want = {
   displayname:  !!document.getElementById('ps-field-displayname')  ?.checked,
   desc:         !!document.getElementById('ps-field-desc')          ?.checked,
   pronouns:     !!document.getElementById('ps-field-pronouns')      ?.checked,
   color:        !!document.getElementById('ps-field-color')         ?.checked,
   role:         !!document.getElementById('ps-field-role')          ?.checked,
   proxy:        !!document.getElementById('ps-field-proxy')         ?.checked,
   avatar:       !!document.getElementById('ps-field-avatar')        ?.checked,
   customfields: !!document.getElementById('ps-field-customfields')  ?.checked,
   customvalues: !!document.getElementById('ps-field-customvalues')  ?.checked,
   sysname:      !!document.getElementById('ps-field-sysname')       ?.checked,
   };

   // Optionally set system name
   if (want.sysname && raw.system && raw.system.name) {
   state.systemName = raw.system.name;
   }

   // Build a map from Pluralspace custom field id → Paracosm field id
   const psFieldIdToParacosmId = {};
   if (want.customfields && customFields.length) {
   if (!Array.isArray(state.systemFields)) state.systemFields = [];
   customFields.forEach(psField => {
    // Match by name to avoid duplicating on re-import
    let existing = state.systemFields.find(sf => sf.name.toLowerCase() === psField.name.toLowerCase());
    if (!existing) {
    existing = {
     id:      uid(),
     name:    psField.name,
     type:    psField.field_type === 'date' ? 'date' : 'text',
     options: []
    };
    state.systemFields.push(existing);
    }
    psFieldIdToParacosmId[psField.id] = existing.id;
   });
   }

   const normalizeColor = c => {
   if (!c) return null;
   const hex = c.startsWith('#') ? c : '#' + c;
   return /^#[0-9a-fA-F]{6}$/.test(hex) ? hex : null;
   };

   let created = 0, updated = 0, skipped = 0;

   members.forEach(m => {
   const rawName = (m.name || '').trim();
   if (!rawName) return;

   const existing = state.alters.find(a => a.name.toLowerCase() === rawName.toLowerCase());

   if (existing) {
    if (conflict === 'skip') { skipped++; return; }
    if (want.displayname && m.display_name !== undefined) existing.displayName = m.display_name || '';
    if (want.desc        && m.description)                existing.notes       = m.description;
    if (want.pronouns    && m.pronouns)                   existing.pronouns    = m.pronouns;
    if (want.role        && m.role)                       existing.role        = m.role;
    const col = normalizeColor(m.color);
    if (want.color && col) existing.color = col;
    if (want.avatar && (m.avatar_path || m.avatar_media_path)) {
    existing.avatarUrl = m.avatar_path || m.avatar_media_path;
    }
    if (want.proxy && (m.message_prefix || m.message_suffix)) {
    existing.proxyTags = [{ prefix: m.message_prefix || '', suffix: m.message_suffix || '' }];
    }
    if (want.customfields && want.customvalues && Array.isArray(m.custom_field_values)) {
    if (!existing.fieldValues) existing.fieldValues = {};
    m.custom_field_values.forEach(cfv => {
     const paraId = psFieldIdToParacosmId[cfv.custom_field_id];
     if (paraId && cfv.value !== undefined && cfv.value !== null) {
     existing.fieldValues[paraId] = String(cfv.value);
     }
    });
    }
    updated++;
   } else {
    const col = normalizeColor(m.color);
    const proxyTags = (want.proxy && (m.message_prefix || m.message_suffix))
    ? [{ prefix: m.message_prefix || '', suffix: m.message_suffix || '' }]
    : [];

    const fieldValues = {};
    if (want.customfields && want.customvalues && Array.isArray(m.custom_field_values)) {
    m.custom_field_values.forEach(cfv => {
     const paraId = psFieldIdToParacosmId[cfv.custom_field_id];
     if (paraId && cfv.value !== undefined && cfv.value !== null) {
     fieldValues[paraId] = String(cfv.value);
     }
    });
    }

    state.alters.push({
    id:          uid(),
    name:        rawName,
    displayName: (want.displayname && m.display_name) ? m.display_name : '',
    pronouns:    (want.pronouns    && m.pronouns)     ? m.pronouns     : '',
    role:        (want.role        && m.role)          ? m.role         : '',
    color:       (want.color       && col)             ? col            : PRESET_COLORS[Math.floor(Math.random() * PRESET_COLORS.length)],
    emoji:       '',
    avatarUrl:   (want.avatar && (m.avatar_path || m.avatar_media_path)) ? (m.avatar_path || m.avatar_media_path) : '',
    banner:      '',
    birthday:    '',
    proxyTags,
    keepProxy:   false,
    notes:       (want.desc && m.description) ? m.description : '',
    fieldValues,
    createdAt:   Date.now(),
    archived:    false,
    order:       state.alters.length,
    unreadBoardIds: [],
    lastSeenBoardTimes: [],
    });
    created++;
   }
   });

   saveState();
   renderAll();
   closeModal();
   _psImportData = null;

   const parts = [];
   if (created)  parts.push(`${created} created`);
   if (updated)  parts.push(`${updated} updated`);
   if (skipped)  parts.push(`${skipped} skipped`);
   showToast('Pluralspace import done — ' + parts.join(', ') + '.', 4500);
  }


  function importData(event) {
   const file = event.target.files[0];
   if (!file) return;
   const reader = new FileReader();
   reader.onload = function(e) {
   try {
   const data = JSON.parse(e.target.result);
   if (!data.alters || !data.boards) throw new Error('Invalid file');
   if (!confirm('This will replace ALL current data. Continue?')) return;
   state = {
   ...state,
   ...data,
   terminology: { ...DEFAULT_TERMINOLOGY, ...(data.terminology || {}) },
   settings: { ...state.settings, ...(data.settings || {}) }
   };
   (state.alters || []).forEach(a => {
   if (!a.fieldValues || typeof a.fieldValues !== 'object') a.fieldValues = {};
   if (typeof a.displayName !== 'string') a.displayName = '';
   if (typeof a.avatarUrl !== 'string') a.avatarUrl = '';
   if (typeof a.banner !== 'string') a.banner = '';
   if (typeof a.birthday !== 'string') a.birthday = '';
   if (!Array.isArray(a.proxyTags)) a.proxyTags = [];
   if (typeof a.keepProxy !== 'boolean') a.keepProxy = false;
   });
   saveState(); applyTheme(); renderAll();
   alert('Data imported successfully!');
   } catch(err) {
   alert('Failed to import: invalid JSON file.');
   }
   };
   reader.readAsText(file);
   event.target.value = '';
  }

  function clearAllData() {
   if (!confirm('Delete everything? This cannot be undone.')) return;
   if (!confirm('Are you absolutely sure?')) return;
   localStorage.removeItem(STORAGE_KEY);
   location.reload();
  }

  function renderArchive() {
   const container = document.getElementById('view-archive');

   const archivedBoards = state.boards.filter(b => b.archived);

   container.innerHTML = `
   <div class="page-header">
   <h1>Archived Boards</h1>
   </div>

   ${archivedBoards.map(board => `
   <div class="card">
   <h3>${esc(board.name)}</h3>

   <button
   class="btn btn-secondary"
   onclick="unarchiveBoard('${board.id}')"
   >
   Restore
   </button>
   </div>
   `).join('')}
   `;
  } /* ============================================================
   DASHBOARD / WIDGETS
   A customizable home page. Widgets live in state.dashboard.widgets,
   each with a grid position/size (12-col grid, 56px row height),
   a type, a color theme, and type-specific config. Drag = move,
   handle in bottom-right corner = resize. Everything persists via
   saveState() same as the rest of Paracosm.
  ============================================================ */

  const WIDGET_TYPES = {
   welcome:    { label: 'Welcome Banner',     icon: '👋', desc: 'A friendly greeting and system name.', defaultW: 12, defaultH: 2, minW: 4, minH: 2 },
   fronting:   { label: 'Currently Fronting', icon: '🌀', desc: 'Shows who\'s fronting right now.', defaultW: 4, defaultH: 3, minW: 3, minH: 2 },
   stats:      { label: 'System Stats',       icon: '📊', desc: 'Quick counts: alters, boards, posts.', defaultW: 4, defaultH: 3, minW: 3, minH: 2 },
   recentPosts:{ label: 'Recent Posts',       icon: '📝', desc: 'Latest activity across your boards.', defaultW: 5, defaultH: 5, minW: 3, minH: 3 },
   quickLinks: { label: 'Quick Links',        icon: '🔗', desc: 'One-tap shortcuts to your boards.', defaultW: 4, defaultH: 4, minW: 3, minH: 2 },
   frontHistory:{ label: 'Recent Switches',   icon: '🕓', desc: 'A short timeline of recent fronting changes.', defaultW: 5, defaultH: 4, minW: 3, minH: 3 },
   alterRoster:{ label: 'Alter Roster',       icon: '🧑‍🤝‍🧑', desc: 'A compact list of your system\'s alters.', defaultW: 4, defaultH: 5, minW: 3, minH: 3 },
   note:       { label: 'Sticky Note',        icon: '🗒️', desc: 'A free-text note you can edit anytime.', defaultW: 4, defaultH: 3, minW: 2, minH: 2 },
   clock:      { label: 'Clock',              icon: '🕰️', desc: 'Current time and date.', defaultW: 3, defaultH: 2, minW: 2, minH: 2 },
  };

  const WIDGET_COLOR_PRESETS = [
   null, '#7c6fcd', '#5db8e8', '#4caf82', '#e8a13d', '#e0607a', '#d65d5d', '#9c6bd6', '#2f3542'
  ];

  function defaultDashboard() {
   return {
   widgets: [
    { id: uid(), type: 'welcome',     x: 0, y: 0,  w: 12, h: 2, mx: 0, my: 0,  mw: 2, mh: 2, color: null, config: {} },
    { id: uid(), type: 'fronting',    x: 0, y: 2,  w: 4,  h: 3, mx: 0, my: 2,  mw: 2, mh: 3, color: null, config: {} },
    { id: uid(), type: 'stats',       x: 4, y: 2,  w: 4,  h: 3, mx: 0, my: 5,  mw: 1, mh: 3, color: null, config: {} },
    { id: uid(), type: 'quickLinks',  x: 8, y: 2,  w: 4,  h: 3, mx: 1, my: 5,  mw: 1, mh: 3, color: null, config: {} },
    { id: uid(), type: 'recentPosts', x: 0, y: 5,  w: 7,  h: 5, mx: 0, my: 8,  mw: 2, mh: 5, color: null, config: {} },
    { id: uid(), type: 'frontHistory',x: 7, y: 5,  w: 5,  h: 5, mx: 0, my: 13, mw: 2, mh: 5, color: null, config: {} },
   ],
   nextZ: 1
   };
  }

  let dashDrag = null;   // { widgetId, startX, startY, origX, origY, pxPerCol, pxPerRow, mobile, cols }
  let dashResize = null; // { widgetId, startX, startY, origW, origH, pxPerCol, pxPerRow, mobile, cols }

  const MOBILE_BREAKPOINT = '(max-width: 640px)';
  function isMobileLayout() { return window.matchMedia(MOBILE_BREAKPOINT).matches; }
  function layoutCols(mobile) { return mobile ? 2 : 12; }

  // Reads/writes the position+size fields for whichever layout (desktop
  // 12-col grid, or mobile 2-col grid) is currently active, so the two
  // layouts can be dragged/resized completely independently.
  function widgetPos(w, mobile) {
   return mobile
    ? { x: w.mx, y: w.my, w: w.mw, h: w.mh }
    : { x: w.x, y: w.y, w: w.w, h: w.h };
  }
  function setWidgetPos(w, mobile, pos) {
   if (mobile) { w.mx = pos.x; w.my = pos.y; w.mw = pos.w; w.mh = pos.h; }
   else { w.x = pos.x; w.y = pos.y; w.w = pos.w; w.h = pos.h; }
  }

  // Older saved dashboards (or widgets added before mobile layout existed)
  // may not have mx/my/mw/mh yet — backfill them once, packing widgets
  // into the 2-col grid in their existing order so nothing overlaps.
  function ensureMobileLayouts() {
   const widgets = state.dashboard.widgets;
   let changed = false;
   widgets.forEach(w => {
    if (w.mx === undefined || w.my === undefined || w.mw === undefined || w.mh === undefined) {
     const mw = Math.min(2, Math.max(1, w.w >= 8 ? 2 : 1));
     const { x, y } = findOpenSlot(mw, w.h, 2, true);
     w.mx = x; w.my = y; w.mw = mw; w.mh = w.h;
     changed = true;
    }
   });
   if (changed) saveState();
  }

  function getWidget(id) { return state.dashboard.widgets.find(w => w.id === id); }

  function widgetColorVars(w) {
   if (!w.color) return '';
   let rgb = '124,111,205';
   try { rgb = hexToRgb(w.color); } catch(e) {}
   return `--widget-bg:rgba(${rgb},0.13);--widget-border:${esc(w.color)};--widget-text:var(--text-0);`;
  }

  let _dashLastMobile = null;
  function attachDashboardResizeWatcher() {
   if (attachDashboardResizeWatcher._attached) return;
   attachDashboardResizeWatcher._attached = true;
   const mq = window.matchMedia(MOBILE_BREAKPOINT);
   const handler = () => {
    if (currentView === 'dashboard' && mq.matches !== _dashLastMobile) renderDashboard();
   };
   if (mq.addEventListener) mq.addEventListener('change', handler);
   else mq.addListener(handler); // Safari fallback
  }

  function renderDashboard() {
   const container = document.getElementById('view-dashboard');
   if (!container) return;
   if (!state.dashboard || !Array.isArray(state.dashboard.widgets)) state.dashboard = defaultDashboard();

   const widgets = state.dashboard.widgets;
   ensureMobileLayouts();
   const mobile = isMobileLayout();
   _dashLastMobile = mobile;
   attachDashboardResizeWatcher();

   container.innerHTML = `
    <div class="page-header">
     <h1>Dashboard</h1>
     <div style="display:flex;gap:8px;">
      <button class="btn btn-secondary dash-col-toggle" title="Toggle mobile columns" onclick="toggleMobileDashboardColumns()">${(state.settings.mobileDashboardColumns||2)===1?'▤ 1 Col':'⊞ 2 Col'}</button>
      <button class="btn btn-secondary" onclick="openAddWidgetModal()">+ Add Widget</button>
     </div>
    </div>
    ${widgets.length ? `<div id="dashboard-grid" class="${(state.settings.mobileDashboardColumns||2)===1?'single-col':''}"></div>` : `
     <div id="dashboard-empty">
      <div style="font-size:2.4rem;margin-bottom:8px;">🗂️</div>
      <div style="font-weight:700;margin-bottom:4px;">Your dashboard is empty</div>
      <div class="text-sm" style="margin-bottom:16px;">Add a widget to see your system at a glance.</div>
      <button class="btn btn-primary" onclick="openAddWidgetModal()">+ Add Widget</button>
     </div>
    `}
   `;

   if (!widgets.length) return;

   const grid = document.getElementById('dashboard-grid');
   grid.innerHTML = widgets.map(w => renderWidgetShell(w, mobile)).join('');
   widgets.forEach(w => renderWidgetBody(w));
   attachDashboardDragHandlers(mobile);
  }

  function renderWidgetShell(w, mobile) {
   const meta = WIDGET_TYPES[w.type] || { label: 'Widget', icon: '❔' };
   const p = widgetPos(w, mobile);
   return `
    <div class="widget" id="widget-${esc(w.id)}"
     style="grid-column:${p.x + 1} / span ${p.w};grid-row:${p.y + 1} / span ${p.h};${widgetColorVars(w)}"
     data-widget-id="${esc(w.id)}"
    >
     <div class="widget-head" data-drag-handle>
      <span class="widget-drag-handle" title="Drag to move">
       <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><circle cx="8" cy="6" r="1.6"/><circle cx="16" cy="6" r="1.6"/><circle cx="8" cy="12" r="1.6"/><circle cx="16" cy="12" r="1.6"/><circle cx="8" cy="18" r="1.6"/><circle cx="16" cy="18" r="1.6"/></svg>
      </span>
      <span class="widget-title">${esc(widgetTitle(w))}</span>
      <span class="widget-actions">
       <button class="widget-action-btn" title="Customize" onclick="event.stopPropagation();openWidgetSettingsModal('${esc(w.id)}')">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>
       </button>
       <button class="widget-action-btn" title="Remove widget" onclick="event.stopPropagation();removeWidget('${esc(w.id)}')">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
       </button>
      </span>
     </div>
     <div class="widget-body" id="widget-body-${esc(w.id)}"></div>
     <div class="widget-resize-handle" data-resize-handle title="Drag to resize">
      <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><circle cx="20" cy="20" r="1.6"/><circle cx="20" cy="13" r="1.6"/><circle cx="13" cy="20" r="1.6"/></svg>
     </div>
    </div>
   `;
  }

  function widgetTitle(w) {
   if (w.config && w.config.title) return w.config.title;
   const meta = WIDGET_TYPES[w.type];
   return meta ? meta.label : 'Widget';
  }

  function renderWidgetBody(w) {
   const el = document.getElementById('widget-body-' + w.id);
   if (!el) return;
   switch (w.type) {
    case 'welcome': el.innerHTML = widgetWelcome(w); break;
    case 'fronting': el.innerHTML = widgetFronting(w); break;
    case 'stats': el.innerHTML = widgetStats(w); break;
    case 'recentPosts': el.innerHTML = widgetRecentPosts(w); break;
    case 'quickLinks': el.innerHTML = widgetQuickLinks(w); break;
    case 'frontHistory': el.innerHTML = widgetFrontHistory(w); break;
    case 'alterRoster': el.innerHTML = widgetAlterRoster(w); break;
    case 'note': el.innerHTML = widgetNote(w); break;
    case 'clock': el.innerHTML = widgetClock(w); break;
    default: el.innerHTML = `<div class="widget-empty-state">Unknown widget</div>`;
   }
  }

  function widgetWelcome(w) {
   const hour = new Date().getHours();
   const greeting = hour < 5 ? 'Still up' : hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
   const fronters = state.activeFronterIds.map(id => getAlter(id)).filter(Boolean);
   const fronterStr = fronters.length ? fronters.map(a => esc(a.name)).join(', ') : 'no one set';
   return `
    <div style="display:flex;align-items:center;justify-content:space-between;gap:14px;height:100%;flex-wrap:wrap;">
     <div>
      <div style="font-size:1.15rem;font-weight:800;">${greeting}, ${esc(state.systemName || 'system')} 👋</div>
      <div class="text-sm" style="opacity:0.75;margin-top:2px;">Currently fronting: ${fronterStr}</div>
     </div>
    </div>
   `;
  }

  function widgetFronting(w) {
   const fronters = state.activeFronterIds.map(id => getAlter(id)).filter(Boolean);
   if (!fronters.length) return `<div class="widget-empty-state">No one is currently set as fronting.</div>`;
   return fronters.map(a => {
    const hasUrl = a.avatarUrl && a.avatarUrl.trim();
    const isMain = a.id === state.activeFronterId;
    return `
     <div class="dash-fronter-row">
      <div class="dash-fronter-avatar" style="${hasUrl ? `background-image:url('${esc(a.avatarUrl)}')` : `background:${esc(a.color||'#7c6fcd')}`}">
       ${hasUrl ? '' : esc(a.emoji || (a.name||'?')[0] || '?')}
      </div>
      <div style="flex:1;min-width:0;">
       <div style="font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(a.name)} ${isMain ? '<span class="tag" style="margin-left:4px;">main</span>' : ''}</div>
       ${a.pronouns ? `<div class="text-sm" style="opacity:0.65;">${esc(a.pronouns)}</div>` : ''}
      </div>
     </div>
    `;
   }).join('');
  }

  function widgetStats(w) {
   const alterCount = state.alters.length;
   const boardCount = state.boards.filter(b => !b.archived).length;
   const postCount = state.posts.length;
   return `
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(70px,1fr));gap:10px;height:100%;align-content:center;">
     <div><div class="dash-stat-big">${alterCount}</div><div class="dash-stat-label">${esc(cap(t('alters')))}</div></div>
     <div><div class="dash-stat-big">${boardCount}</div><div class="dash-stat-label">${esc(cap(t('boards')))}</div></div>
     <div><div class="dash-stat-big">${postCount}</div><div class="dash-stat-label">Posts</div></div>
    </div>
   `;
  }

  function widgetRecentPosts(w) {
   const posts = [...state.posts].sort((a,b) => b.timestamp - a.timestamp).slice(0, 8);
   if (!posts.length) return `<div class="widget-empty-state">No posts yet.</div>`;
   return posts.map(p => {
    const a = getAlter(p.alterId);
    const board = getBoard(p.boardId);
    const preview = (p.content || '').replace(/\n/g, ' ').slice(0, 90);
    return `
     <div style="padding:7px 0;border-bottom:1px solid var(--border);cursor:pointer;" onclick="navigate('board','${esc(p.boardId)}')">
      <div style="display:flex;gap:6px;align-items:baseline;">
       <span style="font-weight:700;font-size:0.82rem;">${esc(a ? a.name : 'Unknown')}</span>
       <span class="text-sm" style="opacity:0.55;">in ${esc(board ? board.name : '?')}</span>
      </div>
      <div class="text-sm" style="opacity:0.8;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(preview)}${(p.content||'').length>90?'…':''}</div>
     </div>
    `;
   }).join('');
  }

  function widgetQuickLinks(w) {
   const boards = state.boards.filter(b => !b.archived);
   if (!boards.length) return `<div class="widget-empty-state">No ${esc(t('boards'))} yet.</div>`;
   return `<div class="dash-quick-link-grid">
    ${boards.map(b => `
     <button class="dash-quick-link" onclick="navigate('board','${esc(b.id)}')">
      <span class="dash-quick-link-dot" style="background:${esc(b.color||'#7c6fcd')}"></span>
      <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:100%;">${esc(b.name)}</span>
     </button>
    `).join('')}
   </div>`;
  }

  function widgetFrontHistory(w) {
   const entries = [...state.frontHistory].sort((a,b) => b.startTime - a.startTime).slice(0, 8);
   if (!entries.length) return `<div class="widget-empty-state">No switches logged yet.</div>`;
   return entries.map(e => {
    const names = (e.alterIds || []).map(id => getAlter(id)).filter(Boolean).map(a => esc(a.name)).join(', ') || 'Unknown';
    const start = new Date(e.startTime);
    const timeStr = start.toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
    return `
     <div style="padding:6px 0;border-bottom:1px solid var(--border);">
      <div style="font-weight:700;font-size:0.82rem;">${names}</div>
      <div class="text-sm" style="opacity:0.6;">${esc(timeStr)}${e.endTime ? '' : ' · ongoing'}</div>
     </div>
    `;
   }).join('');
  }

  function widgetAlterRoster(w) {
   const alters = state.alters.filter(a => !a.archived);
   if (!alters.length) return `<div class="widget-empty-state">No ${esc(t('alters'))} yet.</div>`;
   return alters.map(a => `
    <div class="dash-fronter-row" style="cursor:pointer;" onclick="navigate('alters')">
     <div class="dash-fronter-avatar" style="${a.avatarUrl ? `background-image:url('${esc(a.avatarUrl)}')` : `background:${esc(a.color||'#7c6fcd')}`}">
      ${a.avatarUrl ? '' : esc(a.emoji || (a.name||'?')[0] || '?')}
     </div>
     <div style="flex:1;min-width:0;">
      <div style="font-weight:600;font-size:0.85rem;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(a.name)}</div>
      ${a.role ? `<div class="text-sm" style="opacity:0.6;">${esc(a.role)}</div>` : ''}
     </div>
    </div>
   `).join('');
  }

  function widgetNote(w) {
   const text = (w.config && w.config.text) || '';
   return `<textarea
    class="form-input" style="width:100%;height:100%;resize:none;border:none;background:transparent;padding:0;font-family:inherit;font-size:0.86rem;color:var(--widget-text,var(--text-0));"
    placeholder="Write a note..."
    oninput="updateWidgetNote('${esc(w.id)}', this.value)"
   >${esc(text)}</textarea>`;
  }

  function widgetClock(w) {
   const now = new Date();
   const time = now.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
   const date = now.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
   return `
    <div style="display:flex;flex-direction:column;align-items:center;justify-content:center;height:100%;">
     <div class="dash-stat-big" style="font-size:1.7rem;">${esc(time)}</div>
     <div class="dash-stat-label">${esc(date)}</div>
    </div>
   `;
  }

  function updateWidgetNote(id, text) {
   const w = getWidget(id);
   if (!w) return;
   w.config = w.config || {};
   w.config.text = text;
   saveState();
  }

  // Live-refresh the clock widget once a minute so it doesn't go stale
  // without forcing a full dashboard re-render (which would steal focus
  // from any note textarea currently being edited).
  setInterval(() => {
   if (currentView !== 'dashboard' || !state.dashboard) return;
   state.dashboard.widgets.filter(w => w.type === 'clock').forEach(w => renderWidgetBody(w));
  }, 30000);

  /* ---------- Add / remove / configure widgets ---------- */

  function openAddWidgetModal() {
   showModal(`
    <div class="modal-header">
     <h2>Add Widget</h2>
     <button class="btn btn-ghost btn-icon" onclick="closeModal()">✕</button>
    </div>
    <div class="modal-body" style="display:flex;flex-direction:column;gap:10px;">
     ${Object.entries(WIDGET_TYPES).map(([type, meta]) => `
      <button class="add-widget-card" onclick="addWidget('${esc(type)}')">
       <span class="add-widget-icon">${meta.icon}</span>
       <span>
        <div class="add-widget-card-title">${esc(meta.label)}</div>
        <div class="add-widget-card-desc">${esc(meta.desc)}</div>
       </span>
      </button>
     `).join('')}
    </div>
    <div class="modal-footer">
     <button class="btn btn-secondary" onclick="closeModal()">Close</button>
    </div>
   `);
  }

  function findOpenSlot(w, h, cols, mobile) {
   // Scans downward for the first row where a w×h block doesn't overlap
   // any existing widget (checked in the given layout's coordinate space),
   // so new/resized/moved widgets land in open space instead of
   // stacking on top of everything.
   cols = cols || 12;
   const widgets = state.dashboard.widgets;
   for (let y = 0; y < 400; y++) {
    for (let x = 0; x <= cols - w; x++) {
     const overlaps = widgets.some(o => {
      const p = widgetPos(o, mobile);
      if (p.x === undefined || p.y === undefined) return false;
      return x < p.x + p.w && x + w > p.x && y < p.y + p.h && y + h > p.y;
     });
     if (!overlaps) return { x, y };
    }
   }
   return { x: 0, y: 0 };
  }

  function addWidget(type) {
   const meta = WIDGET_TYPES[type];
   if (!meta) return;
   const desktopSlot = findOpenSlot(meta.defaultW, meta.defaultH, 12, false);
   const mobileW = Math.min(2, Math.max(1, meta.defaultW >= 8 ? 2 : 1));
   const mobileSlot = findOpenSlot(mobileW, meta.defaultH, 2, true);
   state.dashboard.widgets.push({
    id: uid(), type,
    x: desktopSlot.x, y: desktopSlot.y, w: meta.defaultW, h: meta.defaultH,
    mx: mobileSlot.x, my: mobileSlot.y, mw: mobileW, mh: meta.defaultH,
    color: null, config: {}
   });
   saveState();
   closeModal();
   renderDashboard();
  }

  function removeWidget(id) {
   state.dashboard.widgets = state.dashboard.widgets.filter(w => w.id !== id);
   saveState();
   renderDashboard();
  }

  function openWidgetSettingsModal(id) {
   const w = getWidget(id);
   if (!w) return;
   const meta = WIDGET_TYPES[w.type] || {};
   showModal(`
    <div class="modal-header">
     <h2>${meta.icon || ''} ${esc(meta.label || 'Widget')}</h2>
     <button class="btn btn-ghost btn-icon" onclick="closeModal()">✕</button>
    </div>
    <div class="modal-body" style="display:flex;flex-direction:column;gap:16px;">
     <div>
      <label class="form-label">Title</label>
      <input class="form-input" id="widget-title-input" value="${esc((w.config && w.config.title) || '')}" placeholder="${esc(meta.label || '')}" />
     </div>
     <div>
      <label class="form-label">Color</label>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:6px;">
       ${WIDGET_COLOR_PRESETS.map(c => `
        <button class="widget-color-swatch ${w.color === c ? 'selected' : ''}"
         style="background:${c ? esc(c) : 'repeating-linear-gradient(45deg,var(--bg-2) 0 4px,var(--bg-3) 4px 8px)'};"
         title="${c ? esc(c) : 'Default'}"
         onclick="setWidgetColor('${esc(w.id)}','${c ? esc(c) : ''}')"
        ></button>
       `).join('')}
      </div>
     </div>
    </div>
    <div class="modal-footer">
     <button class="btn btn-secondary" onclick="closeModal()">Cancel</button>
     <button class="btn btn-primary" onclick="saveWidgetSettings('${esc(w.id)}')">Save</button>
    </div>
   `);
  }

  function setWidgetColor(id, color) {
   const w = getWidget(id);
   if (!w) return;
   w.color = color || null;
   document.querySelectorAll('.widget-color-swatch').forEach(el => el.classList.remove('selected'));
   event.target.classList.add('selected');
  }

  function saveWidgetSettings(id) {
   const w = getWidget(id);
   if (!w) return;
   const titleInput = document.getElementById('widget-title-input');
   w.config = w.config || {};
   w.config.title = titleInput ? titleInput.value.trim() : '';
   saveState();
   closeModal();
   renderDashboard();
  }

  /* ---------- Drag to move, drag-handle to resize ---------- */

  // True if a w×h block at (x,y) would overlap any widget other than
  // `ignoreId`, checked in the given layout's coordinate space. Used to
  // stop drag/resize from ever landing widgets on top of one another.
  function slotCollides(x, y, w, h, cols, mobile, ignoreId) {
   if (x < 0 || y < 0 || x + w > cols) return true;
   return state.dashboard.widgets.some(o => {
    if (o.id === ignoreId) return false;
    const p = widgetPos(o, mobile);
    if (p.x === undefined || p.y === undefined) return false;
    return x < p.x + p.w && x + w > p.x && y < p.y + p.h && y + h > p.y;
   });
  }

  function attachDashboardDragHandlers(mobile) {
   const grid = document.getElementById('dashboard-grid');
   if (!grid) return;
   const cols = layoutCols(mobile);

   grid.querySelectorAll('.widget').forEach(el => {
    const id = el.dataset.widgetId;
    const handle = el.querySelector('[data-drag-handle]');
    const resizeHandle = el.querySelector('[data-resize-handle]');

    handle.addEventListener('pointerdown', (e) => {
     if (e.target.closest('.widget-action-btn')) return;
     e.preventDefault();
     const w = getWidget(id);
     if (!w) return;
     const pos = widgetPos(w, mobile);
     const gridRect = grid.getBoundingClientRect();
     const colWidth = (gridRect.width - (cols - 1) * 14) / cols; // 14px gap
     dashDrag = {
      id, mobile, cols, startClientX: e.clientX, startClientY: e.clientY,
      origX: pos.x, origY: pos.y, w: pos.w, h: pos.h,
      lastValidX: pos.x, lastValidY: pos.y,
      colWidth, rowHeight: 56 + 14
     };
     el.classList.add('dragging');
     document.body.style.userSelect = 'none';
     handle.setPointerCapture && handle.setPointerCapture(e.pointerId);
     window.addEventListener('pointermove', onDashDragMove);
     window.addEventListener('pointerup', onDashDragEnd, { once: true });
     window.addEventListener('pointercancel', onDashDragEnd, { once: true });
    });

    if (resizeHandle) {
     resizeHandle.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      const w = getWidget(id);
      if (!w) return;
      const pos = widgetPos(w, mobile);
      const gridRect = grid.getBoundingClientRect();
      const colWidth = (gridRect.width - (cols - 1) * 14) / cols;
      dashResize = {
       id, mobile, cols, startClientX: e.clientX, startClientY: e.clientY,
       origW: pos.w, origH: pos.h, x: pos.x, y: pos.y,
       lastValidW: pos.w, lastValidH: pos.h,
       colWidth, rowHeight: 56 + 14
      };
      resizeHandle.setPointerCapture && resizeHandle.setPointerCapture(e.pointerId);
      window.addEventListener('pointermove', onDashResizeMove);
      window.addEventListener('pointerup', onDashResizeEnd, { once: true });
      window.addEventListener('pointercancel', onDashResizeEnd, { once: true });
     });
    }
   });
  }

  function onDashDragMove(e) {
   if (!dashDrag) return;
   const w = getWidget(dashDrag.id);
   if (!w) return;
   const { mobile, cols } = dashDrag;
   const dCols = Math.round((e.clientX - dashDrag.startClientX) / (dashDrag.colWidth + 14));
   const dRows = Math.round((e.clientY - dashDrag.startClientY) / dashDrag.rowHeight);
   const newX = Math.max(0, Math.min(cols - dashDrag.w, dashDrag.origX + dCols));
   const newY = Math.max(0, dashDrag.origY + dRows);
   // Only commit the move if it doesn't land on top of another widget —
   // otherwise widgets could overlap, which isn't allowed.
   if ((newX !== dashDrag.lastValidX || newY !== dashDrag.lastValidY) &&
       !slotCollides(newX, newY, dashDrag.w, dashDrag.h, cols, mobile, w.id)) {
    dashDrag.lastValidX = newX;
    dashDrag.lastValidY = newY;
    setWidgetPos(w, mobile, { x: newX, y: newY, w: dashDrag.w, h: dashDrag.h });
    const el = document.getElementById('widget-' + w.id);
    if (el) {
     el.style.gridColumn = `${newX + 1} / span ${dashDrag.w}`;
     el.style.gridRow = `${newY + 1} / span ${dashDrag.h}`;
    }
   }
  }

  function onDashDragEnd() {
   if (!dashDrag) return;
   const el = document.getElementById('widget-' + dashDrag.id);
   if (el) el.classList.remove('dragging');
   document.body.style.userSelect = '';
   window.removeEventListener('pointermove', onDashDragMove);
   window.removeEventListener('pointercancel', onDashDragEnd);
   dashDrag = null;
   saveState();
  }

  function onDashResizeMove(e) {
   if (!dashResize) return;
   const w = getWidget(dashResize.id);
   if (!w) return;
   const { mobile, cols } = dashResize;
   const meta = WIDGET_TYPES[w.type] || {};
   const dCols = Math.round((e.clientX - dashResize.startClientX) / (dashResize.colWidth + 14));
   const dRows = Math.round((e.clientY - dashResize.startClientY) / dashResize.rowHeight);
   const minW = Math.min(mobile ? cols : (meta.minW || 2), cols), minH = meta.minH || 2;
   const newW = Math.max(minW, Math.min(cols - dashResize.x, dashResize.origW + dCols));
   const newH = Math.max(minH, dashResize.origH + dRows);
   // Only commit the resize if the larger footprint doesn't overlap
   // another widget — otherwise widgets could grow on top of each other.
   if ((newW !== dashResize.lastValidW || newH !== dashResize.lastValidH) &&
       !slotCollides(dashResize.x, dashResize.y, newW, newH, cols, mobile, w.id)) {
    dashResize.lastValidW = newW;
    dashResize.lastValidH = newH;
    setWidgetPos(w, mobile, { x: dashResize.x, y: dashResize.y, w: newW, h: newH });
    const el = document.getElementById('widget-' + w.id);
    if (el) {
     el.style.gridColumn = `${dashResize.x + 1} / span ${newW}`;
     el.style.gridRow = `${dashResize.y + 1} / span ${newH}`;
    }
   }
  }

  function onDashResizeEnd() {
   if (!dashResize) return;
   window.removeEventListener('pointermove', onDashResizeMove);
   window.removeEventListener('pointercancel', onDashResizeEnd);
   dashResize = null;
   saveState();
   renderDashboard(); // re-render so widget bodies reflow at new size
  }

  /* ============================================================
   RENDER ALL
  ============================================================ */
  function renderAll() {
   renderFronterSelect();
   renderSidebar();
   applyTheme();
   renderBackupBanner();
   updateChangelogBadge();
   if (currentView === 'dashboard') renderDashboard();
   else if (currentView === 'alters') renderAlters();
   else if (currentView === 'board') renderBoard();
   else if (currentView === 'settings') renderSettings();
   else if (currentView === 'system') renderSystem();
   else if (currentView === 'archive') renderArchive();
   else if (currentView === 'front') renderFront();
  }

  /* ============================================================
   KEYBOARD SHORTCUTS
  ============================================================ */
  document.addEventListener('keydown', function(e) {
   // Escape closes modal (or the image lightbox, if that's open)
   if (e.key === 'Escape') {
   const lb = document.getElementById('img-lightbox');
   if (lb) lb.remove(); else closeModal();
   }
   // Ctrl+Enter submits post
   if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
   const input = document.getElementById('compose-input');
   if (input && document.activeElement === input) submitPost();
   }
  });

  /* ============================================================
   SEED DATA (first run)
  ============================================================ */
  function seedData() {
   if (state.alters.length > 0 || state.boards.length > 0) return;

   const hostId = uid(), alterId = uid(), boardId = uid();
   state.systemName = 'My System';
   state.alters = [
   { id: hostId, name: 'Host', displayName: '', pronouns: 'they/them', role: 'host', color: '#7c6fcd', emoji: '✦', avatarUrl: '', banner: '', birthday: '', proxyTags: [{ prefix: 'H:', suffix: '' }], keepProxy: false, notes: 'Primary fronter and system manager.', fieldValues: {}, createdAt: Date.now() },
   { id: alterId, name: 'River', displayName: '', pronouns: 'she/her', role: 'protector', color: '#5db8e8', emoji: '🌊', avatarUrl: '', banner: '', birthday: '', proxyTags: [{ prefix: 'R:', suffix: '' }], keepProxy: false, notes: 'Click my card to see everything stored about me — Edit lets you change it, just like a PluralKit member.', fieldValues: {}, createdAt: Date.now() }
   ];
   state.boards = [
   { id: boardId, name: 'General', description: 'A space for everyday notes and messages.', color: '#7c6fcd', createdAt: Date.now(), categoryId: "cat-general"}
   ];
   state.posts = [
   { id: uid(), boardId, alterId: hostId, content: 'Welcome to Paracosm! 👋\n\nThis is your system message board. Create alters, set who is fronting, and start posting.', timestamp: Date.now() - 3600000, pinned: true },
   { id: uid(), boardId, alterId: alterId, content: 'Hi! You can customise my colour, pronouns, and role by clicking Edit on my card.', timestamp: Date.now() - 1800000, pinned: false }
   ];
   state.activeFronterId = hostId;
  state.activeFronterIds = [hostId];
  state.frontHistory = [
   { id: uid(), alterIds: [hostId], mainId: hostId, startTime: Date.now() - 3600000, endTime: null, notes: 'Logged automatically — entries like this are created whenever you change who\'s fronting up top.', createdAt: Date.now() }
  ];
  state.systemFields = [

 {

 id: "abc123",

 name: "Favorite Color",

 value: "Blue"

 }

 ];  saveState();
  }

  /* ============================================================
   ONBOARDING / FIRST-RUN TUTORIAL
  ============================================================ */
  const ONBOARDING_STEPS = ['import', 'terminology', 'accessibility', 'walkthrough', 'finish'];
  let onboardingStep = 0;
  let onboardingTermPreset = 'alters';

  const ONBOARDING_TERM_PRESETS = {
   alters:    { label: 'Alters',     terms: { alter: 'alter', alters: 'alters' } },
   parts:     { label: 'Parts',      terms: { alter: 'part', alters: 'parts' } },
   members:   { label: 'Members',    terms: { alter: 'member', alters: 'members' } },
   headmates: { label: 'Headmates',  terms: { alter: 'headmate', alters: 'headmates' } },
   custom:    { label: 'Keep current / set later', terms: null }
  };

  function startOnboardingIfNeeded() {
   if (state.onboardingComplete) return;
   onboardingStep = 0;
   renderOnboardingModal();
  }

  function onboardingStepIndex() { return ONBOARDING_STEPS.indexOf(ONBOARDING_STEPS[onboardingStep]) }

  function renderOnboardingProgress() {
   return `
   <div class="onboarding-progress">
   ${ONBOARDING_STEPS.map((s, i) => `<span class="onboarding-dot ${i===onboardingStep?'active':''} ${i<onboardingStep?'done':''}"></span>`).join('')}
   </div>
   `;
  }

  function renderOnboardingModal() {
   const step = ONBOARDING_STEPS[onboardingStep];
   const body = onboardingStepBody(step);
   const container = document.getElementById('modal-container');
   container.innerHTML = `
   <div class="modal-backdrop">
   <div class="modal modal-lg onboarding-modal">
   <div class="modal-header">
   <h2>Welcome to Paracosm</h2>
   ${step !== 'finish' ? `<button class="btn btn-ghost btn-sm" onclick="skipOnboarding()">Skip setup</button>` : ''}
   </div>
   <div class="modal-body">
   ${renderOnboardingProgress()}
   ${body}
   </div>
   <div class="modal-footer">
   ${onboardingStep > 0 ? `<button class="btn btn-secondary" onclick="onboardingBack()">Back</button>` : '<span></span>'}
   <div style="flex:1"></div>
   ${step !== 'finish' ? `<button class="btn btn-primary" onclick="onboardingNext()">Continue</button>` : `<button class="btn btn-primary" onclick="finishOnboarding()">Get started</button>`}
   </div>
   </div>
   </div>
   `;
  }

  function onboardingStepBody(step) {
   if (step === 'import') {
   return `
   <h3 class="onboarding-step-title">Bring in your existing data</h3>
   <p class="text-sm text-muted mb-2">If you're switching from another system tracker, import your data now. You can always do this later from Settings → Data.</p>
   <div class="onboarding-import-row">
   <button class="btn btn-secondary" onclick="document.getElementById('ob-import-input').click()">Import a Paracosm backup (.json)</button>
   <input type="file" id="ob-import-input" accept=".json" class="hidden" onchange="importData(event)" />
   </div>
   <div class="onboarding-import-row">
   <button class="btn btn-secondary" onclick="document.getElementById('ob-sp-import-input').click()">Import from Simply Plural</button>
   <input type="file" id="ob-sp-import-input" accept=".json" class="hidden" onchange="openSpImportModal(event)" />
   </div>
   <div class="onboarding-import-row">
   <button class="btn btn-secondary" onclick="document.getElementById('ob-ps-import-input').click()">Import from Pluralspace</button>
   <input type="file" id="ob-ps-import-input" accept=".json" class="hidden" onchange="openPsImportModal(event)" />
   </div>
   <p class="form-hint mt-2">Nothing to import? No problem — skip ahead and start fresh.</p>
   `;
   }
   if (step === 'terminology') {
   return `
   <h3 class="onboarding-step-title">Choose your terminology</h3>
   <p class="text-sm text-muted mb-2">Paracosm calls system members "alters" by default. Pick the language that fits your system, or keep it as is — this can be changed any time in Settings.</p>
   <div class="onboarding-term-options">
   ${Object.keys(ONBOARDING_TERM_PRESETS).map(key => {
    const preset = ONBOARDING_TERM_PRESETS[key];
    return `
    <label class="onboarding-term-option ${onboardingTermPreset===key?'selected':''}">
    <input type="radio" name="ob-term" value="${key}" ${onboardingTermPreset===key?'checked':''} onchange="onboardingTermPreset='${key}'" />
    <span>${esc(preset.label)}</span>
    </label>
    `;
   }).join('')}
   </div>
   `;
   }
   if (step === 'accessibility') {
   const s = state.settings;
   return `
   <h3 class="onboarding-step-title">Quick accessibility options</h3>
   <p class="text-sm text-muted mb-2">Set up your preferred reading experience. Everything here is also in Settings → Accessibility if you want more control later.</p>
   <div class="setting-row">
   <div><div class="setting-label">Dark Mode</div><div class="setting-desc">Switch to a darker interface</div></div>
   <label class="toggle"><input type="checkbox" ${s.darkMode?'checked':''} onchange="changeSetting('darkMode',this.checked);applyTheme()"><span class="toggle-slider"></span></label>
   </div>
   <div class="setting-row">
   <div><div class="setting-label">Reduce Motion</div><div class="setting-desc">Disables transitions and animations</div></div>
   <label class="toggle"><input type="checkbox" ${s.reducedMotion?'checked':''} onchange="changeSetting('reducedMotion',this.checked);applyTheme()"><span class="toggle-slider"></span></label>
   </div>
   <div class="setting-row">
   <div><div class="setting-label">High Contrast</div><div class="setting-desc">Stronger borders for easier visibility</div></div>
   <label class="toggle"><input type="checkbox" ${s.highContrast?'checked':''} onchange="changeSetting('highContrast',this.checked);applyTheme()"><span class="toggle-slider"></span></label>
   </div>
   <div class="form-group mt-2">
   <div class="form-label">Text Size</div>
   <div>${SIZE_OPTIONS.map(f => `<span class="size-swatch ${s.fontSize===f.id?'selected':''}" style="font-size:${f.px}" onclick="changeSetting('fontSize','${f.id}');applyTheme();renderOnboardingModal()">${f.label}</span>`).join('')}</div>
   </div>
   <div class="setting-row">
   <div><div class="setting-label">Simple ${cap(t('alter'))} Cards</div><div class="setting-desc">Only store name, icon, banner, and pronouns for each ${t('alter')}</div></div>
   <label class="toggle"><input type="checkbox" ${s.simpleAlterCards?'checked':''} onchange="changeSetting('simpleAlterCards',this.checked)"><span class="toggle-slider"></span></label>
   </div>
   `;
   }
   if (step === 'walkthrough') {
   const pages = [
    { name: 'Dashboard', desc: 'A customisable overview — widgets for who\'s fronting, recent posts, stats, and more.' },
    { name: cap(t('alters')), desc: `Your roster. Add ${t('alters')}, organise them into groups, and switch who's ${t('fronting')}.` },
    { name: cap(t('boards')), desc: `Message ${t('boards')} for posting as whoever's ${t('fronting')} — journals, shared notes, anything you like.` },
    { name: 'Front History', desc: `A log of who has been ${t('fronting')} and when.` },
    { name: 'Settings', desc: 'Appearance, accessibility, terminology, PluralKit sync, and data export all live here.' }
   ];
   return `
   <h3 class="onboarding-step-title">A quick tour</h3>
   <div class="onboarding-walkthrough-list">
   ${pages.map(p => `
   <div class="onboarding-walkthrough-item">
   <div class="onboarding-walkthrough-name">${esc(p.name)}</div>
   <div class="onboarding-walkthrough-desc">${esc(p.desc)}</div>
   </div>
   `).join('')}
   </div>
   `;
   }
   if (step === 'finish') {
   return `
   <h3 class="onboarding-step-title">You're all set</h3>
   <p class="text-sm text-muted mb-2">Your preferences are saved. You can revisit terminology, accessibility, and import options anytime in Settings.</p>
   <p class="text-sm text-muted">A few things worth knowing:</p>
   <ul class="onboarding-tip-list">
   <li>Click any ${t('alter')} card to see its full profile.</li>
   <li>Export your data regularly from Settings → Data as a backup.</li>
   <li>Group ${t('alters')} together for easier organisation on the ${t('alters')} page.</li>
   </ul>
   `;
   }
   return '';
  }

  function onboardingNext() {
   if (onboardingStep === ONBOARDING_STEPS.indexOf('terminology')) {
   applyOnboardingTerminology();
   }
   if (onboardingStep < ONBOARDING_STEPS.length - 1) {
   onboardingStep++;
   renderOnboardingModal();
   }
  }

  function onboardingBack() {
   if (onboardingStep > 0) {
   onboardingStep--;
   renderOnboardingModal();
   }
  }

  function applyOnboardingTerminology() {
   const preset = ONBOARDING_TERM_PRESETS[onboardingTermPreset];
   if (preset && preset.terms) {
   state.terminology = { ...state.terminology, ...preset.terms };
   saveState();
   }
  }

  function skipOnboarding() {
   finishOnboarding();
  }

  function finishOnboarding() {
   state.onboardingComplete = true;
   saveState();
   closeModal();
   renderAll();
  }

  /* ============================================================
   INIT
  ============================================================ */
  (function init() {
   console.log('1 loadState');
   loadState();

   console.log('2 state', state);

   console.log('3 seedData');
   seedData();

   console.log('4 applyTheme');
   applyTheme();

   state.boards.forEach(board => {
   if (board.archived === undefined) board.archived = false;
   if (board.categoryId === undefined) board.categoryId = null;
   if (board.order === undefined) board.order = 0;
  });
   if (!Array.isArray(state.categories)) state.categories = [];
   state.categories.forEach((c, i) => {
   if (c.order === undefined) c.order = i;
   if (c.collapsed === undefined) c.collapsed = false;
  });
   reindexCategories();
   reindexBoardList(boardsForCategory(null));
   state.categories.forEach(c => reindexBoardList(boardsForCategory(c.id)));
   if (!Array.isArray(state.frontHistory)) state.frontHistory = [];
   if (!Array.isArray(state.activeFronterIds)) {
   state.activeFronterIds = state.activeFronterId ? [state.activeFronterId] : [];
   }
   if (!state.dashboard || !Array.isArray(state.dashboard.widgets)) {
   state.dashboard = defaultDashboard();
   }
   if (state.settings.sidebarCollapsed) {
   document.body.classList.add('sidebar-rail');
   const btn = document.getElementById('sidebar-rail-toggle');
   if (btn) btn.title = 'Expand sidebar';
   const label = document.getElementById('sidebar-rail-toggle-label');
   if (label) label.textContent = 'Open sidebar';
   }
   if (!state._frontHistoryChecked) {
   state._frontHistoryChecked = true;
   if (state.activeFronterIds.length && !state.frontHistory.some(e => e.endTime == null)) {
   const now = Date.now();
   state.frontHistory.push({
    id: uid(),
    alterIds: [...state.activeFronterIds],
    mainId: state.activeFronterId || state.activeFronterIds[0],
    startTime: now,
    endTime: null,
    notes: '',
    createdAt: now
   });
   }
   saveState();
   }

   console.log('5 renderAll');
   renderAll();

   console.log('6 navigate');
   navigate(state.settings.defaultPage || 'dashboard');

   console.log('6.5 onboarding check');
   startOnboardingIfNeeded();

   console.log('7 done');
  })();
