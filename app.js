(function () {
  'use strict';

  var DATA_URL = 'data/index.json';
  var DAILY_DATA_URL = 'data/daily.json';
  var FULL_DUPLEX_DATA_URL = 'data/full_duplex.json';
  var TAB_FULL_DUPLEX = 'full_duplex';
  var PROTOCOL_ORDER = ['xiaozhi', 'realtime'];
  var VIEW_RELEASE = 'release';
  var VIEW_DAILY = 'daily';
  var SLOT_ALL = 'all';
  var SLOT_OFF_PEAK = 'off_peak';
  var SLOT_PEAK = 'peak';
  var SLOT_LABELS = { off_peak: '低峰', peak: '高峰' };
  var SLOT_DEFAULT_TIMES = { off_peak: '09:15', peak: '21:15' };
  var DAILY_FAILED_STATUSES = { failed: true, cancelled: true, interrupted: true };
  var DEFAULT_DAILY_DAYS = 7;
  var DEFAULT_DAILY_PAGE_SIZE = 6;
  var DEFAULT_CHART_METRIC = 'e2e_ms';
  var AB_COMP_PREFIX = 'comp:';
  var METRIC_BARGE_E2E = 'barge_e2e_ms';
  var TOOLTIP_FALLBACK_WIDTH = 190;
  var XIAOZHI_LISTEN_MODES = { auto: true, realtime: true, manual: true };
  var REALTIME_TURN_MODE_LABELS = { server_vad: '自动判停', semantic_vad: '语义判停', auto: '自动判停', manual: '客户端提交' };
  var MIN_MULTI_TRANSPORT_COUNT = 2;
  var KNOWN_TRANSPORTS = { ws: 'ws', websocket: 'ws', rtc: 'rtc', webrtc: 'rtc', mqtt: 'mqtt' };
  var OVERVIEW_KPIS = {
    xiaozhi: ['e2e_ms', 'text_audio_ms', 'barge_confirm_ms', 'pause_takeover'],
    realtime: ['e2e_ms', 'barge_confirm_ms', 'pause_takeover', 'bg_speech_fi']
  };

  var dataset = null;
  var indexLoadFailed = false;
  var indexLoadErrorMsg = '';
  var dailyDataset = null;
  var dailyLoadState = 'idle'; // 'idle' | 'loading' | 'loaded' | 'failed'
  var dailyLoadPromise = null;
  var fullDuplexDataset = null;
  var fullDuplexLoadState = 'idle'; // 'idle' | 'loading' | 'loaded' | 'failed'
  var fullDuplexLoadPromise = null;
  var fullDuplexApi = (typeof window !== 'undefined' && window.BenchmarkFullDuplex)
    ? window.BenchmarkFullDuplex
    : (typeof globalThis !== 'undefined' ? globalThis.BenchmarkFullDuplex : null);
  var fullDuplexState = fullDuplexApi ? fullDuplexApi.createState((typeof window !== 'undefined' && window.location) ? window.location.search : '') : null;
  var state = {
    tab: 'xiaozhi',
    view: VIEW_RELEASE,
    primaryObj: { xiaozhi: '', realtime: '' },
    showCompetitors: true,
    filterText: '',
    pageSize: 8,
    page: 1,
    historyRange: 0,
    ab: { xiaozhi: [null, null], realtime: [null, null] },
    slotFilter: SLOT_ALL,
    dailyDays: DEFAULT_DAILY_DAYS,
    dailyPageSize: DEFAULT_DAILY_PAGE_SIZE,
    dailyPage: 1,
    dailyAb: { xiaozhi: [null, null], realtime: [null, null] },
    chartMetric: { xiaozhi: DEFAULT_CHART_METRIC, realtime: DEFAULT_CHART_METRIC },
    hiddenSeries: {}
  };

  function esc(val) {
    return String(val === null || val === undefined ? '' : val)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function safeHref(url) {
    if (typeof url !== 'string') return '';
    var trimmed = url.trim();
    if (/^https?:\/\//i.test(trimmed) || /^data\/[a-z0-9._-]+\.json$/i.test(trimmed)) {
      return trimmed;
    }
    return '';
  }

  function getProtocolReleases(proto) {
    if (!dataset || !Array.isArray(dataset.releases)) return [];
    return dataset.releases.filter(function (r) { return !!r[proto]; });
  }

  function getObjectMeta(proto) {
    var fallback = { primary: [], competitors: [] };
    if (!dataset || !dataset.objects || !dataset.objects[proto]) return fallback;
    return dataset.objects[proto];
  }

  function getMetricDefs(proto) {
    if (dataset && dataset.metric_defs && Array.isArray(dataset.metric_defs[proto])) {
      return dataset.metric_defs[proto];
    }
    if (dailyDataset && dailyDataset.metric_defs && Array.isArray(dailyDataset.metric_defs[proto])) {
      return dailyDataset.metric_defs[proto];
    }
    return [];
  }

  function getDailyObjectMeta(proto) {
    if (dailyDataset && dailyDataset.objects && dailyDataset.objects[proto]) {
      var dm = dailyDataset.objects[proto];
      if ((dm.primary && dm.primary.length) || (dm.competitors && dm.competitors.length)) {
        return dm;
      }
    }
    return getObjectMeta(proto);
  }

  function getDailyMetricDefs(proto) {
    if (dailyDataset && dailyDataset.metric_defs && Array.isArray(dailyDataset.metric_defs[proto])) {
      return dailyDataset.metric_defs[proto];
    }
    return getMetricDefs(proto);
  }

  function isDailyFailedStatus(status) {
    return !!DAILY_FAILED_STATUSES[String(status || '').toLowerCase()];
  }

  function getProtocolDailyRuns(proto) {
    if (!dailyDataset || !Array.isArray(dailyDataset.runs)) return [];
    return dailyDataset.runs.filter(function (r) { return !!(r && r[proto]); }).map(function (r) {
      var slot = String(r.slot || '').trim();
      var slotLabel = String(r.slot_label || SLOT_LABELS[slot] || slot);
      var dateStr = String(r.date || '');
      return {
        date: dateStr,
        slot: slot,
        slotLabel: slotLabel,
        scheduledTime: String(r.scheduled_time || ''),
        timezone: String(r.timezone || 'Asia/Shanghai'),
        label: (dateStr.length >= 10 ? dateStr.slice(5) : dateStr) + ' ' + slotLabel,
        raw: r,
        xiaozhi: r.xiaozhi,
        realtime: r.realtime
      };
    });
  }

  function releaseTimeHint(build) {
    if (!build || String(build).length < 12) return null;
    var s = String(build);
    var hh = parseInt(s.slice(8, 10), 10);
    var mm = s.slice(10, 12);
    if (isNaN(hh) || hh < 0 || hh > 23) return null;
    var hm = (hh < 10 ? '0' : '') + hh + ':' + mm;
    if (hh >= 19 && hh <= 22) return { time: hm, tag: '晚高峰', cls: 'slot-peak' };
    if (hh < 9) return { time: hm, tag: '低峰', cls: 'slot-off-peak' };
    return { time: hm, tag: '', cls: '' };
  }

  function pad2(n) {
    return (n < 10 ? '0' : '') + n;
  }

  function formatUtc8DateTime(epochMs) {
    var cst = new Date(epochMs + 8 * 3600 * 1000);
    return {
      date: cst.getUTCFullYear() + '-' + pad2(cst.getUTCMonth() + 1) + '-' + pad2(cst.getUTCDate()),
      time: pad2(cst.getUTCHours()) + ':' + pad2(cst.getUTCMinutes())
    };
  }

  function parseBuildDateTime(build) {
    var raw = String(build || '').trim();
    if (!/^\d{12,14}$/.test(raw)) return null;
    var yyyy = parseInt(raw.slice(0, 4), 10);
    var mo = parseInt(raw.slice(4, 6), 10);
    var dd = parseInt(raw.slice(6, 8), 10);
    var hh = parseInt(raw.slice(8, 10), 10);
    var mm = parseInt(raw.slice(10, 12), 10);
    if (mo < 1 || mo > 12 || dd < 1 || dd > 31 || hh < 0 || hh > 23 || mm < 0 || mm > 59) return null;
    return {
      date: yyyy + '-' + pad2(mo) + '-' + pad2(dd),
      time: pad2(hh) + ':' + pad2(mm)
    };
  }

  function buildReleaseMarks(proto) {
    var releases = getProtocolReleases(proto);
    return releases.map(function (rel) {
      var dt = null;
      if (rel.closed_at) {
        var parsed = Date.parse(rel.closed_at);
        if (!isNaN(parsed)) dt = formatUtc8DateTime(parsed);
      }
      if (!dt && rel.build) {
        dt = parseBuildDateTime(rel.build);
      }
      var dateStr = dt ? dt.date : String(rel.date || '').trim();
      var hm = dt ? dt.time : '14:30';
      return {
        date: dateStr,
        time: hm,
        ts: dateStr ? (dateStr + 'T' + hm + ':00+08:00') : '',
        version: rel.version,
        issueNumber: rel.issue_number,
        issueUrl: rel.issue_url || ''
      };
    }).filter(function (m) { return !!m.date; });
  }

  function slotScheduledTime(slot) {
    if (dailyDataset && Array.isArray(dailyDataset.slots)) {
      for (var i = 0; i < dailyDataset.slots.length; i++) {
        var s = dailyDataset.slots[i];
        if (s && s.id === slot && s.scheduled_time) return String(s.scheduled_time);
      }
    }
    return SLOT_DEFAULT_TIMES[slot] || '';
  }

  function runSlotEpochMs(r) {
    if (!r || !r.date) return NaN;
    var t = r.scheduledTime || slotScheduledTime(r.slot) || SLOT_DEFAULT_TIMES.off_peak;
    return Date.parse(r.date + 'T' + t + ':00+08:00');
  }

  function filterDailyRunsByDays(runs, days) {
    if (!runs.length) return [];
    if (!days || days <= 0) return runs.slice();
    var anchorDate = '';
    runs.forEach(function (r) {
      if (r.date && r.date > anchorDate) anchorDate = r.date;
    });
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(anchorDate);
    if (!m) return runs.slice();
    var cutoff = new Date(Date.UTC(parseInt(m[1], 10), parseInt(m[2], 10) - 1, parseInt(m[3], 10) - (days - 1)));
    var cutoffStr = cutoff.getUTCFullYear() + '-' + pad2(cutoff.getUTCMonth() + 1) + '-' + pad2(cutoff.getUTCDate());
    return runs.filter(function (r) { return r.date >= cutoffStr; });
  }

  function revealDailyAbPair(rangeRuns, idxA, idxB) {
    var filteredIndices = [];
    rangeRuns.forEach(function (r, origIdx) {
      if (state.slotFilter === SLOT_ALL || r.slot === state.slotFilter) {
        filteredIndices.push(origIdx);
      }
    });
    var posA = filteredIndices.indexOf(idxA);
    var posB = filteredIndices.indexOf(idxB);
    if (posA < 0 || posB < 0) {
      state.dailyPage = 1;
      return;
    }
    var total = filteredIndices.length;
    var candidates = [state.dailyPageSize, 12, 0];
    for (var ci = 0; ci < candidates.length; ci++) {
      var sz = candidates[ci];
      var eff = sz > 0 ? sz : Math.max(1, total);
      var pageB = Math.floor((total - 1 - posB) / eff) + 1;
      var start = Math.max(0, total - pageB * eff);
      var end = total - (pageB - 1) * eff;
      if (posA >= start && posA < end && posB >= start && posB < end) {
        state.dailyPageSize = sz;
        state.dailyPage = pageB;
        return;
      }
    }
    state.dailyPageSize = 0;
    state.dailyPage = 1;
  }

  function latestValidDailyRun(runs, proto, slot) {
    for (var i = runs.length - 1; i >= 0; i--) {
      var r = runs[i];
      if ((!slot || r.slot === slot) && r[proto] && !isDailyFailedStatus(r[proto].status)) {
        return { run: r, idx: i };
      }
    }
    return null;
  }

  function cellReason(cellObj) {
    return cellObj && typeof cellObj.reason === 'string' ? cellObj.reason.trim() : '';
  }

  function primaryBrandName(objInfo) {
    var name = String((objInfo && (objInfo.name || objInfo.id)) || '').trim();
    if (!name || name === '—') return '主测';
    return name.split(/\s+/)[0] || name;
  }

  function normalizeTransport(raw) {
    var s = String(raw || '').trim().toLowerCase();
    if (!s) return '';
    if (Object.prototype.hasOwnProperty.call(KNOWN_TRANSPORTS, s)) return KNOWN_TRANSPORTS[s];
    return s;
  }

  function detectTransportFromLabel(label) {
    var tokens = String(label || '').trim().toLowerCase().split(/\s+/);
    for (var i = tokens.length - 1; i >= 0; i--) {
      if (Object.prototype.hasOwnProperty.call(KNOWN_TRANSPORTS, tokens[i])) {
        return KNOWN_TRANSPORTS[tokens[i]];
      }
    }
    return '';
  }

  function objectParts(obj) {
    var name = String((obj && (obj.name || obj.id)) || '').trim();
    var base = name.replace(/\s*\([^()]*\)\s*$/, '').trim() || name;
    var tokens = base ? base.split(/\s+/) : [];
    var vendorLabel = tokens[0] || base;
    var transportLabel = tokens.length > 1 ? tokens.slice(1).join(' ') : '';
    var vendor = String((obj && obj.vendor) || '').trim().toLowerCase() || vendorLabel.toLowerCase();
    var transport = normalizeTransport(obj && obj.protocol);
    if (!transport && transportLabel) {
      transport = detectTransportFromLabel(transportLabel);
    }
    return { vendor: vendor, vendorLabel: vendorLabel, transport: transport, transportLabel: transportLabel };
  }

  // 主测涵盖多个接入协议（>=2，如 Realtime 的 WS / WebRTC）时，仅保留与当前所选主测接入协议一致（或接入协议未知）的竞品；单接入协议主测（如 Xiaozhi）保留全部竞品。
  function selectCompetitors(meta, objInfo) {
    var competitors = (meta && Array.isArray(meta.competitors)) ? meta.competitors : [];
    if (!competitors.length) return [];
    var primaryTransports = Object.create(null);
    var primaryTransportCount = 0;
    ((meta && meta.primary) || []).forEach(function (p) {
      var tp = objectParts(p).transport;
      if (tp && !primaryTransports[tp]) {
        primaryTransports[tp] = true;
        primaryTransportCount++;
      }
    });
    var targetTransport = objectParts(objInfo).transport;
    if (primaryTransportCount < MIN_MULTI_TRANSPORT_COUNT || !targetTransport) return competitors;

    return competitors.filter(function (c) {
      var compTransport = objectParts(c).transport;
      return !compTransport || compTransport === targetTransport;
    });
  }

  function formatCompetitorSummary(competitors) {
    if (!competitors || !competitors.length) return '—';
    var groups = [];
    var byVendor = Object.create(null);
    competitors.forEach(function (c) {
      var parts = objectParts(c);
      var key = parts.vendor || parts.vendorLabel;
      if (!byVendor[key]) {
        byVendor[key] = { vendor: parts.vendorLabel, transports: [] };
        groups.push(byVendor[key]);
      }
      if (parts.transportLabel && byVendor[key].transports.indexOf(parts.transportLabel) < 0) {
        byVendor[key].transports.push(parts.transportLabel);
      }
    });
    return groups.map(function (g) {
      if (!g.transports.length) return g.vendor;
      if (g.transports.length === 1) return g.vendor + ' ' + g.transports[0];
      return g.vendor + ' (' + g.transports.join(' / ') + ')';
    }).join(' · ');
  }

  function formatVal(cellObj, unit) {
    if (!cellObj || cellObj.val === null || cellObj.val === undefined) {
      if (cellObj && cellObj.status === 'skipped') return '—';
      if (cellObj && cellObj.status === 'insufficient') return '证据不足';
      if (cellObj && cellObj.status === 'no_valid_sample') return '无有效样本';
      if (cellObj && cellObj.status === 'missing') return '未获得结果';
      if (cellObj && cellObj.status === 'unsupported') return 'N/A';
      return '—';
    }
    if (unit === 'ms') return Math.round(cellObj.val) + ' ms';
    var roundedPct = Math.round(cellObj.val * 10) / 10;
    return (roundedPct % 1 === 0 ? roundedPct.toFixed(0) : roundedPct.toFixed(1)) + '%';
  }

  var ERROR_RATE_BAD_PCT = 30;
  var SUCCESS_RATE_BAD_PCT = 80;
  var FULL_RATE_PCT = 100;
  var AB_RATE_SEVERE_DIFF_PP = 20;
  var DEFAULT_MS_THRESH_ABS = 50;
  var DEFAULT_MS_THRESH_REL = 0.1;
  var DEFAULT_PCT_THRESH_ABS = 5;
  var DEFAULT_PCT_THRESH_REL = 0;

  function metricThresholds(mDef) {
    var isMs = mDef.unit === 'ms';
    return {
      abs: typeof mDef.threshold_abs === 'number' ? mDef.threshold_abs : (isMs ? DEFAULT_MS_THRESH_ABS : DEFAULT_PCT_THRESH_ABS),
      rel: typeof mDef.threshold_rel === 'number' ? mDef.threshold_rel : (isMs ? DEFAULT_MS_THRESH_REL : DEFAULT_PCT_THRESH_REL)
    };
  }

  function calcDelta(mDef, cellA, cellB) {
    if (!cellA || !cellB || cellA.val === null || cellA.val === undefined || cellB.val === null || cellB.val === undefined) {
      return { verdict: 'na', text: '—' };
    }
    var diff = cellB.val - cellA.val;
    var rounded = mDef.unit === 'ms' ? Math.round(diff) : Math.round(diff * 10) / 10;
    if (rounded === 0) return { verdict: 'flat', text: '' };
    var absDiff = Math.abs(rounded);
    var rel = cellA.val !== 0 ? Math.abs(diff) / Math.abs(cellA.val) : 0;
    var thresh = metricThresholds(mDef);
    var significant = mDef.unit === 'ms'
      ? (absDiff >= thresh.abs && rel >= thresh.rel)
      : (absDiff >= thresh.abs);
    var sign = rounded > 0 ? '+' : '';
    var text = mDef.unit === 'ms'
      ? sign + rounded + 'ms' + (cellA.val !== 0 ? ' (' + (diff > 0 ? '+' : '') + ((diff / cellA.val) * 100).toFixed(1) + '%)' : '')
      : sign + rounded + 'pp';
    if (!significant) return { verdict: 'flat', text: text };
    var improved = mDef.dir === 'lower' ? diff < 0 : diff > 0;
    return { verdict: improved ? 'good' : 'bad', text: text };
  }

  function rateToneLevel(val, dir) {
    if (dir === 'higher') {
      if (val < SUCCESS_RATE_BAD_PCT) return 'bad';
      return val >= FULL_RATE_PCT ? 'good' : 'warn';
    }
    if (val >= ERROR_RATE_BAD_PCT) return 'bad';
    return val === 0 ? 'good' : 'warn';
  }

  // 延迟类底色取当前可见分页与同批竞品的页内局部基准（保证同屏无跨列倒挂）；非最新历史列与竞品列的 +/- 副文统一相对全局最新版本计算。
  function computeRowStats(mDef, visible, latest, proto, objId, competitors) {
    if (mDef.unit !== 'ms') return null;
    var validCount = 0;
    var minVal = Infinity;
    var maxVal = -Infinity;
    function pushCell(cObj) {
      if (!cObj || cObj.val === null || cObj.val === undefined) return;
      validCount++;
      if (cObj.val < minVal) minVal = cObj.val;
      if (cObj.val > maxVal) maxVal = cObj.val;
    }
    visible.forEach(function (item) {
      var metrics = item.release[proto] && item.release[proto].metrics;
      pushCell(metrics && metrics[objId] ? metrics[objId][mDef.id] : null);
    });
    if (competitors && competitors.length && latest && latest[proto] && latest[proto].metrics) {
      competitors.forEach(function (c) {
        pushCell(latest[proto].metrics[c.id] ? latest[proto].metrics[c.id][mDef.id] : null);
      });
    }
    if (validCount === 0) return null;
    var span = maxVal - minVal;
    var spanRel = minVal > 0 ? span / minVal : (span > 0 ? 1 : 0);
    var thresh = metricThresholds(mDef);
    var hasSigSpread = validCount >= 2 && span >= thresh.abs && spanRel >= thresh.rel;
    return { min: minVal, hasSigSpread: hasSigSpread };
  }

  function cellToneClass(mDef, cellObj, rowStats) {
    if (!cellObj || cellObj.val === null || cellObj.val === undefined) {
      return 'cell-tone-muted';
    }
    var v = cellObj.val;
    if (mDef.unit === 'ms') {
      if (!rowStats || !rowStats.hasSigSpread) return '';
      var ref = rowStats.min;
      var diff = v - ref;
      var absDiff = Math.abs(diff);
      var rel = ref > 0 ? absDiff / ref : (absDiff > 0 ? 1 : 0);
      var thresh = metricThresholds(mDef);
      if (v === ref) return 'cell-tone-good';
      if (diff > 0) {
        if (absDiff >= thresh.abs * 2 && rel >= thresh.rel * 2) return 'cell-tone-bad';
        if (absDiff >= thresh.abs && rel >= thresh.rel) return 'cell-tone-warn';
      }
      return '';
    }
    return 'cell-tone-' + rateToneLevel(v, mDef.dir);
  }

  function abToneClass(mDef, cellA, cellB, delta) {
    if (!cellB || cellB.val === null || cellB.val === undefined) {
      return 'cell-tone-muted';
    }
    if (!delta || delta.verdict === 'flat') return '';
    if (delta.verdict === 'na') return 'cell-tone-na';
    if (delta.verdict === 'good') return 'cell-tone-good';
    var diff = cellB.val - cellA.val;
    var absDiff = Math.abs(mDef.unit === 'ms' ? Math.round(diff) : Math.round(diff * 10) / 10);
    if (mDef.unit === 'ms') {
      var rel = cellA.val !== 0 ? Math.abs(diff) / Math.abs(cellA.val) : 0;
      var thresh = metricThresholds(mDef);
      return (absDiff >= thresh.abs * 2 && rel >= thresh.rel * 2) ? 'cell-tone-bad' : 'cell-tone-warn';
    }
    return absDiff >= AB_RATE_SEVERE_DIFF_PP ? 'cell-tone-bad' : 'cell-tone-warn';
  }

  function isCompAbKey(key) {
    return typeof key === 'string' && key.indexOf(AB_COMP_PREFIX) === 0;
  }

  function compIdFromAbKey(key) {
    return isCompAbKey(key) ? key.slice(AB_COMP_PREFIX.length) : '';
  }

  function parsePickAttr(val) {
    var s = String(val || '');
    var sep = s.indexOf(':');
    var proto = sep >= 0 ? s.slice(0, sep) : s;
    var raw = sep >= 0 ? s.slice(sep + 1) : '';
    return { proto: proto, key: isCompAbKey(raw) ? raw : parseInt(raw, 10) };
  }

  function pickAbKey(ab, key) {
    if (ab[0] === key) return [ab[1], null];
    if (ab[1] === key) return [ab[0], null];
    if (ab[0] === null) return [key, null];
    if (ab[1] === null) {
      if (typeof ab[0] === 'number' && typeof key === 'number') {
        return ab[0] < key ? [ab[0], key] : [key, ab[0]];
      }
      return [ab[0], key];
    }
    return [ab[0], key];
  }

  function resolveAbColumn(proto, key, rows, latestRow, objId, competitors, showComp, isDaily) {
    if (key === null || key === undefined) return null;
    if (isCompAbKey(key)) {
      if (!showComp || !latestRow) return null;
      var cid = compIdFromAbKey(key);
      var comp = (competitors || []).find(function (c) { return c.id === cid; });
      if (!comp) return null;
      var compName = String(comp.name || cid);
      var refVer = isDaily ? latestRow.label : latestRow.version;
      return {
        key: key,
        isComp: true,
        compId: cid,
        label: compName,
        slotLabel: compName + (refVer ? '（' + refVer + ' 同批）' : ''),
        getMetric: function (mId) {
          return (latestRow[proto] && latestRow[proto].metrics && latestRow[proto].metrics[cid])
            ? latestRow[proto].metrics[cid][mId]
            : null;
        }
      };
    }
    if (typeof key === 'number' && rows[key]) {
      var r = rows[key];
      var failed = isDaily && isDailyFailedStatus(r[proto].status);
      var lbl = isDaily ? r.label : r.version;
      var slotLbl = isDaily ? (r.label + (r.scheduledTime ? ' (' + r.scheduledTime + ')' : '')) : r.version;
      return {
        key: key,
        isComp: false,
        idx: key,
        label: lbl,
        slotLabel: slotLbl,
        getMetric: function (mId) {
          return (!failed && r[proto] && r[proto].metrics && r[proto].metrics[objId])
            ? r[proto].metrics[objId][mId]
            : null;
        }
      };
    }
    return null;
  }

  function isAbColVisible(col, visible, showComp) {
    if (!col) return false;
    if (col.isComp) return !!showComp;
    return visible.some(function (item) { return item.origIdx === col.idx; });
  }

  function showToast(msg) {
    var el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.style.display = 'block';
    clearTimeout(showToast._t);
    showToast._t = setTimeout(function () { el.style.display = 'none'; }, 2000);
  }

  function initDefaultsFromDataset() {
    var envUrl = safeHref(dataset && dataset.benchmark_base_url);
    var methodologyLink = document.getElementById('footerMethodologyLink');
    if (envUrl && methodologyLink) {
      methodologyLink.href = envUrl.replace(/\/$/, '') + '/methodology';
    }

    PROTOCOL_ORDER.forEach(function (proto) {
      var meta = getObjectMeta(proto);
      var allObjs = meta.primary.concat(meta.competitors);
      if (!allObjs.length) {
        var dMeta = getDailyObjectMeta(proto);
        allObjs = dMeta.primary.concat(dMeta.competitors);
      }
      if (!state.primaryObj[proto] && allObjs.length > 0) {
        state.primaryObj[proto] = allObjs[0].id;
      }
      state.ab[proto] = [null, null];
      state.dailyAb[proto] = [null, null];
    });

    try {
      var qs = new URLSearchParams(window.location.search);
      var qTab = qs.get('tab');
      var hasExplicitTab = qTab === 'xiaozhi' || qTab === 'realtime' || qTab === 'overview' || qTab === TAB_FULL_DUPLEX;
      var hadInvalidParam = false;
      if (qTab && !hasExplicitTab) hadInvalidParam = true;
      if (hasExplicitTab) state.tab = qTab;
      if (state.tab !== TAB_FULL_DUPLEX) {
        var qView = qs.get('view');
        if (qView === VIEW_DAILY || qView === VIEW_RELEASE) state.view = qView;
        else if (qView) hadInvalidParam = true;
      } else {
        var qFdLang = qs.get('lang');
        if (qFdLang && qFdLang !== 'en' && qFdLang !== 'cn') hadInvalidParam = true;
        var qFdView = qs.get('view');
        if (qFdView && qFdView !== 'matrix' && qFdView !== 'charts') hadInvalidParam = true;
      }
      var qSlot = qs.get('slot');
      if (qSlot === SLOT_ALL || qSlot === SLOT_OFF_PEAK || qSlot === SLOT_PEAK) state.slotFilter = qSlot;
      else if (qSlot) hadInvalidParam = true;
      var qDays = parseInt(qs.get('days'), 10);
      if (qDays === 7 || qDays === 14 || qDays === 30) state.dailyDays = qDays;
      var qVer = qs.get('ver');
      if (qVer && state.tab !== TAB_FULL_DUPLEX) {
        var matchedProtos = [];
        PROTOCOL_ORDER.forEach(function (proto) {
          var list = getProtocolReleases(proto);
          var idx = list.findIndex(function (r) { return r.version === qVer; });
          if (idx >= 0) {
            matchedProtos.push({ proto: proto, idx: idx, total: list.length });
            state.ab[proto] = idx > 0 ? [idx - 1, idx] : [idx, list.length > 1 ? 1 : null];
          }
        });
        if (!matchedProtos.length) {
          hadInvalidParam = true;
        }
        if (!hasExplicitTab && matchedProtos.length > 0) {
          var inCurrent = matchedProtos.some(function (m) { return m.proto === state.tab; });
          if (!inCurrent) state.tab = matchedProtos[0].proto;
        }
        var activeMatch = matchedProtos.find(function (m) { return m.proto === state.tab; });
        if (activeMatch && state.pageSize > 0) {
          state.page = Math.floor((activeMatch.total - 1 - activeMatch.idx) / state.pageSize) + 1;
        }
      }
      var qAb = qs.get('ab');
      if (qAb && state.tab !== TAB_FULL_DUPLEX) {
        if (qAb === 'latest') {
          PROTOCOL_ORDER.forEach(function (proto) {
            var list = getProtocolReleases(proto);
            if (list.length >= 2) state.ab[proto] = [list.length - 2, list.length - 1];
          });
        } else if (qAb.indexOf(',') > 0) {
          var abParts = qAb.split(',').map(function (s) { return s.trim(); }).filter(Boolean);
          var matchedAb = false;
          if (abParts.length === 2 && abParts[0] !== abParts[1]) {
            var targetProtos = (state.tab === 'xiaozhi' || state.tab === 'realtime') ? [state.tab] : PROTOCOL_ORDER;
            targetProtos.forEach(function (proto) {
              var list = getProtocolReleases(proto);
              if (!list.length) return;
              var meta = getObjectMeta(proto);
              var prims = meta.primary.length ? meta.primary : meta.competitors;
              var curObj = prims.find(function (o) { return o.id === state.primaryObj[proto]; }) || prims[0] || { id: '' };
              var compParts = abParts.filter(isCompAbKey).map(compIdFromAbKey);
              var comps = selectCompetitors(meta, curObj);
              var hasAllComps = function (listC) {
                return compParts.every(function (cid) { return listC.some(function (c) { return c.id === cid; }); });
              };
              var resolvedObjId = curObj.id;
              if (compParts.length > 0 && !hasAllComps(comps)) {
                var altObj = prims.find(function (o) {
                  return o.id !== curObj.id && hasAllComps(selectCompetitors(meta, o));
                });
                if (altObj) {
                  resolvedObjId = altObj.id;
                  comps = selectCompetitors(meta, altObj);
                }
              }
              var resolvePart = function (part) {
                if (isCompAbKey(part)) {
                  var cid = compIdFromAbKey(part);
                  return comps.some(function (c) { return c.id === cid; }) ? part : null;
                }
                var idx = list.findIndex(function (r) { return r.version === part; });
                return idx >= 0 ? idx : null;
              };
              var keyA = resolvePart(abParts[0]);
              var keyB = resolvePart(abParts[1]);
              if (keyA !== null && keyB !== null) {
                if (resolvedObjId) state.primaryObj[proto] = resolvedObjId;
                state.ab[proto] = [keyA, keyB];
                if (isCompAbKey(keyA) || isCompAbKey(keyB)) state.showCompetitors = true;
                var pageIdx = typeof keyB === 'number' ? keyB : (typeof keyA === 'number' ? keyA : -1);
                if (proto === state.tab && state.pageSize > 0 && pageIdx >= 0) {
                  state.page = Math.floor((list.length - 1 - pageIdx) / state.pageSize) + 1;
                }
                matchedAb = true;
              }
            });
          }
          if (!matchedAb) hadInvalidParam = true;
        } else {
          hadInvalidParam = true;
        }
      }
      var qMetric = qs.get('metric');
      if (qMetric && (state.tab === 'xiaozhi' || state.tab === 'realtime')) {
        var metricDefs = state.view === VIEW_DAILY ? getDailyMetricDefs(state.tab) : getMetricDefs(state.tab);
        if (metricDefs.some(function (d) { return d.id === qMetric; })) {
          state.chartMetric[state.tab] = qMetric;
        } else {
          hadInvalidParam = true;
        }
      }
      if (hadInvalidParam) {
        showToast('链接指定视图不可用，已展示默认视图');
      }
    } catch (e) {}
  }

  function syncUrlParams() {
    try {
      if (typeof window === 'undefined' || !window.history || !window.history.replaceState || !window.location) return;
      var u = new URL(window.location.href);
      u.searchParams.set('tab', state.tab);
      if (state.tab === TAB_FULL_DUPLEX) {
        u.searchParams.delete('slot');
        u.searchParams.delete('days');
        u.searchParams.delete('ab');
        if (fullDuplexApi && fullDuplexState && typeof fullDuplexApi.writeUrlParams === 'function') {
          fullDuplexApi.writeUrlParams(u, fullDuplexState);
        }
      } else {
        u.searchParams.delete('lang');
        u.searchParams.delete('batch');
        u.searchParams.delete('ep');
        u.searchParams.delete('tier');
        u.searchParams.delete('ver');
        if (state.tab === 'overview') {
          u.searchParams.delete('view');
          u.searchParams.delete('slot');
          u.searchParams.delete('days');
          u.searchParams.delete('ab');
          u.searchParams.delete('metric');
        } else {
          u.searchParams.set('view', state.view);
          var curMetric = state.chartMetric[state.tab];
          if (curMetric && curMetric !== DEFAULT_CHART_METRIC) u.searchParams.set('metric', curMetric);
          else u.searchParams.delete('metric');
          if (state.view === VIEW_DAILY) {
            if (state.slotFilter && state.slotFilter !== SLOT_ALL) u.searchParams.set('slot', state.slotFilter);
            else u.searchParams.delete('slot');
            if (state.dailyDays && state.dailyDays !== DEFAULT_DAILY_DAYS) u.searchParams.set('days', String(state.dailyDays));
            else u.searchParams.delete('days');
            u.searchParams.delete('ab');
          } else {
            u.searchParams.delete('slot');
            u.searchParams.delete('days');
            var rels = getProtocolReleases(state.tab);
            var curAb = state.ab[state.tab];
            var metaU = getObjectMeta(state.tab);
            var primU = metaU.primary.length ? metaU.primary : metaU.competitors;
            var objU = primU.find(function (o) { return o.id === state.primaryObj[state.tab]; }) || primU[0] || { id: '' };
            var compsU = selectCompetitors(metaU, objU);
            var latestU = rels.length ? rels[rels.length - 1] : null;
            var colAU = curAb ? resolveAbColumn(state.tab, curAb[0], rels, latestU, objU.id, compsU, state.showCompetitors, false) : null;
            var colBU = curAb ? resolveAbColumn(state.tab, curAb[1], rels, latestU, objU.id, compsU, state.showCompetitors, false) : null;
            if (colAU && colBU) {
              if (!colAU.isComp && !colBU.isComp) {
                if (rels.length >= 2 && colAU.idx === rels.length - 2 && colBU.idx === rels.length - 1) {
                  u.searchParams.set('ab', 'latest');
                  u.searchParams.delete('ver');
                } else if (colBU.idx === colAU.idx + 1) {
                  u.searchParams.set('ver', rels[colBU.idx].version);
                  u.searchParams.delete('ab');
                } else {
                  u.searchParams.set('ab', rels[colAU.idx].version + ',' + rels[colBU.idx].version);
                  u.searchParams.delete('ver');
                }
              } else {
                var tokA = colAU.isComp ? colAU.key : rels[colAU.idx].version;
                var tokB = colBU.isComp ? colBU.key : rels[colBU.idx].version;
                u.searchParams.set('ab', tokA + ',' + tokB);
                u.searchParams.delete('ver');
              }
            } else {
              u.searchParams.delete('ab');
              u.searchParams.delete('ver');
            }
          }
        }
      }
      var nextHref = u.toString();
      if (nextHref !== window.location.href) {
        window.history.replaceState(null, '', nextHref);
      }
    } catch (e) { /* ignore sandbox/file:// restrictions */ }
  }

  function renderEmptyState(title, desc) {
    return '<div class="empty-panel">' +
      '<h2>' + esc(title || '暂无已同步的发布批次') + '</h2>' +
      '<p>' + esc(desc || '在 GitHub Actions 运行基准测试或手动触发 Pages 同步后自动更新。') + '</p>' +
      '<div class="empty-actions">' +
        '<a class="btn-primary" href="https://github.com/qbox/linx-benchmark/actions" target="_blank" rel="noopener">GitHub Actions ↗</a>' +
      '</div>' +
    '</div>';
  }

  function syncBrandTitle() {
    var el = document.getElementById('brandTitle');
    if (!el) return;
    var env = String((dataset && dataset.environment) || '').trim().toLowerCase();
    el.textContent = env && env !== 'production' ? 'linx-benchmark · ' + env : 'linx-benchmark';
  }

  function renderOverview() {
    var releases = (dataset && dataset.releases) || [];
    if (releases.length === 0) return renderEmptyState();
    var latest = releases[releases.length - 1];
    var issueHref = safeHref(latest.issue_url);

    var html = '<section class="card">' +
      '<div class="card-heading">' +
        '<div><p class="eyebrow">Latest release</p><h2>' + esc(latest.version) + (latest.date ? ' · ' + esc(latest.date) : '') + '</h2></div>' +
        (issueHref ? '<div class="result-links"><a href="' + esc(issueHref) + '" target="_blank" rel="noopener">xrobotd#' + esc(latest.issue_number) + ' ↗</a></div>' : '') +
      '</div>' +
      '<div class="protocol-grid">' +
        renderOverviewCard('xiaozhi', 'Xiaozhi', latest) +
        renderOverviewCard('realtime', 'Realtime', latest) +
        renderFullDuplexOverviewCard(latest) +
      '</div>' +
    '</section>';

    // 与 .github/scripts/benchmark_pages_sync.py 的 _history_col_header / _proto_summary 保持同一展示口径。
    function formatHistoryColTitle(protoLabel, primaries) {
      var parts = (primaries || []).map(function (o) {
        if (!o || !o.name || o.name === o.id) return '';
        var name = String(o.name).trim();
        var tokens = name.split(/\s+/);
        var label = tokens.length > 1 ? tokens.slice(1).join(' ') : name;
        return label.replace(/\s*\(([^()]*)\)\s*$/, ' $1').trim();
      }).filter(Boolean);
      if (!parts.length) return protoLabel + ' · 端到端首音';
      return protoLabel + ' · 端到端首音 (' + parts.join(' / ') + ')';
    }

    function formatHistoryE2E(batch, primaries) {
      if (!batch || !primaries.length) return '';
      var cells = primaries.map(function (o) {
        return batch.metrics && batch.metrics[o.id] ? batch.metrics[o.id].e2e_ms : null;
      });
      if (cells.length === 1) return formatVal(cells[0], 'ms');
      var allValid = cells.every(function (c) { return c && c.val !== null && c.val !== undefined; });
      if (allValid) {
        return cells.map(function (c) { return String(Math.round(c.val)); }).join(' / ') + ' ms';
      }
      var formatted = cells.map(function (c) { return formatVal(c, 'ms'); });
      if (formatted.every(function (t) { return t === '—'; })) return '';
      return formatted.join(' / ');
    }

    var xzMeta = getObjectMeta('xiaozhi');
    var rtMeta = getObjectMeta('realtime');
    var xzPrimaries = xzMeta.primary.length ? xzMeta.primary : (state.primaryObj.xiaozhi ? [{ id: state.primaryObj.xiaozhi, name: state.primaryObj.xiaozhi }] : []);
    var rtPrimaries = rtMeta.primary.length ? rtMeta.primary : (state.primaryObj.realtime ? [{ id: state.primaryObj.realtime, name: state.primaryObj.realtime }] : []);

    html += '<section class="card">' +
      '<div class="card-heading">' +
        '<div><p class="eyebrow">Archive</p><h2>历史版本</h2></div>' +
        '<span class="pill pill-neutral">' + releases.length + ' 个版本</span>' +
      '</div>' +
      '<div class="matrix-wrap"><table class="history-table">' +
        '<thead><tr>' +
          '<th>版本</th><th>日期</th><th>' + esc(formatHistoryColTitle('Xiaozhi', xzMeta.primary)) + '</th><th>' + esc(formatHistoryColTitle('Realtime', rtMeta.primary)) + '</th><th>链接</th>' +
        '</tr></thead><tbody>';

    for (var i = releases.length - 1; i >= 0; i--) {
      var r = releases[i];
      var rIssue = safeHref(r.issue_url);
      var xzBatch = r.xiaozhi;
      var rtBatch = r.realtime;
      var xzHref = xzBatch ? safeHref(xzBatch.report_url) : '';
      var rtHref = rtBatch ? safeHref(rtBatch.report_url) : '';
      var xzE2E = formatHistoryE2E(xzBatch, xzPrimaries);
      var rtE2E = formatHistoryE2E(rtBatch, rtPrimaries);

      html += '<tr>' +
        '<td><strong class="mono">' + esc(r.version) + '</strong>' + (rIssue ? ' <a href="' + esc(rIssue) + '" target="_blank" rel="noopener">#' + esc(r.issue_number) + '</a>' : '') + '</td>' +
        '<td class="mono">' + esc(r.date || '—') + '</td>' +
        '<td class="mono">' + (xzE2E ? esc(xzE2E) : '<span class="delta-flat">—</span>') + '</td>' +
        '<td class="mono">' + (rtE2E ? esc(rtE2E) : '<span class="delta-flat">—</span>') + '</td>' +
        '<td>' +
          '<button type="button" class="tool-btn" style="height:26px;padding:0 8px;margin-right:8px" data-jump-ver="' + esc(r.version) + '">矩阵</button>' +
          (xzHref ? '<a href="' + esc(xzHref) + '" target="_blank" rel="noopener" style="font-size:12px;margin-right:8px">Xiaozhi ↗</a>' : '') +
          (rtHref ? '<a href="' + esc(rtHref) + '" target="_blank" rel="noopener" style="font-size:12px">Realtime ↗</a>' : '') +
        '</td>' +
      '</tr>';
    }
    html += '</tbody></table></div></section>';
    return html;
  }

  function renderFullDuplexOverviewCard(latest) {
    var rels = (fullDuplexApi && typeof fullDuplexApi.getReleaseBatchesAscending === 'function')
      ? fullDuplexApi.getReleaseBatchesAscending(fullDuplexDataset, 'cn')
      : ((fullDuplexDataset && fullDuplexDataset.release_suites && Array.isArray(fullDuplexDataset.release_suites.cn))
        ? fullDuplexDataset.release_suites.cn
        : []);
    var curIdx = -1;
    if (latest && latest.version && rels.length) {
      curIdx = rels.findIndex(function (r) { return r && r.version === latest.version; });
    }
    var curRel = curIdx >= 0 ? rels[curIdx] : null;
    var prevRel = curIdx > 0 ? rels[curIdx - 1] : null;
    var curRes = curRel && curRel.results ? (curRel.results['linxd-xiaozhi-ws'] || null) : null;
    if (!curRel || !curRes) {
      var emptyMsg = fullDuplexLoadState === 'loading'
        ? '正在加载全双工发版摘要…'
        : '本版本全双工发版触发尚未回传，不影响其他卡片展示';
      return '<div class="protocol-card">' +
        '<div class="protocol-card-head">' +
          '<div class="protocol-name">全双工基准（中文 · smoke）</div>' +
          '<span class="pill pill-neutral">灵矽 Xiaozhi</span>' +
        '</div>' +
        '<div class="overview-empty-card">' +
          '<strong>' + (fullDuplexLoadState === 'loading' ? '加载中…' : '暂无本版数据') + '</strong>' +
          '<span>' + esc(emptyMsg) + '</span>' +
        '</div>' +
        '<div class="protocol-card-foot">' +
          '<code class="mono">—</code>' +
          '<div class="result-links"><button type="button" class="tool-btn" style="height:26px;padding:0 9px" data-jump-fd="cn">前往全双工基准 →</button></div>' +
        '</div>' +
      '</div>';
    }
    var prevRes = prevRel && prevRel.results ? (prevRel.results['linxd-xiaozhi-ws'] || null) : null;
    var relTier = curRel.tier || 'smoke';
    var relTierLabel = relTier === 'all' ? 'full' : relTier;
    var cnManual = (fullDuplexDataset && fullDuplexDataset.suites && Array.isArray(fullDuplexDataset.suites.cn))
      ? fullDuplexDataset.suites.cn.slice().sort(function (a, b) {
          return String((b && b.date) || '').localeCompare(String((a && a.date) || ''));
        })
      : [];
    var compBatch = cnManual.find(function (b) { return b && b.tier === relTier && b.results && b.results['xzme-xiaozhi-ws']; }) ||
      cnManual.find(function (b) { return b && b.results && b.results['xzme-xiaozhi-ws']; }) || null;
    var compRes = compBatch ? compBatch.results['xzme-xiaozhi-ws'] : null;

    function fmtFdVal(val, unit) {
      if (val === null || val === undefined || isNaN(val)) return '—';
      if (unit === 's') return Number(val).toFixed(3) + ' s';
      return Number(val).toFixed(1) + '%';
    }
    function fmtFdDelta(curV, prevV, dir, unit) {
      if (curV === null || curV === undefined || prevV === null || prevV === undefined || isNaN(curV) || isNaN(prevV)) {
        return { text: '—', cls: 'delta-flat' };
      }
      var diff = curV - prevV;
      var eps = unit === 's' ? 0.015 : 0.5;
      if (Math.abs(diff) < eps) return { text: '持平', cls: 'delta-flat' };
      var better = dir === 'higher' ? diff > 0 : diff < 0;
      var sign = diff > 0 ? '+' : '';
      var txt = unit === 's' ? (sign + diff.toFixed(3) + ' s') : (sign + diff.toFixed(1) + ' pp');
      return { text: txt, cls: better ? 'delta-good' : 'delta-bad' };
    }
    function getPauseTakeover(res) {
      var rej = res && res.tasks && res.tasks.pause && res.tasks.pause.rejection;
      return (rej && typeof rej.rejection_rate === 'number') ? (1 - rej.rejection_rate) * 100 : null;
    }

    var kpiSpecs = [
      { label: '首次响应延迟', dir: 'lower', unit: 's', get: function (r) { return r && r.summary ? r.summary.first_response_delay_mean : null; } },
      { label: '停播延迟', dir: 'lower', unit: 's', get: function (r) { return r && r.summary ? r.summary.stop_latency_mean : null; } },
      { label: '停顿抢话率', dir: 'lower', unit: 'pct', get: getPauseTakeover },
      { label: '主动打断 · 回应率', dir: 'higher', unit: 'pct', get: function (r) { return r && r.summary ? r.summary.int_score : null; } }
    ];
    var kpisHtml = kpiSpecs.map(function (k) {
      var cv = k.get(curRes);
      var pv = prevRes ? k.get(prevRes) : null;
      var d = fmtFdDelta(cv, pv, k.dir, k.unit);
      var compV = compRes ? k.get(compRes) : null;
      return '<div class="kpi-box">' +
        '<div class="kpi-label">' + esc(k.label) + '</div>' +
        '<div class="kpi-value">' + esc(fmtFdVal(cv, k.unit)) + '</div>' +
        '<div class="kpi-sub"><span class="' + d.cls + '">' + esc(d.text) + '</span></div>' +
        (compRes ? '<div class="kpi-sub">小智官方 ' + esc(fmtFdVal(compV, k.unit)) + '</div>' : '') +
      '</div>';
    }).join('');

    return '<div class="protocol-card">' +
      '<div class="protocol-card-head">' +
        '<div class="protocol-name">全双工基准（中文 · ' + esc(relTierLabel) + '）</div>' +
        '<span class="pill pill-neutral">灵矽 Xiaozhi</span>' +
      '</div>' +
      '<div class="kpi-strip">' + kpisHtml + '</div>' +
      '<div class="protocol-card-foot">' +
        '<code class="mono">' + esc(curRel.version + ' · ' + relTierLabel) + '</code>' +
        '<div class="result-links">' +
          '<button type="button" class="tool-btn" style="height:26px;padding:0 9px" data-jump-fd="cn" data-jump-fd-ver="' + esc(curRel.version || '') + '" data-jump-fd-ep="linxd-xiaozhi-ws">矩阵 →</button>' +
        '</div>' +
      '</div>' +
    '</div>';
  }

  function renderOverviewCard(proto, title, targetRelease) {
    var pData = targetRelease && targetRelease[proto] ? targetRelease[proto] : null;
    if (!pData) {
      return '<div class="protocol-card"><div class="protocol-card-head"><div class="protocol-name">' + esc(title) + '</div><span class="pill pill-neutral">暂无批次</span></div></div>';
    }
    var list = getProtocolReleases(proto);
    var curIdx = list.indexOf(targetRelease);
    var prev = curIdx > 0 ? list[curIdx - 1] : null;
    var meta = getObjectMeta(proto);
    var objId = state.primaryObj[proto];
    var objInfo = meta.primary.concat(meta.competitors).find(function (o) { return o.id === objId; }) || { id: objId, name: objId || '—' };
    var compInfo = selectCompetitors(meta, objInfo)[0] || null;
    var defs = getMetricDefs(proto);
    var kpiIds = OVERVIEW_KPIS[proto] || [];

    var kpisHtml = kpiIds.map(function (mid) {
      var mDef = defs.find(function (d) { return d.id === mid; });
      if (!mDef) return '';
      var cur = pData.metrics && pData.metrics[objId] ? pData.metrics[objId][mid] : null;
      var old = prev && prev[proto].metrics && prev[proto].metrics[objId] ? prev[proto].metrics[objId][mid] : null;
      var comp = compInfo && pData.metrics && pData.metrics[compInfo.id] ? pData.metrics[compInfo.id][mid] : null;
      var d = prev ? calcDelta(mDef, old, cur) : { verdict: 'flat', text: '—' };
      var dCls = d.verdict === 'good' ? 'delta-good' : (d.verdict === 'bad' ? 'delta-bad' : 'delta-flat');
      return '<div class="kpi-box">' +
        '<div class="kpi-label">' + esc(mDef.short_label || mDef.label) + '</div>' +
        '<div class="kpi-value">' + esc(formatVal(cur, mDef.unit)) + '</div>' +
        '<div class="kpi-sub"><span class="' + dCls + '">' + esc(d.text || '—') + '</span></div>' +
        (compInfo ? '<div class="kpi-sub">' + esc(compInfo.name.split(' ')[0]) + ' ' + esc(formatVal(comp, mDef.unit)) + '</div>' : '') +
      '</div>';
    }).join('');

    var reportHref = safeHref(pData.report_url);
    return '<div class="protocol-card">' +
      '<div class="protocol-card-head">' +
        '<div class="protocol-name">' + esc(title) + '</div>' +
        '<span class="pill pill-neutral">' + esc(objInfo.name || '') + '</span>' +
      '</div>' +
      '<div class="kpi-strip">' + kpisHtml + '</div>' +
      '<div class="protocol-card-foot">' +
        '<code class="mono">' + esc(pData.batch_id) + '</code>' +
        '<div class="result-links">' +
          (reportHref ? '<a href="' + esc(reportHref) + '" target="_blank" rel="noopener">报告 ↗</a>' : '') +
          '<button type="button" class="tool-btn" style="height:26px;padding:0 9px" data-jump="' + esc(proto) + '">矩阵 →</button>' +
        '</div>' +
      '</div>' +
    '</div>';
  }

  function renderViewSwitchHtml() {
    return '<div class="seg-inline">' +
      '<button type="button" class="' + (state.view === VIEW_RELEASE ? 'active' : '') + '" data-view="release">发布版本</button>' +
      '<button type="button" class="' + (state.view === VIEW_DAILY ? 'active' : '') + '" data-view="daily">每日趋势</button>' +
    '</div>';
  }

  function renderEvolution(proto) {
    if (state.view === VIEW_DAILY) {
      return renderDailyView(proto);
    }
    var releases = getProtocolReleases(proto);
    if (releases.length === 0) {
      var canViewDaily = dailyLoadState !== 'failed' || getProtocolDailyRuns(proto).length > 0;
      return '<div class="empty-panel">' +
        '<h2>暂无 ' + (proto === 'xiaozhi' ? 'Xiaozhi' : 'Realtime') + ' 发布批次</h2>' +
        '<p>在 GitHub Actions 运行基准测试或手动触发 Pages 同步后自动更新。</p>' +
        '<div class="empty-actions">' +
          (canViewDaily ? '<button type="button" class="tool-btn" data-view="daily">查看每日趋势</button>' : '') +
          '<a class="btn-primary" href="https://github.com/qbox/linx-benchmark/actions" target="_blank" rel="noopener">GitHub Actions ↗</a>' +
        '</div>' +
      '</div>';
    }

    var meta = getObjectMeta(proto);
    var primaryList = meta.primary.length ? meta.primary : meta.competitors;
    var objId = state.primaryObj[proto];
    var objInfo = primaryList.find(function (o) { return o.id === objId; }) || primaryList[0] || { id: '', name: '—', color: '#2457D6' };
    objId = objInfo.id;
    state.primaryObj[proto] = objId;

    var defs = getMetricDefs(proto);
    var latest = releases[releases.length - 1];
    var ab = state.ab[proto];
    var idxA = ab[0], idxB = ab[1];

    var q = state.filterText.trim().toLowerCase();
    var filtered = [];
    releases.forEach(function (r, origIdx) {
      if (!q || r.version.toLowerCase().indexOf(q) >= 0 || ('#' + r.issue_number).indexOf(q) >= 0 || (r.date || '').indexOf(q) >= 0) {
        filtered.push({ release: r, origIdx: origIdx });
      }
    });
    var effectiveSize = state.pageSize > 0 ? state.pageSize : Math.max(1, filtered.length);
    var totalPages = Math.max(1, Math.ceil(filtered.length / effectiveSize));
    if (state.page > totalPages) state.page = totalPages;
    var start = Math.max(0, filtered.length - state.page * effectiveSize);
    var end = filtered.length - (state.page - 1) * effectiveSize;
    var visible = filtered.slice(start, end);

    var objSwitchHtml = primaryList.length > 1
      ? '<div class="seg-inline">' + primaryList.map(function (o) {
          return '<button type="button" class="' + (o.id === objId ? 'active' : '') + '" data-obj="' + esc(proto + ':' + o.id) + '">' + esc(o.name || '') + '</button>';
        }).join('') + '</div>'
      : '<span class="env-val">' + esc(objInfo.name || '') + '</span>';

    var activeCompetitors = selectCompetitors(meta, objInfo);
    var compNames = formatCompetitorSummary(activeCompetitors);
    var latestIssueHref = safeHref(latest.issue_url);

    var html = '<section class="environment-bar" aria-label="当前摘要">' +
      '<div><span class="env-label">数据视角</span><div class="env-val-row">' + renderViewSwitchHtml() + '</div></div>' +
      '<div><span class="env-label">最新版本</span><span class="env-val"><span class="mono">' + esc(latest.version) + '</span>' + (latest.date ? ' · ' + esc(latest.date) : '') + (latestIssueHref ? ' · <a href="' + esc(latestIssueHref) + '" target="_blank" rel="noopener">#' + esc(latest.issue_number) + ' ↗</a>' : '') + '</span></div>' +
      '<div><span class="env-label">测试对象</span><div class="env-val-row">' + objSwitchHtml + '</div></div>' +
      '<div><span class="env-label">同批竞品</span><span class="env-val" title="' + esc(compNames) + '">' + esc(compNames) + '</span></div>' +
    '</section>';

    var pageBtns = '<button type="button" data-page="' + (state.page + 1) + '"' + (state.page >= totalPages ? ' disabled' : '') + '>←</button>';
    for (var p = totalPages; p >= 1; p--) {
      pageBtns += '<button type="button" class="' + (p === state.page ? 'active' : '') + '" data-page="' + p + '">' + p + '</button>';
    }
    pageBtns += '<button type="button" data-page="' + (state.page - 1) + '"' + (state.page <= 1 ? ' disabled' : '') + '>→</button>';

    html += '<section class="commit-toolbar" aria-label="版本导航">' +
      '<div class="toolbar-left">' +
        '<label class="field-group"><span class="ctrl-label">搜索版本</span><input id="verFilter" type="search" placeholder="版本或 #编号" value="' + esc(state.filterText) + '"></label>' +
        '<label class="field-group"><span class="ctrl-label">每页显示</span><select id="pageSizeSelect">' +
          '<option value="8"' + (state.pageSize === 8 ? ' selected' : '') + '>8</option>' +
          '<option value="12"' + (state.pageSize === 12 ? ' selected' : '') + '>12</option>' +
          '<option value="0"' + (state.pageSize === 0 ? ' selected' : '') + '>全部</option>' +
        '</select></label>' +
        (activeCompetitors.length ? '<button type="button" class="tool-btn ' + (state.showCompetitors ? 'active' : '') + '" id="toggleCompBtn">同批竞品</button>' : '') +
      '</div>' +
      '<div class="toolbar-right">' +
        '<span class="commit-count">' + visible.length + ' / ' + filtered.length + ' 个版本</span>' +
        '<div class="pagination">' + pageBtns + '</div>' +
      '</div>' +
    '</section>';

    var showComp = state.showCompetitors && activeCompetitors.length > 0;
    var colA = resolveAbColumn(proto, idxA, releases, latest, objId, activeCompetitors, showComp, false);
    var colB = resolveAbColumn(proto, idxB, releases, latest, objId, activeCompetitors, showComp, false);
    if (!colA && colB) { colA = colB; colB = null; }
    idxA = colA ? colA.key : null;
    idxB = colB ? colB.key : null;
    state.ab[proto] = [idxA, idxB];

    var matrixDefs = defs.filter(function (d) { return d.matrix !== false; });
    var activeDefs = filterActiveMetricDefs(matrixDefs, visible, latest, proto, objId, activeCompetitors, showComp);
    var latestIdx = releases.length - 1;
    var abFocus = !!(colA && colB && isAbColVisible(colA, visible, showComp) && isAbColVisible(colB, visible, showComp));
    // visible 为空时（无匹配版本）同样隐藏，避免空表旁残留口径说明行。
    var hasCompareColumns = visible.length > 0 && (
      showComp || visible.some(function (item) { return item.origIdx !== latestIdx; })
    );
    var matrixNoteText = abFocus
      ? 'B 列分档与 +/- 差值均相对 A 列。'
      : (hasCompareColumns ? '延迟指标相对行内最优分档，比率指标按绝对阈值；+/- 差值均相对最新版本。' : '');
    var matrixNoteHtml = matrixNoteText
      ? '<p class="matrix-note">' + matrixNoteText + '</p>'
      : '';

    html += renderABSummaryBar(proto, releases, activeCompetitors, showComp, activeDefs, colA, colB);

    html += '<section class="card">' +
      '<div class="card-heading">' +
        '<div><p class="eyebrow">Table 1</p><h2>关键指标</h2></div>' +
        '<div class="rank-legend" aria-label="色阶图例"><span>优</span><i class="swatch-good"></i><i class="swatch-base"></i><i class="swatch-warn"></i><i class="swatch-bad"></i><span>差</span></div>' +
      '</div>' +
      matrixNoteHtml +
      renderMatrixTable(proto, releases, visible, objInfo, activeCompetitors, activeDefs, colA, colB, abFocus) +
    '</section>';

    html += renderTrendSection(proto, releases, objInfo, activeCompetitors, defs);
    return html;
  }

  function renderABSummaryBar(proto, releases, competitors, showComp, activeDefs, colA, colB) {
    var totalCols = releases.length + (showComp ? competitors.length : 0);
    if (totalCols < 2) return '';
    if (!colA && !colB) {
      return '<div class="comparison-strip idle">' +
        '<span>点击任意两列表头进行 A / B 对比</span>' +
        (releases.length >= 2 ? '<button type="button" class="tool-btn" data-ab-action="latest:' + esc(proto) + '">对比最近两版</button>' : '') +
      '</div>';
    }
    if (colA && !colB) {
      return '<div class="comparison-strip">' +
        '<div class="ab-slots"><span class="ab-tag ab-tag-a">A</span> <strong class="' + (colA.isComp ? '' : 'mono') + '">' + esc(colA.slotLabel) + '</strong> <span style="color:var(--muted)">再点一列设为 B</span></div>' +
        '<button type="button" class="tool-btn" data-ab-action="clear:' + esc(proto) + '">清除</button>' +
      '</div>';
    }
    var good = 0, bad = 0, flat = 0, na = 0;
    activeDefs.forEach(function (m) {
      var mA = colA.getMetric(m.id);
      var mB = colB.getMetric(m.id);
      var res = calcDelta(m, mA, mB);
      if (res.verdict === 'good') good++;
      else if (res.verdict === 'bad') bad++;
      else if (res.verdict === 'flat') flat++;
      else na++;
    });
    return '<div class="comparison-strip">' +
      '<div class="ab-slots">' +
        '<span class="ab-tag ab-tag-a">A</span> <strong class="' + (colA.isComp ? '' : 'mono') + '">' + esc(colA.slotLabel) + '</strong>' +
        '<span>→</span>' +
        '<span class="ab-tag ab-tag-b">B</span> <strong class="' + (colB.isComp ? '' : 'mono') + '">' + esc(colB.slotLabel) + '</strong>' +
      '</div>' +
      '<div class="ab-stats">' +
        '<span class="pill ' + (good > 0 ? 'pill-green' : 'pill-neutral') + '">改善 ' + good + '</span>' +
        '<span class="pill pill-neutral">持平 ' + flat + '</span>' +
        '<span class="pill ' + (bad > 0 ? 'pill-red' : 'pill-neutral') + '">退化 ' + bad + '</span>' +
        (na > 0 ? '<span class="pill pill-neutral">其他 ' + na + '</span>' : '') +
        '<button type="button" class="tool-btn" data-ab-action="clear:' + esc(proto) + '">清除</button>' +
      '</div>' +
    '</div>';
  }

  function isNonSkippedCell(cellObj) {
    if (!cellObj) return false;
    if (cellObj.val !== null && cellObj.val !== undefined) return true;
    return !!cellObj.status && cellObj.status !== 'skipped';
  }

  function filterActiveMetricDefs(defs, releases, latest, proto, objId, competitors, includeComp) {
    var active = defs.filter(function (m) {
      for (var i = 0; i < releases.length; i++) {
        var r = releases[i].release || releases[i];
        var cObj = r[proto].metrics && r[proto].metrics[objId] ? r[proto].metrics[objId][m.id] : null;
        if (isNonSkippedCell(cObj)) return true;
      }
      if (includeComp && latest && latest[proto] && latest[proto].metrics) {
        for (var j = 0; j < competitors.length; j++) {
          var cid = competitors[j].id;
          var compObj = latest[proto].metrics[cid] ? latest[proto].metrics[cid][m.id] : null;
          if (isNonSkippedCell(compObj)) return true;
        }
      }
      return false;
    });
    return active.length > 0 ? active : defs;
  }

  function renderMatrixTable(proto, releases, visible, objInfo, competitors, activeDefs, colA, colB, abFocus) {
    if (visible.length === 0) {
      return '<div style="padding:28px;text-align:center;color:var(--muted);font-size:13px">无匹配版本</div>';
    }
    var keyA = colA ? colA.key : null;
    var keyB = colB ? colB.key : null;
    var objId = objInfo.id;
    var baseBrand = primaryBrandName(objInfo);
    var latestIdx = releases.length - 1;
    var latest = releases[latestIdx];
    var showComp = state.showCompetitors && competitors.length > 0;
    var totalDataCols = visible.length + (showComp ? competitors.length : 0);
    var colgroup = '<colgroup><col class="col-scene"><col class="col-metric">';
    for (var ci = 0; ci < totalDataCols; ci++) {
      colgroup += '<col class="col-data">';
    }
    colgroup += '</colgroup>';
    var html = '<div class="matrix-wrap"><table class="comparison-table" style="--data-cols:' + totalDataCols + '">' + colgroup + '<thead><tr>' +
      '<th class="matrix-scene-cell">场景</th>' +
      '<th class="matrix-metric-cell">指标</th>';

    visible.forEach(function (item) {
      var r = item.release, idx = item.origIdx;
      var cls = [];
      if (idx === keyA) cls.push('selected-a');
      if (idx === keyB) cls.push('selected-b');
      if (abFocus && idx !== keyA && idx !== keyB) cls.push('col-dim');
      var abMark = idx === keyA ? '<span class="ab-tag ab-tag-a">A</span>' : (idx === keyB ? '<span class="ab-tag ab-tag-b">B</span>' : '');
      var issueHref = safeHref(r.issue_url);
      var reportHref = safeHref(r[proto].report_url);
      var linkParts = [];
      if (issueHref) linkParts.push('<a href="' + esc(issueHref) + '" target="_blank" rel="noopener">#' + esc(r.issue_number) + '</a>');
      if (reportHref) linkParts.push('<a href="' + esc(reportHref) + '" target="_blank" rel="noopener">报告 ↗</a>');
      var timeHint = releaseTimeHint(r.build);
      var hintTag = (timeHint && timeHint.tag) ? '<span class="slot-badge ' + esc(timeHint.cls) + '">' + esc(timeHint.tag) + '</span>' : '';

      html += '<th class="' + cls.join(' ') + '">' +
        '<button type="button" class="col-release-btn" data-pick-ver="' + esc(proto + ':' + idx) + '" title="点击设为 A / B 对比">' +
          '<span class="col-ver">' + abMark + esc(r.version) + '</span>' +
          '<span class="col-date">' + esc(r.date || '—') + (timeHint ? ' ' + esc(timeHint.time) : '') + '</span>' +
          (hintTag ? '<span class="col-slot-row">' + hintTag + '</span>' : '') +
        '</button>' +
        (linkParts.length ? '<div class="col-links">' + linkParts.join('<span>·</span>') + '</div>' : '') +
      '</th>';
    });

    if (showComp) {
      competitors.forEach(function (c, cIdx) {
        var compKey = AB_COMP_PREFIX + c.id;
        var isA = compKey === keyA;
        var isB = compKey === keyB;
        var compHdrCls = ['col-comp-hdr'];
        if (cIdx === 0) compHdrCls.push('col-competitor');
        if (isA) compHdrCls.push('selected-a');
        if (isB) compHdrCls.push('selected-b');
        if (abFocus && !isA && !isB) compHdrCls.push('col-dim');
        var abMark = isA ? '<span class="ab-tag ab-tag-a">A</span>' : (isB ? '<span class="ab-tag ab-tag-b">B</span>' : '');
        var compLabel = String(c.name || '');
        html += '<th class="' + compHdrCls.join(' ') + '">' +
          '<button type="button" class="col-release-btn" data-pick-ver="' + esc(proto + ':' + compKey) + '" title="点击设为 A / B 对比">' +
            '<span class="col-comp-row">' + abMark + '<span class="col-comp-name" title="' + esc(compLabel) + '">' + esc(compLabel) + '</span></span>' +
            '<span class="col-date">' + esc(latest.version) + ' 同批</span>' +
            (abFocus ? '' : '<span class="col-vs">vs ' + esc(baseBrand) + '</span>') +
          '</button>' +
        '</th>';
      });
    }
    html += '</tr></thead><tbody>';

    activeDefs.forEach(function (m, mIdx) {
      var isSceneStart = mIdx === 0 || activeDefs[mIdx - 1].scene !== m.scene;
      var isSub = !isSceneStart && m.role === 'secondary';
      var hasSub = mIdx + 1 < activeDefs.length && activeDefs[mIdx + 1].scene === m.scene;
      var rowClasses = [];
      if (isSceneStart) rowClasses.push('scene-start');
      if (hasSub) rowClasses.push('metric-row-has-sub');
      if (isSub) rowClasses.push('metric-row-sub');

      var sceneCellHtml = '';
      if (isSceneStart) {
        var span = 1;
        while (mIdx + span < activeDefs.length && activeDefs[mIdx + span].scene === m.scene) {
          span++;
        }
        var sceneCls = 'matrix-scene-cell' + (mIdx + span === activeDefs.length ? ' scene-last' : '');
        sceneCellHtml = '<th class="' + sceneCls + '"' + (span > 1 ? ' rowspan="' + span + '"' : '') + '>' + esc(m.scene) + '</th>';
      }

      var metricCellHtml = '<th class="matrix-metric-cell"><div class="metric-title"><span>' + esc(m.label) + '</span><span class="metric-dir">' + (m.dir === 'lower' ? '↓' : '↑') + '</span></div></th>';

      html += '<tr class="' + rowClasses.join(' ') + '">' + sceneCellHtml + metricCellHtml;

      var rowStats = abFocus ? null : computeRowStats(m, visible, latest, proto, objId, showComp ? competitors : []);
      var linxdLatest = latest[proto].metrics && latest[proto].metrics[objId] ? latest[proto].metrics[objId][m.id] : null;
      var hasLatestVal = !!(linxdLatest && linxdLatest.val !== null && linxdLatest.val !== undefined);
      var cellAVal = abFocus && colA ? colA.getMetric(m.id) : null;

      visible.forEach(function (item) {
        var r = item.release, idx = item.origIdx;
        var cObj = r[proto].metrics && r[proto].metrics[objId] ? r[proto].metrics[objId][m.id] : null;
        var subText = '';
        var tone = '';
        if (abFocus) {
          if (idx === keyA) {
            if (!cObj || cObj.val === null || cObj.val === undefined) {
              tone = 'cell-tone-muted';
            }
          } else if (idx === keyB) {
            var d = calcDelta(m, cellAVal, cObj);
            tone = abToneClass(m, cellAVal, cObj, d);
            subText = (cObj && cObj.val !== null && cObj.val !== undefined && d.text) ? d.text : '';
          }
        } else {
          tone = cellToneClass(m, cObj, rowStats);
          if (idx !== latestIdx && hasLatestVal && cObj && cObj.val !== null && cObj.val !== undefined) {
            var diffLatest = calcDelta(m, linxdLatest, cObj);
            subText = diffLatest.text || '';
          }
        }
        var cls = ['data-cell'];
        if (abFocus && idx !== keyA && idx !== keyB) {
          cls.push('col-dim');
        } else if (tone) {
          cls.push(tone);
        }
        if (idx === keyA) cls.push('selected-a');
        if (idx === keyB) cls.push('selected-b');
        html += '<td class="' + cls.join(' ') + '" data-cell="' + esc(proto + ':' + idx + ':' + objId + ':' + m.id) + '">' +
          '<div class="cell-val">' + esc(formatVal(cObj, m.unit)) + '</div>' +
          (subText ? '<div class="cell-sub">' + esc(subText) + '</div>' : '') +
        '</td>';
      });

      if (showComp) {
        competitors.forEach(function (c, cIdx) {
          var compKey = AB_COMP_PREFIX + c.id;
          var isA = compKey === keyA;
          var isB = compKey === keyB;
          var compObj = latest[proto].metrics && latest[proto].metrics[c.id] ? latest[proto].metrics[c.id][m.id] : null;
          var cls = ['data-cell'];
          var gapText = '';
          if (abFocus) {
            if (!isA && !isB) {
              cls.push('col-dim');
            } else if (isA) {
              if (!compObj || compObj.val === null || compObj.val === undefined) cls.push('cell-tone-muted');
            } else if (isB) {
              var dComp = calcDelta(m, cellAVal, compObj);
              var abCompTone = abToneClass(m, cellAVal, compObj, dComp);
              if (abCompTone) cls.push(abCompTone);
              gapText = (compObj && compObj.val !== null && compObj.val !== undefined && dComp.text) ? dComp.text : '';
            }
          } else {
            var compTone = cellToneClass(m, compObj, rowStats);
            if (compTone) cls.push(compTone);
            else cls.push('col-competitor-neutral');
            if (hasLatestVal && compObj && compObj.val !== null && compObj.val !== undefined) {
              var gap = calcDelta(m, linxdLatest, compObj);
              gapText = gap.text || '';
            }
          }
          if (cIdx === 0) cls.push('col-competitor');
          if (isA) cls.push('selected-a');
          if (isB) cls.push('selected-b');
          html += '<td class="' + cls.join(' ') + '" data-cell="' + esc(proto + ':' + latestIdx + ':' + c.id + ':' + m.id) + '">' +
            '<div class="cell-val">' + esc(formatVal(compObj, m.unit)) + '</div>' +
            (gapText ? '<div class="cell-sub">' + esc(gapText) + '</div>' : '') +
          '</td>';
        });
      }
      html += '</tr>';
    });

    html += '</tbody></table></div>';
    return html;
  }

  function renderDailyView(proto) {
    var allRuns = getProtocolDailyRuns(proto);
    var meta = getDailyObjectMeta(proto);
    var primaryList = meta.primary.length ? meta.primary : meta.competitors;
    var objId = state.primaryObj[proto];
    var objInfo = primaryList.find(function (o) { return o.id === objId; }) || primaryList[0] || { id: '', name: '—', color: '#2457D6' };
    objId = objInfo.id;
    state.primaryObj[proto] = objId;

    var objSwitchHtml = primaryList.length > 1
      ? '<div class="seg-inline">' + primaryList.map(function (o) {
          return '<button type="button" class="' + (o.id === objId ? 'active' : '') + '" data-obj="' + esc(proto + ':' + o.id) + '">' + esc(o.name || '') + '</button>';
        }).join('') + '</div>'
      : '<span class="env-val">' + esc(objInfo.name || '—') + '</span>';

    var activeCompetitors = selectCompetitors(meta, objInfo);
    var compNames = formatCompetitorSummary(activeCompetitors);

    if (dailyLoadState === 'idle' || dailyLoadState === 'loading') {
      if (dailyLoadState === 'idle') ensureDailyDataset();
      return '<section class="environment-bar" aria-label="当前摘要">' +
        '<div><span class="env-label">数据视角</span><div class="env-val-row">' + renderViewSwitchHtml() + '</div></div>' +
        '<div><span class="env-label">最新定时</span><span class="env-val">—</span></div>' +
        '<div><span class="env-label">测试对象</span><div class="env-val-row">' + objSwitchHtml + '</div></div>' +
        '<div><span class="env-label">同批竞品</span><span class="env-val">' + esc(compNames) + '</span></div>' +
      '</section>' +
      '<div class="empty-panel">' +
        '<h2>正在加载每日趋势数据…</h2>' +
        '<p>按需加载近 30 天定时基准测试记录，请稍候。</p>' +
      '</div>';
    }

    if (allRuns.length === 0) {
      return '<section class="environment-bar" aria-label="当前摘要">' +
        '<div><span class="env-label">数据视角</span><div class="env-val-row">' + renderViewSwitchHtml() + '</div></div>' +
        '<div><span class="env-label">最新定时</span><span class="env-val">—</span></div>' +
        '<div><span class="env-label">测试对象</span><div class="env-val-row">' + objSwitchHtml + '</div></div>' +
        '<div><span class="env-label">同批竞品</span><span class="env-val">' + esc(compNames) + '</span></div>' +
      '</section>' +
      '<div class="empty-panel">' +
        '<h2>暂无已同步的每日定时批次</h2>' +
        '<p>每日 ' + esc(slotScheduledTime(SLOT_OFF_PEAK)) + '（低峰）与 ' + esc(slotScheduledTime(SLOT_PEAK)) + '（高峰）定时任务完成后自动同步展示。</p>' +
        '<div class="empty-actions">' +
          '<button type="button" class="tool-btn" data-view="release">切换至发布版本</button>' +
          '<a class="btn-primary" href="https://github.com/qbox/linx-benchmark/actions" target="_blank" rel="noopener">GitHub Actions ↗</a>' +
        '</div>' +
      '</div>';
    }

    var rangeRuns = filterDailyRunsByDays(allRuns, state.dailyDays);
    var defs = getDailyMetricDefs(proto);
    var latestRun = rangeRuns[rangeRuns.length - 1];
    var latestOff = latestValidDailyRun(rangeRuns, proto, SLOT_OFF_PEAK);
    var latestPeak = latestValidDailyRun(rangeRuns, proto, SLOT_PEAK);

    var filtered = [];
    rangeRuns.forEach(function (r, origIdx) {
      if (state.slotFilter === SLOT_ALL || r.slot === state.slotFilter) {
        filtered.push({ release: r, origIdx: origIdx });
      }
    });
    var effectiveSize = state.dailyPageSize > 0 ? state.dailyPageSize : Math.max(1, filtered.length);
    var totalPages = Math.max(1, Math.ceil(filtered.length / effectiveSize));
    if (state.dailyPage > totalPages) state.dailyPage = totalPages;
    var start = Math.max(0, filtered.length - state.dailyPage * effectiveSize);
    var end = filtered.length - (state.dailyPage - 1) * effectiveSize;
    var visible = filtered.slice(start, end);

    var filteredRunsOnly = filtered.map(function (item) { return item.release; });
    var latestValidInFilter = latestValidDailyRun(filteredRunsOnly, proto, null);
    var latestValid = latestValidInFilter
      ? { run: latestValidInFilter.run, idx: filtered[latestValidInFilter.idx].origIdx }
      : (latestValidDailyRun(rangeRuns, proto, null) || { run: latestRun, idx: rangeRuns.length - 1 });

    // 4-card KPI summary strip
    var e2eDef = defs.find(function (d) { return d.id === 'e2e_ms'; }) || { id: 'e2e_ms', unit: 'ms', dir: 'lower', threshold_abs: 60, threshold_rel: 0.1 };
    var offVal = latestOff && latestOff.run[proto].metrics && latestOff.run[proto].metrics[objId] ? latestOff.run[proto].metrics[objId].e2e_ms : null;
    var peakVal = latestPeak && latestPeak.run[proto].metrics && latestPeak.run[proto].metrics[objId] ? latestPeak.run[proto].metrics[objId].e2e_ms : null;
    var firstComp = activeCompetitors[0] || null;
    var offCompVal = (firstComp && latestOff && latestOff.run[proto].metrics && latestOff.run[proto].metrics[firstComp.id]) ? latestOff.run[proto].metrics[firstComp.id].e2e_ms : null;
    var peakCompVal = (firstComp && latestPeak && latestPeak.run[proto].metrics && latestPeak.run[proto].metrics[firstComp.id]) ? latestPeak.run[proto].metrics[firstComp.id].e2e_ms : null;

    var sameDayDiffText = '—';
    var sameDaySubText = '暂无同日峰谷样本';
    var sameDayCls = 'delta-flat';
    for (var di = rangeRuns.length - 1; di >= 0; di--) {
      if (rangeRuns[di].slot === SLOT_PEAK && !isDailyFailedStatus(rangeRuns[di][proto].status)) {
        var dayDate = rangeRuns[di].date;
        var dayOff = rangeRuns.find(function (r) { return r.date === dayDate && r.slot === SLOT_OFF_PEAK && !isDailyFailedStatus(r[proto].status); });
        if (dayOff) {
          var pM = rangeRuns[di][proto].metrics && rangeRuns[di][proto].metrics[objId] ? rangeRuns[di][proto].metrics[objId].e2e_ms : null;
          var oM = dayOff[proto].metrics && dayOff[proto].metrics[objId] ? dayOff[proto].metrics[objId].e2e_ms : null;
          if (pM && oM && pM.val !== null && oM.val !== null) {
            var spread = Math.round(pM.val - oM.val);
            var pct = oM.val > 0 ? ((pM.val - oM.val) / oM.val * 100).toFixed(1) : '0.0';
            sameDayDiffText = (spread > 0 ? '+' : '') + spread + ' ms';
            sameDayCls = spread >= 120 ? 'delta-bad' : (spread >= 60 ? 'delta-flat' : 'delta-good');
            sameDaySubText = dayDate.slice(5) + ' 高峰较低峰 ' + (spread > 0 ? '+' : '') + pct + '%';
            break;
          }
        }
      }
    }

    var totalSlots = rangeRuns.length;
    var failedSlots = rangeRuns.filter(function (r) { return isDailyFailedStatus(r[proto].status); }).length;
    var partialSlots = rangeRuns.filter(function (r) { return r[proto].status === 'partial'; }).length;
    var okSlots = totalSlots - failedSlots;
    var execBadgeCls = failedSlots > 0 ? 'pill-red' : (partialSlots > 0 ? 'pill-amber' : 'pill-green');
    var execBadgeText = failedSlots > 0 ? ('失败 ' + failedSlots) : (partialSlots > 0 ? ('部分完成 ' + partialSlots) : '全部完成');

    var latestReportHref = safeHref(latestRun[proto].report_url);
    var html = '<section class="environment-bar" aria-label="当前摘要">' +
      '<div><span class="env-label">数据视角</span><div class="env-val-row">' + renderViewSwitchHtml() + '</div></div>' +
      '<div><span class="env-label">最新定时</span><span class="env-val"><span class="mono">' + esc(latestRun.label) + (latestRun.scheduledTime ? ' ' + esc(latestRun.scheduledTime) : '') + '</span>' + (latestReportHref ? ' · <a href="' + esc(latestReportHref) + '" target="_blank" rel="noopener">报告 ↗</a>' : '') + '</span></div>' +
      '<div><span class="env-label">测试对象</span><div class="env-val-row">' + objSwitchHtml + '</div></div>' +
      '<div><span class="env-label">同批竞品</span><span class="env-val" title="' + esc(compNames) + '">' + esc(compNames) + '</span></div>' +
    '</section>';

    var offPeakTime = slotScheduledTime(SLOT_OFF_PEAK);
    var peakTime = slotScheduledTime(SLOT_PEAK);
    var offPeakKpiTime = (latestOff && latestOff.run.scheduledTime) ? latestOff.run.scheduledTime : offPeakTime;
    var peakKpiTime = (latestPeak && latestPeak.run.scheduledTime) ? latestPeak.run.scheduledTime : peakTime;
    html += '<section class="daily-kpi-strip" aria-label="定时概览">' +
      '<div class="daily-kpi-card">' +
        '<div class="daily-kpi-head"><span class="daily-kpi-label">最近低峰 · 端到端首音</span><span class="slot-badge slot-off-peak">低峰 ' + esc(offPeakKpiTime) + '</span></div>' +
        '<div class="daily-kpi-val">' + esc(formatVal(offVal, e2eDef.unit)) + '</div>' +
        '<div class="daily-kpi-sub"><span class="mono">' + esc(latestOff ? latestOff.run.date.slice(5) : '—') + '</span>' + (firstComp && offCompVal ? '<span>· ' + esc(firstComp.name.split(' ')[0]) + ' ' + esc(formatVal(offCompVal, 'ms')) + '</span>' : '') + '</div>' +
      '</div>' +
      '<div class="daily-kpi-card">' +
        '<div class="daily-kpi-head"><span class="daily-kpi-label">最近高峰 · 端到端首音</span><span class="slot-badge slot-peak">高峰 ' + esc(peakKpiTime) + '</span></div>' +
        '<div class="daily-kpi-val">' + esc(formatVal(peakVal, e2eDef.unit)) + '</div>' +
        '<div class="daily-kpi-sub"><span class="mono">' + esc(latestPeak ? latestPeak.run.date.slice(5) : '—') + '</span>' + (firstComp && peakCompVal ? '<span>· ' + esc(firstComp.name.split(' ')[0]) + ' ' + esc(formatVal(peakCompVal, 'ms')) + '</span>' : '') + '</div>' +
      '</div>' +
      '<div class="daily-kpi-card">' +
        '<div class="daily-kpi-head"><span class="daily-kpi-label">同日峰谷波动</span><span class="pill pill-neutral">' + esc(primaryBrandName(objInfo)) + '</span></div>' +
        '<div class="daily-kpi-val"><span class="' + sameDayCls + '">' + esc(sameDayDiffText) + '</span></div>' +
        '<div class="daily-kpi-sub"><span>' + esc(sameDaySubText) + '</span></div>' +
      '</div>' +
      '<div class="daily-kpi-card">' +
        '<div class="daily-kpi-head"><span class="daily-kpi-label">定时执行情况</span><span class="pill ' + execBadgeCls + '">' + esc(execBadgeText) + '</span></div>' +
        '<div class="daily-kpi-val">' + okSlots + ' / ' + totalSlots + '</div>' +
        '<div class="daily-kpi-sub"><span>近 ' + state.dailyDays + ' 天有效槽位</span>' + (failedSlots > 0 ? '<span class="delta-bad">· 失败槽位已保留标记</span>' : '') + '</div>' +
      '</div>' +
    '</section>';

    var pageBtns = '<button type="button" data-daily-page="' + (state.dailyPage + 1) + '"' + (state.dailyPage >= totalPages ? ' disabled' : '') + '>←</button>';
    for (var p = totalPages; p >= 1; p--) {
      pageBtns += '<button type="button" class="' + (p === state.dailyPage ? 'active' : '') + '" data-daily-page="' + p + '">' + p + '</button>';
    }
    pageBtns += '<button type="button" data-daily-page="' + (state.dailyPage - 1) + '"' + (state.dailyPage <= 1 ? ' disabled' : '') + '>→</button>';

    html += '<section class="commit-toolbar" aria-label="定时趋势筛选">' +
      '<div class="toolbar-left">' +
        '<div class="field-group"><span class="ctrl-label">时间范围</span><div class="seg-inline">' +
          '<button type="button" class="' + (state.dailyDays === 7 ? 'active' : '') + '" data-daily-days="7">近 7 天</button>' +
          '<button type="button" class="' + (state.dailyDays === 14 ? 'active' : '') + '" data-daily-days="14">近 14 天</button>' +
          '<button type="button" class="' + (state.dailyDays === 30 ? 'active' : '') + '" data-daily-days="30">近 30 天</button>' +
        '</div></div>' +
        '<div class="field-group"><span class="ctrl-label">时段筛选</span><div class="seg-inline">' +
          '<button type="button" class="' + (state.slotFilter === SLOT_ALL ? 'active' : '') + '" data-slot="all">全部时段</button>' +
          '<button type="button" class="' + (state.slotFilter === SLOT_OFF_PEAK ? 'active' : '') + '" data-slot="off_peak">低峰 ' + esc(offPeakTime) + '</button>' +
          '<button type="button" class="' + (state.slotFilter === SLOT_PEAK ? 'active' : '') + '" data-slot="peak">高峰 ' + esc(peakTime) + '</button>' +
        '</div></div>' +
        '<label class="field-group"><span class="ctrl-label">每页显示</span><select id="dailyPageSizeSelect">' +
          '<option value="6"' + (state.dailyPageSize === 6 ? ' selected' : '') + '>6</option>' +
          '<option value="12"' + (state.dailyPageSize === 12 ? ' selected' : '') + '>12</option>' +
          '<option value="0"' + (state.dailyPageSize === 0 ? ' selected' : '') + '>全部</option>' +
        '</select></label>' +
        (activeCompetitors.length ? '<button type="button" class="tool-btn ' + (state.showCompetitors ? 'active' : '') + '" id="toggleCompBtn">同批竞品</button>' : '') +
      '</div>' +
      '<div class="toolbar-right">' +
        '<span class="commit-count">' + visible.length + ' / ' + filtered.length + ' 个定时槽位</span>' +
        '<div class="pagination">' + pageBtns + '</div>' +
      '</div>' +
    '</section>';

    var showComp = state.showCompetitors && activeCompetitors.length > 0;
    var ab = state.dailyAb[proto];
    var colA = resolveAbColumn(proto, ab[0], rangeRuns, latestValid.run, objId, activeCompetitors, showComp, true);
    var colB = resolveAbColumn(proto, ab[1], rangeRuns, latestValid.run, objId, activeCompetitors, showComp, true);
    if (!colA && colB) { colA = colB; colB = null; }
    state.dailyAb[proto] = [colA ? colA.key : null, colB ? colB.key : null];

    var matrixDefs = defs.filter(function (d) { return d.matrix !== false; });
    var activeDefs = filterActiveMetricDefs(matrixDefs, visible, latestValid.run, proto, objId, activeCompetitors, showComp);
    var abFocus = !!(colA && colB && isAbColVisible(colA, visible, showComp) && isAbColVisible(colB, visible, showComp));
    var hasCompareColumns = visible.length > 0 && (
      showComp || visible.some(function (item) { return item.origIdx !== latestValid.idx; })
    );
    var matrixNoteText = abFocus
      ? 'B 列分档与 +/- 差值均相对 A 列。'
      : (hasCompareColumns ? '延迟指标相对行内最优分档，比率指标按绝对阈值；+/- 差值均相对当前筛选最新有效定时批次（' + latestValid.run.label + '）。' : '');
    var matrixNoteHtml = matrixNoteText ? '<p class="matrix-note">' + esc(matrixNoteText) + '</p>' : '';

    var releaseMarks = buildReleaseMarks(proto);
    var releaseTagByRunIdx = Object.create(null);
    releaseMarks.forEach(function (mark) {
      var markTs = Date.parse(mark.ts);
      if (isNaN(markTs)) return;
      for (var ri = 0; ri < rangeRuns.length; ri++) {
        var rTs = runSlotEpochMs(rangeRuns[ri]);
        if (!isNaN(rTs) && rTs >= markTs) {
          if (ri > 0 || (rTs - markTs) <= 24 * 3600 * 1000) {
            releaseTagByRunIdx[ri] = mark.version;
          }
          break;
        }
      }
    });

    html += renderDailyABBar(proto, rangeRuns, activeCompetitors, showComp, activeDefs, colA, colB);

    html += '<section class="card">' +
      '<div class="card-heading">' +
        '<div><p class="eyebrow">Table 1</p><h2>关键指标</h2></div>' +
        '<div class="rank-legend" aria-label="色阶图例"><span>优</span><i class="swatch-good"></i><i class="swatch-base"></i><i class="swatch-warn"></i><i class="swatch-bad"></i><span>差</span></div>' +
      '</div>' +
      matrixNoteHtml +
      renderDailyMatrixTable(proto, rangeRuns, visible, latestValid.idx, objInfo, activeCompetitors, activeDefs, colA, colB, abFocus, releaseTagByRunIdx) +
    '</section>';

    html += renderDailyTrendSection(proto, filteredRunsOnly, objInfo, activeCompetitors, defs, releaseMarks);
    return html;
  }

  function renderDailyABBar(proto, runs, competitors, showComp, activeDefs, colA, colB) {
    var totalCols = runs.length + (showComp ? competitors.length : 0);
    if (totalCols < 2) return '';
    if (!colA && !colB) {
      return '<div class="comparison-strip idle">' +
        '<span>点击任意两列表头进行 A / B 对比</span>' +
        (runs.length >= 2
          ? '<div class="ab-quick-actions">' +
              '<button type="button" class="tool-btn" data-daily-ab="peak-diff:' + esc(proto) + '">对比同日峰谷</button>' +
              '<button type="button" class="tool-btn" data-daily-ab="off-peak-last2:' + esc(proto) + '">对比两日低峰</button>' +
            '</div>'
          : '') +
      '</div>';
    }
    if (colA && !colB) {
      return '<div class="comparison-strip">' +
        '<div class="ab-slots"><span class="ab-tag ab-tag-a">A</span> <strong class="' + (colA.isComp ? '' : 'mono') + '">' + esc(colA.slotLabel) + '</strong> <span style="color:var(--muted)">再点一列设为 B</span></div>' +
        '<button type="button" class="tool-btn" data-daily-ab="clear:' + esc(proto) + '">清除</button>' +
      '</div>';
    }
    var good = 0, bad = 0, flat = 0, na = 0;
    activeDefs.forEach(function (m) {
      var mA = colA.getMetric(m.id);
      var mB = colB.getMetric(m.id);
      var res = calcDelta(m, mA, mB);
      if (res.verdict === 'good') good++;
      else if (res.verdict === 'bad') bad++;
      else if (res.verdict === 'flat') flat++;
      else na++;
    });
    return '<div class="comparison-strip">' +
      '<div class="ab-slots">' +
        '<span class="ab-tag ab-tag-a">A</span> <strong class="' + (colA.isComp ? '' : 'mono') + '">' + esc(colA.slotLabel) + '</strong>' +
        '<span>→</span>' +
        '<span class="ab-tag ab-tag-b">B</span> <strong class="' + (colB.isComp ? '' : 'mono') + '">' + esc(colB.slotLabel) + '</strong>' +
      '</div>' +
      '<div class="ab-stats">' +
        '<span class="pill ' + (good > 0 ? 'pill-green' : 'pill-neutral') + '">改善 ' + good + '</span>' +
        '<span class="pill pill-neutral">持平 ' + flat + '</span>' +
        '<span class="pill ' + (bad > 0 ? 'pill-red' : 'pill-neutral') + '">退化 ' + bad + '</span>' +
        (na > 0 ? '<span class="pill pill-neutral">其他 ' + na + '</span>' : '') +
        '<button type="button" class="tool-btn" data-daily-ab="clear:' + esc(proto) + '">清除</button>' +
      '</div>' +
    '</div>';
  }

  function renderDailyMatrixTable(proto, runs, visible, latestIdx, objInfo, competitors, activeDefs, colA, colB, abFocus, releaseTagByRunIdx) {
    if (visible.length === 0) {
      return '<div style="padding:28px;text-align:center;color:var(--muted);font-size:13px">无匹配定时批次</div>';
    }
    var keyA = colA ? colA.key : null;
    var keyB = colB ? colB.key : null;
    var objId = objInfo.id;
    var baseBrand = primaryBrandName(objInfo);
    var latest = runs[latestIdx];
    var showComp = state.showCompetitors && competitors.length > 0;
    var totalDataCols = visible.length + (showComp ? competitors.length : 0);
    var colgroup = '<colgroup><col class="col-scene"><col class="col-metric">';
    for (var ci = 0; ci < totalDataCols; ci++) {
      colgroup += '<col class="col-data">';
    }
    colgroup += '</colgroup>';
    var html = '<div class="matrix-wrap"><table class="comparison-table" style="--data-cols:' + totalDataCols + '">' + colgroup + '<thead><tr>' +
      '<th class="matrix-scene-cell">场景</th>' +
      '<th class="matrix-metric-cell">指标</th>';

    visible.forEach(function (item) {
      var r = item.release, idx = item.origIdx;
      var cls = [];
      if (idx === keyA) cls.push('selected-a');
      if (idx === keyB) cls.push('selected-b');
      if (abFocus && idx !== keyA && idx !== keyB) cls.push('col-dim');
      var abMark = idx === keyA ? '<span class="ab-tag ab-tag-a">A</span>' : (idx === keyB ? '<span class="ab-tag ab-tag-b">B</span>' : '');
      var failed = isDailyFailedStatus(r[proto].status);
      var slotCls = failed ? 'slot-failed' : (r.slot === SLOT_PEAK ? 'slot-peak' : 'slot-off-peak');
      var slotText = failed ? (r.slotLabel + ' 失败') : (r.slotLabel + (r.scheduledTime ? ' ' + r.scheduledTime : ''));
      var reportHref = safeHref(r[proto].report_url);
      var relTag = releaseTagByRunIdx[idx] || '';

      html += '<th class="' + cls.join(' ') + '">' +
        '<button type="button" class="col-release-btn" data-pick-daily="' + esc(proto + ':' + idx) + '" title="点击设为 A / B 对比">' +
          '<span class="col-ver">' + abMark + esc(r.date.slice(5)) + '</span>' +
          '<span class="col-slot-row">' +
            '<span class="slot-badge ' + slotCls + '">' + esc(slotText) + '</span>' +
            (relTag ? '<span class="col-rel-hint" title="当日发版后首跑">' + esc(relTag) + '</span>' : '') +
          '</span>' +
        '</button>' +
        (reportHref ? '<div class="col-links"><a href="' + esc(reportHref) + '" target="_blank" rel="noopener">报告 ↗</a></div>' : '') +
      '</th>';
    });

    if (showComp) {
      competitors.forEach(function (c, cIdx) {
        var compKey = AB_COMP_PREFIX + c.id;
        var isA = compKey === keyA;
        var isB = compKey === keyB;
        var compHdrCls = ['col-comp-hdr'];
        if (cIdx === 0) compHdrCls.push('col-competitor');
        if (isA) compHdrCls.push('selected-a');
        if (isB) compHdrCls.push('selected-b');
        if (abFocus && !isA && !isB) compHdrCls.push('col-dim');
        var abMark = isA ? '<span class="ab-tag ab-tag-a">A</span>' : (isB ? '<span class="ab-tag ab-tag-b">B</span>' : '');
        var compLabel = String(c.name || '');
        html += '<th class="' + compHdrCls.join(' ') + '">' +
          '<button type="button" class="col-release-btn" data-pick-daily="' + esc(proto + ':' + compKey) + '" title="点击设为 A / B 对比">' +
            '<span class="col-comp-row">' + abMark + '<span class="col-comp-name" title="' + esc(compLabel) + '">' + esc(compLabel) + '</span></span>' +
            '<span class="col-date">' + esc(latest.label) + ' 同批</span>' +
            (abFocus ? '' : '<span class="col-vs">vs ' + esc(baseBrand) + '</span>') +
          '</button>' +
        '</th>';
      });
    }
    html += '</tr></thead><tbody>';

    activeDefs.forEach(function (m, mIdx) {
      var isSceneStart = mIdx === 0 || activeDefs[mIdx - 1].scene !== m.scene;
      var isSub = !isSceneStart && m.role === 'secondary';
      var hasSub = mIdx + 1 < activeDefs.length && activeDefs[mIdx + 1].scene === m.scene;
      var rowClasses = [];
      if (isSceneStart) rowClasses.push('scene-start');
      if (hasSub) rowClasses.push('metric-row-has-sub');
      if (isSub) rowClasses.push('metric-row-sub');

      var sceneCellHtml = '';
      if (isSceneStart) {
        var span = 1;
        while (mIdx + span < activeDefs.length && activeDefs[mIdx + span].scene === m.scene) span++;
        var sceneCls = 'matrix-scene-cell' + (mIdx + span === activeDefs.length ? ' scene-last' : '');
        sceneCellHtml = '<th class="' + sceneCls + '"' + (span > 1 ? ' rowspan="' + span + '"' : '') + '>' + esc(m.scene) + '</th>';
      }
      var metricCellHtml = '<th class="matrix-metric-cell"><div class="metric-title"><span>' + esc(m.label) + '</span><span class="metric-dir">' + (m.dir === 'lower' ? '↓' : '↑') + '</span></div></th>';
      html += '<tr class="' + rowClasses.join(' ') + '">' + sceneCellHtml + metricCellHtml;

      var rowStats = abFocus ? null : computeRowStats(m, visible, latest, proto, objId, showComp ? competitors : []);
      var linxdLatest = latest[proto].metrics && latest[proto].metrics[objId] ? latest[proto].metrics[objId][m.id] : null;
      var hasLatestVal = !!(linxdLatest && linxdLatest.val !== null && linxdLatest.val !== undefined);
      var cellAVal = abFocus && colA ? colA.getMetric(m.id) : null;

      visible.forEach(function (item) {
        var r = item.release, idx = item.origIdx;
        var failed = isDailyFailedStatus(r[proto].status);
        var cObj = (!failed && r[proto].metrics && r[proto].metrics[objId]) ? r[proto].metrics[objId][m.id] : null;
        var subText = '';
        var tone = '';
        if (failed) {
          tone = 'cell-tone-muted';
        } else if (abFocus) {
          if (idx === keyA) {
            if (!cObj || cObj.val === null || cObj.val === undefined) tone = 'cell-tone-muted';
          } else if (idx === keyB) {
            var d = calcDelta(m, cellAVal, cObj);
            tone = abToneClass(m, cellAVal, cObj, d);
            subText = (cObj && cObj.val !== null && cObj.val !== undefined && d.text) ? d.text : '';
          }
        } else {
          tone = cellToneClass(m, cObj, rowStats);
          if (idx !== latestIdx && hasLatestVal && cObj && cObj.val !== null && cObj.val !== undefined) {
            var diffLatest = calcDelta(m, linxdLatest, cObj);
            subText = diffLatest.text || '';
          }
        }
        var cls = ['data-cell'];
        if (abFocus && idx !== keyA && idx !== keyB) cls.push('col-dim');
        else if (tone) cls.push(tone);
        if (idx === keyA) cls.push('selected-a');
        if (idx === keyB) cls.push('selected-b');
        var valDisplay = failed ? '批次失败' : formatVal(cObj, m.unit);
        html += '<td class="' + cls.join(' ') + '" data-daily-cell="' + esc(proto + ':' + idx + ':' + objId + ':' + m.id) + '">' +
          '<div class="cell-val">' + esc(valDisplay) + '</div>' +
          (subText ? '<div class="cell-sub">' + esc(subText) + '</div>' : '') +
        '</td>';
      });

      if (showComp) {
        competitors.forEach(function (c, cIdx) {
          var compKey = AB_COMP_PREFIX + c.id;
          var isA = compKey === keyA;
          var isB = compKey === keyB;
          var compObj = latest[proto].metrics && latest[proto].metrics[c.id] ? latest[proto].metrics[c.id][m.id] : null;
          var cls = ['data-cell'];
          var gapText = '';
          if (abFocus) {
            if (!isA && !isB) {
              cls.push('col-dim');
            } else if (isA) {
              if (!compObj || compObj.val === null || compObj.val === undefined) cls.push('cell-tone-muted');
            } else if (isB) {
              var dComp = calcDelta(m, cellAVal, compObj);
              var abCompTone = abToneClass(m, cellAVal, compObj, dComp);
              if (abCompTone) cls.push(abCompTone);
              gapText = (compObj && compObj.val !== null && compObj.val !== undefined && dComp.text) ? dComp.text : '';
            }
          } else {
            var compTone = cellToneClass(m, compObj, rowStats);
            if (compTone) cls.push(compTone);
            else cls.push('col-competitor-neutral');
            if (hasLatestVal && compObj && compObj.val !== null && compObj.val !== undefined) {
              var gap = calcDelta(m, linxdLatest, compObj);
              gapText = gap.text || '';
            }
          }
          if (cIdx === 0) cls.push('col-competitor');
          if (isA) cls.push('selected-a');
          if (isB) cls.push('selected-b');
          html += '<td class="' + cls.join(' ') + '" data-daily-cell="' + esc(proto + ':' + latestIdx + ':' + c.id + ':' + m.id) + '">' +
            '<div class="cell-val">' + esc(formatVal(compObj, m.unit)) + '</div>' +
            (gapText ? '<div class="cell-sub">' + esc(gapText) + '</div>' : '') +
          '</td>';
        });
      }
      html += '</tr>';
    });

    html += '</tbody></table></div>';
    return html;
  }

  function renderDailyTrendSection(proto, runs, objInfo, competitors, defs, releaseMarks) {
    var latest = runs[runs.length - 1];
    var activeDefs = filterActiveMetricDefs(defs, runs, latest, proto, objInfo.id, competitors, true);
    var metricId = state.chartMetric[proto];
    var mDef = activeDefs.find(function (d) { return d.id === metricId; }) || activeDefs[0];
    if (!mDef) return '';
    if (mDef.id !== metricId) state.chartMetric[proto] = mDef.id;

    var seriesList = [
      { id: objInfo.id, name: String(objInfo.name || ''), color: objInfo.color || '#2457D6', dashed: false }
    ].concat(competitors.map(function (c) {
      return { id: c.id, name: String(c.name || ''), color: c.color || '#D97706', dashed: true };
    }));

    var metricOptions = activeDefs.map(function (d) {
      return '<option value="' + esc(d.id) + '"' + (d.id === mDef.id ? ' selected' : '') + '>' + esc(d.scene + ' · ' + d.label) + '</option>';
    }).join('');

    var chipsHtml = seriesList.map(function (s) {
      var key = proto + ':' + s.id;
      var muted = !!state.hiddenSeries[key];
      return '<button type="button" class="choice-chip ' + (muted ? 'muted' : '') + '" data-toggle-series="' + esc(key) + '">' +
        '<span class="chip-line ' + (s.dashed ? 'dashed' : '') + '" style="' + (s.dashed ? 'color:' + esc(s.color) : 'background:' + esc(s.color)) + '"></span>' +
        '<span>' + esc(s.name) + '</span>' +
      '</button>';
    }).join('');

    var validRuns = runs.filter(function (r) { return !isDailyFailedStatus(r[proto].status); });
    var trendMode = detectTrendTurnMode(proto, validRuns, mDef, seriesList);
    var trendModeHtml = trendMode
      ? '<span class="pill pill-neutral mono trend-mode-pill" title="' + esc(formatTurnModeLabel(proto, trendMode)) + '">' + esc(trendMode) + '</span>'
      : '';
    var unitHint = mDef.unit === 'ms' ? '延迟（ms · 越低越好）' : (mDef.dir === 'higher' ? '比率（% · 越高越好）' : '比率（% · 越低越好）');

    return '<section class="card">' +
      '<div class="card-heading">' +
        '<div><p class="eyebrow">Daily trend view</p><h2>' + esc(mDef.short_label || (mDef.scene + ' · ' + mDef.label)) + '<span class="trend-unit-hint">' + esc(unitHint) + '</span>' + trendModeHtml + '</h2></div>' +
        '<div class="chart-legend-note">' +
          '<span class="legend-marker"><i class="legend-dot legend-dot-off"></i>低峰 ' + esc(slotScheduledTime(SLOT_OFF_PEAK)) + '</span>' +
          '<span class="legend-marker"><i class="legend-dot legend-dot-peak"></i>高峰 ' + esc(slotScheduledTime(SLOT_PEAK)) + '</span>' +
          '<span class="legend-marker"><i class="legend-rel-line"></i>发版节点</span>' +
        '</div>' +
      '</div>' +
      '<div class="history-controls">' +
        '<label class="field-group"><span class="ctrl-label">指标</span><select id="chartMetricSelect" style="min-width:210px">' + metricOptions + '</select></label>' +
        '<div class="field-group"><span class="ctrl-label">测试对象</span><div class="choice-row">' + chipsHtml + '</div></div>' +
      '</div>' +
      '<div class="svg-chart-wrap" id="chartWrap">' +
        '<div class="trend-frame">' +
          buildDailyTrendSVG(proto, runs, mDef, seriesList, releaseMarks) +
        '</div>' +
        '<div class="chart-tooltip" id="chartTooltip"></div>' +
      '</div>' +
    '</section>';
  }

  function buildDailyTrendSVG(proto, runs, mDef, seriesList, releaseMarks) {
    var W = 1360, H = 280;
    var padL = 62, padR = 36, padT = 30, padB = 46;
    var plotW = W - padL - padR;
    var plotH = H - padT - padB;

    var vals = [];
    seriesList.forEach(function (s) {
      if (state.hiddenSeries[proto + ':' + s.id]) return;
      runs.forEach(function (r) {
        if (isDailyFailedStatus(r[proto].status)) return;
        var c = r[proto].metrics && r[proto].metrics[s.id] ? r[proto].metrics[s.id][mDef.id] : null;
        if (c && c.val !== null && c.val !== undefined) vals.push(c.val);
      });
    });

    var minV = mDef.unit === '%' ? 0 : (vals.length ? Math.min.apply(null, vals) : 0);
    var maxV = mDef.unit === '%'
      ? (mDef.dir === 'higher' ? 100 : Math.max(35, vals.length ? Math.max.apply(null, vals) + 5 : 35))
      : (vals.length ? Math.max.apply(null, vals) : 1000);
    if (mDef.unit === 'ms') {
      minV = Math.max(0, Math.floor((minV - 80) / 50) * 50);
      maxV = Math.ceil((maxV + 80) / 50) * 50;
    }
    if (maxV <= minV) maxV = minV + 100;

    function xPos(i) { return runs.length <= 1 ? padL + plotW / 2 : padL + (i / (runs.length - 1)) * plotW; }
    function yPos(v) { return padT + plotH - ((v - minV) / (maxV - minV)) * plotH; }

    var parts = ['<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="每日趋势">'];

    // Subtle shading around peak slots when both slots are displayed
    if (state.slotFilter === SLOT_ALL && runs.length > 1) {
      var stepW = plotW / (runs.length - 1);
      runs.forEach(function (r, idx) {
        if (r.slot === SLOT_PEAK) {
          var sx = Math.max(padL, xPos(idx) - stepW * 0.32);
          var sw = Math.min(W - padR, xPos(idx) + stepW * 0.32) - sx;
          if (sw > 0) {
            parts.push('<rect x="' + sx.toFixed(1) + '" y="' + padT + '" width="' + sw.toFixed(1) + '" height="' + plotH + '" fill="#FEF8EC" opacity="0.55"/>');
          }
        }
      });
    }

    for (var g = 0; g <= 4; g++) {
      var gv = minV + (maxV - minV) * (g / 4);
      var gy = yPos(gv);
      var label = mDef.unit === 'ms' ? Math.round(gv) + 'ms' : Math.round(gv) + '%';
      parts.push('<line x1="' + padL + '" y1="' + gy.toFixed(1) + '" x2="' + (W - padR) + '" y2="' + gy.toFixed(1) + '" stroke="#DCE4EF" stroke-width="1"/>');
      parts.push('<text x="' + (padL - 10) + '" y="' + (gy + 4).toFixed(1) + '" text-anchor="end" fill="#64748B" font-size="11" font-family="ui-monospace, Menlo, monospace">' + esc(label) + '</text>');
    }

    // Interpolate release vertical reference lines between real slot timestamps
    if (runs.length >= 2 && Array.isArray(releaseMarks) && releaseMarks.length) {
      var slotTs = runs.map(runSlotEpochMs);
      var firstTs = slotTs[0];
      var lastTs = slotTs[slotTs.length - 1];
      releaseMarks.forEach(function (mark) {
        var mTs = Date.parse(mark.ts);
        if (isNaN(mTs) || isNaN(firstTs) || isNaN(lastTs) || mTs < firstTs || mTs > lastTs) return;
        var mx = null;
        for (var i = 0; i < slotTs.length - 1; i++) {
          if (mTs >= slotTs[i] && mTs <= slotTs[i + 1]) {
            var frac = slotTs[i + 1] > slotTs[i] ? (mTs - slotTs[i]) / (slotTs[i + 1] - slotTs[i]) : 0.5;
            mx = xPos(i) + frac * (xPos(i + 1) - xPos(i));
            break;
          }
        }
        if (mx === null) return;
        var pillW = 56;
        var pillX = Math.max(padL, Math.min(W - padR - pillW, mx - pillW / 2));
        parts.push('<line x1="' + mx.toFixed(1) + '" y1="' + (padT - 2) + '" x2="' + mx.toFixed(1) + '" y2="' + (padT + plotH) + '" stroke="#2457D6" stroke-width="1.5" stroke-dasharray="4 3" opacity="0.72"/>');
        parts.push('<rect x="' + pillX.toFixed(1) + '" y="4" width="' + pillW + '" height="17" rx="4" fill="#EAF0FF" stroke="#C7D8FA"/>');
        parts.push('<text x="' + (pillX + pillW / 2).toFixed(1) + '" y="16" text-anchor="middle" fill="#1D46B0" font-size="11" font-weight="700" font-family="ui-monospace, Menlo, monospace">' + esc(mark.version) + '</text>');
      });
    }

    // X-axis labels with real scheduled_time and dynamic thinning
    var labelStep = runs.length <= 16 ? 1 : Math.ceil(runs.length / 12);
    runs.forEach(function (r, idx) {
      var x = xPos(idx);
      if (idx % labelStep === 0 || idx === runs.length - 1) {
        var timeColor = r.slot === SLOT_PEAK ? '#9A5B13' : '#0E7490';
        parts.push('<text x="' + x.toFixed(1) + '" y="' + (H - 22) + '" text-anchor="middle" fill="#10233F" font-size="11" font-weight="600" font-family="ui-monospace, Menlo, monospace">' + esc(r.date.slice(5)) + '</text>');
        parts.push('<text x="' + x.toFixed(1) + '" y="' + (H - 7) + '" text-anchor="middle" fill="' + timeColor + '" font-size="11" font-weight="600" font-family="ui-monospace, Menlo, monospace">' + esc(r.scheduledTime || r.slotLabel) + '</text>');
      }
    });

    // Series polylines & markers (hollow for off_peak, solid for peak)
    seriesList.forEach(function (s) {
      if (state.hiddenSeries[proto + ':' + s.id]) return;
      var seg = [];
      runs.forEach(function (r, idx) {
        if (isDailyFailedStatus(r[proto].status)) {
          if (seg.length) { parts.push(renderPolyline(seg, s)); seg = []; }
          return;
        }
        var c = r[proto].metrics && r[proto].metrics[s.id] ? r[proto].metrics[s.id][mDef.id] : null;
        if (c && c.val !== null && c.val !== undefined) {
          seg.push({ x: xPos(idx), y: yPos(c.val) });
        } else if (seg.length) {
          parts.push(renderPolyline(seg, s));
          seg = [];
        }
      });
      if (seg.length) parts.push(renderPolyline(seg, s));

      runs.forEach(function (r, idx) {
        if (isDailyFailedStatus(r[proto].status)) return;
        var c = r[proto].metrics && r[proto].metrics[s.id] ? r[proto].metrics[s.id][mDef.id] : null;
        if (!c || c.val === null || c.val === undefined) return;
        var isPeak = r.slot === SLOT_PEAK;
        var fill = isPeak ? s.color : '#FFFFFF';
        var radius = s.dashed ? 3.8 : 4.8;
        parts.push('<circle cx="' + xPos(idx).toFixed(1) + '" cy="' + yPos(c.val).toFixed(1) + '" r="' + radius + '" fill="' + esc(fill) + '" stroke="' + esc(s.color) + '" stroke-width="' + (s.dashed ? 2 : 2.5) + '"/>');
      });
    });

    if (!vals.length) {
      parts.push('<text class="chart-empty-note" x="' + (padL + plotW / 2).toFixed(1) + '" y="' + (padT + plotH / 2 + 4).toFixed(1) + '" text-anchor="middle">暂无有效样本</text>');
    }

    runs.forEach(function (r, idx) {
      var x = xPos(idx);
      var hitW = Math.max(20, plotW / Math.max(runs.length, 1));
      parts.push('<rect x="' + (x - hitW / 2).toFixed(1) + '" y="' + padT + '" width="' + hitW.toFixed(1) + '" height="' + plotH + '" fill="transparent" data-daily-hover-idx="' + idx + '" style="cursor:crosshair"/>');
    });

    parts.push('</svg>');
    return parts.join('');
  }

  function openDailyCellDetail(proto, runIdx, objId, metricId) {
    var allRuns = getProtocolDailyRuns(proto);
    var rangeRuns = filterDailyRunsByDays(allRuns, state.dailyDays);
    var r = rangeRuns[runIdx];
    if (!r) return;
    var mDef = getDailyMetricDefs(proto).find(function (d) { return d.id === metricId; });
    if (!mDef) return;
    var meta = getDailyObjectMeta(proto);
    var allObjs = meta.primary.concat(meta.competitors);
    var objInfo = allObjs.find(function (o) { return o.id === objId; }) || { name: objId, model: '' };
    var pData = r[proto];
    var failed = isDailyFailedStatus(pData.status);
    var objMetrics = (!failed && pData.metrics) ? pData.metrics[objId] : null;
    var cObj = objMetrics ? objMetrics[metricId] : null;
    var reportHref = safeHref(pData.report_url);

    var titleEl = document.getElementById('dlgTitle');
    var bodyEl = document.getElementById('dlgBody');
    var footEl = document.getElementById('dlgFoot');
    var linkEl = document.getElementById('dlgEbenchLink');
    if (titleEl) titleEl.textContent = r.date + ' ' + r.slotLabel + (r.scheduledTime ? ' (' + r.scheduledTime + ')' : '') + ' · ' + mDef.scene + ' · ' + mDef.label;

    var modelName = (pData.models && pData.models[objId]) || objInfo.model || '';
    var sampleText = failed ? '—' : ('n=' + (cObj ? cObj.n : 0));
    var extraRows = failed ? [] : buildDetailExtras(proto, metricId, objMetrics, cObj);
    var extraHtml = '';
    if (extraRows.length) {
      extraHtml = '<div class="dlg-sep"></div>' + extraRows.map(function (row) {
        return '<div class="dlg-k">' + esc(row.k) + '</div><div class="dlg-v' + (row.cls ? ' ' + row.cls : '') + '">' + esc(row.v) + '</div>';
      }).join('');
    }
    var reasonText = failed ? (pData.error || ('定时批次状态：' + pData.status)) : cellReason(cObj);

    var bodyHtml = '<div class="dlg-kv">' +
      '<div class="dlg-k">时段</div><div class="dlg-v">' + esc(r.date + ' · ' + r.slotLabel + (r.scheduledTime ? ' ' + r.scheduledTime : '') + ' (' + r.timezone + ')') + '</div>' +
      '<div class="dlg-k">对象</div><div class="dlg-v">' + esc(objInfo.name || '') + '</div>' +
      (modelName ? '<div class="dlg-k">模型</div><div class="dlg-v">' + esc(modelName) + '</div>' : '') +
      '<div class="dlg-k">结果</div><div class="dlg-v' + (failed ? ' dlg-bad' : '') + '">' + esc(failed ? '批次失败' : formatVal(cObj, mDef.unit)) + '</div>' +
      '<div class="dlg-k">样本</div><div class="dlg-v">' + esc(sampleText) + '</div>' +
      '<div class="dlg-k">批次</div><div class="dlg-v">' + esc(pData.batch_id) + '</div>' +
      (reasonText ? '<div class="dlg-k">说明</div><div class="dlg-v ' + (failed ? 'dlg-bad' : 'dlg-warn') + '">' + esc(reasonText) + '</div>' : '') +
      extraHtml +
    '</div>';
    if (bodyEl) bodyEl.innerHTML = bodyHtml;
    if (linkEl) {
      linkEl.href = reportHref || '#';
      linkEl.textContent = '完整报告 ↗';
    }
    if (footEl) footEl.hidden = !reportHref;
    var dlg = document.getElementById('cellDialog');
    if (dlg && typeof dlg.showModal === 'function') dlg.showModal();
    if (bodyEl) bodyEl.scrollTop = 0;
  }

  function formatTurnModeLabel(proto, rawMode) {
    var mode = String(rawMode || '').trim().toLowerCase();
    if (!mode || mode === 'none') return '';
    if (proto === 'xiaozhi' && Object.prototype.hasOwnProperty.call(XIAOZHI_LISTEN_MODES, mode)) {
      return 'listen.mode=' + mode;
    }
    if (Object.prototype.hasOwnProperty.call(REALTIME_TURN_MODE_LABELS, mode)) {
      return REALTIME_TURN_MODE_LABELS[mode];
    }
    return mode;
  }

  function detectTrendTurnMode(proto, releases, mDef, seriesList) {
    if (proto !== 'xiaozhi' || (mDef.id !== 'e2e_ms' && mDef.id !== METRIC_BARGE_E2E)) return '';
    var seen = Object.create(null);
    var modes = [];
    var hasUnknown = false;
    seriesList.forEach(function (s) {
      if (state.hiddenSeries[proto + ':' + s.id]) return;
      releases.forEach(function (r) {
        var c = r[proto] && r[proto].metrics && r[proto].metrics[s.id] ? r[proto].metrics[s.id][mDef.id] : null;
        if (!c || c.val === null || c.val === undefined) return;
        var mode = String(c.turn_mode || '').trim().toLowerCase();
        if (!mode) {
          hasUnknown = true;
          return;
        }
        if (!seen[mode]) {
          seen[mode] = true;
          modes.push(mode);
        }
      });
    });
    if (hasUnknown || modes.length !== 1) return '';
    return Object.prototype.hasOwnProperty.call(XIAOZHI_LISTEN_MODES, modes[0]) ? modes[0] : '';
  }

  function renderTrendSection(proto, releases, objInfo, competitors, defs) {
    var sliceReleases = state.historyRange > 0 ? releases.slice(-state.historyRange) : releases;
    var activeDefs = filterActiveMetricDefs(defs, sliceReleases, releases[releases.length - 1], proto, objInfo.id, competitors, true);
    var metricId = state.chartMetric[proto];
    var mDef = activeDefs.find(function (d) { return d.id === metricId; }) || activeDefs[0];
    if (!mDef) return '';
    if (mDef.id !== metricId) state.chartMetric[proto] = mDef.id;

    var seriesList = [
      { id: objInfo.id, name: String(objInfo.name || ''), color: objInfo.color || '#2457D6', dashed: false }
    ].concat(competitors.map(function (c) {
      return { id: c.id, name: String(c.name || ''), color: c.color || '#D97706', dashed: true };
    }));

    var metricOptions = activeDefs.map(function (d) {
      var label = d.scene + ' · ' + d.label;
      return '<option value="' + esc(d.id) + '"' + (d.id === mDef.id ? ' selected' : '') + '>' + esc(label) + '</option>';
    }).join('');

    var chipsHtml = seriesList.map(function (s) {
      var key = proto + ':' + s.id;
      var muted = !!state.hiddenSeries[key];
      return '<button type="button" class="choice-chip ' + (muted ? 'muted' : '') + '" data-toggle-series="' + esc(key) + '">' +
        '<span class="chip-line ' + (s.dashed ? 'dashed' : '') + '" style="' + (s.dashed ? 'color:' + esc(s.color) : 'background:' + esc(s.color)) + '"></span>' +
        '<span>' + esc(s.name) + '</span>' +
      '</button>';
    }).join('');

    var trendMode = detectTrendTurnMode(proto, sliceReleases, mDef, seriesList);
    var trendModeHtml = trendMode
      ? '<span class="pill pill-neutral mono trend-mode-pill" title="' + esc(formatTurnModeLabel(proto, trendMode)) + '">' + esc(trendMode) + '</span>'
      : '';
    var unitHint = mDef.unit === 'ms' ? '延迟（ms · 越低越好）' : (mDef.dir === 'higher' ? '比率（% · 越高越好）' : '比率（% · 越低越好）');

    return '<section class="card">' +
      '<div class="card-heading">' +
        '<div><p class="eyebrow">Aligned trend view</p><h2>' + esc(mDef.short_label || (mDef.scene + ' · ' + mDef.label)) + '<span class="trend-unit-hint">' + esc(unitHint) + '</span>' + trendModeHtml + '</h2></div>' +
        '<label class="field-group"><span class="ctrl-label">历史范围</span><select id="historyRangeSelect">' +
          '<option value="0"' + (state.historyRange === 0 ? ' selected' : '') + '>全部版本</option>' +
          '<option value="10"' + (state.historyRange === 10 ? ' selected' : '') + '>最近 10 版</option>' +
          '<option value="20"' + (state.historyRange === 20 ? ' selected' : '') + '>最近 20 版</option>' +
        '</select></label>' +
      '</div>' +
      '<div class="history-controls">' +
        '<label class="field-group"><span class="ctrl-label">指标</span><select id="chartMetricSelect" style="min-width:210px">' + metricOptions + '</select></label>' +
        '<div class="field-group"><span class="ctrl-label">测试对象</span><div class="choice-row">' + chipsHtml + '</div></div>' +
      '</div>' +
      '<div class="svg-chart-wrap" id="chartWrap">' +
        '<div class="trend-frame">' +
          buildTrendSVG(proto, sliceReleases, mDef, seriesList) +
        '</div>' +
        '<div class="chart-tooltip" id="chartTooltip"></div>' +
      '</div>' +
    '</section>';
  }

  function buildTrendSVG(proto, releases, mDef, seriesList) {
    var W = 1360, H = 260;
    var padL = 62, padR = 36, padT = 22, padB = 40;
    var plotW = W - padL - padR;
    var plotH = H - padT - padB;

    var vals = [];
    seriesList.forEach(function (s) {
      if (state.hiddenSeries[proto + ':' + s.id]) return;
      releases.forEach(function (r) {
        var c = r[proto].metrics && r[proto].metrics[s.id] ? r[proto].metrics[s.id][mDef.id] : null;
        if (c && c.val !== null && c.val !== undefined) vals.push(c.val);
      });
    });

    var minV = mDef.unit === '%' ? 0 : (vals.length ? Math.min.apply(null, vals) : 0);
    var maxV = mDef.unit === '%'
      ? (mDef.dir === 'higher' ? 100 : Math.max(35, vals.length ? Math.max.apply(null, vals) + 5 : 35))
      : (vals.length ? Math.max.apply(null, vals) : 1000);
    if (mDef.unit === 'ms') {
      minV = Math.max(0, Math.floor((minV - 80) / 50) * 50);
      maxV = Math.ceil((maxV + 80) / 50) * 50;
    }
    if (maxV <= minV) maxV = minV + 100;

    function xPos(i) { return releases.length <= 1 ? padL + plotW / 2 : padL + (i / (releases.length - 1)) * plotW; }
    function yPos(v) { return padT + plotH - ((v - minV) / (maxV - minV)) * plotH; }

    var parts = ['<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="版本趋势">'];

    for (var g = 0; g <= 4; g++) {
      var gv = minV + (maxV - minV) * (g / 4);
      var gy = yPos(gv);
      var label = mDef.unit === 'ms' ? Math.round(gv) + 'ms' : Math.round(gv) + '%';
      parts.push('<line x1="' + padL + '" y1="' + gy.toFixed(1) + '" x2="' + (W - padR) + '" y2="' + gy.toFixed(1) + '" stroke="#DCE4EF" stroke-width="1"/>');
      parts.push('<text x="' + (padL - 10) + '" y="' + (gy + 4).toFixed(1) + '" text-anchor="end" fill="#64748B" font-size="11" font-family="ui-monospace, Menlo, monospace">' + esc(label) + '</text>');
    }

    var labelStep = Math.max(1, Math.ceil(releases.length / 10));
    releases.forEach(function (r, idx) {
      var x = xPos(idx);
      if (idx % labelStep === 0 || idx === releases.length - 1) {
        parts.push('<text x="' + x.toFixed(1) + '" y="' + (H - 18) + '" text-anchor="middle" fill="#10233F" font-size="12" font-weight="600" font-family="ui-monospace, Menlo, monospace">' + esc(r.version) + '</text>');
        parts.push('<text x="' + x.toFixed(1) + '" y="' + (H - 4) + '" text-anchor="middle" fill="#64748B" font-size="11" font-family="ui-monospace, Menlo, monospace">' + esc((r.date || '').slice(5)) + '</text>');
      }
    });

    seriesList.forEach(function (s) {
      if (state.hiddenSeries[proto + ':' + s.id]) return;
      var seg = [];
      releases.forEach(function (r, idx) {
        var c = r[proto].metrics && r[proto].metrics[s.id] ? r[proto].metrics[s.id][mDef.id] : null;
        if (c && c.val !== null && c.val !== undefined) {
          seg.push({ x: xPos(idx), y: yPos(c.val) });
        } else if (seg.length) {
          parts.push(renderPolyline(seg, s));
          seg = [];
        }
      });
      if (seg.length) parts.push(renderPolyline(seg, s));

      releases.forEach(function (r, idx) {
        var c = r[proto].metrics && r[proto].metrics[s.id] ? r[proto].metrics[s.id][mDef.id] : null;
        if (!c || c.val === null || c.val === undefined) return;
        parts.push('<circle cx="' + xPos(idx).toFixed(1) + '" cy="' + yPos(c.val).toFixed(1) + '" r="' + (s.dashed ? 4 : 5) + '" fill="#FFFFFF" stroke="' + esc(s.color) + '" stroke-width="' + (s.dashed ? 2 : 2.5) + '"/>');
      });
    });

    if (!vals.length) {
      var reasonSet = Object.create(null);
      var reasons = [];
      seriesList.forEach(function (s) {
        if (state.hiddenSeries[proto + ':' + s.id]) return;
        releases.forEach(function (r) {
          var c = r[proto].metrics && r[proto].metrics[s.id] ? r[proto].metrics[s.id][mDef.id] : null;
          var rsn = cellReason(c);
          if (rsn && !reasonSet[rsn]) {
            reasonSet[rsn] = true;
            reasons.push(rsn);
          }
        });
      });
      if (reasons.length === 1) {
        parts.push('<text class="chart-empty-note" x="' + (padL + plotW / 2).toFixed(1) + '" y="' + (padT + plotH / 2 + 4).toFixed(1) + '" text-anchor="middle">' + esc(reasons[0]) + '</text>');
      }
    }

    releases.forEach(function (r, idx) {
      var x = xPos(idx);
      var hitW = Math.max(24, plotW / Math.max(releases.length, 1));
      parts.push('<rect x="' + (x - hitW / 2).toFixed(1) + '" y="' + padT + '" width="' + hitW.toFixed(1) + '" height="' + plotH + '" fill="transparent" data-hover-idx="' + idx + '" style="cursor:crosshair"/>');
    });

    parts.push('</svg>');
    return parts.join('');
  }

  function renderPolyline(seg, s) {
    var pts = seg.map(function (p) { return p.x.toFixed(1) + ',' + p.y.toFixed(1); }).join(' ');
    return '<polyline fill="none" stroke="' + esc(s.color) + '" stroke-width="' + (s.dashed ? 2 : 2.5) + '"' + (s.dashed ? ' stroke-dasharray="6 4"' : '') + ' points="' + pts + '"/>';
  }

  function rateDialogTone(val, dir) {
    if (typeof val !== 'number') return '';
    return 'dlg-' + rateToneLevel(val, dir);
  }

  function buildDetailExtras(proto, metricId, objMetrics, cObj) {
    var rows = [];
    if (!objMetrics) return rows;

    if (metricId === 'availability' && cObj && Array.isArray(cObj.failures) && cObj.failures.length) {
      cObj.failures.forEach(function (f) {
        if (!f || !f.scene) return;
        var detail = f.scene + ' 失败 ' + f.failed + '/' + f.total;
        if (Array.isArray(f.errors) && f.errors.length) {
          detail += '（' + f.errors.join(', ') + '）';
        }
        rows.push({ k: rows.length === 0 ? '失败探测' : '', v: detail, cls: 'dlg-bad' });
      });
    } else if (metricId === 'e2e_ms' || metricId === 'ttfa_ms' || metricId === 'turn_response') {
      var e2eCell = objMetrics.e2e_ms;
      var ttfaCell = objMetrics.ttfa_ms;
      var trCell = objMetrics.turn_response;
      var shiftMode = formatTurnModeLabel(proto, e2eCell && e2eCell.turn_mode);
      if (shiftMode) rows.push({ k: '判停方式', v: shiftMode, cls: '' });
      var ep = e2eCell && typeof e2eCell.endpoint_ms === 'number' ? e2eCell.endpoint_ms : null;
      if (ep !== null) rows.push({ k: '判停延迟', v: Math.round(ep) + ' ms', cls: '' });
      if (metricId !== 'e2e_ms' && e2eCell && e2eCell.val !== null && e2eCell.val !== undefined) {
        rows.push({ k: '端到端首音', v: formatVal(e2eCell, 'ms'), cls: '' });
      }
      if (metricId !== 'ttfa_ms' && ttfaCell && ttfaCell.val !== null && ttfaCell.val !== undefined) {
        rows.push({ k: 'TTFA', v: formatVal(ttfaCell, 'ms'), cls: '' });
      }
      if (metricId !== 'turn_response' && trCell && trCell.val !== null && trCell.val !== undefined) {
        var trVal = formatVal(trCell, '%');
        if (typeof trCell.ok === 'number' && trCell.n > 0) trVal += ' (' + trCell.ok + '/' + trCell.n + ')';
        rows.push({ k: '接话率', v: trVal, cls: rateDialogTone(trCell.val, 'higher') });
      }
    } else if (metricId === 'barge_confirm_ms' || metricId === 'barge_success') {
      var bcCell = objMetrics.barge_confirm_ms;
      var bsCell = objMetrics.barge_success;
      var beCell = objMetrics.barge_e2e_ms;
      var bargeMode = formatTurnModeLabel(proto, beCell && beCell.turn_mode);
      if (bargeMode) rows.push({ k: '判停方式', v: bargeMode, cls: '' });
      if (metricId !== 'barge_confirm_ms' && bcCell && bcCell.val !== null && bcCell.val !== undefined) {
        rows.push({ k: '打断延迟', v: formatVal(bcCell, 'ms'), cls: '' });
      }
      if (metricId !== 'barge_success' && bsCell && bsCell.val !== null && bsCell.val !== undefined) {
        var bsVal = formatVal(bsCell, '%');
        if (typeof bsCell.ok === 'number' && bsCell.n > 0) bsVal += ' (' + bsCell.ok + '/' + bsCell.n + ')';
        rows.push({ k: '打断成功率', v: bsVal, cls: rateDialogTone(bsCell.val, 'higher') });
      }
      var fu = bcCell && bcCell.followup;
      if (fu && typeof fu.val === 'number' && fu.n > 0) {
        var fuVal = formatVal({ val: fu.val }, '%');
        if (typeof fu.ok === 'number') fuVal += ' (' + fu.ok + '/' + fu.n + ')';
        rows.push({ k: '新话轮接话率', v: fuVal, cls: rateDialogTone(fu.val, 'higher') });
      }
      var bargeReason = cellReason(beCell);
      if (beCell && beCell.val !== null && beCell.val !== undefined) {
        rows.push({ k: '端到端首音', v: formatVal(beCell, 'ms'), cls: '' });
      } else if (bargeReason) {
        rows.push({ k: '端到端首音', v: bargeReason, cls: 'dlg-warn' });
      }
      var bargeEp = beCell && typeof beCell.endpoint_ms === 'number' ? beCell.endpoint_ms : null;
      if (bargeEp !== null) rows.push({ k: '判停延迟', v: Math.round(bargeEp) + ' ms', cls: '' });
      var bargeTtfa = beCell && typeof beCell.ttfa_ms === 'number' ? beCell.ttfa_ms : null;
      if (bargeTtfa !== null) rows.push({ k: 'TTFA', v: Math.round(bargeTtfa) + ' ms', cls: '' });
    } else if ((metricId === 'bg_speech_fr' || metricId === 'bg_noise_fr') && cObj && cObj.stages) {
      var mix = cObj.stages.mix;
      var inj = cObj.stages.inject;
      if (mix && typeof mix.val === 'number' && mix.n > 0) {
        rows.push({
          k: '用户说话阶段',
          v: formatVal({ val: mix.val }, '%') + ' (' + mix.hit + '/' + mix.n + ')',
          cls: rateDialogTone(mix.val, 'lower')
        });
      }
      if (inj && typeof inj.val === 'number' && inj.n > 0) {
        rows.push({
          k: '模型播报阶段',
          v: formatVal({ val: inj.val }, '%') + ' (' + inj.hit + '/' + inj.n + ')',
          cls: rateDialogTone(inj.val, 'lower')
        });
      }
    }
    return rows;
  }

  function openCellDetail(proto, relIdx, objId, metricId) {
    var releases = getProtocolReleases(proto);
    var r = releases[relIdx];
    if (!r) return;
    var mDef = getMetricDefs(proto).find(function (d) { return d.id === metricId; });
    if (!mDef) return;
    var meta = getObjectMeta(proto);
    var allObjs = meta.primary.concat(meta.competitors);
    var objInfo = allObjs.find(function (o) { return o.id === objId; }) || { name: objId, model: '' };
    var pData = r[proto];
    var objMetrics = pData.metrics ? pData.metrics[objId] : null;
    var cObj = objMetrics ? objMetrics[metricId] : null;
    var issueHref = safeHref(r.issue_url);
    var reportHref = safeHref(pData.report_url);

    var titleEl = document.getElementById('dlgTitle');
    var bodyEl = document.getElementById('dlgBody');
    var footEl = document.getElementById('dlgFoot');
    var linkEl = document.getElementById('dlgEbenchLink');
    if (titleEl) titleEl.textContent = r.version + ' · ' + mDef.scene + ' · ' + mDef.label;

    var modelName = (pData.models && pData.models[objId]) || objInfo.model || '';
    var sampleText = 'n=' + (cObj ? cObj.n : 0);
    if (metricId === 'availability' && cObj) {
      var sampleParts = [];
      if (typeof cObj.ok === 'number' && cObj.failed > 0) {
        sampleParts.push('成功 ' + cObj.ok + ' / 失败 ' + cObj.failed);
      }
      if (typeof cObj.data_quality === 'number' && cObj.data_quality > 0) {
        sampleParts.push('无效 ' + cObj.data_quality);
      }
      if (typeof cObj.skipped === 'number' && cObj.skipped > 0) {
        sampleParts.push('跳过 ' + cObj.skipped);
      }
      if (sampleParts.length) {
        sampleText += '（' + sampleParts.join(' · ') + '）';
      }
    }

    var extraRows = buildDetailExtras(proto, metricId, objMetrics, cObj);
    var extraHtml = '';
    if (extraRows.length) {
      extraHtml = '<div class="dlg-sep"></div>' + extraRows.map(function (row) {
        return '<div class="dlg-k">' + esc(row.k) + '</div><div class="dlg-v' + (row.cls ? ' ' + row.cls : '') + '">' + esc(row.v) + '</div>';
      }).join('');
    }

    var cellReasonText = cellReason(cObj);
    var bodyHtml = '<div class="dlg-kv">' +
      '<div class="dlg-k">对象</div><div class="dlg-v">' + esc(objInfo.name || '') + '</div>' +
      (modelName ? '<div class="dlg-k">模型</div><div class="dlg-v">' + esc(modelName) + '</div>' : '') +
      '<div class="dlg-k">结果</div><div class="dlg-v">' + esc(formatVal(cObj, mDef.unit)) + '</div>' +
      '<div class="dlg-k">样本</div><div class="dlg-v">' + esc(sampleText) + '</div>' +
      '<div class="dlg-k">批次</div><div class="dlg-v">' + esc(pData.batch_id) + '</div>' +
      (issueHref ? '<div class="dlg-k">发布单</div><div class="dlg-v"><a href="' + esc(issueHref) + '" target="_blank" rel="noopener">xrobotd#' + esc(r.issue_number) + ' ↗</a></div>' : '') +
      (cellReasonText ? '<div class="dlg-k">说明</div><div class="dlg-v dlg-warn">' + esc(cellReasonText) + '</div>' : '') +
      extraHtml +
    '</div>';
    if (bodyEl) bodyEl.innerHTML = bodyHtml;
    if (linkEl) {
      linkEl.href = reportHref || '#';
      linkEl.textContent = '完整报告 ↗';
    }
    if (footEl) {
      footEl.hidden = !reportHref;
    }
    var dlg = document.getElementById('cellDialog');
    if (dlg && typeof dlg.showModal === 'function') dlg.showModal();
    if (bodyEl) bodyEl.scrollTop = 0;
  }

  function render() {
    var app = document.getElementById('app');
    if (!app) return;

    document.querySelectorAll('.nav-tab').forEach(function (btn) {
      var isActive = btn.getAttribute('data-tab') === state.tab;
      btn.classList.toggle('active', isActive);
      if (isActive) btn.setAttribute('aria-current', 'page');
      else btn.removeAttribute('aria-current');
    });

    var rawJsonLink = document.getElementById('footerRawJsonLink');
    if (rawJsonLink) {
      rawJsonLink.href = state.tab === TAB_FULL_DUPLEX ? FULL_DUPLEX_DATA_URL : DATA_URL;
    }

    if (state.tab === TAB_FULL_DUPLEX) {
      syncBrandTitle();
      if (fullDuplexLoadState === 'idle') ensureFullDuplexDataset();
      if (fullDuplexApi && fullDuplexState) {
        app.innerHTML = fullDuplexApi.renderHtml(fullDuplexDataset, fullDuplexLoadState, fullDuplexState);
        fullDuplexApi.bindEvents(app, fullDuplexDataset, fullDuplexState, render, showToast);
      } else {
        app.innerHTML = renderEmptyState('暂无全双工基准数据', '未加载全双工前端模块（full_duplex.js）。');
      }
      syncUrlParams();
      return;
    }

    if (!dataset) {
      if (indexLoadFailed) {
        app.innerHTML = renderEmptyState('无法加载基准测试数据', '请确认 GitHub Pages 已完成首次数据同步（' + (indexLoadErrorMsg || 'fetch error') + '）。');
      } else {
        app.innerHTML = renderEmptyState('正在加载基准测试数据…', '读取 data/index.json');
      }
      return;
    }

    syncBrandTitle();
    if (state.tab === 'overview') {
      if (fullDuplexLoadState === 'idle') ensureFullDuplexDataset();
      app.innerHTML = renderOverview();
    } else {
      app.innerHTML = renderEvolution(state.tab);
    }

    syncUrlParams();
    bindDynamicEvents();
  }

  function bindDynamicEvents() {
    var app = document.getElementById('app');
    if (!app) return;

    app.querySelectorAll('[data-jump]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.tab = btn.getAttribute('data-jump');
        render();
      });
    });
    app.querySelectorAll('[data-jump-fd]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var targetLang = btn.getAttribute('data-jump-fd') || 'cn';
        var targetVer = btn.getAttribute('data-jump-fd-ver') || '';
        var targetEp = btn.getAttribute('data-jump-fd-ep') || '';
        userPickedTab = true;
        state.tab = TAB_FULL_DUPLEX;
        if (fullDuplexState) {
          fullDuplexState.lang = targetLang;
          fullDuplexState.subView = 'matrix';
          var hasRel = !!(fullDuplexApi && typeof fullDuplexApi.hasReleaseBatches === 'function'
            && fullDuplexApi.hasReleaseBatches(fullDuplexDataset, targetLang));
          if (hasRel && fullDuplexApi.RELEASE_BATCH_ID) {
            fullDuplexState.batchId[targetLang] = fullDuplexApi.RELEASE_BATCH_ID;
            if (fullDuplexState.releasePage) {
              fullDuplexState.releasePage[targetLang] = (typeof fullDuplexApi.locateReleasePage === 'function')
                ? fullDuplexApi.locateReleasePage(fullDuplexDataset, targetLang, targetVer)
                : 1;
            }
            if (fullDuplexState.releasePrimaryEp) {
              fullDuplexState.releasePrimaryEp[targetLang] = targetEp || '';
            }
          } else {
            fullDuplexState.batchId[targetLang] = '';
          }
          fullDuplexState.abPick[targetLang] = { a: null, b: null };
        }
        if (fullDuplexLoadState === 'idle') ensureFullDuplexDataset();
        render();
      });
    });
    app.querySelectorAll('[data-jump-ver]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var ver = btn.getAttribute('data-jump-ver');
        var targetProto = 'xiaozhi';
        var list = getProtocolReleases(targetProto);
        var idx = list.findIndex(function (r) { return r.version === ver; });
        if (idx < 0) {
          targetProto = 'realtime';
          list = getProtocolReleases(targetProto);
          idx = list.findIndex(function (r) { return r.version === ver; });
        }
        state.tab = targetProto;
        state.view = VIEW_RELEASE;
        state.filterText = '';
        if (idx >= 0) {
          state.ab[targetProto] = idx > 0 ? [idx - 1, idx] : [0, list.length > 1 ? 1 : null];
          state.page = state.pageSize > 0 ? Math.floor((list.length - 1 - idx) / state.pageSize) + 1 : 1;
        }
        render();
      });
    });
    app.querySelectorAll('[data-view]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var nextView = btn.getAttribute('data-view');
        if (nextView === VIEW_RELEASE || nextView === VIEW_DAILY) {
          state.view = nextView;
          state.page = 1;
          state.dailyPage = 1;
          if (nextView === VIEW_DAILY && dailyLoadState === 'idle') {
            ensureDailyDataset();
          }
          render();
        }
      });
    });
    app.querySelectorAll('[data-daily-days]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var days = parseInt(btn.getAttribute('data-daily-days'), 10);
        if (days > 0) {
          state.dailyDays = days;
          state.dailyPage = 1;
          state.dailyAb = { xiaozhi: [null, null], realtime: [null, null] };
          render();
        }
      });
    });
    app.querySelectorAll('[data-slot]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.slotFilter = btn.getAttribute('data-slot') || SLOT_ALL;
        state.dailyPage = 1;
        render();
      });
    });
    var dailyPageSizeSelect = document.getElementById('dailyPageSizeSelect');
    if (dailyPageSizeSelect) {
      dailyPageSizeSelect.addEventListener('change', function () {
        var parsed = parseInt(dailyPageSizeSelect.value, 10);
        state.dailyPageSize = isNaN(parsed) ? DEFAULT_DAILY_PAGE_SIZE : parsed;
        state.dailyPage = 1;
        render();
      });
    }
    app.querySelectorAll('[data-daily-page]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var p = parseInt(btn.getAttribute('data-daily-page'), 10);
        if (p >= 1) { state.dailyPage = p; render(); }
      });
    });
    app.querySelectorAll('[data-pick-daily]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var picked = parsePickAttr(btn.getAttribute('data-pick-daily'));
        var proto = picked.proto, key = picked.key;
        var rangeRuns = filterDailyRunsByDays(getProtocolDailyRuns(proto), state.dailyDays);
        state.dailyAb[proto] = pickAbKey(state.dailyAb[proto], key);
        render();
        var cur = state.dailyAb[proto];
        if (cur[0] !== null && cur[1] !== null) {
          var dMeta = getDailyObjectMeta(proto);
          var dPrim = dMeta.primary.length ? dMeta.primary : dMeta.competitors;
          var dObj = dPrim.find(function (o) { return o.id === state.primaryObj[proto]; }) || dPrim[0] || { id: '' };
          var dComps = selectCompetitors(dMeta, dObj);
          var latestValid = latestValidDailyRun(rangeRuns, proto, state.slotFilter === SLOT_ALL ? null : state.slotFilter) ||
            latestValidDailyRun(rangeRuns, proto, null);
          var latestRow = latestValid ? latestValid.run : (rangeRuns.length ? rangeRuns[rangeRuns.length - 1] : null);
          var cA = resolveAbColumn(proto, cur[0], rangeRuns, latestRow, dObj.id, dComps, state.showCompetitors, true);
          var cB = resolveAbColumn(proto, cur[1], rangeRuns, latestRow, dObj.id, dComps, state.showCompetitors, true);
          if (cA && cB) showToast(cA.label + ' → ' + cB.label);
        }
      });
    });
    app.querySelectorAll('[data-daily-ab]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var parts = btn.getAttribute('data-daily-ab').split(':');
        var action = parts[0], proto = parts[1];
        var rangeRuns = filterDailyRunsByDays(getProtocolDailyRuns(proto), state.dailyDays);
        if (action === 'clear') {
          state.dailyAb[proto] = [null, null];
          render();
        } else if (action === 'peak-diff') {
          for (var i = rangeRuns.length - 1; i >= 0; i--) {
            if (rangeRuns[i].slot === SLOT_PEAK && !isDailyFailedStatus(rangeRuns[i][proto].status)) {
              var offIdx = rangeRuns.findIndex(function (r) {
                return r.date === rangeRuns[i].date && r.slot === SLOT_OFF_PEAK && !isDailyFailedStatus(r[proto].status);
              });
              if (offIdx >= 0) {
                state.slotFilter = SLOT_ALL;
                state.dailyAb[proto] = [offIdx, i];
                revealDailyAbPair(rangeRuns, offIdx, i);
                render();
                showToast(rangeRuns[offIdx].label + ' → ' + rangeRuns[i].label);
                return;
              }
            }
          }
          showToast('当前范围内暂无完整同日峰谷样本');
        } else if (action === 'off-peak-last2') {
          var offIndices = [];
          rangeRuns.forEach(function (r, idx) {
            if (r.slot === SLOT_OFF_PEAK && !isDailyFailedStatus(r[proto].status)) offIndices.push(idx);
          });
          if (offIndices.length >= 2) {
            var idxA = offIndices[offIndices.length - 2];
            var idxB = offIndices[offIndices.length - 1];
            state.slotFilter = SLOT_OFF_PEAK;
            state.dailyAb[proto] = [idxA, idxB];
            revealDailyAbPair(rangeRuns, idxA, idxB);
            render();
            showToast(rangeRuns[idxA].label + ' → ' + rangeRuns[idxB].label);
          } else {
            showToast('当前范围内低峰有效样本不足两次');
          }
        }
      });
    });
    app.querySelectorAll('[data-daily-cell]').forEach(function (td) {
      td.addEventListener('click', function () {
        var parts = td.getAttribute('data-daily-cell').split(':');
        openDailyCellDetail(parts[0], parseInt(parts[1], 10), parts[2], parts[3]);
      });
    });
    app.querySelectorAll('[data-obj]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var parts = btn.getAttribute('data-obj').split(':');
        state.primaryObj[parts[0]] = parts[1];
        render();
      });
    });

    var verFilter = document.getElementById('verFilter');
    if (verFilter) {
      var isComposing = false;
      var applyFilter = function () {
        if (verFilter.value === state.filterText) return;
        state.filterText = verFilter.value;
        state.page = 1;
        render();
        var nextInput = document.getElementById('verFilter');
        if (nextInput) { nextInput.focus(); nextInput.setSelectionRange(nextInput.value.length, nextInput.value.length); }
      };
      verFilter.addEventListener('compositionstart', function () { isComposing = true; });
      verFilter.addEventListener('compositionend', function () {
        isComposing = false;
        applyFilter();
      });
      verFilter.addEventListener('input', function (ev) {
        if (isComposing || ev.isComposing) return;
        applyFilter();
      });
    }
    var pageSizeSelect = document.getElementById('pageSizeSelect');
    if (pageSizeSelect) {
      pageSizeSelect.addEventListener('change', function () {
        var parsed = parseInt(pageSizeSelect.value, 10);
        state.pageSize = isNaN(parsed) ? 8 : parsed;
        state.page = 1;
        render();
      });
    }
    var toggleCompBtn = document.getElementById('toggleCompBtn');
    if (toggleCompBtn) {
      toggleCompBtn.addEventListener('click', function () {
        state.showCompetitors = !state.showCompetitors;
        render();
      });
    }
    app.querySelectorAll('[data-page]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var p = parseInt(btn.getAttribute('data-page'), 10);
        if (p >= 1) { state.page = p; render(); }
      });
    });
    app.querySelectorAll('[data-pick-ver]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var picked = parsePickAttr(btn.getAttribute('data-pick-ver'));
        var proto = picked.proto, key = picked.key;
        var releases = getProtocolReleases(proto);
        state.ab[proto] = pickAbKey(state.ab[proto], key);
        render();
        var cur = state.ab[proto];
        if (cur[0] !== null && cur[1] !== null) {
          var meta = getObjectMeta(proto);
          var prim = meta.primary.length ? meta.primary : meta.competitors;
          var obj = prim.find(function (o) { return o.id === state.primaryObj[proto]; }) || prim[0] || { id: '' };
          var comps = selectCompetitors(meta, obj);
          var latestRow = releases.length ? releases[releases.length - 1] : null;
          var cA = resolveAbColumn(proto, cur[0], releases, latestRow, obj.id, comps, state.showCompetitors, false);
          var cB = resolveAbColumn(proto, cur[1], releases, latestRow, obj.id, comps, state.showCompetitors, false);
          if (cA && cB) showToast(cA.label + ' → ' + cB.label);
        }
      });
    });
    app.querySelectorAll('[data-ab-action]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var parts = btn.getAttribute('data-ab-action').split(':');
        var releases = getProtocolReleases(parts[1]);
        if (parts[0] === 'clear') state.ab[parts[1]] = [null, null];
        if (parts[0] === 'latest' && releases.length >= 2) {
          state.ab[parts[1]] = [releases.length - 2, releases.length - 1];
        }
        render();
      });
    });
    app.querySelectorAll('[data-cell]').forEach(function (td) {
      td.addEventListener('click', function () {
        var parts = td.getAttribute('data-cell').split(':');
        openCellDetail(parts[0], parseInt(parts[1], 10), parts[2], parts[3]);
      });
    });

    var chartMetricSelect = document.getElementById('chartMetricSelect');
    if (chartMetricSelect && state.tab !== 'overview') {
      chartMetricSelect.addEventListener('change', function () {
        state.chartMetric[state.tab] = chartMetricSelect.value;
        render();
      });
    }
    var historyRangeSelect = document.getElementById('historyRangeSelect');
    if (historyRangeSelect) {
      historyRangeSelect.addEventListener('change', function () {
        state.historyRange = parseInt(historyRangeSelect.value, 10) || 0;
        render();
      });
    }
    app.querySelectorAll('[data-toggle-series]').forEach(function (el) {
      el.addEventListener('click', function () {
        var key = el.getAttribute('data-toggle-series');
        state.hiddenSeries[key] = !state.hiddenSeries[key];
        render();
      });
    });

    var chartWrap = document.getElementById('chartWrap');
    var tooltip = document.getElementById('chartTooltip');
    if (chartWrap && tooltip && state.tab !== 'overview') {
      var proto = state.tab;
      if (state.view === VIEW_DAILY) {
        var dailyRange = filterDailyRunsByDays(getProtocolDailyRuns(proto), state.dailyDays);
        var dailyRuns = dailyRange.filter(function (r) { return state.slotFilter === SLOT_ALL || r.slot === state.slotFilter; });
        var dMDef = getDailyMetricDefs(proto).find(function (d) { return d.id === state.chartMetric[proto]; });
        var dMeta = getDailyObjectMeta(proto);
        var dPrim = dMeta.primary.length ? dMeta.primary : dMeta.competitors;
        var dObj = dPrim.find(function (o) { return o.id === state.primaryObj[proto]; }) || dPrim[0];
        if (!dMDef || !dObj) return;
        var dSeries = [dObj].concat(selectCompetitors(dMeta, dObj));

        chartWrap.querySelectorAll('[data-daily-hover-idx]').forEach(function (rect) {
          rect.addEventListener('mouseenter', function (ev) {
            var idx = parseInt(rect.getAttribute('data-daily-hover-idx'), 10);
            var r = dailyRuns[idx];
            if (!r) return;
            var failed = isDailyFailedStatus(r[proto].status);
            var rows = failed
              ? '<div class="tt-row"><span>状态</span><span>批次失败</span></div>'
              : dSeries.map(function (s) {
                  if (state.hiddenSeries[proto + ':' + s.id]) return '';
                  var c = r[proto].metrics && r[proto].metrics[s.id] ? r[proto].metrics[s.id][dMDef.id] : null;
                  var rsn = dMDef.id === METRIC_BARGE_E2E ? cellReason(c) : '';
                  var valText = (c && (c.val === null || c.val === undefined) && rsn) ? rsn : formatVal(c, dMDef.unit);
                  return '<div class="tt-row"><span>' + esc(s.name || '') + '</span><span>' + esc(valText) + '</span></div>';
                }).join('');
            tooltip.innerHTML = '<div class="tt-title">' + esc(r.date + ' · ' + r.slotLabel + (r.scheduledTime ? ' ' + r.scheduledTime : '')) + '</div>' + rows;
            tooltip.style.left = '0px';
            tooltip.style.display = 'block';
            var box = chartWrap.getBoundingClientRect();
            var tipW = tooltip.offsetWidth || TOOLTIP_FALLBACK_WIDTH;
            var x = ev.clientX - box.left + 12;
            if (x + tipW > box.width - 8) x = Math.max(8, Math.min(ev.clientX - box.left - tipW - 12, box.width - tipW - 8));
            tooltip.style.left = x + 'px';
            tooltip.style.top = '10px';
          });
          rect.addEventListener('mouseleave', function () { tooltip.style.display = 'none'; });
        });
        return;
      }
      var releases = getProtocolReleases(proto);
      var mDef = getMetricDefs(proto).find(function (d) { return d.id === state.chartMetric[proto]; });
      var meta = getObjectMeta(proto);
      var primaryList = meta.primary.length ? meta.primary : meta.competitors;
      var objInfo = primaryList.find(function (o) { return o.id === state.primaryObj[proto]; }) || primaryList[0];
      if (!mDef || !objInfo) return;
      var seriesList = [objInfo].concat(selectCompetitors(meta, objInfo));
      var sliceReleases = state.historyRange > 0 ? releases.slice(-state.historyRange) : releases;

      chartWrap.querySelectorAll('[data-hover-idx]').forEach(function (rect) {
        rect.addEventListener('mouseenter', function (ev) {
          var idx = parseInt(rect.getAttribute('data-hover-idx'), 10);
          var r = sliceReleases[idx];
          if (!r) return;
          var rows = seriesList.map(function (s) {
            if (state.hiddenSeries[proto + ':' + s.id]) return '';
            var c = r[proto].metrics && r[proto].metrics[s.id] ? r[proto].metrics[s.id][mDef.id] : null;
            var rsn = mDef.id === METRIC_BARGE_E2E ? cellReason(c) : '';
            var valText = (c && (c.val === null || c.val === undefined) && rsn) ? rsn : formatVal(c, mDef.unit);
            return '<div class="tt-row"><span>' + esc(s.name || '') + '</span><span>' + esc(valText) + '</span></div>';
          }).join('');
          tooltip.innerHTML = '<div class="tt-title">' + esc(r.version) + '</div>' + rows;
          tooltip.style.left = '0px';
          tooltip.style.display = 'block';
          var box = chartWrap.getBoundingClientRect();
          var tipW = tooltip.offsetWidth || TOOLTIP_FALLBACK_WIDTH;
          var x = ev.clientX - box.left + 12;
          if (x + tipW > box.width - 8) x = Math.max(8, Math.min(ev.clientX - box.left - tipW - 12, box.width - tipW - 8));
          tooltip.style.left = x + 'px';
          tooltip.style.top = '10px';
        });
        rect.addEventListener('mouseleave', function () { tooltip.style.display = 'none'; });
      });
    }
  }

  var userPickedTab = false;
  document.querySelectorAll('.nav-tab').forEach(function (btn) {
    btn.addEventListener('click', function () {
      userPickedTab = true;
      state.tab = btn.getAttribute('data-tab');
      state.page = 1;
      state.dailyPage = 1;
      if (state.tab === TAB_FULL_DUPLEX) ensureFullDuplexDataset();
      render();
    });
  });

  var copyLinkBtn = document.getElementById('copyLinkBtn');
  if (copyLinkBtn) {
    copyLinkBtn.addEventListener('click', function () {
      syncUrlParams();
      var url = (typeof window !== 'undefined' && window.location) ? window.location.href : '';
      if (typeof navigator !== 'undefined' && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        navigator.clipboard.writeText(url).then(function () {
          showToast('已复制当前视图链接');
        }, function () {
          showToast('复制失败，请手动复制地址栏链接');
        });
      } else {
        showToast('当前环境不支持自动复制，请手动复制地址栏链接');
      }
    });
  }

  var dlg = document.getElementById('cellDialog');
  var dlgClose = document.getElementById('dlgClose');
  if (dlg && dlgClose) dlgClose.addEventListener('click', function () { dlg.close(); });
  if (dlg) {
    dlg.addEventListener('mousedown', function (ev) {
      // 遮罩点击的 target 是 dialog 本身，用坐标排除内部区域并避免拖选松手误关。
      if (ev.target !== dlg) return;
      var rect = dlg.getBoundingClientRect();
      if (ev.clientX < rect.left || ev.clientX > rect.right || ev.clientY < rect.top || ev.clientY > rect.bottom) {
        dlg.close();
      }
    });
  }

  function initDailyDefaultsFromDataset() {
    PROTOCOL_ORDER.forEach(function (proto) {
      if (!state.primaryObj[proto]) {
        var dMeta = getDailyObjectMeta(proto);
        var allObjs = dMeta.primary.concat(dMeta.competitors);
        if (allObjs.length > 0) state.primaryObj[proto] = allObjs[0].id;
      }
    });
  }

  function ensureDailyDataset() {
    if (dailyLoadState === 'loaded' || dailyLoadState === 'failed') {
      return dailyLoadPromise || Promise.resolve(dailyDataset);
    }
    if (dailyLoadPromise) return dailyLoadPromise;
    dailyLoadState = 'loading';
    dailyLoadPromise = fetch(DAILY_DATA_URL, { cache: 'no-cache' })
      .then(function (resp) {
        if (!resp.ok) return null;
        return resp.json();
      })
      .catch(function () { return null; })
      .then(function (maybeDaily) {
        dailyDataset = (maybeDaily && Array.isArray(maybeDaily.runs)) ? maybeDaily : null;
        dailyLoadState = dailyDataset ? 'loaded' : 'failed';
        initDailyDefaultsFromDataset();
        if (dataset && state.view === VIEW_DAILY) render();
        return dailyDataset;
      });
    return dailyLoadPromise;
  }

  function ensureFullDuplexDataset() {
    if (fullDuplexLoadState === 'loaded' || fullDuplexLoadState === 'failed') {
      return fullDuplexLoadPromise || Promise.resolve(fullDuplexDataset);
    }
    if (fullDuplexLoadPromise) return fullDuplexLoadPromise;
    fullDuplexLoadState = 'loading';
    fullDuplexLoadPromise = fetch(FULL_DUPLEX_DATA_URL, { cache: 'no-cache' })
      .then(function (resp) {
        if (!resp.ok) return null;
        return resp.json();
      })
      .catch(function () { return null; })
      .then(function (maybeFd) {
        fullDuplexDataset = (maybeFd && maybeFd.suites && typeof maybeFd.suites === 'object') ? maybeFd : null;
        fullDuplexLoadState = fullDuplexDataset ? 'loaded' : 'failed';
        if (state.tab === TAB_FULL_DUPLEX || state.tab === 'overview') render();
        return fullDuplexDataset;
      });
    return fullDuplexLoadPromise;
  }

  var initialViewIsDaily = false;
  var initialTabIsFullDuplex = false;
  try {
    var initQs = new URLSearchParams(window.location.search);
    initialTabIsFullDuplex = initQs.get('tab') === TAB_FULL_DUPLEX;
    initialViewIsDaily = !initialTabIsFullDuplex && initQs.get('view') === VIEW_DAILY;
  } catch (e) { /* ignore */ }

  var indexPromise = fetch(DATA_URL, { cache: 'no-cache' }).then(function (resp) {
    if (!resp.ok) throw new Error('HTTP ' + resp.status);
    return resp.json();
  });

  if (initialTabIsFullDuplex) {
    state.tab = TAB_FULL_DUPLEX;
    ensureFullDuplexDataset();
    indexPromise
      .then(function (d) {
        dataset = d;
        var prevTab = state.tab;
        initDefaultsFromDataset();
        state.tab = prevTab;
        render();
      })
      .catch(function (err) {
        indexLoadFailed = true;
        indexLoadErrorMsg = err && err.message ? err.message : 'fetch error';
        render();
      });
  } else {
    (initialViewIsDaily ? Promise.all([indexPromise, ensureDailyDataset()]) : indexPromise.then(function (d) { return [d]; }))
      .then(function (results) {
        dataset = results[0];
        var currentTab = state.tab;
        initDefaultsFromDataset();
        if (userPickedTab) state.tab = currentTab;
        render();
      })
      .catch(function (err) {
        indexLoadFailed = true;
        indexLoadErrorMsg = err && err.message ? err.message : 'fetch error';
        render();
      });
  }
})();
