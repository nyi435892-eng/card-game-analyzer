(function () {
  'use strict';

  const SUITS = [
    { key: 'spades',   symbol: '♠', nameMy: 'စပိတ်',  nameEn: 'Spade',   color: 'black', colorMy: 'အနက်', order: 0 },
    { key: 'hearts',   symbol: '♥', nameMy: 'ဟတ်',    nameEn: 'Heart',   color: 'red',   colorMy: 'အနီ',  order: 1 },
    { key: 'diamonds', symbol: '♦', nameMy: 'ဒိုင်း', nameEn: 'Diamond', color: 'red',   colorMy: 'အနီ',  order: 2 },
    { key: 'clubs',    symbol: '♣', nameMy: 'ကလပ်',  nameEn: 'Club',    color: 'black', colorMy: 'အနက်', order: 3 }
  ];
  const SUIT_MAP = Object.fromEntries(SUITS.map(s => [s.key, s]));
  const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
  const RANK_LABELS_MY = { A: 'အေ့စ်', J: 'ဂျက်', Q: 'ကွင်း', K: 'ကင်း' };

  const DECK = [];
  for (const suit of SUITS) {
    for (const rank of RANKS) {
      DECK.push({
        id: `${rank}_${suit.key}`,
        rank,
        suit: suit.key,
        symbol: suit.symbol,
        color: suit.color,
        colorMy: suit.colorMy,
        suitNameMy: suit.nameMy,
        suitNameEn: suit.nameEn
      });
    }
  }
  const CARD_MAP = Object.fromEntries(DECK.map(c => [c.id, c]));

  const STORAGE_KEY = 'burmese_card_analyzer_history_v1';
  const THEME_KEY = 'burmese_card_analyzer_theme_v1';

  const state = {
    tab: 'analyze',
    mode: 'standard',
    aceHigh: true,
    filter: 'all',
    sortBy: 'order',
    theme: loadTheme(),
    selected: ['A_spades', 'Q_hearts', '9_hearts', '9_diamonds', '4_clubs'],
    isSample: true,
    compareTarget: 'A',
    handA: ['A_spades', 'K_hearts', '8_diamonds'],
    handB: ['Q_clubs', '9_hearts', '9_spades'],
    history: loadHistory()
  };

  function loadHistory() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch { return []; }
  }
  function persistHistory() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state.history.slice(0, 50))); } catch {}
  }
  function loadTheme() {
    try {
      const saved = localStorage.getItem(THEME_KEY);
      if (saved === 'dark' || saved === 'light') return saved;
    } catch {}
    return 'light';
  }
  function applyTheme() {
    document.documentElement.setAttribute('data-theme', state.theme);
    const btn = document.getElementById('themeToggleBtn');
    if (btn) btn.textContent = state.theme === 'dark' ? '☀️ အဖြူ' : '🌙 အမည်း';
  }

  function getCardValue(card, mode = state.mode, aceHigh = state.aceHigh) {
    if (mode === 'shan') {
      if (card.rank === 'A') return 1;
      if (card.rank === '10' || card.rank === 'J' || card.rank === 'Q' || card.rank === 'K') return 0;
      return parseInt(card.rank, 10);
    }
    if (card.rank === 'A') return aceHigh ? 14 : 1;
    if (card.rank === 'J') return 11;
    if (card.rank === 'Q') return 12;
    if (card.rank === 'K') return 13;
    return parseInt(card.rank, 10);
  }

  function getStandardRankIndex(card, aceHigh = state.aceHigh) {
    if (card.rank === 'A') return aceHigh ? 14 : 1;
    if (card.rank === 'J') return 11;
    if (card.rank === 'Q') return 12;
    if (card.rank === 'K') return 13;
    return parseInt(card.rank, 10);
  }

  function getCategory(card) {
    if (card.rank === 'A') return { key: 'ace', label: 'အေ့စ် (A)' };
    if (card.rank === 'J' || card.rank === 'Q' || card.rank === 'K') return { key: 'face', label: 'ရုပ်ပုံဖဲ' };
    return { key: 'number', label: 'နံပါတ်ဖဲ' };
  }

  function getMagnitudeClass(card, mode = state.mode, aceHigh = state.aceHigh) {
    const val = getCardValue(card, mode, aceHigh);
    if (mode === 'shan') {
      if (val === 0) return { key: 'zero', label: 'ဆယ်/ရုပ် (0)', short: '0' };
      if (val <= 4)  return { key: 'low',  label: 'အသေး (1–4)', short: 'အသေး' };
      return { key: 'high', label: 'အကြီး (5–9)', short: 'အကြီး' };
    }
    if (mode === 'hilo') {
      if (val <= 6) return { key: 'low',  label: aceHigh ? 'အသေး (2–6)' : 'အသေး (A–6)', short: 'အသေး' };
      if (val === 7) return { key: 'mid', label: 'အလယ် (7)', short: 'အလယ်' };
      return { key: 'high', label: aceHigh ? 'အကြီး (8–A)' : 'အကြီး (8–K)', short: 'အကြီး' };
    }
    if (val <= 7) return { key: 'low',  label: aceHigh ? 'အသေး (2–7)' : 'အသေး (A–7)', short: 'အသေး' };
    return { key: 'high', label: aceHigh ? 'အကြီး (8–A)' : 'အကြီး (8–K)', short: 'အကြီး' };
  }

  function isEven(card, mode = state.mode, aceHigh = state.aceHigh) {
    return getCardValue(card, mode, aceHigh) % 2 === 0;
  }

  function matchesFilter(card, filterKey) {
    if (filterKey === 'all') return true;
    if (filterKey === 'red') return card.color === 'red';
    if (filterKey === 'black') return card.color === 'black';
    if (filterKey === 'high') return getMagnitudeClass(card).key === 'high';
    if (filterKey === 'low') return getMagnitudeClass(card).key === 'low';
    if (filterKey === 'even') return isEven(card);
    if (filterKey === 'odd') return !isEven(card);
    if (filterKey === 'face') return getCategory(card).key === 'face';
    if (filterKey === 'ace') return getCategory(card).key === 'ace';
    return true;
  }

  function getModeDescription() {
    if (state.mode === 'shan') {
      return '<strong>ရှမ်းကိုးမီး / Baccarat စနစ်:</strong> A = 1၊ 2–9 = နံပါတ်တန်ဖိုး၊ 10/J/Q/K = 0။ အုပ်စု: အသေး (1–4) • အကြီး (5–9) • ဆယ်/ရုပ် (0)။ စုံ = 0,2,4,6,8 • မ = 1,3,5,7,9။ ပွိုင့် = စုစုပေါင်း mod 10။';
    }
    if (state.mode === 'hilo') {
      return state.aceHigh
        ? '<strong>Hi-Lo စနစ် (A=14):</strong> A=14, J=11, Q=12, K=13။ အသေး (2–6 = 20 ချပ်) • အလယ် (7 = 4 ချပ်) • အကြီး (8–A = 28 ချပ်)။'
        : '<strong>Hi-Lo စနစ် (A=1):</strong> A=1, J=11, Q=12, K=13။ အသေး (A–6 = 24 ချပ်) • အလယ် (7 = 4 ချပ်) • အကြီး (8–K = 24 ချပ်)။';
    }
    return state.aceHigh
      ? '<strong>စံစနစ် (A=14):</strong> A=14, J=11, Q=12, K=13။ အသေး (2–7 = 24 ချပ်) • အကြီး (8–A = 28 ချပ်)။ စုံ = 2,4,6,8,10,Q(12),A(14) • မ = 3,5,7,9,J(11),K(13)။'
      : '<strong>စံစနစ် (A=1):</strong> A=1, J=11, Q=12, K=13။ အသေး (A–7 = 28 ချပ်) • အကြီး (8–K = 24 ချပ်)။ စုံ = 2,4,6,8,10,Q(12) • မ = A(1),3,5,7,9,J(11),K(13)။';
  }

  function detectStraightInfo(cards) {
    if (cards.length < 3) return null;
    const checkValues = (aceVal) => {
      const vals = [...new Set(cards.map(c => {
        if (c.rank === 'A') return aceVal;
        if (c.rank === 'J') return 11;
        if (c.rank === 'Q') return 12;
        if (c.rank === 'K') return 13;
        return parseInt(c.rank, 10);
      }))].sort((a, b) => a - b);

      let bestRun = [];
      let cur = [vals[0]];
      for (let i = 1; i < vals.length; i++) {
        if (vals[i] === vals[i - 1] + 1) cur.push(vals[i]);
        else {
          if (cur.length > bestRun.length) bestRun = cur;
          cur = [vals[i]];
        }
      }
      if (cur.length > bestRun.length) bestRun = cur;
      return bestRun;
    };
    const rHigh = checkValues(14);
    const rLow = checkValues(1);
    const best = rHigh.length >= rLow.length ? rHigh : rLow;
    if (best.length >= 3) {
      const toLabel = v => (v === 1 || v === 14) ? 'A' : v === 11 ? 'J' : v === 12 ? 'Q' : v === 13 ? 'K' : String(v);
      return { length: best.length, isFullStraight: best.length === cards.length, labels: best.map(toLabel) };
    }
    return null;
  }

  function analyzeCards(cardIds, mode = state.mode, aceHigh = state.aceHigh) {
    const cards = cardIds.map(id => CARD_MAP[id]).filter(Boolean);
    const total = cards.length;
    const colorCounts = { red: 0, black: 0 };
    const suitCounts = { spades: 0, hearts: 0, diamonds: 0, clubs: 0 };
    const magCounts = { low: 0, mid: 0, zero: 0, high: 0 };
    const catCounts = { ace: 0, number: 0, face: 0 };
    const parityCounts = { even: 0, odd: 0 };
    const rankCounts = {};

    let sum = 0, minCard = null, maxCard = null, minVal = Infinity, maxVal = -Infinity;
    for (const c of cards) {
      colorCounts[c.color]++;
      suitCounts[c.suit]++;
      magCounts[getMagnitudeClass(c, mode, aceHigh).key]++;
      catCounts[getCategory(c).key]++;
      if (isEven(c, mode, aceHigh)) parityCounts.even++; else parityCounts.odd++;
      rankCounts[c.rank] = (rankCounts[c.rank] || 0) + 1;
      const val = getCardValue(c, mode, aceHigh);
      sum += val;
      const tieIdx = getStandardRankIndex(c, aceHigh);
      if (val < minVal || (val === minVal && minCard && tieIdx < getStandardRankIndex(minCard, aceHigh))) { minVal = val; minCard = c; }
      if (val > maxVal || (val === maxVal && maxCard && tieIdx > getStandardRankIndex(maxCard, aceHigh))) { maxVal = val; maxCard = c; }
    }

    const avg = total > 0 ? sum / total : 0;
    const spread = total > 0 ? maxVal - minVal : 0;
    const mod10 = total > 0 ? sum % 10 : 0;

    const multiples = Object.entries(rankCounts).filter(([, c]) => c >= 2).sort((a, b) => b[1] - a[1]);
    const quads = multiples.filter(([, c]) => c === 4);
    const trips = multiples.filter(([, c]) => c === 3);
    const pairs = multiples.filter(([, c]) => c === 2);
    const activeSuits = SUITS.filter(s => suitCounts[s.key] > 0);
    const isSameSuit = total >= 2 && activeSuits.length === 1;
    const isSameColor = total >= 2 && (colorCounts.red === total || colorCounts.black === total);
    const straight = detectStraightInfo(cards);

    const patterns = [];
    if (total >= 2) {
      if (quads.length) patterns.push({ label: `လေးချပ်တူ (Quads: ${quads.map(q => q[0]).join(', ')})`, tone: 'success' });
      else if (trips.length && pairs.length) patterns.push({ label: `Full House (${trips[0][0]} သုံးချပ် + ${pairs[0][0]} တစ်စုံ)`, tone: 'success' });
      else if (trips.length) patterns.push({ label: `သုံးချပ်တူ (Trips: ${trips.map(t => t[0]).join(', ')})`, tone: 'success' });
      else if (pairs.length >= 2) patterns.push({ label: `နှစ်စုံတူ (Two Pair: ${pairs.map(p => p[0]).join(', ')})`, tone: 'primary' });
      else if (pairs.length === 1) patterns.push({ label: `တစ်စုံတူ (Pair: ${pairs[0][0]})`, tone: 'primary' });

      if (straight && isSameSuit && straight.isFullStraight) {
        patterns.push({ label: `စထရိတ်ဖလပ်ရှ် (Straight Flush: ${straight.labels.join('-')})`, tone: 'warning' });
      } else {
        if (isSameSuit) {
          const s = activeSuits[0];
          patterns.push({ label: `ပုံသဏ္ဍာန်တူ (Flush: ${s.symbol} ${s.nameMy})`, tone: 'warning' });
        } else if (isSameColor) {
          patterns.push({ label: `ကာလာတူ (${colorCounts.red === total ? 'အနီချည်း' : 'အနက်ချည်း'})`, tone: 'info' });
        }
        if (straight) patterns.push({ label: `${straight.length} ချပ်ဆက်တန်း (${straight.labels.join('-')})`, tone: 'info' });
      }

      if (mode === 'shan') {
        if (total === 2 && (mod10 === 8 || mod10 === 9)) patterns.push({ label: `ဒို ${mod10} ပွိုင့် (${isSameSuit ? '၂ ဆ တူဒို' : 'သာမန်ဒို'})`, tone: 'success' });
        else if (total === 3 && cards.every(c => getCategory(c).key === 'face')) patterns.push({ label: 'ရုပ်ပုံသုံးချပ် (3 Pictures)', tone: 'warning' });
        else if (total === 3 && isSameSuit) patterns.push({ label: 'သုံးချပ်တူ ပုံသဏ္ဍာန် (3x)', tone: 'success' });
        else if (total === 2 && isSameSuit) patterns.push({ label: 'နှစ်ချပ်တူ ပုံသဏ္ဍာန် (2x)', tone: 'primary' });
      }
    }

    let shanRankTier = 0, shanMultiplier = 1;
    if (mode === 'shan' && total > 0) {
      if (total === 2 && isSameSuit) shanMultiplier = 2;
      if (total === 3 && isSameSuit) shanMultiplier = 3;
      if (total === 3 && trips.length) { shanRankTier = 2; shanMultiplier = 5; }
      else if (total === 3 && cards.every(c => getCategory(c).key === 'face')) { shanRankTier = 1; shanMultiplier = 3; }
      if (total === 2 && mod10 === 8) shanRankTier = 3;
      if (total === 2 && mod10 === 9) shanRankTier = 4;
    }

    return {
      cards, total, colorCounts, suitCounts, magCounts, catCounts, parityCounts,
      rankCounts, quads, trips, pairs,
      sum, avg, spread, minCard, maxCard, minVal, maxVal, mod10,
      isSameSuit, isSameColor, straight, patterns, shanRankTier, shanMultiplier
    };
  }

  const pct = (part, total) => total === 0 ? 0 : (part / total) * 100;
  const fmtPct = (part, total) => `${pct(part, total).toFixed(1)}%`;

  function showToast(msg) {
    const el = document.getElementById('toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => el.classList.remove('show'), 2200);
  }

  function renderHandCardHTML(card, removeAttr) {
    const mag = getMagnitudeClass(card);
    const val = getCardValue(card);
    return `
      <div class="playing-card hand-card ${card.color === 'red' ? 'suit-red' : 'suit-black'}" ${removeAttr} title="${card.suitNameMy} ${card.rank} (${card.colorMy}၊ တန်ဖိုး ${val}) — နှိပ်၍ ဖျက်ရန်">
        <span class="badge-chip remove-hint">×</span>
        <div class="hand-card-top">
          <div>
            <div class="hand-card-rank">${card.rank}</div>
            <div style="font-size:12px;">${card.symbol}</div>
          </div>
          <span class="hand-card-meta tabular-nums">${val}</span>
        </div>
        <div class="hand-card-center">${card.symbol}</div>
        <div class="hand-card-bot">
          <span class="hand-card-meta">${mag.short}</span>
          <span style="font-size:12px;font-weight:800;">${card.rank}</span>
        </div>
      </div>
    `;
  }

  function getSortedSelectedIds(ids) {
    const arr = [...ids];
    if (state.sortBy === 'asc') {
      arr.sort((a, b) => {
        const ca = CARD_MAP[a], cb = CARD_MAP[b];
        return (getCardValue(ca) - getCardValue(cb)) || (SUIT_MAP[ca.suit].order - SUIT_MAP[cb.suit].order);
      });
    } else if (state.sortBy === 'desc') {
      arr.sort((a, b) => {
        const ca = CARD_MAP[a], cb = CARD_MAP[b];
        return (getCardValue(cb) - getCardValue(ca)) || (SUIT_MAP[ca.suit].order - SUIT_MAP[cb.suit].order);
      });
    } else if (state.sortBy === 'suit') {
      arr.sort((a, b) => {
        const ca = CARD_MAP[a], cb = CARD_MAP[b];
        return (SUIT_MAP[ca.suit].order - SUIT_MAP[cb.suit].order) || (getStandardRankIndex(cb) - getStandardRankIndex(ca));
      });
    }
    return arr;
  }

  function renderDeckInto(containerId, modeType) {
    const container = document.getElementById(containerId);
    const selSet = new Set(state.selected);
    const setA = new Set(state.handA);
    const setB = new Set(state.handB);

    container.innerHTML = SUITS.map(suit => {
      const cards = DECK.filter(c => c.suit === suit.key);
      const countInSuit = modeType === 'analyze'
        ? cards.filter(c => selSet.has(c.id)).length
        : cards.filter(c => setA.has(c.id) || setB.has(c.id)).length;

      const btns = cards.map(card => {
        let cls = `playing-card picker-card ${card.color === 'red' ? 'suit-red' : 'suit-black'}`;
        let badge = '';
        if (modeType === 'analyze') {
          if (selSet.has(card.id)) {
            cls += ' is-selected';
            badge = `<span class="badge-chip" style="background:#059669;">✓</span>`;
          }
          if (state.filter !== 'all' && !matchesFilter(card, state.filter)) cls += ' is-dimmed';
        } else {
          if (setA.has(card.id)) {
            cls += ' is-selected-a';
            badge = `<span class="badge-chip" style="background:#2563eb;">A</span>`;
          } else if (setB.has(card.id)) {
            cls += ' is-selected-b';
            badge = `<span class="badge-chip" style="background:#d97706;">B</span>`;
          }
        }
        return `
          <button type="button" class="${cls}" data-deck-mode="${modeType}" data-card-id="${card.id}" aria-label="${suit.nameMy} ${card.rank}">
            ${badge}
            <span class="picker-rank">${card.rank}</span>
            <span class="picker-suit">${suit.symbol}</span>
            <span class="picker-val tabular-nums">${getCardValue(card)}</span>
          </button>
        `;
      }).join('');

      return `
        <div class="suit-row">
          <div class="suit-row-head">
            <span class="${suit.color === 'red' ? 'suit-red-text' : ''}">
              <span style="font-size:15px;">${suit.symbol}</span> ${suit.nameMy} (${suit.nameEn})
              <span style="color:var(--text-muted);font-weight:500;">• ${suit.colorMy}</span>
            </span>
            <span class="tabular-nums" style="color:var(--text-muted);">${countInSuit} / 13</span>
          </div>
          <div class="deck-row-grid">${btns}</div>
        </div>
      `;
    }).join('');
  }

  function renderAnalyzeTab() {
    const a = analyzeCards(state.selected);
    const sortedIds = getSortedSelectedIds(state.selected);

    document.getElementById('ruleBanner').innerHTML = `<span style="flex-shrink:0;">ℹ️</span><span>${getModeDescription()}</span>`;
    document.getElementById('selectedCountPill').textContent = `${a.total} / 52`;
    document.getElementById('sampleNote').style.display = (state.isSample && a.total > 0) ? 'inline' : 'none';

    const handEl = document.getElementById('selectedHandContainer');
    handEl.innerHTML = a.total === 0
      ? `<div class="empty-state">ဖဲချပ် ရွေးချယ်ထားခြင်း မရှိသေးပါ<small>အောက်ပါ ၅၂ ချပ်စာရင်းမှ ဖဲချပ်များကို နှိပ်၍ ရွေးချယ်ပါ သို့မဟုတ် “ကျပန်းရွေး” ကို နှိပ်ပါ</small></div>`
      : sortedIds.map(id => renderHandCardHTML(CARD_MAP[id], `data-remove-card="${id}"`)).join('');

    const patEl = document.getElementById('patternTagsContainer');
    if (a.patterns.length === 0) {
      patEl.innerHTML = a.total > 0 ? `<span style="font-size:12px;color:var(--text-muted);">အထူးတွဲဖက်မှု (Pair / Flush / Straight) မတွေ့ပါ</span>` : '';
    } else {
      patEl.innerHTML = a.patterns.map(p => `<span class="tag ${p.tone === 'success' ? 'tag-success' : p.tone === 'primary' ? 'tag-primary' : p.tone === 'warning' ? 'tag-warning' : ''}">${p.label}</span>`).join('');
    }

    renderDeckInto('deckContainer', 'analyze');

    const kpiEl = document.getElementById('kpiGrid');
    if (state.mode === 'shan') {
      kpiEl.innerHTML = `
        <div class="kpi-card">
          <div class="kpi-label">ပွိုင့် (Sum mod 10)</div>
          <div class="kpi-value accent tabular-nums">${a.total ? a.mod10 : '—'} <span style="font-size:12px;color:var(--text-muted);">ပွိုင့်</span></div>
          <div class="kpi-sub tabular-nums">${a.total ? `${a.shanMultiplier} ဆ (စုစုပေါင်း ${a.sum})` : 'ဖဲရွေးပါ'}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">အကြီး / အသေး / 0</div>
          <div class="kpi-value tabular-nums" style="font-size:19px;">${a.magCounts.high} / ${a.magCounts.low} / ${a.magCounts.zero}</div>
          <div class="kpi-sub">5–9 • 1–4 • ဆယ်/ရုပ်</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">အနီ / အနက်</div>
          <div class="kpi-value tabular-nums" style="font-size:19px;"><span class="suit-red-text">${a.colorCounts.red}</span> : ${a.colorCounts.black}</div>
          <div class="kpi-sub tabular-nums">${fmtPct(a.colorCounts.red, a.total)} / ${fmtPct(a.colorCounts.black, a.total)}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">ပျမ်းမျှ / ကွာဟချက်</div>
          <div class="kpi-value tabular-nums" style="font-size:19px;">${a.total ? a.avg.toFixed(2) : '—'}</div>
          <div class="kpi-sub tabular-nums">ကွာဟချက်: ${a.total ? a.spread : '—'}</div>
        </div>
      `;
    } else {
      kpiEl.innerHTML = `
        <div class="kpi-card">
          <div class="kpi-label">စုစုပေါင်း တန်ဖိုး</div>
          <div class="kpi-value accent tabular-nums">${a.total ? a.sum : '—'}</div>
          <div class="kpi-sub tabular-nums">ပျမ်းမျှ: ${a.total ? a.avg.toFixed(2) : '—'}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">အကြီးဆုံး / အသေးဆုံး</div>
          <div class="kpi-value tabular-nums" style="font-size:19px;">${a.total ? `${a.maxCard.rank}${a.maxCard.symbol} / ${a.minCard.rank}${a.minCard.symbol}` : '—'}</div>
          <div class="kpi-sub tabular-nums">ကွာဟချက်: ${a.total ? a.spread : '—'}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">အနီ / အနက်</div>
          <div class="kpi-value tabular-nums" style="font-size:19px;"><span class="suit-red-text">${a.colorCounts.red}</span> : ${a.colorCounts.black}</div>
          <div class="kpi-sub tabular-nums">${fmtPct(a.colorCounts.red, a.total)} / ${fmtPct(a.colorCounts.black, a.total)}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">အကြီး / အသေး${state.mode === 'hilo' ? ' / အလယ်' : ''}</div>
          <div class="kpi-value tabular-nums" style="font-size:19px;">${a.magCounts.high} / ${a.magCounts.low}${state.mode === 'hilo' ? ` / ${a.magCounts.mid}` : ''}</div>
          <div class="kpi-sub tabular-nums">${fmtPct(a.magCounts.high, a.total)} / ${fmtPct(a.magCounts.low, a.total)}</div>
        </div>
      `;
    }

    // 1. Color & Suit
    document.getElementById('colorVerdictBadge').textContent = a.total === 0 ? '—'
      : a.colorCounts.red > a.colorCounts.black ? 'အနီ များသည်'
      : a.colorCounts.black > a.colorCounts.red ? 'အနက် များသည်' : 'တူညီသည်';

    const redPct = pct(a.colorCounts.red, a.total);
    const blackPct = pct(a.colorCounts.black, a.total);
    document.getElementById('colorAnalysisBody').innerHTML = `
      <div class="bar-group">
        <div class="bar-labels tabular-nums">
          <span style="color:var(--red);">♥♦ အနီ: ${a.colorCounts.red} ချပ် (${redPct.toFixed(1)}%)</span>
          <span>♠♣ အနက်: ${a.colorCounts.black} ချပ် (${blackPct.toFixed(1)}%)</span>
        </div>
        <div class="bar-track">
          <div class="bar-fill" style="width:${redPct}%;background:#dc2626;"></div>
          <div class="bar-fill" style="width:${blackPct}%;background:#3f3f46;"></div>
        </div>
      </div>
      <div class="suits-grid">
        ${SUITS.map(s => {
          const cnt = a.suitCounts[s.key];
          const p = pct(cnt, a.total);
          return `
            <div class="mini-box">
              <div class="mini-box-row">
                <span class="${s.color === 'red' ? 'suit-red-text' : ''}" style="font-weight:800;">${s.symbol} ${s.nameMy}</span>
                <span class="tabular-nums" style="font-weight:800;">${cnt} ချပ်</span>
              </div>
              <div class="bar-track thin"><div class="bar-fill" style="width:${p}%;background:${s.color === 'red' ? '#dc2626' : '#52525b'};"></div></div>
              <span class="tabular-nums" style="color:var(--text-muted);">${p.toFixed(1)}% (${s.colorMy})</span>
            </div>
          `;
        }).join('')}
      </div>
    `;

    // 2. High / Low
    let hlVerdict = '—';
    if (a.total > 0) {
      if (state.mode === 'shan') {
        if (a.magCounts.high > a.magCounts.low && a.magCounts.high >= a.magCounts.zero) hlVerdict = 'အကြီး (5–9) များသည်';
        else if (a.magCounts.low > a.magCounts.high && a.magCounts.low >= a.magCounts.zero) hlVerdict = 'အသေး (1–4) များသည်';
        else if (a.magCounts.zero > a.magCounts.high && a.magCounts.zero > a.magCounts.low) hlVerdict = 'ဆယ်/ရုပ် (0) များသည်';
        else hlVerdict = 'ညီမျှသည်';
      } else {
        hlVerdict = a.magCounts.high > a.magCounts.low ? 'အကြီး များသည်' : a.magCounts.low > a.magCounts.high ? 'အသေး များသည်' : 'တူညီသည်';
      }
    }
    document.getElementById('highLowVerdictBadge').textContent = hlVerdict;

    const lowPct = pct(a.magCounts.low, a.total);
    const midPct = pct(a.magCounts.mid, a.total);
    const zeroPct = pct(a.magCounts.zero, a.total);
    const highPct = pct(a.magCounts.high, a.total);

    const minScale = state.mode === 'shan' ? 0 : (state.aceHigh ? 2 : 1);
    const maxScale = state.mode === 'shan' ? 9 : (state.aceHigh ? 14 : 13);
    const range = maxScale - minScale;
    const grouped = {};
    for (const c of a.cards) {
      const v = getCardValue(c);
      (grouped[v] = grouped[v] || []).push(c);
    }

    const ticks = [];
    for (let v = minScale; v <= maxScale; v++) {
      const left = ((v - minScale) / range) * 100;
      const lbl = state.mode === 'shan' ? String(v) : (v === 1 || v === 14 ? 'A' : v === 11 ? 'J' : v === 12 ? 'Q' : v === 13 ? 'K' : String(v));
      ticks.push(`<span class="nl-tick tabular-nums" style="left:${left}%;">${lbl}</span>`);
    }

    const dots = Object.entries(grouped).map(([vs, list]) => {
      const v = Number(vs);
      const left = ((v - minScale) / range) * 100;
      const mk = getMagnitudeClass(list[0]).key;
      const color = mk === 'high' ? '#059669' : mk === 'low' ? '#2563eb' : mk === 'mid' ? '#d97706' : '#64748b';
      const title = list.map(c => `${c.rank}${c.symbol}`).join(', ');
      return `<div class="nl-dot-stack" style="left:${left}%;" title="${title} (တန်ဖိုး ${v})">${list.map(() => `<span class="nl-dot" style="background:${color};"></span>`).join('')}</div>`;
    }).join('');

    let zones = '';
    if (state.mode === 'shan') {
      const z0 = ((0.5 - minScale) / range) * 100;
      const zLow = (4 / range) * 100;
      zones = `<div class="nl-zone" style="left:0;width:${z0}%;background:rgba(100,116,139,0.16);"></div>
               <div class="nl-zone" style="left:${z0}%;width:${zLow}%;background:rgba(37,99,235,0.12);"></div>
               <div class="nl-zone" style="left:${z0 + zLow}%;right:0;background:rgba(5,150,105,0.12);"></div>`;
    } else if (state.mode === 'hilo') {
      const zLow = ((6.5 - minScale) / range) * 100;
      const zMid = (1 / range) * 100;
      zones = `<div class="nl-zone" style="left:0;width:${zLow}%;background:rgba(37,99,235,0.12);"></div>
               <div class="nl-zone" style="left:${zLow}%;width:${zMid}%;background:rgba(217,119,6,0.16);"></div>
               <div class="nl-zone" style="left:${zLow + zMid}%;right:0;background:rgba(5,150,105,0.12);"></div>`;
    } else {
      const zLow = ((7.5 - minScale) / range) * 100;
      zones = `<div class="nl-zone" style="left:0;width:${zLow}%;background:rgba(37,99,235,0.12);"></div>
               <div class="nl-zone" style="left:${zLow}%;right:0;background:rgba(5,150,105,0.12);"></div>`;
    }

    document.getElementById('highLowAnalysisBody').innerHTML = `
      <div class="bar-group">
        <div class="bar-labels tabular-nums">
          <span style="color:var(--blue);">အသေး: ${a.magCounts.low} (${lowPct.toFixed(1)}%)</span>
          ${state.mode === 'hilo' ? `<span style="color:var(--amber);">အလယ် (7): ${a.magCounts.mid} (${midPct.toFixed(1)}%)</span>` : ''}
          ${state.mode === 'shan' ? `<span style="color:var(--text-muted);">0 (ဆယ်/ရုပ်): ${a.magCounts.zero} (${zeroPct.toFixed(1)}%)</span>` : ''}
          <span style="color:var(--emerald);">အကြီး: ${a.magCounts.high} (${highPct.toFixed(1)}%)</span>
        </div>
        <div class="bar-track">
          <div class="bar-fill" style="width:${lowPct}%;background:#2563eb;"></div>
          ${state.mode === 'hilo' ? `<div class="bar-fill" style="width:${midPct}%;background:#d97706;"></div>` : ''}
          ${state.mode === 'shan' ? `<div class="bar-fill" style="width:${zeroPct}%;background:#64748b;"></div>` : ''}
          <div class="bar-fill" style="width:${highPct}%;background:#059669;"></div>
        </div>
      </div>

      <div class="number-line-box">
        <div class="mini-box-row" style="font-size:12px;color:var(--text-muted);">
          <span>ကိန်းဂဏန်း ဖြန့်ဝေမှုမျဉ်း (${minScale} – ${maxScale})</span>
          <span>အစက် ၁ စက် = ဖဲ ၁ ချပ်</span>
        </div>
        <div class="number-line-track">${zones}<div class="nl-baseline"></div><div class="nl-inner">${dots}</div></div>
        <div class="nl-ticks">${ticks.join('')}</div>
      </div>

      ${a.total > 0 ? `
        <div class="suits-grid">
          <div class="mini-box">
            <div class="mini-box-row">
              <span style="color:var(--text-muted);">အကြီးဆုံး:</span>
              <span class="tabular-nums ${a.maxCard.color === 'red' ? 'suit-red-text' : ''}" style="font-weight:800;">${a.maxCard.rank}${a.maxCard.symbol} (${a.maxVal})</span>
            </div>
          </div>
          <div class="mini-box">
            <div class="mini-box-row">
              <span style="color:var(--text-muted);">အသေးဆုံး:</span>
              <span class="tabular-nums ${a.minCard.color === 'red' ? 'suit-red-text' : ''}" style="font-weight:800;">${a.minCard.rank}${a.minCard.symbol} (${a.minVal})</span>
            </div>
          </div>
        </div>
      ` : ''}
    `;

    // 3. Number / Parity
    document.getElementById('parityVerdictBadge').textContent = a.total === 0 ? '—'
      : a.parityCounts.even > a.parityCounts.odd ? 'စုံ (Even) များသည်'
      : a.parityCounts.odd > a.parityCounts.even ? 'မ (Odd) များသည်' : 'တူညီသည်';

    const evenPct = pct(a.parityCounts.even, a.total);
    const oddPct = pct(a.parityCounts.odd, a.total);
    const freqs = Object.entries(a.rankCounts).sort((x, y) => (y[1] - x[1]) || (getCardValue(CARD_MAP[`${y[0]}_spades`]) - getCardValue(CARD_MAP[`${x[0]}_spades`])));

    document.getElementById('numberAnalysisBody').innerHTML = `
      <div class="bar-group">
        <div class="bar-labels tabular-nums">
          <span>စုံ (Even): ${a.parityCounts.even} ချပ် (${evenPct.toFixed(1)}%)</span>
          <span>မ (Odd): ${a.parityCounts.odd} ချပ် (${oddPct.toFixed(1)}%)</span>
        </div>
        <div class="bar-track thin">
          <div class="bar-fill" style="width:${evenPct}%;background:#0284c7;"></div>
          <div class="bar-fill" style="width:${oddPct}%;background:#ea580c;"></div>
        </div>
      </div>

      <div class="cat-grid">
        <div class="cat-card">
          <div style="color:var(--text-muted);">နံပါတ် (2–10)</div>
          <div class="cat-val tabular-nums">${a.catCounts.number}</div>
          <div class="tabular-nums" style="color:var(--text-muted);">${fmtPct(a.catCounts.number, a.total)}</div>
        </div>
        <div class="cat-card">
          <div style="color:var(--text-muted);">ရုပ်ပုံ (J/Q/K)</div>
          <div class="cat-val tabular-nums">${a.catCounts.face}</div>
          <div class="tabular-nums" style="color:var(--text-muted);">${fmtPct(a.catCounts.face, a.total)}</div>
        </div>
        <div class="cat-card">
          <div style="color:var(--text-muted);">အေ့စ် (A)</div>
          <div class="cat-val tabular-nums">${a.catCounts.ace}</div>
          <div class="tabular-nums" style="color:var(--text-muted);">${fmtPct(a.catCounts.ace, a.total)}</div>
        </div>
      </div>

      <div style="margin-top:12px;">
        <div style="font-size:12px;font-weight:700;color:var(--text-muted);">နံပါတ်တူ စုစည်းမှု (Frequency)</div>
        <div class="freq-wrap">
          ${freqs.length === 0 ? `<span style="font-size:12px;color:var(--text-muted);">—</span>` : freqs.map(([r, c]) => `<span class="freq-chip tabular-nums ${c >= 2 ? 'dup' : ''}">${r}: ×${c}</span>`).join('')}
        </div>
      </div>
    `;

    // 4. Table
    document.getElementById('tableCountNote').textContent = `${a.total} ချပ်`;
    const tbody = document.getElementById('detailTableBody');
    if (a.total === 0) {
      tbody.innerHTML = `<tr><td colspan="8" class="text-center" style="color:var(--text-muted);padding:18px;">ပြသရန် ဖဲချပ် မရှိသေးပါ</td></tr>`;
    } else {
      tbody.innerHTML = sortedIds.map((id, i) => {
        const c = CARD_MAP[id];
        const mag = getMagnitudeClass(c);
        const magColor = mag.key === 'high' ? 'var(--emerald)' : mag.key === 'low' ? 'var(--blue)' : mag.key === 'mid' ? 'var(--amber)' : 'var(--text-muted)';
        const rankSub = RANK_LABELS_MY[c.rank] ? ` <span style="color:var(--text-muted);">(${RANK_LABELS_MY[c.rank]})</span>` : '';
        return `
          <tr>
            <td class="tabular-nums" style="color:var(--text-muted);">${i + 1}</td>
            <td class="${c.color === 'red' ? 'suit-red-text' : ''}" style="font-weight:800;">${c.rank}${c.symbol}${rankSub}</td>
            <td><span style="display:inline-flex;align-items:center;gap:6px;"><span style="width:9px;height:9px;border-radius:50%;background:${c.color === 'red' ? '#dc2626' : '#3f3f46'};"></span>${c.colorMy}</span></td>
            <td>${c.symbol} ${c.suitNameMy}</td>
            <td class="tabular-nums" style="font-weight:800;">${getCardValue(c)}</td>
            <td>${getCategory(c).label}</td>
            <td>${isEven(c) ? 'စုံ (Even)' : 'မ (Odd)'}</td>
            <td style="font-weight:700;color:${magColor};">${mag.label}</td>
          </tr>
        `;
      }).join('');
    }
  }

  function compareHandsWinner(a, b) {
    if (a.total === 0 && b.total === 0) return { winner: 'none', text: 'လက် A နှင့် လက် B ထဲသို့ ဖဲချပ်များ ရွေးထည့်ပါ' };
    if (a.total === 0) return { winner: 'B', text: 'လက် B အသာစီးရထားသည် (လက် A တွင် ဖဲမရှိသေးပါ)' };
    if (b.total === 0) return { winner: 'A', text: 'လက် A အသာစီးရထားသည် (လက် B တွင် ဖဲမရှိသေးပါ)' };
    if (state.mode === 'shan') {
      if (a.shanRankTier !== b.shanRankTier) return a.shanRankTier > b.shanRankTier ? { winner: 'A', text: '🏆 လက် A အနိုင်ရသည် (အထူးအဆင့် သာသည်)' } : { winner: 'B', text: '🏆 လက် B အနိုင်ရသည် (အထူးအဆင့် သာသည်)' };
      if (a.shanRankTier === 2) {
        const ra = getStandardRankIndex(a.cards[0], true), rb = getStandardRankIndex(b.cards[0], true);
        return ra > rb ? { winner: 'A', text: `🏆 လက် A အနိုင်ရသည် (သုံးချပ်တူ ${a.cards[0].rank} vs ${b.cards[0].rank})` } : { winner: 'B', text: `🏆 လက် B အနိုင်ရသည် (သုံးချပ်တူ ${b.cards[0].rank} vs ${a.cards[0].rank})` };
      }
      if (a.shanRankTier === 1) {
        const aR = Math.max(...a.cards.map(c => getStandardRankIndex(c, true))), bR = Math.max(...b.cards.map(c => getStandardRankIndex(c, true)));
        if (aR !== bR) return aR > bR ? { winner: 'A', text: '🏆 လက် A အနိုင်ရသည် (ရုပ်ပုံသုံးချပ် အကြီးဆုံးဖဲ သာသည်)' } : { winner: 'B', text: '🏆 လက် B အနိုင်ရသည် (ရုပ်ပုံသုံးချပ် အကြီးဆုံးဖဲ သာသည်)' };
      }
      if (a.mod10 !== b.mod10) return a.mod10 > b.mod10 ? { winner: 'A', text: `🏆 လက် A အနိုင်ရသည် (${a.mod10} ပွိုင့် vs ${b.mod10} ပွိုင့်)` } : { winner: 'B', text: `🏆 လက် B အနိုင်ရသည် (${b.mod10} ပွိုင့် vs ${a.mod10} ပွိုင့်)` };
      const ah = Math.max(...a.cards.map(c => getStandardRankIndex(c, true))), bh = Math.max(...b.cards.map(c => getStandardRankIndex(c, true)));
      if (ah !== bh) return ah > bh ? { winner: 'A', text: '🏆 လက် A အသာစီးရသည် (ပွိုင့်တူ • အကြီးဆုံးဖဲ သာသည်)' } : { winner: 'B', text: '🏆 လက် B အသာစီးရသည် (ပွိုင့်တူ • အကြီးဆုံးဖဲ သာသည်)' };
      return { winner: 'tie', text: `🤝 သရေကျသည် (${a.mod10} ပွိုင့်ချင်း တူညီ)` };
    }
    if (a.sum !== b.sum) return a.sum > b.sum ? { winner: 'A', text: `🏆 လက် A အသာစီးရသည် (စုစုပေါင်း ${a.sum} vs ${b.sum})` } : { winner: 'B', text: `🏆 လက် B အသာစီးရသည် (စုစုပေါင်း ${b.sum} vs ${a.sum})` };
    if (a.maxVal !== b.maxVal) return a.maxVal > b.maxVal ? { winner: 'A', text: `🏆 လက် A အသာစီးရသည် (အကြီးဆုံးဖဲ ${a.maxCard.rank}${a.maxCard.symbol})` } : { winner: 'B', text: `🏆 လက် B အသာစီးရသည် (အကြီးဆုံးဖဲ ${b.maxCard.rank}${b.maxCard.symbol})` };
    return { winner: 'tie', text: `🤝 သရေကျသည် (စုစုပေါင်း ${a.sum} တူညီ)` };
  }

  function renderCompareTab() {
    const a = analyzeCards(state.handA);
    const b = analyzeCards(state.handB);
    const verdict = compareHandsWinner(a, b);
    const banner = document.getElementById('compareVerdictBanner');
    banner.textContent = verdict.text;
    banner.style.borderColor = verdict.winner === 'A' ? '#2563eb' : verdict.winner === 'B' ? '#d97706' : 'var(--border)';
    banner.style.color = verdict.winner === 'A' ? 'var(--blue)' : verdict.winner === 'B' ? 'var(--amber)' : 'var(--text)';

    const btnA = document.getElementById('targetHandABtn');
    const btnB = document.getElementById('targetHandBBtn');
    btnA.style.background = state.compareTarget === 'A' ? '#2563eb' : 'var(--secondary)';
    btnA.style.color = state.compareTarget === 'A' ? '#ffffff' : 'var(--secondary-fg)';
    btnB.style.background = state.compareTarget === 'B' ? '#d97706' : 'var(--secondary)';
    btnB.style.color = state.compareTarget === 'B' ? '#ffffff' : 'var(--secondary-fg)';

    document.getElementById('handAPanel').style.borderColor = state.compareTarget === 'A' ? '#2563eb' : 'var(--border)';
    document.getElementById('handBPanel').style.borderColor = state.compareTarget === 'B' ? '#d97706' : 'var(--border)';
    document.getElementById('handAStatus').textContent = state.compareTarget === 'A' ? '(ရွေးထည့်နေသည်)' : '';
    document.getElementById('handBStatus').textContent = state.compareTarget === 'B' ? '(ရွေးထည့်နေသည်)' : '';
    document.getElementById('handAScoreBadge').textContent = a.total ? (state.mode === 'shan' ? `${a.mod10} ပွိုင့် (${a.shanMultiplier}x)` : `စုစုပေါင်း ${a.sum}`) : '0 ချပ်';
    document.getElementById('handBScoreBadge').textContent = b.total ? (state.mode === 'shan' ? `${b.mod10} ပွိုင့် (${b.shanMultiplier}x)` : `စုစုပေါင်း ${b.sum}`) : '0 ချပ်';

    document.getElementById('handACards').innerHTML = a.total ? state.handA.map(id => renderHandCardHTML(CARD_MAP[id], `data-remove-compare="A:${id}"`)).join('') : `<div class="empty-state">ဖဲချပ် မရှိသေးပါ</div>`;
    document.getElementById('handBCards').innerHTML = b.total ? state.handB.map(id => renderHandCardHTML(CARD_MAP[id], `data-remove-compare="B:${id}"`)).join('') : `<div class="empty-state">ဖဲချပ် မရှိသေးပါ</div>`;

    const mini = an => `
      <div class="mini-box"><div class="mini-box-row"><span style="color:var(--text-muted);">အနီ / အနက်:</span><span class="tabular-nums" style="font-weight:700;">${an.colorCounts.red} / ${an.colorCounts.black}</span></div></div>
      <div class="mini-box"><div class="mini-box-row"><span style="color:var(--text-muted);">အကြီး / အသေး:</span><span class="tabular-nums" style="font-weight:700;">${an.magCounts.high} / ${an.magCounts.low}</span></div></div>
    `;
    document.getElementById('handAMetrics').innerHTML = mini(a);
    document.getElementById('handBMetrics').innerHTML = mini(b);

    renderDeckInto('compareDeckContainer', 'compare');

    const edge = (va, vb) => va > vb ? `<span style="color:var(--blue);font-weight:800;">လက် A</span>` : vb > va ? `<span style="color:var(--amber);font-weight:800;">လက် B</span>` : `<span style="color:var(--text-muted);">တူညီ</span>`;
    const rows = [
      ['ဖဲအရေအတွက်', a.total, b.total, edge(a.total, b.total)],
      [state.mode === 'shan' ? 'ပွိုင့် (mod 10)' : 'စုစုပေါင်း တန်ဖိုး', state.mode === 'shan' ? (a.total ? a.mod10 : '—') : (a.total ? a.sum : '—'), state.mode === 'shan' ? (b.total ? b.mod10 : '—') : (b.total ? b.sum : '—'), state.mode === 'shan' ? edge(a.mod10, b.mod10) : edge(a.sum, b.sum)],
      ['ပျမ်းမျှ တန်ဖိုး', a.total ? a.avg.toFixed(2) : '—', b.total ? b.avg.toFixed(2) : '—', edge(a.avg, b.avg)],
      ['အကြီးဆုံးဖဲ', a.maxCard ? `${a.maxCard.rank}${a.maxCard.symbol} (${a.maxVal})` : '—', b.maxCard ? `${b.maxCard.rank}${b.maxCard.symbol} (${b.maxVal})` : '—', edge(a.total ? a.maxVal : -1, b.total ? b.maxVal : -1)],
      ['အကြီး (High)', `${a.magCounts.high} (${fmtPct(a.magCounts.high, a.total)})`, `${b.magCounts.high} (${fmtPct(b.magCounts.high, b.total)})`, edge(a.magCounts.high, b.magCounts.high)],
      ['အသေး (Low)', `${a.magCounts.low} (${fmtPct(a.magCounts.low, a.total)})`, `${b.magCounts.low} (${fmtPct(b.magCounts.low, b.total)})`, edge(a.magCounts.low, b.magCounts.low)],
      ['အနီ (♥♦)', a.colorCounts.red, b.colorCounts.red, edge(a.colorCounts.red, b.colorCounts.red)],
      ['အနက် (♠♣)', a.colorCounts.black, b.colorCounts.black, edge(a.colorCounts.black, b.colorCounts.black)],
      ['စုံ / မ', `${a.parityCounts.even} / ${a.parityCounts.odd}`, `${b.parityCounts.even} / ${b.parityCounts.odd}`, '—'],
      ['ပုံသဏ္ဍာန်တူ (Flush)', a.isSameSuit ? '✓ ဟုတ်' : 'မဟုတ်', b.isSameSuit ? '✓ ဟုတ်' : 'မဟုတ်', edge(a.isSameSuit ? 1 : 0, b.isSameSuit ? 1 : 0)]
    ];
    document.getElementById('compareTableBody').innerHTML = rows.map(r => `<tr><td style="font-weight:600;">${r[0]}</td><td class="text-center tabular-nums">${r[1]}</td><td class="text-center tabular-nums">${r[2]}</td><td class="text-right">${r[3]}</td></tr>`).join('');
  }

  function renderDeckProbTab() {
    const selSet = new Set(state.selected);
    const rem = analyzeCards(DECK.filter(c => !selSet.has(c.id)).map(c => c.id));
    document.getElementById('remainingPill').textContent = `ကျန်ရှိ: ${rem.total} / 52 ချပ်`;

    const row = (label, cnt, color, sub = '') => {
      const p = pct(cnt, rem.total);
      return `
        <div class="bar-group" style="margin-bottom:8px;">
          <div class="bar-labels tabular-nums">
            <span style="font-weight:600;">${label}${sub ? ` <span style="color:var(--text-muted);font-weight:400;">${sub}</span>` : ''}</span>
            <span>${cnt} ချပ် • ${p.toFixed(1)}%</span>
          </div>
          <div class="bar-track thin"><div class="bar-fill" style="width:${p}%;background:${color};"></div></div>
        </div>
      `;
    };

    document.getElementById('remainingSummaryCards').innerHTML = `
      <div class="panel">
        <h3 style="margin:0 0 12px;font-size:14px;">ကာလာနှင့် ပုံသဏ္ဍာန် ထွက်နိုင်ခြေ</h3>
        ${row('♥♦ အနီ (Red)', rem.colorCounts.red, '#dc2626')}
        ${row('♠♣ အနက် (Black)', rem.colorCounts.black, '#3f3f46')}
        <div style="border-top:1px solid var(--border-subtle);padding-top:10px;margin-top:6px;">
          ${SUITS.map(s => row(`${s.symbol} ${s.nameMy}`, rem.suitCounts[s.key], s.color === 'red' ? '#dc2626' : '#52525b')).join('')}
        </div>
      </div>
      <div class="panel">
        <h3 style="margin:0 0 12px;font-size:14px;">ကိန်းဂဏန်း အကြီး / အသေး ထွက်နိုင်ခြေ</h3>
        ${row('အကြီး (High)', rem.magCounts.high, '#059669', state.mode === 'shan' ? '(5–9)' : state.aceHigh ? '(8–A)' : '(8–K)')}
        ${state.mode === 'hilo' ? row('အလယ် (Mid)', rem.magCounts.mid, '#d97706', '(7)') : ''}
        ${state.mode === 'shan' ? row('ဆယ် / ရုပ် (0)', rem.magCounts.zero, '#64748b', '(10/J/Q/K)') : ''}
        ${row('အသေး (Low)', rem.magCounts.low, '#2563eb', state.mode === 'shan' ? '(1–4)' : state.mode === 'hilo' ? (state.aceHigh ? '(2–6)' : '(A–6)') : (state.aceHigh ? '(2–7)' : '(A–7)'))}
      </div>
      <div class="panel">
        <h3 style="margin:0 0 12px;font-size:14px;">စုံ/မ နှင့် ဖဲအုပ်စု ထွက်နိုင်ခြေ</h3>
        ${row('စုံ (Even)', rem.parityCounts.even, '#0284c7')}
        ${row('မ (Odd)', rem.parityCounts.odd, '#ea580c')}
        <div style="border-top:1px solid var(--border-subtle);padding-top:10px;margin-top:6px;">
          ${row('နံပါတ်ဖဲ (2–10)', rem.catCounts.number, '#0d9488')}
          ${row('ရုပ်ပုံဖဲ (J/Q/K)', rem.catCounts.face, '#d97706')}
          ${row('အေ့စ် (A)', rem.catCounts.ace, '#db2777')}
        </div>
      </div>
    `;

    document.getElementById('rankProbGrid').innerHTML = RANKS.map(r => {
      const cnt = rem.rankCounts[r] || 0;
      const p = pct(cnt, rem.total);
      const pips = Array.from({ length: 4 }, (_, i) => `<span class="pip ${i < cnt ? 'filled' : ''}"></span>`).join('');
      return `
        <div class="rank-prob-cell ${cnt === 0 ? 'empty' : ''}">
          <strong style="font-size:16px;">${r}</strong>
          <div class="pips-row">${pips}</div>
          <span class="tabular-nums" style="font-weight:700;">${cnt} / 4</span>
          <span class="tabular-nums" style="color:var(--text-muted);">${p.toFixed(1)}%</span>
        </div>
      `;
    }).join('');
  }

  function renderHistoryTab() {
    document.getElementById('historyCountBadge').textContent = state.history.length;
    let totalCards = 0, totalRed = 0, totalBlack = 0, totalHigh = 0, totalLow = 0;
    for (const h of state.history) {
      totalCards += h.total; totalRed += h.red; totalBlack += h.black; totalHigh += h.high; totalLow += h.low;
    }
    document.getElementById('historyAggregate').innerHTML = `
      <div class="mini-box"><span style="color:var(--text-muted);">မှတ်တမ်း စုစုပေါင်း</span><strong class="tabular-nums" style="font-size:20px;">${state.history.length} ပွဲ</strong><span class="tabular-nums" style="color:var(--text-muted);">ဖဲချပ်ပေါင်း: ${totalCards} ချပ်</span></div>
      <div class="mini-box"><span style="color:var(--text-muted);">စုစုပေါင်း အနီ / အနက်</span><strong class="tabular-nums" style="font-size:20px;"><span class="suit-red-text">${totalRed}</span> : ${totalBlack}</strong><span class="tabular-nums" style="color:var(--text-muted);">${fmtPct(totalRed, totalCards)} / ${fmtPct(totalBlack, totalCards)}</span></div>
      <div class="mini-box"><span style="color:var(--text-muted);">စုစုပေါင်း အကြီး / အသေး</span><strong class="tabular-nums" style="font-size:20px;"><span style="color:var(--emerald);">${totalHigh}</span> : <span style="color:var(--blue);">${totalLow}</span></strong><span class="tabular-nums" style="color:var(--text-muted);">${fmtPct(totalHigh, totalHigh + totalLow)} / ${fmtPct(totalLow, totalHigh + totalLow)}</span></div>
    `;

    const listEl = document.getElementById('historyList');
    if (state.history.length === 0) {
      listEl.innerHTML = `<div class="panel empty-state">သိမ်းဆည်းထားသော မှတ်တမ်း မရှိသေးပါ။ “ခွဲခြားစိတ်ဖြာမည်” စာမျက်နှာမှ “မှတ်တမ်းသိမ်း” ခလုတ်ကို နှိပ်၍ သိမ်းဆည်းနိုင်ပါသည်။</div>`;
      return;
    }
    const modeLabel = { standard: 'စံစနစ်', hilo: 'Hi-Lo', shan: 'ရှမ်းကိုးမီး' };
    listEl.innerHTML = state.history.map(item => `
      <div class="panel history-item">
        <div>
          <div style="display:flex;align-items:center;gap:8px;font-size:12px;">
            <span class="pill">${modeLabel[item.mode] || item.mode}</span>
            <span class="tabular-nums" style="color:var(--text-muted);">${item.timestamp}</span>
          </div>
          <div class="history-cards-row">
            ${item.cards.map(id => {
              const c = CARD_MAP[id];
              return c ? `<span class="mini-card-pill" style="color:${c.color === 'red' ? '#dc2626' : '#18181b'};">${c.rank}${c.symbol}</span>` : '';
            }).join('')}
          </div>
          <div class="tabular-nums" style="font-size:12px;color:var(--text-muted);">
            အနီ/အနက်: <strong style="color:var(--text);">${item.red}/${item.black}</strong> •
            အကြီး/အသေး: <strong style="color:var(--text);">${item.high}/${item.low}</strong> •
            ${item.mode === 'shan' ? `ပွိုင့်: <strong style="color:var(--text);">${item.mod10}</strong>` : `စုစုပေါင်း: <strong style="color:var(--text);">${item.sum}</strong>`}
          </div>
        </div>
        <div class="actions-row">
          <button type="button" data-restore-id="${item.id}" class="btn btn-primary">ပြန်ဖွင့်</button>
          <button type="button" data-delete-id="${item.id}" class="btn btn-ghost">ဖျက်</button>
        </div>
      </div>
    `).join('');
  }

  function updateChrome() {
    applyTheme();
    document.getElementById('modeSelect').value = state.mode;
    document.getElementById('sortSelect').value = state.sortBy;
    document.getElementById('aceToggleWrap').style.display = state.mode === 'shan' ? 'none' : 'inline-flex';
    document.querySelectorAll('.ace-btn').forEach(b => b.classList.toggle('active', (b.dataset.ace === '14') === state.aceHigh));
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.toggle('active', b.dataset.tab === state.tab));
    document.querySelectorAll('.tab-panel').forEach(p => p.classList.toggle('active', p.id === `tab-${state.tab}`));
    document.querySelectorAll('.filter-btn').forEach(b => b.classList.toggle('active', b.dataset.filter === state.filter));
    document.getElementById('historyCountBadge').textContent = state.history.length;
  }

  function renderAll() {
    updateChrome();
    if (state.tab === 'analyze') renderAnalyzeTab();
    else if (state.tab === 'compare') renderCompareTab();
    else if (state.tab === 'deck') renderDeckProbTab();
    else if (state.tab === 'history') renderHistoryTab();
  }

  function pickRandomCards(count) {
    const pool = DECK.map(c => c.id);
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    return pool.slice(0, count);
  }

  document.getElementById('themeToggleBtn').addEventListener('click', () => {
    state.theme = state.theme === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem(THEME_KEY, state.theme); } catch {}
    applyTheme();
  });
  document.getElementById('modeSelect').addEventListener('change', e => { state.mode = e.target.value; renderAll(); });
  document.getElementById('sortSelect').addEventListener('change', e => { state.sortBy = e.target.value; renderAll(); });
  document.querySelectorAll('.ace-btn').forEach(b => b.addEventListener('click', () => { state.aceHigh = b.dataset.ace === '14'; renderAll(); }));
  document.querySelectorAll('.tab-btn').forEach(b => b.addEventListener('click', () => { state.tab = b.dataset.tab; renderAll(); }));
  document.querySelectorAll('.filter-btn').forEach(b => b.addEventListener('click', () => { state.filter = b.dataset.filter; renderAll(); }));
  document.querySelectorAll('.random-btn').forEach(b => b.addEventListener('click', () => {
    const n = parseInt(b.dataset.random, 10);
    state.selected = pickRandomCards(n);
    state.isSample = false;
    renderAll();
    showToast(`ဖဲချပ် ${n} ချပ် ကျပန်းရွေးချယ်ပြီးပါပြီ`);
  }));
  document.getElementById('undoBtn').addEventListener('click', () => { if (state.selected.length) { state.selected.pop(); state.isSample = false; renderAll(); } });
  document.getElementById('clearBtn').addEventListener('click', () => { state.selected = []; state.isSample = false; renderAll(); });
  document.getElementById('saveSnapshotBtn').addEventListener('click', () => {
    if (!state.selected.length) { showToast('သိမ်းဆည်းရန် ဖဲချပ် အနည်းဆုံး ၁ ချပ် ရွေးချယ်ပါ'); return; }
    const a = analyzeCards(state.selected);
    const now = new Date();
    const pad = n => String(n).padStart(2, '0');
    const ts = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
    state.history.unshift({ id: `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`, timestamp: ts, mode: state.mode, aceHigh: state.aceHigh, cards: [...state.selected], total: a.total, red: a.colorCounts.red, black: a.colorCounts.black, high: a.magCounts.high, low: a.magCounts.low, sum: a.sum, mod10: a.mod10 });
    persistHistory();
    renderAll();
    showToast('မှတ်တမ်း သိမ်းဆည်းပြီးပါပြီ');
  });

  document.getElementById('targetHandABtn').addEventListener('click', () => { state.compareTarget = 'A'; renderCompareTab(); });
  document.getElementById('targetHandBBtn').addEventListener('click', () => { state.compareTarget = 'B'; renderCompareTab(); });
  document.getElementById('handAPanel').addEventListener('click', e => { if (!e.target.closest('[data-remove-compare]')) { state.compareTarget = 'A'; renderCompareTab(); } });
  document.getElementById('handBPanel').addEventListener('click', e => { if (!e.target.closest('[data-remove-compare]')) { state.compareTarget = 'B'; renderCompareTab(); } });
  document.querySelectorAll('.deal-btn').forEach(b => b.addEventListener('click', () => {
    const n = parseInt(b.dataset.dealCount, 10);
    const cards = pickRandomCards(n * 2);
    state.handA = cards.slice(0, n); state.handB = cards.slice(n, n * 2);
    renderCompareTab();
    showToast(`လက် A နှင့် B သို့ ${n} ချပ်စီ ကျပန်းဝေပြီးပါပြီ`);
  }));
  document.getElementById('clearCompareBtn').addEventListener('click', () => { state.handA = []; state.handB = []; renderCompareTab(); });
  document.getElementById('clearHistoryBtn').addEventListener('click', () => { state.history = []; persistHistory(); renderHistoryTab(); showToast('မှတ်တမ်းအားလုံး ဖျက်ပြီးပါပြီ'); });

  document.addEventListener('click', e => {
    const deckBtn = e.target.closest('[data-card-id]');
    if (deckBtn) {
      const id = deckBtn.dataset.cardId;
      if (deckBtn.dataset.deckMode === 'analyze') {
        const idx = state.selected.indexOf(id);
        if (idx >= 0) state.selected.splice(idx, 1); else state.selected.push(id);
        state.isSample = false;
        renderAnalyzeTab();
      } else {
        const iA = state.handA.indexOf(id), iB = state.handB.indexOf(id);
        if (iA >= 0) state.handA.splice(iA, 1);
        else if (iB >= 0) state.handB.splice(iB, 1);
        else if (state.compareTarget === 'A') state.handA.push(id);
        else state.handB.push(id);
        renderCompareTab();
      }
      return;
    }
    const rm = e.target.closest('[data-remove-card]');
    if (rm) { state.selected = state.selected.filter(x => x !== rm.dataset.removeCard); state.isSample = false; renderAnalyzeTab(); return; }
    const rmC = e.target.closest('[data-remove-compare]');
    if (rmC) {
      const [side, id] = rmC.dataset.removeCompare.split(':');
      if (side === 'A') state.handA = state.handA.filter(x => x !== id); else state.handB = state.handB.filter(x => x !== id);
      renderCompareTab(); return;
    }
    const res = e.target.closest('[data-restore-id]');
    if (res) {
      const item = state.history.find(h => h.id === res.dataset.restoreId);
      if (item) { state.selected = [...item.cards]; state.mode = item.mode; state.aceHigh = item.aceHigh; state.isSample = false; state.tab = 'analyze'; renderAll(); showToast('မှတ်တမ်းမှ ပြန်ဖွင့်ပြီးပါပြီ'); }
      return;
    }
    const del = e.target.closest('[data-delete-id]');
    if (del) { state.history = state.history.filter(h => h.id !== del.dataset.deleteId); persistHistory(); renderHistoryTab(); }
  });

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && state.filter !== 'all') { state.filter = 'all'; renderAll(); }
  });

  renderAll();
})();
