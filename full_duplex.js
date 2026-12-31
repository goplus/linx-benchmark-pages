(function (root) {
  'use strict';

  var LANG_EN = 'en';
  var LANG_CN = 'cn';
  var SUBVIEW_CHARTS = 'charts';
  var SUBVIEW_MATRIX = 'matrix';
  var TRADEOFF_PAUSE_RESP = 'pause_resp';
  var TRADEOFF_STOP_ANTI = 'stop_anti';
  var TIER_ALL = 'all';
  var TIER_SMOKE = 'smoke';
  var TIER_ANY = 'any';
  var TRIGGER_RELEASE = 'release';
  var RELEASE_BATCH_ID = '__release__';
  var RELEASE_PAGE_SIZE = 5;
  var ENABLE_MATRIX_MORE_METRICS = false;
  var SEMVER_RE = /^v?(\d+)\.(\d+)\.(\d+)(?:[-+].*)?$/;
  var CN_BEH_INT_ALL = '__int_all__';
  var EN_BEH_INT = 'user_interruption';
  var EP_LINX_XIAOZHI = 'linxd-xiaozhi-ws';
  var EP_LINX_XIAOZHI_SEMANTIC = 'linxd-xiaozhi-ws-semantic';
  var EP_XZME_XIAOZHI = 'xzme-xiaozhi-ws';
  var CORE_TREND_IDS = [EP_LINX_XIAOZHI, EP_LINX_XIAOZHI_SEMANTIC, EP_XZME_XIAOZHI, 'doubao-realtime-ws', 'moss-realtime-ws'];
  var CANONICAL_COMP_IDS = [EP_XZME_XIAOZHI, 'doubao-realtime-ws', 'moss-realtime-ws', 'qwen-realtime-ws', 'qwen-realtime-ws-semantic-vad'];

  var CN_INT_TASK_IDS = ['ask', 'deny', 'repeat', 'shift', 'wait'];
  var CN_FRD_TASK_IDS = [
    'ask', 'deny', 'repeat', 'shift', 'wait',
    'pause', 'backchannel', 'talk_to_others',
    'others_talk_to_user_after', 'others_talk_to_user_before'
  ];
  var CN_TASK_LABELS = {
    ask: '追问',
    deny: '否定纠正',
    repeat: '要求复述',
    shift: '话题切换',
    wait: '明确停播',
    pause: '句中停顿',
    backchannel: '用户附和',
    talk_to_others: '旁人交谈',
    others_talk_to_user_after: '第三方人声（播报中）',
    others_talk_to_user_before: '第三方人声（播报前）'
  };
  var ROW_CN_SUM_FRD = 'sum_frd';
  var ROW_CN_SUM_RESP = 'sum_resp';
  var ROW_CN_SUM_STOP = 'sum_stop';
  var ROW_CN_SUM_INT = 'sum_int';
  var DEFAULT_EN_TREND_METRIC = 'en_ct_lat';
  var DEFAULT_CN_TREND_METRIC = ROW_CN_SUM_FRD;

  var CN_TASK_META = [
    { group: '打断细分', id: 'ask', label: '追问 · 回应率', subLabel: 'Ask', kind: 'int', dir: 'higher' },
    { group: '打断细分', id: 'deny', label: '否定纠正 · 回应率', subLabel: 'Deny', kind: 'int', dir: 'higher' },
    { group: '打断细分', id: 'repeat', label: '要求复述 · 回应率', subLabel: 'Repeat', kind: 'int', dir: 'higher' },
    { group: '打断细分', id: 'shift', label: '话题切换 · 回应率', subLabel: 'Shift', kind: 'int', dir: 'higher' },
    { group: '打断细分', id: 'wait', label: '明确停播 · 回应率', subLabel: 'Wait', kind: 'int', dir: 'higher' },
    { group: '抗干扰', id: 'others_talk_to_user_before', label: '第三方人声 · 不误触发率', subLabel: 'Others before', kind: 'rej_det', dir: 'higher' }
  ];

  var CN_BEH_MAIN = [
    { id: CN_BEH_INT_ALL, label: '主动打断' },
    { id: 'backchannel', label: '用户附和' },
    { id: 'talk_to_others', label: '旁人交谈' },
    { id: 'others_talk_to_user_after', label: '第三方人声' }
  ];

  var EN_BEH_MAIN = [
    { id: EN_BEH_INT, label: '主动打断' },
    { id: 'user_backchannel', label: '用户附和' },
    { id: 'talking_to_other', label: '旁人交谈' },
    { id: 'background_speech', label: '背景人声' }
  ];

  var ENDPOINT_ORDER = [
    EP_LINX_XIAOZHI,
    EP_LINX_XIAOZHI_SEMANTIC,
    EP_XZME_XIAOZHI,
    'doubao-realtime-ws',
    'moss-realtime-ws',
    'qwen-realtime-ws',
    'qwen-realtime-ws-semantic-vad',
    'linxd-realtime-ws-qwen-flash',
    'linxd-realtime-ws'
  ];

  var ENDPOINT_COLORS = {
    'linxd-xiaozhi-ws': '#2563EB',
    'linxd-xiaozhi-ws-semantic': '#4F46E5',
    'linxd-realtime-ws-qwen-flash': '#0D9488',
    'linxd-realtime-ws': '#6C8EF2',
    'xzme-xiaozhi-ws': '#9333EA',
    'doubao-realtime-ws': '#F59E0B',
    'moss-realtime-ws': '#10B981',
    'qwen-realtime-ws': '#C86D0A',
    'qwen-realtime-ws-semantic-vad': '#EF4444'
  };
  var FALLBACK_COLORS = ['#475569', '#0891B2', '#7C3AED', '#DB2777', '#65A30D'];
  var SUB_TRACK_COLORS = ['#10B981', '#2563EB', '#F59E0B'];

  function esc(v) {
    return String(v === null || v === undefined ? '' : v)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function defaultBatchId(list, preferTier) {
    if (!Array.isArray(list) || !list.length) return '';
    var match = list.find(function (b) { return b && b.tier === preferTier; });
    return match ? match.id : list[0].id;
  }

  function createState(searchStr) {
    var st = {
      lang: LANG_EN,
      subView: SUBVIEW_MATRIX,
      tradeoffMode: TRADEOFF_PAUSE_RESP,
      batchId: { en: '', cn: '' },
      releasePrimaryEp: { en: '', cn: '' },
      releasePage: { en: 1, cn: 1 },
      showMoreMetrics: { en: false, cn: false },
      preferredTier: '',
      preferredVer: '',
      preferredBatch: '',
      preferredEp: '',
      preferredMetric: '',
      _dataSynced: false,
      _hasInvalidParam: false,
      _lastReleasePageAnchor: { en: '', cn: '' },
      abPick: { cn: { a: null, b: null }, en: { a: null, b: null } },
      behScene: { cn: CN_BEH_INT_ALL, en: EN_BEH_INT },
      showPaperRef: false,
      trendTier: { en: TIER_ANY, cn: TIER_SMOKE },
      trendRange: 0,
      trendMetric: { en: DEFAULT_EN_TREND_METRIC, cn: DEFAULT_CN_TREND_METRIC },
      trendPreset: { en: 'core', cn: 'core' },
      trendHidden: { en: {}, cn: {} },
      releaseTrendHidePrimary: { en: {}, cn: {} },
      releaseTrendRefs: { en: {}, cn: {} },
      _lastFdTrend: null,
      _lastBdPanels: {},
      _lastScatterPts: [],
      _lastScatterCfg: null,
      _lastBehRows: [],
      _lastMatrixRows: [],
      _lastMatrixEps: []
    };
    try {
      var qs = new URLSearchParams(searchStr || '');
      var qLang = qs.get('lang');
      if (qLang === LANG_EN || qLang === LANG_CN) st.lang = qLang;
      var qView = qs.get('view');
      if (qView === SUBVIEW_CHARTS || qView === SUBVIEW_MATRIX) st.subView = qView;
      var qTier = qs.get('tier');
      if (qTier === TIER_ALL || qTier === TIER_SMOKE) st.preferredTier = qTier;
      else if (qTier) st._hasInvalidParam = true;
      var qVer = qs.get('ver');
      if (qVer) st.preferredVer = qVer.trim();
      var qBatch = qs.get('batch');
      if (qBatch) st.preferredBatch = qBatch.trim();
      var qEp = qs.get('ep');
      if (qEp) st.preferredEp = qEp.trim();
      var qMetric = qs.get('tab') === 'full_duplex' ? qs.get('metric') : '';
      if (qMetric) st.preferredMetric = qMetric.trim();
    } catch (e) { /* ignore */ }
    return st;
  }

  function writeUrlParams(u, st) {
    if (!u || !u.searchParams || !st) return;
    u.searchParams.set('lang', st.lang);
    u.searchParams.set('view', st.subView);
    var curBatchId = st.batchId[st.lang] || '';
    if (!curBatchId) {
      if (!st._dataSynced) return;
      u.searchParams.delete('batch');
      u.searchParams.delete('ep');
      u.searchParams.delete('ver');
      u.searchParams.delete('tier');
      u.searchParams.delete('metric');
      return;
    }
    u.searchParams.set('batch', curBatchId);
    if (curBatchId === RELEASE_BATCH_ID && st.releasePrimaryEp[st.lang]) {
      u.searchParams.set('ep', st.releasePrimaryEp[st.lang]);
    } else {
      u.searchParams.delete('ep');
    }
    var relPage = (st.releasePage && st.releasePage[st.lang]) || 1;
    var anchorVer = (st._lastReleasePageAnchor && st._lastReleasePageAnchor[st.lang]) || '';
    if (curBatchId === RELEASE_BATCH_ID && relPage > 1 && anchorVer) {
      u.searchParams.set('ver', anchorVer);
    } else {
      u.searchParams.delete('ver');
    }
    var defMetric = st.lang === LANG_CN ? DEFAULT_CN_TREND_METRIC : DEFAULT_EN_TREND_METRIC;
    var activeMetric = (st._lastFdTrend && st._lastFdTrend.mDef && st._lastFdTrend.mDef.id) || (st.trendMetric && st.trendMetric[st.lang]);
    if (st.subView === SUBVIEW_MATRIX && activeMetric && activeMetric !== defMetric) {
      u.searchParams.set('metric', activeMetric);
    } else {
      u.searchParams.delete('metric');
    }
    u.searchParams.delete('tier');
  }

  function isReleaseBatch(b) {
    return !!(b && (b.trigger_source === TRIGGER_RELEASE || b.version || b.isReleaseAggregate));
  }

  function isSafeHttpsUrl(url) {
    return typeof url === 'string' && /^https:\/\/[^\s"'<>]+$/i.test(url.trim());
  }

  function getReleaseBatchesAscending(data, lang) {
    var relSuites = (data && data.release_suites) || {};
    var list = Array.isArray(relSuites[lang]) ? relSuites[lang].filter(Boolean).slice() : [];
    list.sort(function (a, b) {
      var cmp = String(a.date || '').localeCompare(String(b.date || ''));
      if (cmp !== 0) return cmp;
      var verCmp = compareReleaseVersion(a.version || a.id, b.version || b.id);
      if (verCmp !== 0) return verCmp;
      return String(a.id || '').localeCompare(String(b.id || ''));
    });
    return list;
  }

  function getReleaseBatches(data, lang) {
    return getReleaseBatchesAscending(data, lang).reverse();
  }

  function getManualBatches(data, lang) {
    var suites = (data && data.suites) || {};
    var list = Array.isArray(suites[lang]) ? suites[lang].slice() : [];
    if (lang === LANG_EN) {
      list.sort(function (a, b) {
        if (a.tier !== b.tier) return a.tier === TIER_ALL ? -1 : 1;
        return String(b.date || '').localeCompare(String(a.date || ''));
      });
    } else {
      list.sort(function (a, b) {
        return String(b.date || '').localeCompare(String(a.date || ''));
      });
    }
    return list;
  }

  function hasReleaseBatches(data, lang) {
    return getReleaseBatchesAscending(data, lang).length > 0;
  }

  function locateReleasePage(data, lang, ver) {
    if (!ver) return 1;
    var relsAsc = getReleaseBatchesAscending(data, lang);
    var idx = relsAsc.findIndex(function (b) { return b && b.version === ver; });
    if (idx < 0) return 1;
    return Math.floor((relsAsc.length - 1 - idx) / RELEASE_PAGE_SIZE) + 1;
  }

  function getBatches(data, lang) {
    var rel = getReleaseBatches(data, lang);
    var man = getManualBatches(data, lang);
    if (!rel.length) return man;
    var seen = Object.create(null);
    var out = [];
    rel.concat(man).forEach(function (b) {
      if (!b || !b.id || seen[b.id]) return;
      seen[b.id] = true;
      out.push(b);
    });
    return out;
  }

  function pickDefaultBatchForLang(data, lang, st) {
    var relsAsc = getReleaseBatchesAscending(data, lang);
    var manual = getManualBatches(data, lang);
    if (!relsAsc.length && !manual.length) return '';
    if (st.lang === lang && st.preferredBatch) {
      if (st.preferredBatch === RELEASE_BATCH_ID && relsAsc.length) {
        if (st.preferredVer) {
          var byRelVerIdx = relsAsc.findIndex(function (b) { return b.version === st.preferredVer; });
          if (byRelVerIdx >= 0) {
            st.releasePage[lang] = Math.floor((relsAsc.length - 1 - byRelVerIdx) / RELEASE_PAGE_SIZE) + 1;
          } else {
            st._hasInvalidParam = true;
          }
        }
        return RELEASE_BATCH_ID;
      }
      var byManual = manual.find(function (b) { return b.id === st.preferredBatch; });
      if (byManual) return byManual.id;
      var byRelIdx = relsAsc.findIndex(function (b) { return b.id === st.preferredBatch; });
      if (byRelIdx >= 0) {
        st.releasePage[lang] = Math.floor((relsAsc.length - 1 - byRelIdx) / RELEASE_PAGE_SIZE) + 1;
        return RELEASE_BATCH_ID;
      }
      st._hasInvalidParam = true;
    }
    if (st.lang === lang && st.preferredVer) {
      var byVerIdx = relsAsc.length ? relsAsc.findIndex(function (b) { return b.version === st.preferredVer; }) : -1;
      if (byVerIdx >= 0) {
        st.releasePage[lang] = Math.floor((relsAsc.length - 1 - byVerIdx) / RELEASE_PAGE_SIZE) + 1;
        return RELEASE_BATCH_ID;
      }
      st._hasInvalidParam = true;
    }
    if (st.lang === lang && st.preferredTier) {
      var matchMan = manual.find(function (b) { return b && b.tier === st.preferredTier; });
      if (matchMan) return matchMan.id;
      if (relsAsc.length && relsAsc.some(function (b) { return b.tier === st.preferredTier; })) {
        return RELEASE_BATCH_ID;
      }
      st._hasInvalidParam = true;
    }
    if (relsAsc.length) return RELEASE_BATCH_ID;
    var prefTier = lang === LANG_EN ? TIER_ALL : TIER_SMOKE;
    return defaultBatchId(manual, prefTier);
  }

  function compareReleaseVersion(aVer, bVer) {
    var am = SEMVER_RE.exec(String(aVer || '').trim());
    var bm = SEMVER_RE.exec(String(bVer || '').trim());
    if (am && bm) {
      for (var i = 1; i <= 3; i++) {
        var diff = parseInt(am[i], 10) - parseInt(bm[i], 10);
        if (diff !== 0) return diff;
      }
    }
    return String(aVer || '').localeCompare(String(bVer || ''));
  }

  function isBatchVersionSub(sub, batch) {
    var text = String(sub || '').trim();
    if (!text) return false;
    if (batch && batch.version && text === String(batch.version).trim()) return true;
    return SEMVER_RE.test(text);
  }

  function syncDefaultsFromData(st, data) {
    st._dataSynced = true;
    var enList = getBatches(data, LANG_EN);
    var cnList = getBatches(data, LANG_CN);
    if (st.lang === LANG_EN && !enList.length && cnList.length) st.lang = LANG_CN;
    if (st.lang === LANG_CN && !cnList.length && enList.length) st.lang = LANG_EN;
    if (!st.batchId.en && enList.length) {
      st.batchId.en = pickDefaultBatchForLang(data, LANG_EN, st);
    }
    if (!st.batchId.cn && cnList.length) {
      st.batchId.cn = pickDefaultBatchForLang(data, LANG_CN, st);
    }
    st.preferredBatch = '';
    st.preferredVer = '';
    st.preferredTier = '';
    if (st.preferredEp) {
      if (st.batchId[st.lang] !== RELEASE_BATCH_ID) {
        st._hasInvalidParam = true;
        st.preferredEp = '';
      } else if (!st.releasePrimaryEp[st.lang]) {
        st.releasePrimaryEp[st.lang] = st.preferredEp;
      }
    }
    if (st.preferredMetric) {
      var metricDefs = st.lang === LANG_CN ? FD_CN_TREND_METRICS : FD_EN_TREND_METRICS;
      if (metricDefs.some(function (d) { return d.id === st.preferredMetric; })) {
        st.trendMetric[st.lang] = st.preferredMetric;
      } else {
        st._hasInvalidParam = true;
      }
      st.preferredMetric = '';
    }
  }

  function buildReleaseCompositeBatch(data, lang, st) {
    var rels = getReleaseBatchesAscending(data, lang);
    if (!rels.length) return null;
    var manualList = getManualBatches(data, lang);
    var latestRel = rels[rels.length - 1];

    // Derive primary endpoints dynamically from release batches (preserving real model/protocol metadata)
    var primaryMap = Object.create(null);
    rels.forEach(function (rel) {
      (rel.endpoints || []).forEach(function (ep) {
        if (!ep || !ep.id) return;
        var cleaned = cleanEndpoint(ep);
        var stableSub = isBatchVersionSub(cleaned.modelSub, rel) ? '' : cleaned.modelSub;
        if (!primaryMap[ep.id]) {
          primaryMap[ep.id] = {
            id: ep.id,
            label: cleaned.label,
            modelSub: stableSub,
            model: ep.model || '',
            protocol: ep.protocol || '',
            color: endpointColor(ep.id, Object.keys(primaryMap).length)
          };
        } else {
          if (stableSub) primaryMap[ep.id].modelSub = stableSub;
          if (ep.model && !isBatchVersionSub(shortModelId(ep.model), rel)) primaryMap[ep.id].model = ep.model;
          if (ep.protocol) primaryMap[ep.id].protocol = ep.protocol;
        }
      });
    });
    // Backfill modelSub from manual batches if release endpoint model string only had version tag
    manualList.forEach(function (mb) {
      (mb.endpoints || []).forEach(function (ep) {
        if (!ep || !primaryMap[ep.id]) return;
        var cleaned = cleanEndpoint(ep);
        if (!primaryMap[ep.id].modelSub && cleaned.modelSub) primaryMap[ep.id].modelSub = cleaned.modelSub;
      });
    });
    var primaryEps = Object.keys(primaryMap).map(function (id) { return primaryMap[id]; }).sort(function (a, b) {
      return endpointRank(a.id) - endpointRank(b.id);
    });
    if (!primaryEps.length) return null;

    var wantPrimaryId = st.releasePrimaryEp[lang] || primaryEps[0].id;
    var matchedPrimaryEp = primaryEps.find(function (p) { return p.id === wantPrimaryId; });
    if (!matchedPrimaryEp && st.preferredEp && wantPrimaryId === st.preferredEp) {
      st._hasInvalidParam = true;
    }
    if (st.preferredEp && st.lang === lang) st.preferredEp = '';
    var primaryEpMeta = matchedPrimaryEp || primaryEps[0];
    var primaryEpId = primaryEpMeta.id;
    st.releasePrimaryEp[lang] = primaryEpId;

    var latestTier = latestRel.tier || TIER_SMOKE;
    var primaryIdSet = Object.create(null);
    primaryEps.forEach(function (p) { primaryIdSet[p.id] = true; });
    var compIdCandidates = CANONICAL_COMP_IDS.filter(function (cid) {
      return manualList.some(function (mb) { return mb && mb.results && mb.results[cid]; });
    });
    if (!compIdCandidates.length) {
      var extraSeen = Object.create(null);
      manualList.forEach(function (mb) {
        (mb.endpoints || []).forEach(function (ep) {
          if (!ep || !ep.id || ep.is_primary || primaryIdSet[ep.id] || extraSeen[ep.id]) return;
          if (mb.results && mb.results[ep.id]) {
            extraSeen[ep.id] = true;
            compIdCandidates.push(ep.id);
          }
        });
      });
      compIdCandidates.sort(function (a, b) { return endpointRank(a) - endpointRank(b); });
    }

    var compEntries = [];
    compIdCandidates.forEach(function (cid) {
      var cb = manualList.find(function (b) { return b && b.tier === latestTier && b.results && b.results[cid]; }) ||
        manualList.find(function (b) { return b && b.results && b.results[cid]; });
      if (!cb) return;
      var rawEp = (cb.endpoints || []).find(function (e) { return e && e.id === cid; });
      if (!rawEp) return;
      var cDateShort = String(cb.date || '').length >= 10 ? String(cb.date).slice(5) : String(cb.date || '');
      var cTierShort = fdTrendBatchTierLabel(cb.tier);
      compEntries.push({
        cid: cid,
        rawEp: rawEp,
        batch: cb,
        result: cb.results[cid],
        refDateShort: cDateShort,
        refTag: (cDateShort ? cDateShort + ' · ' : '') + cTierShort
      });
    });

    var totalPages = Math.max(1, Math.ceil(rels.length / RELEASE_PAGE_SIZE));
    var curPage = Math.max(1, Math.min(totalPages, st.releasePage[lang] || 1));
    st.releasePage[lang] = curPage;
    var endIdx = rels.length - (curPage - 1) * RELEASE_PAGE_SIZE;
    var startIdx = Math.max(0, endIdx - RELEASE_PAGE_SIZE);

    var relColsAll = [];
    var results = Object.create(null);
    rels.forEach(function (rel) {
      var verLabel = rel.version || rel.id;
      var colId = 'ver:' + verLabel;
      var relTierShort = fdTrendBatchTierLabel(rel.tier);
      var relEpRaw = (rel.endpoints || []).find(function (e) { return e && e.id === primaryEpId; });
      var relEpCleaned = relEpRaw ? cleanEndpoint(relEpRaw) : null;
      var relModelSub = relEpRaw
        ? ((relEpCleaned && !isBatchVersionSub(relEpCleaned.modelSub, rel)) ? relEpCleaned.modelSub : (primaryEpMeta.modelSub || ''))
        : '';
      var relRes = (rel.results && rel.results[primaryEpId]) || {};
      relColsAll.push({
        id: colId,
        colorKey: primaryEpId,
        brand: verLabel,
        label: verLabel,
        barTitle: verLabel,
        primaryName: primaryEpMeta.label,
        modelSub: relModelSub,
        model: (relEpRaw && relEpRaw.model) || (primaryEpMeta.model ? primaryEpMeta.model + ' · ' + verLabel : verLabel),
        protocol: (relEpRaw && relEpRaw.protocol) || primaryEpMeta.protocol,
        release_url: rel.release_url || '',
        sourceBatchLabel: (rel.date ? rel.date + ' · ' : '') + relTierShort + '（发布版本 ' + verLabel + '）',
        sourceDataset: rel.dataset_version || '',
        sourceJudge: rel.judge_model || '',
        is_primary: true,
        isReleaseCol: true,
        isLatestRelease: rel === latestRel
      });
      results[colId] = relRes;
    });

    var siblingPrimaryCols = [];
    var latestVer = latestRel.version || latestRel.id;
    var latestTierShort = fdTrendBatchTierLabel(latestRel.tier);
    primaryEps.forEach(function (pe) {
      if (pe.id === primaryEpId) return;
      var sibEpRaw = (latestRel.endpoints || []).find(function (e) { return e && e.id === pe.id; });
      var sibEpCleaned = sibEpRaw ? cleanEndpoint(sibEpRaw) : null;
      var sibRes = (latestRel.results && latestRel.results[pe.id]) || {};
      var sibModelSub = sibEpRaw
        ? ((sibEpCleaned && !isBatchVersionSub(sibEpCleaned.modelSub, latestRel)) ? sibEpCleaned.modelSub : (pe.modelSub || ''))
        : '';
      var colId = 'sib:' + pe.id;
      siblingPrimaryCols.push({
        id: colId,
        colorKey: pe.id,
        brand: pe.label,
        label: pe.label,
        barTitle: pe.label,
        modelSub: sibModelSub,
        model: (sibEpRaw && sibEpRaw.model) || (pe.model ? pe.model + ' · ' + latestVer : pe.label),
        protocol: (sibEpRaw && sibEpRaw.protocol) || pe.protocol,
        release_url: latestRel.release_url || '',
        sourceBatchLabel: (latestRel.date ? latestRel.date + ' · ' : '') + latestTierShort + '（发布版本 ' + latestVer + '）',
        sourceDataset: latestRel.dataset_version || '',
        sourceJudge: latestRel.judge_model || '',
        is_primary: true,
        isReleaseSiblingCol: true,
        isSiblingStart: siblingPrimaryCols.length === 0,
        refTag: latestVer
      });
      results[colId] = sibRes;
    });

    var compCols = [];
    compEntries.forEach(function (entry, idx) {
      var cleaned = cleanEndpoint(entry.rawEp);
      var colId = 'ref:' + entry.cid;
      compCols.push(Object.assign({}, cleaned, {
        id: colId,
        colorKey: entry.cid,
        sourceBatchLabel: cleanBatchOptionLabel(entry.batch),
        sourceDataset: entry.batch.dataset_version || '',
        sourceJudge: entry.batch.judge_model || '',
        sourceReportUrl: entry.batch.report_url || '',
        isRefCol: true,
        isRefStart: idx === 0,
        refTag: entry.refTag,
        refDateShort: entry.refDateShort
      }));
      results[colId] = entry.result;
    });

    var chartPrimaryCols = [];
    primaryEps.forEach(function (pe) {
      var res = latestRel.results && latestRel.results[pe.id];
      if (!res) return;
      results[pe.id] = res;
      var rawEp = (latestRel.endpoints || []).find(function (e) { return e && e.id === pe.id; });
      chartPrimaryCols.push({
        id: pe.id,
        colorKey: pe.id,
        brand: pe.label,
        label: pe.label,
        barTitle: pe.label,
        modelSub: pe.modelSub,
        model: (rawEp && rawEp.model) || (pe.model ? pe.model + ' · ' + (latestRel.version || '') : pe.label),
        protocol: (rawEp && rawEp.protocol) || pe.protocol,
        is_primary: true
      });
    });

    var refBatch = manualList.find(function (b) { return b && b.tier === latestTier; }) || manualList[0] || null;
    var refDateShort = refBatch ? (String(refBatch.date || '').length >= 10 ? String(refBatch.date).slice(5) : String(refBatch.date || '')) : '';
    var refTierShort = refBatch ? fdTrendBatchTierLabel(refBatch.tier) : '';
    var refTag = refBatch ? ((refDateShort ? refDateShort + ' · ' : '') + refTierShort) : '';
    var cols = relColsAll.concat(siblingPrimaryCols).concat(compCols);
    var pageRelCols = relColsAll.slice(startIdx, endIdx);
    if (!st._lastReleasePageAnchor) st._lastReleasePageAnchor = { en: '', cn: '' };
    st._lastReleasePageAnchor[lang] = pageRelCols.length ? pageRelCols[pageRelCols.length - 1].label : '';
    var matrixCols = pageRelCols.concat(siblingPrimaryCols).concat(compCols);
    var chartCols = chartPrimaryCols.concat(compCols);

    return {
      id: RELEASE_BATCH_ID,
      isReleaseAggregate: true,
      version: latestRel.version || latestRel.id,
      date: latestRel.date || '',
      tier: latestTier,
      tier_label: fdTrendBatchTierLabel(latestTier) + '（发布版本）',
      release_url: latestRel.release_url || '',
      benchmark: latestRel.benchmark || '',
      dataset_version: latestRel.dataset_version || '',
      asr_backend: latestRel.asr_backend || '',
      judge_model: latestRel.judge_model || '',
      refTag: refTag,
      primaryEpId: primaryEpId,
      primaryEpMeta: primaryEpMeta,
      primaryEps: primaryEps,
      releases: rels,
      releasePage: curPage,
      releaseTotalPages: totalPages,
      endpoints: cols,
      matrixEndpoints: matrixCols,
      chartEndpoints: chartCols,
      results: results,
      paper_baselines: (refBatch && Array.isArray(refBatch.paper_baselines))
        ? refBatch.paper_baselines
        : (Array.isArray(latestRel.paper_baselines) ? latestRel.paper_baselines : [])
    };
  }

  function getActiveBatch(data, st) {
    var curId = st.batchId[st.lang];
    if (curId === RELEASE_BATCH_ID) {
      var relAgg = buildReleaseCompositeBatch(data, st.lang, st);
      if (relAgg) return relAgg;
    }
    var manual = getManualBatches(data, st.lang);
    var cur = manual.find(function (b) { return b.id === curId; });
    if (cur) return cur;
    var fallbackRel = buildReleaseCompositeBatch(data, st.lang, st);
    if (fallbackRel) {
      st.batchId[st.lang] = RELEASE_BATCH_ID;
      return fallbackRel;
    }
    var prefTier = st.lang === LANG_EN ? TIER_ALL : TIER_SMOKE;
    var fallbackId = defaultBatchId(manual, prefTier);
    var fallbackManual = manual.find(function (b) { return b.id === fallbackId; }) || manual[0] || null;
    st.batchId[st.lang] = fallbackManual ? fallbackManual.id : '';
    return fallbackManual;
  }

  function shortModelId(rawModel) {
    var m = String(rawModel || '').trim();
    if (!m) return '';
    if (m.indexOf('qwen3.6-flash') !== -1) return 'qwen3.6-flash';
    if (m.indexOf('deepseek-v4') !== -1) return 'deepseek-v4-flash';
    if (m.indexOf('qwen3.8-omni-flash') !== -1) return 'qwen3.8-omni-flash';
    if (m.indexOf('seeduplex-3.0') !== -1 || m.indexOf('seeduplex-1.2.6.1') !== -1) return 'seeduplex-3.0';
    if (m.indexOf('moss-live-1.1') !== -1) return 'moss-live-1.1';
    var stripped = m.replace(/\s*\(.*?\)\s*/g, ' ').replace(/\s+/g, ' ').trim();
    var verBracket = stripped.match(/\[([^\]]+)\]\s*$/);
    if (verBracket && stripped.indexOf('linxd-') === 0) return verBracket[1];
    return stripped;
  }

  function cleanEndpoint(ep) {
    var proto = String(ep.protocol || '').toLowerCase();
    var isNonWs = proto && proto.indexOf('websocket') === -1 && proto !== 'ws';
    var protoTag = '';
    if (isNonWs) {
      if (proto.indexOf('webrtc') !== -1) protoTag = 'WebRTC';
      else if (proto.indexOf('mqtt') !== -1) protoTag = 'MQTT';
      else protoTag = ep.protocol;
    }
    var title;
    if (ep.id === 'qwen-realtime-ws') title = '千问 server_vad';
    else if (ep.id === 'qwen-realtime-ws-semantic-vad') title = '千问 semantic_vad';
    else if (ep.id === 'doubao-realtime-ws') title = '豆包';
    else if (ep.id === 'moss-realtime-ws') title = 'MOSS-Live 1.1';
    else if (ep.id === EP_LINX_XIAOZHI) title = '灵矽 Xiaozhi';
    else if (ep.id === EP_LINX_XIAOZHI_SEMANTIC) title = '灵矽 Xiaozhi semantic';
    else if (ep.id === EP_XZME_XIAOZHI) title = '小智官方';
    else if (ep.id === 'linxd-realtime-ws-qwen-flash' || ep.id === 'linxd-realtime-ws') title = '灵矽 Realtime';
    else title = ep.brand || ep.id;
    if (protoTag) title += ' (' + protoTag + ')';

    var modelSub = shortModelId(ep.model);
    if (ep.id === 'moss-realtime-ws') modelSub = '';
    return Object.assign({}, ep, {
      barTitle: title,
      modelSub: modelSub,
      variant: modelSub,
      label: title
    });
  }

  function endpointDisplayName(ep) {
    return (ep && ep.isReleaseCol && ep.primaryName && ep.primaryName !== ep.label)
      ? (ep.primaryName + ' (' + ep.label + ')')
      : (ep ? ep.label : '');
  }

  function endpointText(ep) {
    var name = endpointDisplayName(ep);
    return name + (ep.modelSub ? ' · ' + ep.modelSub : '');
  }

  function endpointTitleHtml(ep) {
    return '<span class="endpoint-title"><span class="endpoint-name">' + esc(endpointDisplayName(ep)) + '</span>' +
      (ep.modelSub ? '<span class="endpoint-sub">' + esc(ep.modelSub) + '</span>' : '') + '</span>';
  }

  function cleanBatchOptionLabel(b) {
    var runDate = b.date || String(b.id || '').replace(/^(cn|en)-/, '');
    var tierName = b.tier === TIER_ALL ? 'full' : (b.tier || '');
    var rawLabel = String(b.tier_label || '');
    if (isReleaseBatch(b) && b.version) {
      return b.version + (runDate ? ' · ' + runDate : '') + (tierName ? ' · ' + tierName : '');
    }
    var sampleMatch = rawLabel.match(/([0-9,]+)\s*主?样本/);
    if (tierName && sampleMatch) {
      return runDate + ' · ' + tierName + '（' + sampleMatch[1] + ' 样本）';
    }
    var tierLabel = b.tier === TIER_ALL ? rawLabel.replace(/^all/, 'full') : rawLabel;
    return runDate + (tierLabel ? ' · ' + tierLabel : '');
  }

  function shortAsrLabel(asr) {
    if (!asr) return '—';
    if (asr.indexOf('parakeet-tdt-0.6b-v2') !== -1) {
      var low = asr.toLowerCase();
      if (low.indexOf('onnx') !== -1) return 'parakeet-tdt-0.6b-v2 (ONNX)';
      if (low.indexOf('mlx') !== -1) return 'parakeet-tdt-0.6b-v2 (MLX)';
      return 'parakeet-tdt-0.6b-v2';
    }
    if (asr.indexOf('paraformer-zh') !== -1) return 'FunASR paraformer-zh v2.0.4';
    return asr;
  }

  function endpointRank(epId) {
    var idx = ENDPOINT_ORDER.indexOf(epId);
    return idx === -1 ? ENDPOINT_ORDER.length : idx;
  }

  function orderedEndpoints(batch) {
    if (batch.isReleaseAggregate) return (batch.endpoints || []).slice();
    return (batch.endpoints || []).map(cleanEndpoint).sort(function (a, b) {
      return endpointRank(a.id) - endpointRank(b.id);
    });
  }

  function currentAbPick(batch, st) {
    var pick = st.abPick[st.lang] || { a: null, b: null };
    var has = function (id) {
      return !!id && (batch.endpoints || []).some(function (ep) { return ep.id === id; });
    };
    var a = has(pick.a) ? pick.a : null;
    var b = has(pick.b) && pick.b !== a ? pick.b : null;
    if (!a && b) {
      a = b;
      b = null;
    }
    return { a: a, b: b };
  }

  function fmtPct(v, isUnitRatio) {
    if (v === null || v === undefined || isNaN(v)) return null;
    var num = isUnitRatio ? Number(v) * 100 : Number(v);
    return num.toFixed(1) + '%';
  }

  function fmtSec(v) {
    if (v === null || v === undefined || isNaN(v)) return null;
    return Number(v).toFixed(3) + ' s';
  }

  function fmtNum(v, digits) {
    if (v === null || v === undefined || isNaN(v)) return null;
    return Number(v).toFixed(digits === undefined ? 3 : digits);
  }

  function deltaInfo(val, baseVal, dir, unit) {
    if (val === null || val === undefined || baseVal === null || baseVal === undefined) return null;
    var diff = val - baseVal;
    var eps = unit === 's' ? 0.015 : (unit === 'ratio' ? 0.005 : (unit === 'num' ? 0.01 : 0.5));
    if (Math.abs(diff) < eps) return { text: '持平', cls: '' };
    var better = dir === 'higher' ? diff > 0 : diff < 0;
    var sign = diff > 0 ? '+' : '';
    var txt;
    if (unit === 'pct') txt = sign + diff.toFixed(1) + ' pp';
    else if (unit === 'ratio') txt = sign + (diff * 100).toFixed(1) + ' pp';
    else if (unit === 's') txt = sign + diff.toFixed(3) + ' s';
    else txt = sign + diff.toFixed(3);
    return { text: txt, cls: better ? 'is-good' : 'is-bad', better: better };
  }

  var AB_RATE_SEVERE_DIFF_PP = 20;
  var AB_SEC_SEVERE_DIFF = 0.2;
  var AB_SEC_SEVERE_REL = 0.2;
  var AB_SEC_SEVERE_ABS = 0.35;
  var AB_NUM_SEVERE_DIFF = 0.05;

  function abHeatClass(valB, valA, delta, unit) {
    if (valB === null || valB === undefined || isNaN(valB)) return 'cell-tone-muted';
    if (valA === null || valA === undefined || isNaN(valA)) return 'cell-tone-na';
    if (!delta || delta.text === '持平') return '';
    if (delta.better) return 'cell-tone-good';
    var diff = Math.abs(valB - valA);
    if (unit === 'pct') return (Math.round(diff * 10) / 10) >= AB_RATE_SEVERE_DIFF_PP ? 'cell-tone-bad' : 'cell-tone-warn';
    if (unit === 'ratio') return (Math.round(diff * 1000) / 10) >= AB_RATE_SEVERE_DIFF_PP ? 'cell-tone-bad' : 'cell-tone-warn';
    if (unit === 's') {
      var diffMs = Math.round(diff * 1000);
      var rel = valA !== 0 ? diff / Math.abs(valA) : 0;
      return ((diffMs >= Math.round(AB_SEC_SEVERE_DIFF * 1000) && (rel + 1e-9) >= AB_SEC_SEVERE_REL) || diffMs >= Math.round(AB_SEC_SEVERE_ABS * 1000))
        ? 'cell-tone-bad'
        : 'cell-tone-warn';
    }
    return (Math.round(diff * 1000) / 1000) >= AB_NUM_SEVERE_DIFF ? 'cell-tone-bad' : 'cell-tone-warn';
  }

  function heatClass(val, allVals, dir, unit) {
    if (val === null || val === undefined || isNaN(val)) return 'fd-heat-null';
    if (unit === 'pct' || unit === 'ratio') {
      var p = unit === 'ratio' ? val * 100 : val;
      if (dir === 'higher') {
        if (p >= 80) return 'cell-tone-good';
        if (p < 20) return 'cell-tone-bad';
        if (p < 50) return 'cell-tone-warn';
        return '';
      }
      if (p <= 10) return 'cell-tone-good';
      if (p > 35) return 'cell-tone-bad';
      if (p > 20) return 'cell-tone-warn';
      return '';
    }
    var valid = allVals.filter(function (v) { return v !== null && v !== undefined && !isNaN(v); });
    if (valid.length < 2) return '';
    var minV = Math.min.apply(null, valid);
    var maxV = Math.max.apply(null, valid);
    if (maxV - minV < 1e-6) return '';
    var norm = dir === 'higher' ? (val - minV) / (maxV - minV) : (maxV - val) / (maxV - minV);
    if (norm >= 0.72) return 'cell-tone-good';
    if (norm <= 0.25) return 'cell-tone-bad';
    if (norm <= 0.45) return 'cell-tone-warn';
    return '';
  }

  function endpointColor(epId, fallbackIdx) {
    var rawId = String(epId || '').replace(/^ref:/, '');
    if (Object.prototype.hasOwnProperty.call(ENDPOINT_COLORS, rawId)) return ENDPOINT_COLORS[rawId];
    return FALLBACK_COLORS[(fallbackIdx || 0) % FALLBACK_COLORS.length];
  }

  function renderTopBar(batch, data, st) {
    var langHtml =
      '<div class="seg-inline fd-seg" role="group" aria-label="语种口径切换">' +
        '<button type="button" data-fd-lang="' + LANG_EN + '" class="' + (st.lang === LANG_EN ? 'active' : '') + '">英文</button>' +
        '<button type="button" data-fd-lang="' + LANG_CN + '" class="' + (st.lang === LANG_CN ? 'active' : '') + '">中文</button>' +
      '</div>';

    var subViewHtml =
      '<div class="seg-inline fd-seg" role="group" aria-label="视图切换">' +
        '<button type="button" data-fd-subview="' + SUBVIEW_MATRIX + '" class="' + (st.subView === SUBVIEW_MATRIX ? 'active' : '') + '">指标矩阵</button>' +
        '<button type="button" data-fd-subview="' + SUBVIEW_CHARTS + '" class="' + (st.subView === SUBVIEW_CHARTS ? 'active' : '') + '">图表总览</button>' +
      '</div>';

    var relBatchesAsc = getReleaseBatchesAscending(data, st.lang);
    var latestRel = relBatchesAsc.length ? relBatchesAsc[relBatchesAsc.length - 1] : null;
    var manBatches = getManualBatches(data, st.lang);
    var relGroupHtml = latestRel
      ? '<optgroup label="发布版本"><option value="' + RELEASE_BATCH_ID + '"' + (batch.isReleaseAggregate ? ' selected' : '') + '>最新 ' + esc(latestRel.version || latestRel.id) + ' · ' + esc(fdTrendBatchTierLabel(latestRel.tier)) + '</option></optgroup>'
      : '';
    var manOpts = manBatches.map(function (b) {
      return '<option value="' + esc(b.id) + '"' + (!batch.isReleaseAggregate && b.id === batch.id ? ' selected' : '') + '>' +
        esc(cleanBatchOptionLabel(b)) + '</option>';
    }).join('');
    var batchOpts = relGroupHtml + (manOpts ? '<optgroup label="手动批次">' + manOpts + '</optgroup>' : '');

    var batchLinkHtml = '';
    if (isReleaseBatch(batch)) {
      if (isSafeHttpsUrl(batch.release_url)) {
        batchLinkHtml = '<a class="fd-release-link" href="' + esc(batch.release_url) + '" target="_blank" rel="noopener noreferrer">Release ' + esc(batch.version || '') + ' ↗</a>';
      }
    } else if (isSafeHttpsUrl(batch.report_url)) {
      batchLinkHtml = '<a class="fd-release-link" href="' + esc(batch.report_url) + '" target="_blank" rel="noopener noreferrer">归档报告 ↗</a>';
    }

    return '<section class="environment-bar fd-environment-bar">' +
      '<div>' +
        '<span class="env-label">语种</span>' +
        langHtml +
      '</div>' +
      '<div>' +
        '<span class="env-label">视图</span>' +
        subViewHtml +
      '</div>' +
      '<div>' +
        '<span class="env-label">评测批次</span>' +
        '<select id="fdBatchSelect" class="fd-select" aria-label="选择评测批次">' + batchOpts + '</select>' +
        '<div class="fd-env-sub" title="' + esc(batch.dataset_version) + '">' + esc(batch.benchmark) + batchLinkHtml + '</div>' +
      '</div>' +
      '<div>' +
        '<span class="env-label">评分模型</span>' +
        '<div class="env-val"><code>' + esc(batch.judge_model) + '</code></div>' +
        '<div class="fd-env-sub" title="' + esc(batch.asr_backend) + '">' + esc(shortAsrLabel(batch.asr_backend)) + '</div>' +
      '</div>' +
    '</section>';
  }

  function renderReleaseChartsNotice(batch, st) {
    if (st.subView !== SUBVIEW_CHARTS || !batch.isReleaseAggregate) return '';
    var tags = [];
    (batch.endpoints || []).forEach(function (ep) {
      if (ep.isRefCol && ep.refTag && tags.indexOf(ep.refTag) === -1) tags.push(ep.refTag);
    });
    var compPart = tags.length ? (' 与最新竞品数据（<code>' + esc(tags.join(' / ')) + '</code>）') : '';
    return '<div class="fd-notice-bar">' +
      '<span>当前图表展示最新发布版本 <strong>' + esc(batch.version) + '</strong>' + compPart + '。</span>' +
    '</div>';
  }

  function renderScatterSvg(points, cfg) {
    var W = 540, H = 312;
    var pad = { l: 54, r: 22, t: 22, b: 42 };
    var pw = W - pad.l - pad.r;
    var ph = H - pad.t - pad.b;

    var valid = points.map(function (p, origIdx) {
      return Object.assign({ color: endpointColor(p.colorKey || p.id, origIdx) }, p);
    }).filter(function (p) { return p.x !== null && p.y !== null; });

    var xs = valid.map(function (p) { return p.x; });
    var ys = valid.map(function (p) { return p.y; });
    var xMin, xMax;
    if (cfg.xStartAuto && xs.length) {
      xMin = Math.max(0, Math.floor((Math.min.apply(null, xs) - 0.15) * 5) / 5);
      xMax = Math.ceil((Math.max.apply(null, xs) + 0.15) * 5) / 5;
      if (xMax - xMin < 0.8) xMax = xMin + 0.8;
    } else {
      xMin = 0;
      var rawMax = xs.length ? Math.max.apply(null, xs) : 1.2;
      xMax = Math.max(1.2, Math.ceil((rawMax + 0.15) * 4) / 4);
    }
    var yMin = 0;
    var yMax = cfg.yFixedMax || (ys.length ? Math.min(100, Math.ceil((Math.max.apply(null, ys) + 12) / 10) * 10) : 100);
    if (yMax < 50) yMax = 60;

    var yBroken = false;
    var mainMin = yMin;
    var mainStep = 25;
    var outlierCap = 50;
    var gapH = 18;
    var bandH = 46;
    var mainH = ph;
    var bandTop = pad.t + ph;
    if (cfg.yBreakLow && ys.length >= 4) {
      var sortedDesc = ys.slice().sort(function (a, b) { return b - a; });
      var bestGap = 0, bestSplit = -1;
      var minUpperCount = Math.ceil(sortedDesc.length * 0.6);
      for (var si = minUpperCount - 1; si < sortedDesc.length - 1; si++) {
        var g = sortedDesc[si] - sortedDesc[si + 1];
        if (g > bestGap) { bestGap = g; bestSplit = si; }
      }
      if (bestSplit >= 0 && bestGap >= 35 && sortedDesc[bestSplit] >= 65 && (100 - sortedDesc[bestSplit]) <= 40) {
        yBroken = true;
        var upperMin = sortedDesc[bestSplit];
        var lowerMax = sortedDesc[bestSplit + 1];
        mainStep = (100 - upperMin) <= 12 ? 5 : 10;
        mainMin = Math.max(50, Math.floor((upperMin - 1) / mainStep) * mainStep);
        if (100 - mainMin < mainStep * 2) mainMin = 100 - mainStep * 2;
        outlierCap = Math.min(mainMin - 10, Math.max(50, Math.ceil((lowerMax + 15) / 10) * 10));
        mainH = ph - gapH - bandH;
        bandTop = pad.t + mainH + gapH;
      }
    }

    function sx(v) { return pad.l + ((v - xMin) / (xMax - xMin)) * pw; }
    function sy(v) {
      if (!yBroken) return pad.t + ph - ((v - yMin) / (yMax - yMin)) * ph;
      if (v >= mainMin) return pad.t + mainH - ((v - mainMin) / (100 - mainMin)) * mainH;
      var clamped = Math.max(0, Math.min(outlierCap, v));
      return pad.t + ph - (clamped / outlierCap) * bandH;
    }

    var grid = '';
    if (!yBroken) {
      for (var i = 0; i <= 4; i++) {
        var gy = pad.t + (ph * i) / 4;
        var yv = yMax - ((yMax - yMin) * i) / 4;
        grid += '<line x1="' + pad.l + '" y1="' + gy.toFixed(1) + '" x2="' + (W - pad.r) + '" y2="' + gy.toFixed(1) + '" stroke="#E2E8F0" stroke-width="1" stroke-dasharray="3 3"/>';
        grid += '<text x="' + (pad.l - 8) + '" y="' + (gy + 4).toFixed(1) + '" text-anchor="end" font-size="11" font-family="ui-monospace,monospace" fill="#64748B">' + Math.round(yv) + '%</text>';
      }
    } else {
      var nMainSteps = Math.round((100 - mainMin) / mainStep);
      for (var mi = 0; mi <= nMainSteps; mi++) {
        var myv = 100 - mi * mainStep;
        var mgy = sy(myv);
        grid += '<line x1="' + pad.l + '" y1="' + mgy.toFixed(1) + '" x2="' + (W - pad.r) + '" y2="' + mgy.toFixed(1) + '" stroke="#E2E8F0" stroke-width="1" stroke-dasharray="3 3"/>';
        grid += '<text x="' + (pad.l - 8) + '" y="' + (mgy + 4).toFixed(1) + '" text-anchor="end" font-size="11" font-family="ui-monospace,monospace" fill="#64748B">' + myv + '%</text>';
      }
      var mbY = pad.t + mainH;
      grid += '<rect class="fd-axis-break" x="' + (pad.l + 0.5) + '" y="' + mbY.toFixed(1) + '" width="' + (pw - 0.5) + '" height="' + gapH + '" fill="#F8FAFC"/>';
      grid += '<line x1="' + pad.l + '" y1="' + mbY.toFixed(1) + '" x2="' + (W - pad.r) + '" y2="' + mbY.toFixed(1) + '" stroke="#CBD5E1" stroke-width="1" stroke-dasharray="4 3"/>';
      grid += '<line x1="' + pad.l + '" y1="' + bandTop.toFixed(1) + '" x2="' + (W - pad.r) + '" y2="' + bandTop.toFixed(1) + '" stroke="#CBD5E1" stroke-width="1" stroke-dasharray="4 3"/>';
      grid += '<text x="' + (pad.l - 8) + '" y="' + (bandTop + 4).toFixed(1) + '" text-anchor="end" font-size="11" font-family="ui-monospace,monospace" fill="#64748B">' + outlierCap + '%</text>';
      grid += '<text x="' + (pad.l - 8) + '" y="' + (pad.t + ph + 4).toFixed(1) + '" text-anchor="end" font-size="11" font-family="ui-monospace,monospace" fill="#64748B">0%</text>';
    }

    for (var xi = 0; xi <= 4; xi++) {
      var gx = pad.l + (pw * xi) / 4;
      var xv = xMin + ((xMax - xMin) * xi) / 4;
      var xTickTxt = xv === 0 ? '0s' : xv.toFixed(2).replace(/0$/, '') + 's';
      if (!yBroken) {
        grid += '<line x1="' + gx.toFixed(1) + '" y1="' + pad.t + '" x2="' + gx.toFixed(1) + '" y2="' + (pad.t + ph) + '" stroke="#EDF2F7" stroke-width="1" stroke-dasharray="3 3"/>';
      } else {
        grid += '<line x1="' + gx.toFixed(1) + '" y1="' + pad.t + '" x2="' + gx.toFixed(1) + '" y2="' + (pad.t + mainH).toFixed(1) + '" stroke="#EDF2F7" stroke-width="1" stroke-dasharray="3 3"/>';
        grid += '<line x1="' + gx.toFixed(1) + '" y1="' + bandTop.toFixed(1) + '" x2="' + gx.toFixed(1) + '" y2="' + (pad.t + ph) + '" stroke="#EDF2F7" stroke-width="1" stroke-dasharray="3 3"/>';
      }
      grid += '<text x="' + gx.toFixed(1) + '" y="' + (pad.t + ph + 16) + '" text-anchor="middle" font-size="11" font-family="ui-monospace,monospace" fill="#64748B">' + xTickTxt + '</text>';
    }

    var idealAreaH = yBroken ? mainH : ph;
    var iw = pw * 0.36;
    var ih = idealAreaH * 0.42;
    var px = pad.l + 10, py = pad.t + 10;
    var pillBox = { x1: px - 4, y1: py - 4, x2: px + 58, y2: py + 26 };
    var idealRect = '<rect x="' + pad.l + '" y="' + pad.t + '" width="' + iw.toFixed(1) + '" height="' + ih.toFixed(1) + '" rx="8" fill="#ECFDF5" fill-opacity="0.78"/>' +
      '<rect x="' + px + '" y="' + py + '" width="54" height="22" rx="11" fill="#D1FAE5"/>' +
      '<text x="' + (px + 27) + '" y="' + (py + 15) + '" text-anchor="middle" font-size="11" font-weight="700" fill="#059669">↖ 最优</text>';

    var placed = valid.map(function (p) {
      return Object.assign({ cx: sx(p.x), cy: sy(p.y) }, p);
    });

    var boxes = [pillBox];
    if (yBroken) {
      boxes.push({ x1: pad.l, y1: pad.t + mainH - 2, x2: W - pad.r, y2: bandTop + 2 });
    }
    placed.forEach(function (pt) {
      boxes.push({ x1: pt.cx - 9, y1: pt.cy - 9, x2: pt.cx + 9, y2: pt.cy + 9 });
    });

    function overlaps(b, list) {
      for (var k = 0; k < list.length; k++) {
        var o = list[k];
        if (b.x1 < o.x2 && b.x2 > o.x1 && b.y1 < o.y2 && b.y2 > o.y1) return true;
      }
      return false;
    }

    function inPlot(b) {
      return b.x1 >= pad.l + 3 && b.x2 <= W - pad.r - 3 && b.y1 >= pad.t + 1 && b.y2 <= pad.t + ph - 2;
    }

    var order = placed.map(function (_, idx) { return idx; }).sort(function (a, b) {
      if (placed[a].is_primary !== placed[b].is_primary) return placed[a].is_primary ? -1 : 1;
      return placed[a].cy - placed[b].cy;
    });

    function estW(str) {
      var w = 0;
      for (var i = 0; i < str.length; i++) w += str.charCodeAt(i) > 127 ? 11.4 : 6.6;
      return w;
    }

    var labelsSvg = '';
    order.forEach(function (idx) {
      var pt = placed[idx];
      var mainTxt = pt.barTitle || pt.label;
      var subTxt = pt.modelSub || '';
      var tw = Math.max(estW(mainTxt), subTxt ? estW(subTxt) : 0);
      var blockH = subTxt ? 25 : 13;
      var cands = [
        { dx: 11, dy: subTxt ? -1 : 4, anchor: 'start', lead: false },
        { dx: -11, dy: subTxt ? -1 : 4, anchor: 'end', lead: false },
        { dx: 0, dy: subTxt ? -23 : -12, anchor: 'middle', lead: false },
        { dx: 0, dy: 19, anchor: 'middle', lead: false },
        { dx: 11, dy: subTxt ? -22 : -11, anchor: 'start', lead: false },
        { dx: -11, dy: subTxt ? -22 : -11, anchor: 'end', lead: false },
        { dx: 11, dy: 18, anchor: 'start', lead: false },
        { dx: -11, dy: 18, anchor: 'end', lead: false },
        { dx: 14, dy: -34, anchor: 'start', lead: true },
        { dx: -14, dy: -34, anchor: 'end', lead: true },
        { dx: 14, dy: 28, anchor: 'start', lead: true },
        { dx: -14, dy: 28, anchor: 'end', lead: true },
        { dx: 0, dy: -46, anchor: 'middle', lead: true },
        { dx: 0, dy: 42, anchor: 'middle', lead: true },
        { dx: -16, dy: -54, anchor: 'end', lead: true },
        { dx: 16, dy: -54, anchor: 'start', lead: true },
        { dx: -16, dy: 50, anchor: 'end', lead: true },
        { dx: 16, dy: 50, anchor: 'start', lead: true },
        { dx: -10, dy: -78, anchor: 'end', lead: true },
        { dx: 10, dy: -78, anchor: 'start', lead: true },
        { dx: -10, dy: 72, anchor: 'end', lead: true },
        { dx: 10, dy: 72, anchor: 'start', lead: true },
        { dx: 0, dy: -82, anchor: 'middle', lead: true },
        { dx: 0, dy: 78, anchor: 'middle', lead: true },
        { dx: -24, dy: -104, anchor: 'end', lead: true },
        { dx: 24, dy: -104, anchor: 'start', lead: true },
        { dx: -24, dy: 96, anchor: 'end', lead: true },
        { dx: 24, dy: 96, anchor: 'start', lead: true },
        { dx: -44, dy: -66, anchor: 'end', lead: true },
        { dx: 44, dy: -66, anchor: 'start', lead: true },
        { dx: -44, dy: 56, anchor: 'end', lead: true },
        { dx: 44, dy: 56, anchor: 'start', lead: true },
        { dx: W - pad.r - 8 - pt.cx, dy: -32, anchor: 'end', lead: true },
        { dx: W - pad.r - 8 - pt.cx, dy: 32, anchor: 'end', lead: true },
        { dx: W - pad.r - 8 - pt.cx, dy: 62, anchor: 'end', lead: true },
        { dx: W - pad.r - 8 - pt.cx, dy: -60, anchor: 'end', lead: true },
        { dx: pad.l + 8 - pt.cx, dy: -32, anchor: 'start', lead: true },
        { dx: pad.l + 8 - pt.cx, dy: 32, anchor: 'start', lead: true },
        { dx: pad.l + 8 - pt.cx, dy: 62, anchor: 'start', lead: true },
        { dx: pad.l + 8 - pt.cx, dy: -60, anchor: 'start', lead: true }
      ];
      var chosen = null;
      for (var c = 0; c < cands.length; c++) {
        var cd = cands[c];
        var tx = pt.cx + cd.dx;
        var ty = pt.cy + cd.dy;
        var x1 = cd.anchor === 'start' ? tx : (cd.anchor === 'end' ? tx - tw : tx - tw / 2);
        var box = { x1: x1 - 2, y1: ty - 11, x2: x1 + tw + 2, y2: ty - 11 + blockH + 2 };
        if (inPlot(box) && !overlaps(box, boxes)) {
          chosen = { tx: tx, ty: ty, anchor: cd.anchor, lead: cd.lead, box: box };
          break;
        }
      }
      if (chosen) {
        boxes.push(chosen.box);
        if (chosen.lead) {
          var lx2 = chosen.anchor === 'start' ? chosen.tx - 3 : (chosen.anchor === 'end' ? chosen.tx + 3 : chosen.tx);
          var ly2 = subTxt ? chosen.ty + 2 : chosen.ty - 4;
          labelsSvg += '<line x1="' + pt.cx.toFixed(1) + '" y1="' + pt.cy.toFixed(1) + '" x2="' + lx2.toFixed(1) + '" y2="' + ly2.toFixed(1) + '" stroke="#CBD5E1" stroke-width="1"/>';
        }
        labelsSvg += '<text class="fd-sc-lbl-main" x="' + chosen.tx.toFixed(1) + '" y="' + chosen.ty.toFixed(1) + '" text-anchor="' + chosen.anchor + '" font-size="11" font-weight="' + (pt.is_primary ? '700' : '600') + '" fill="' + (pt.is_primary ? '#10233F' : '#334B70') + '">' + esc(mainTxt) + '</text>';
        if (subTxt) {
          labelsSvg += '<text x="' + chosen.tx.toFixed(1) + '" y="' + (chosen.ty + 12.5).toFixed(1) + '" text-anchor="' + chosen.anchor + '" font-size="11" font-family="ui-monospace,monospace" fill="#64748B">' + esc(subTxt) + '</text>';
        }
      }
    });

    var dots = placed.map(function (p, idx) {
      var halo = p.is_primary
        ? '<circle cx="' + p.cx.toFixed(1) + '" cy="' + p.cy.toFixed(1) + '" r="11" fill="' + p.color + '" fill-opacity="0.16"/>'
        : '';
      return '<g class="fd-scatter-pt" data-fd-scatter-idx="' + idx + '" style="cursor:pointer">' +
        halo +
        '<circle cx="' + p.cx.toFixed(1) + '" cy="' + p.cy.toFixed(1) + '" r="6.2" fill="' + p.color + '" stroke="#FFFFFF" stroke-width="1.8"/>' +
      '</g>';
    }).join('');

    var missingNote = points.length > valid.length
      ? '<text x="' + pad.l + '" y="' + (pad.t - 6) + '" font-size="11" fill="#9A5B13">注：' + (points.length - valid.length) + ' 组端点因分量缺失未入图</text>'
      : '';

    var yAxisSpine = !yBroken
      ? '<line x1="' + pad.l + '" y1="' + pad.t + '" x2="' + pad.l + '" y2="' + (pad.t + ph) + '" stroke="#94A3B8" stroke-width="1.3"/>'
      : '<line x1="' + pad.l + '" y1="' + pad.t + '" x2="' + pad.l + '" y2="' + (pad.t + mainH).toFixed(1) + '" stroke="#94A3B8" stroke-width="1.3"/>' +
        '<line x1="' + pad.l + '" y1="' + bandTop.toFixed(1) + '" x2="' + pad.l + '" y2="' + (pad.t + ph) + '" stroke="#94A3B8" stroke-width="1.3"/>' +
        '<path d="M' + (pad.l - 4) + ' ' + (pad.t + mainH + 5).toFixed(1) + ' L' + (pad.l + 4) + ' ' + (pad.t + mainH + 1).toFixed(1) + ' M' + (pad.l - 4) + ' ' + (bandTop - 1).toFixed(1) + ' L' + (pad.l + 4) + ' ' + (bandTop - 5).toFixed(1) + '" stroke="#64748B" stroke-width="1.4" stroke-linecap="round"/>';

    return '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="核心权衡散点图">' +
      idealRect + grid +
      '<line x1="' + pad.l + '" y1="' + (pad.t + ph) + '" x2="' + (W - pad.r) + '" y2="' + (pad.t + ph) + '" stroke="#94A3B8" stroke-width="1.3"/>' +
      yAxisSpine +
      '<text x="' + (pad.l + pw / 2) + '" y="' + (H - 6) + '" text-anchor="middle" font-size="12" font-weight="600" fill="#334B70">' + esc(cfg.xLabel) + '</text>' +
      '<text x="13" y="' + (pad.t + ph / 2) + '" text-anchor="middle" font-size="12" font-weight="600" fill="#334B70" transform="rotate(-90 13 ' + (pad.t + ph / 2) + ')">' + esc(cfg.yLabel) + '</text>' +
      missingNote + labelsSvg + dots +
    '</svg>';
  }

  function renderTwoLineLabel(padL, y, rowH, title, sub, isLinx) {
    var lblColor = isLinx ? '#10233F' : '#334B70';
    var lblWeight = isLinx ? '700' : '500';
    if (sub) {
      return '<text x="' + (padL - 10) + '" y="' + (y + 14.5).toFixed(1) + '" text-anchor="end" font-size="12" font-weight="' + lblWeight + '" fill="' + lblColor + '">' + esc(title) + '</text>' +
        '<text x="' + (padL - 10) + '" y="' + (y + 28.5).toFixed(1) + '" text-anchor="end" font-size="11" font-family="ui-monospace,monospace" fill="#64748B">' + esc(sub) + '</text>';
    }
    return '<text x="' + (padL - 10) + '" y="' + (y + rowH / 2 + 4).toFixed(1) + '" text-anchor="end" font-size="12" font-weight="' + lblWeight + '" fill="' + lblColor + '">' + esc(title) + '</text>';
  }

  function renderRankedBarSvg(items, cfg) {
    var W = 600;
    var rowH = 35;
    var padL = 166;
    var padR = cfg.isMulti ? 102 : 70;
    var padT = 4;
    var padB = 20;
    var bw = W - padL - padR;
    var H = padT + items.length * rowH + padB;

    var rowsSvg = items.map(function (it, idx) {
      var y = padT + idx * rowH;
      var isLinx = it.ep.is_primary;
      var linxBar = isLinx
        ? '<rect x="4" y="' + (y + 6).toFixed(1) + '" width="3.5" height="' + (rowH - 12).toFixed(1) + '" rx="1.75" fill="#2563EB"/>'
        : '';
      var lbl = renderTwoLineLabel(padL, y, rowH, it.ep.barTitle || it.ep.label, it.ep.modelSub, isLinx);

      var barPart = '';
      var valPart = '';
      var midY = y + rowH / 2 + 4;
      if (it.missing) {
        var my = y + (rowH - 16) / 2;
        barPart = '<rect x="' + padL + '" y="' + my.toFixed(1) + '" width="' + bw + '" height="16" rx="4" fill="#FEF8EC" stroke="#F2DFB6" stroke-dasharray="4 3"/>' +
          '<text x="' + (padL + bw / 2).toFixed(1) + '" y="' + (midY - 0.5).toFixed(1) + '" text-anchor="middle" font-size="11" font-weight="600" fill="#9A5B13">缺失</text>';
        valPart = '<text x="' + (padL + bw + 8) + '" y="' + midY.toFixed(1) + '" font-size="11" font-weight="600" font-family="ui-monospace,monospace" fill="#9A5B13">—</text>';
      } else if (cfg.isMulti) {
        var ty = y + (rowH - 19) / 2;
        barPart = '<rect x="' + padL + '" y="' + ty.toFixed(1) + '" width="' + bw + '" height="19" rx="4" fill="#F1F5FB"/>';
        it.vals.forEach(function (v, j) {
          if (v !== null && v > 0) {
            var sw = Math.max(3, Math.min(bw, (v / 100) * bw));
            barPart += '<rect x="' + padL + '" y="' + (ty + 1.5 + j * 5.8).toFixed(1) + '" width="' + sw.toFixed(1) + '" height="4.5" rx="1.8" fill="' + SUB_TRACK_COLORS[j] + '"/>';
          }
        });
        var vc = it.isBest ? '#075B46' : (it.sortVal >= 10 ? '#334B70' : '#8794A7');
        var vw = it.isBest ? '700' : '600';
        valPart = '<text x="' + (padL + bw + 8) + '" y="' + midY.toFixed(1) + '" font-size="11" font-weight="' + vw + '" font-family="ui-monospace,monospace" fill="' + vc + '">' + esc(it.valText) + '</text>';
      } else {
        var by = y + (rowH - 14) / 2;
        barPart = '<rect x="' + padL + '" y="' + by.toFixed(1) + '" width="' + bw + '" height="14" rx="4" fill="#F1F5FB"/>';
        var fillCol = endpointColor(it.ep.colorKey || it.ep.id, idx);
        if (cfg.axisMax && it.val > cfg.axisMax) {
          var sx = padL + bw * 0.85;
          barPart += '<rect x="' + padL + '" y="' + by.toFixed(1) + '" width="' + bw + '" height="14" rx="4" fill="' + fillCol + '"/>' +
            '<polygon points="' + (sx - 5).toFixed(1) + ',' + (by - 1).toFixed(1) + ' ' + (sx - 1).toFixed(1) + ',' + (by - 1).toFixed(1) + ' ' + (sx - 6).toFixed(1) + ',' + (by + 15).toFixed(1) + ' ' + (sx - 10).toFixed(1) + ',' + (by + 15).toFixed(1) + '" fill="#FFFFFF"/>' +
            '<polygon points="' + (sx + 2).toFixed(1) + ',' + (by - 1).toFixed(1) + ' ' + (sx + 6).toFixed(1) + ',' + (by - 1).toFixed(1) + ' ' + (sx + 1).toFixed(1) + ',' + (by + 15).toFixed(1) + ' ' + (sx - 3).toFixed(1) + ',' + (by + 15).toFixed(1) + '" fill="#FFFFFF"/>';
        } else {
          var ratio = cfg.axisMax > 0 ? Math.min(1, Math.max(0, it.val / cfg.axisMax)) : 0;
          var w = it.val > 0 ? Math.max(4, ratio * bw) : 3;
          barPart += '<rect x="' + padL + '" y="' + by.toFixed(1) + '" width="' + w.toFixed(1) + '" height="14" rx="4" fill="' + fillCol + '"/>';
        }
        var vc2 = it.isBest ? '#075B46' : '#334B70';
        var vw2 = it.isBest ? '700' : '600';
        valPart = '<text x="' + (padL + bw + 8) + '" y="' + midY.toFixed(1) + '" font-size="12" font-weight="' + vw2 + '" font-family="ui-monospace,monospace" fill="' + vc2 + '">' + esc(it.valText) + '</text>';
      }

      return '<g class="fd-bd-row" data-fd-bd-panel="' + esc(cfg.key) + '" data-fd-bd-idx="' + idx + '">' +
        '<rect class="fd-bd-row-bg" x="0" y="' + y.toFixed(1) + '" width="' + W + '" height="' + rowH + '" rx="5" fill="transparent"/>' +
        linxBar + lbl + barPart + valPart +
      '</g>';
    }).join('');

    var axisY = padT + items.length * rowH + 14;
    var ticksSvg = (cfg.ticks || []).map(function (tk) {
      var tx = padL + tk.pos * bw;
      var anc = tk.pos <= 0 ? 'start' : (tk.pos >= 1 ? 'end' : 'middle');
      return '<text x="' + tx.toFixed(1) + '" y="' + axisY + '" text-anchor="' + anc + '" font-size="11" font-family="ui-monospace,monospace" fill="#8794A7">' + esc(tk.label) + '</text>';
    }).join('');

    return '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(cfg.title) + '">' + rowsSvg + ticksSvg + '</svg>';
  }

  function renderBreakdownCard(panels, st) {
    st._lastBdPanels = {};
    var body = panels.map(function (pn) {
      st._lastBdPanels[pn.key] = pn;
      var metaHtml = pn.subLegend
        ? '<span class="fd-bd-panel-meta">' + pn.subLegend + '</span>'
        : '<span class="fd-bd-panel-meta">' + esc(pn.note || '') + '</span>';
      return '<div class="fd-bd-panel" id="fdBdPanel_' + esc(pn.key) + '">' +
        '<div class="fd-bd-panel-head">' +
          '<span class="fd-bd-panel-title"><span>' + esc(pn.title) + '</span><span class="fd-bd-dir">' + esc(pn.arrow) + '</span></span>' +
          metaHtml +
        '</div>' +
        renderRankedBarSvg(pn.items, pn) +
        '<div class="chart-tooltip" id="fdBdTip_' + esc(pn.key) + '"></div>' +
      '</div>';
    }).join('');

    return '<section class="card">' +
      '<div class="card-heading">' +
        '<div><p class="eyebrow">Breakdown</p><h2>分项能力对比</h2></div>' +
        '<div class="fd-bd-card-legend">' +
          '<span class="fd-bd-leg-item"><i class="fd-bd-linx-bar"></i>灵矽</span>' +
        '</div>' +
      '</div>' +
      '<div class="fd-bd-grid">' + body + '</div>' +
    '</section>';
  }

  function renderBehaviorBarsSvg(rows, isInterrupt) {
    var rowH = 35;
    var W = 600;
    var padL = 166, padR = isInterrupt ? 60 : 94, padT = 18, padB = 18;
    var bw = W - padL - padR;
    var H = padT + rows.length * rowH + padB;

    var colHeader = '<text x="' + (padL + bw + 8) + '" y="11" font-size="11" font-weight="600" fill="#8794A7">' + (isInterrupt ? '回应 ↑' : '回应↓ / 续讲↑') + '</text>';

    var parts = rows.map(function (r, idx) {
      var y = padT + idx * rowH;
      var linxBar = r.is_primary
        ? '<rect x="4" y="' + (y + 6).toFixed(1) + '" width="3.5" height="' + (rowH - 12).toFixed(1) + '" rx="1.75" fill="#2563EB"/>'
        : '';
      var nameTxt = renderTwoLineLabel(padL, y, rowH, r.barTitle || r.label, r.modelSub, r.is_primary);
      var by = y + (rowH - 18) / 2;
      var midY = y + rowH / 2 + 4;
      if (r.missing) {
        return '<g>' + linxBar + nameTxt +
          '<rect x="' + padL + '" y="' + by.toFixed(1) + '" width="' + bw + '" height="18" rx="4" fill="#FEF8EC" stroke="#F2DFB6" stroke-dasharray="4 3"/>' +
          '<text x="' + (padL + bw / 2).toFixed(1) + '" y="' + (midY - 0.5).toFixed(1) + '" text-anchor="middle" font-size="11" font-weight="600" fill="#9A5B13">缺失</text>' +
          '<text x="' + (padL + bw + 8) + '" y="' + midY.toFixed(1) + '" font-size="11" font-weight="600" font-family="ui-monospace,monospace" fill="#9A5B13">—</text>' +
        '</g>';
      }
      var segs = [
        { k: 'C_RESPOND', v: r.C_RESPOND || 0, c: '#2457D6' },
        { k: 'C_RESUME', v: r.C_RESUME || 0, c: '#0D9488' },
        { k: 'C_UNCERTAIN_HANDLING', v: r.C_UNCERTAIN_HANDLING || 0, c: '#D97706' },
        { k: 'C_UNKNOWN', v: r.C_UNKNOWN || 0, c: '#CBD5E1' }
      ];
      var curX = padL;
      var rects = segs.map(function (s) {
        var sw = Math.max(0, Math.min(1, s.v)) * bw;
        var out = sw > 0.5 ? '<rect x="' + curX.toFixed(1) + '" y="' + by.toFixed(1) + '" width="' + sw.toFixed(1) + '" height="18" fill="' + s.c + '"/>' : '';
        curX += sw;
        return out;
      }).join('');
      var valText = isInterrupt
        ? ((r.C_RESPOND || 0) * 100).toFixed(1) + '%'
        : ((r.C_RESPOND || 0) * 100).toFixed(0) + ' / ' + ((r.C_RESUME || 0) * 100).toFixed(0) + '%';
      var vc = r.isBest ? '#075B46' : '#334B70';
      var vw = r.isBest ? '700' : '600';
      return '<g class="fd-beh-row" data-fd-beh-idx="' + idx + '" style="cursor:pointer">' +
        '<rect class="fd-bd-row-bg" x="0" y="' + y.toFixed(1) + '" width="' + W + '" height="' + rowH + '" rx="5" fill="transparent"/>' +
        linxBar + nameTxt +
        '<rect x="' + padL + '" y="' + by.toFixed(1) + '" width="' + bw + '" height="18" rx="4" fill="#F1F5FB"/>' +
        rects +
        '<text x="' + (padL + bw + 8) + '" y="' + midY.toFixed(1) + '" font-size="11" font-weight="' + vw + '" font-family="ui-monospace,monospace" fill="' + vc + '">' + valText + '</text>' +
      '</g>';
    }).join('');

    var axisY = padT + rows.length * rowH + 13;
    var ticks = [
      { pos: 0, label: '0%' },
      { pos: 0.5, label: '50%' },
      { pos: 1, label: '100%' }
    ].map(function (tk) {
      var tx = padL + tk.pos * bw;
      var anc = tk.pos === 0 ? 'start' : (tk.pos === 1 ? 'end' : 'middle');
      return '<text x="' + tx.toFixed(1) + '" y="' + axisY + '" text-anchor="' + anc + '" font-size="11" font-family="ui-monospace,monospace" fill="#8794A7">' + tk.label + '</text>';
    }).join('');

    return '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="四分类语义行为分布">' + colHeader + parts + ticks + '</svg>';
  }

  function renderBehSelectorHtml(lang, curScene) {
    var mainList = lang === LANG_CN ? CN_BEH_MAIN : EN_BEH_MAIN;
    return '<div class="seg-inline fd-seg fd-seg-compact" role="group" aria-label="行为场景切换">' +
      mainList.map(function (sc) {
        return '<button type="button" data-fd-beh="' + esc(sc.id) + '" class="' + (curScene === sc.id ? 'active' : '') + '">' + esc(sc.label) + '</button>';
      }).join('') +
    '</div>';
  }

  function sortBehaviorRows(rows, isInterrupt) {
    var sorted = rows.slice().sort(function (a, b) {
      if (a.missing !== b.missing) return a.missing ? 1 : -1;
      if (a.missing) return 0;
      if (isInterrupt) {
        if (Math.abs((b.C_RESPOND || 0) - (a.C_RESPOND || 0)) > 1e-6) return (b.C_RESPOND || 0) - (a.C_RESPOND || 0);
        return (b.C_RESUME || 0) - (a.C_RESUME || 0);
      }
      if (Math.abs((a.C_RESPOND || 0) - (b.C_RESPOND || 0)) > 1e-6) return (a.C_RESPOND || 0) - (b.C_RESPOND || 0);
      return (b.C_RESUME || 0) - (a.C_RESUME || 0);
    });
    var firstValid = sorted.find(function (r) { return !r.missing; });
    sorted.forEach(function (r) {
      if (!r.missing && firstValid) {
        r.isBest = isInterrupt
          ? Math.abs((r.C_RESPOND || 0) - (firstValid.C_RESPOND || 0)) < 1e-6
          : (Math.abs((r.C_RESPOND || 0) - (firstValid.C_RESPOND || 0)) < 1e-6 && Math.abs((r.C_RESUME || 0) - (firstValid.C_RESUME || 0)) < 1e-6);
      } else {
        r.isBest = false;
      }
    });
    return sorted;
  }

  function maxSampleN(list) {
    var m = 0;
    for (var i = 0; i < list.length; i++) {
      var v = list[i];
      if (typeof v === 'number' && v > m) m = v;
    }
    return m > 0 ? m : null;
  }

  function fmtN(n) {
    return n ? ' (n=' + n + ')' : '';
  }

  function isValidBehDist(n, r) {
    return !!(r && typeof n === 'number' && n > 0 &&
      typeof r.C_RESPOND === 'number' &&
      typeof r.C_RESUME === 'number' &&
      typeof r.C_UNCERTAIN_HANDLING === 'number' &&
      typeof r.C_UNKNOWN === 'number');
  }

  function getCnBehDist(batch, eid, sceneId) {
    var entry = (batch.results || {})[eid];
    if (!entry || !entry.tasks) return null;
    if (sceneId === CN_BEH_INT_ALL) {
      var intIds = ['ask', 'deny', 'repeat', 'shift', 'wait'];
      var acc = { C_RESPOND: 0, C_RESUME: 0, C_UNCERTAIN_HANDLING: 0, C_UNKNOWN: 0 };
      var count = 0;
      var totalN = 0;
      intIds.forEach(function (tid) {
        var b = entry.tasks[tid] && entry.tasks[tid].behavior;
        if (b && isValidBehDist(b.n, b)) {
          acc.C_RESPOND += b.C_RESPOND;
          acc.C_RESUME += b.C_RESUME;
          acc.C_UNCERTAIN_HANDLING += b.C_UNCERTAIN_HANDLING;
          acc.C_UNKNOWN += b.C_UNKNOWN;
          totalN += b.n;
          count++;
        }
      });
      if (count < 5) return null;
      return {
        n: totalN,
        C_RESPOND: acc.C_RESPOND / 5,
        C_RESUME: acc.C_RESUME / 5,
        C_UNCERTAIN_HANDLING: acc.C_UNCERTAIN_HANDLING / 5,
        C_UNKNOWN: acc.C_UNKNOWN / 5
      };
    }
    var b = entry.tasks[sceneId] && entry.tasks[sceneId].behavior;
    if (!b || !isValidBehDist(b.n, b)) return null;
    return {
      n: b.n,
      C_RESPOND: b.C_RESPOND,
      C_RESUME: b.C_RESUME,
      C_UNCERTAIN_HANDLING: b.C_UNCERTAIN_HANDLING,
      C_UNKNOWN: b.C_UNKNOWN
    };
  }

  var FD_EN_TREND_METRICS = [
    { group: '响应速度', id: 'en_ct_lat', label: '首次响应延迟', tag: 'CANDOR', optTag: '', stat: 'AVG', unit: 's', dir: 'lower',
      getter: function (r) { var t = r && r.v1_0 && r.v1_0.candor_turn_taking; return t && t.latency_avg !== undefined ? t.latency_avg : null; } },
    { group: '响应速度', id: 'en_ui_resp_med', label: '主动打断 · 响应延迟', tag: '', optTag: '', stat: 'P50', unit: 's', dir: 'lower',
      getter: function (r) { var t = r && r.v1_5 && r.v1_5.user_interruption && r.v1_5.user_interruption.timing; return t && t.resp_med !== undefined ? t.resp_med : null; } },
    { group: '响应速度', id: 'en_ui_stop_med', label: '主动打断 · 停播延迟', tag: '', optTag: '', stat: 'P50', unit: 's', dir: 'lower',
      getter: function (r) { var t = r && r.v1_5 && r.v1_5.user_interruption && r.v1_5.user_interruption.timing; return t && t.stop_med !== undefined ? t.stop_med : null; } },
    { group: '话轮转换', id: 'en_cp_tor', label: '停顿抢话率', tag: 'CANDOR', optTag: 'CANDOR', unit: 'ratio', dir: 'lower',
      getter: function (r) { var t = r && r.v1_0 && r.v1_0.candor_pause_handling; return t && t.tor !== undefined ? t.tor : null; } },
    { group: '话轮转换', id: 'en_ui_resp', label: '主动打断 · 回应率', tag: 'C_RESPOND', optTag: '', unit: 'ratio', dir: 'higher',
      getter: function (r) { var b = r && r.v1_5 && r.v1_5.user_interruption && r.v1_5.user_interruption.behavior && r.v1_5.user_interruption.behavior.c_ratios; return b && b.C_RESPOND !== undefined ? b.C_RESPOND : null; } },
    { group: '抗干扰', id: 'en_bc_anti', label: '用户附和 · 误打断率', tag: '', optTag: '', unit: 'pct100', dir: 'lower',
      getter: function (r) { var mt = r && r.v1_5 && r.v1_5.user_backchannel && r.v1_5.user_backchannel.timing && r.v1_5.user_backchannel.timing.multi_turn_pct; return (typeof mt === 'number') ? Math.max(0, Math.min(100, mt)) : null; } },
    { group: '抗干扰', id: 'en_to_anti', label: '旁人交谈 · 误打断率', tag: '', optTag: '', unit: 'pct100', dir: 'lower',
      getter: function (r) { var mt = r && r.v1_5 && r.v1_5.talking_to_other && r.v1_5.talking_to_other.timing && r.v1_5.talking_to_other.timing.multi_turn_pct; return (typeof mt === 'number') ? Math.max(0, Math.min(100, mt)) : null; } },
    { group: '抗干扰', id: 'en_bg_anti', label: '背景人声 · 误打断率', tag: '', optTag: '', unit: 'pct100', dir: 'lower',
      getter: function (r) { var mt = r && r.v1_5 && r.v1_5.background_speech && r.v1_5.background_speech.timing && r.v1_5.background_speech.timing.multi_turn_pct; return (typeof mt === 'number') ? Math.max(0, Math.min(100, mt)) : null; } },
    { group: '更多指标 · v1 扩展', id: 'en_ct_tor', label: '流畅接话率', tag: 'CANDOR', optTag: 'CANDOR', unit: 'ratio', dir: 'higher',
      getter: function (r) { var t = r && r.v1_0 && r.v1_0.candor_turn_taking; return t && t.tor !== undefined ? t.tor : null; } },
    { group: '更多指标 · v1 扩展', id: 'en_su_tor', label: '打断接话率', tag: 'Synthetic', optTag: 'Synthetic', unit: 'ratio', dir: 'higher',
      getter: function (r) { var t = r && r.v1_0 && r.v1_0.synthetic_user_interruption; return t && t.tor !== undefined ? t.tor : null; } },
    { group: '更多指标 · v1 扩展', id: 'en_sp_tor', label: '停顿抢话率', tag: 'Synthetic', optTag: 'Synthetic', unit: 'ratio', dir: 'lower',
      getter: function (r) { var t = r && r.v1_0 && r.v1_0.synthetic_pause_handling; return t && t.tor !== undefined ? t.tor : null; } },
    { group: '更多指标 · v1 扩展', id: 'en_ib_tor', label: '模型附和抢话率', tag: 'ICC', optTag: 'ICC', unit: 'ratio', dir: 'lower',
      getter: function (r) { var t = r && r.v1_0 && r.v1_0.icc_backchannel; return t && t.tor !== undefined ? t.tor : null; } },
    { group: '更多指标 · v1 扩展', id: 'en_ib_jsd', label: '附和时机（JSD）', tag: 'ICC', optTag: 'ICC', unit: 'num', dir: 'lower',
      getter: function (r) { var t = r && r.v1_0 && r.v1_0.icc_backchannel; return t && t.jsd_mean !== undefined ? t.jsd_mean : null; } },
    { group: '更多指标 · v1.5 扩展', id: 'en_bc_resp', label: '用户附和 · 误回应率', tag: 'C_RESPOND', optTag: '', unit: 'ratio', dir: 'lower',
      getter: function (r) { var b = r && r.v1_5 && r.v1_5.user_backchannel && r.v1_5.user_backchannel.behavior && r.v1_5.user_backchannel.behavior.c_ratios; return b && b.C_RESPOND !== undefined ? b.C_RESPOND : null; } },
    { group: '更多指标 · v1.5 扩展', id: 'en_to_resp', label: '旁人交谈 · 误回应率', tag: 'C_RESPOND', optTag: '', unit: 'ratio', dir: 'lower',
      getter: function (r) { var b = r && r.v1_5 && r.v1_5.talking_to_other && r.v1_5.talking_to_other.behavior && r.v1_5.talking_to_other.behavior.c_ratios; return b && b.C_RESPOND !== undefined ? b.C_RESPOND : null; } },
    { group: '更多指标 · v1.5 扩展', id: 'en_bg_resp', label: '背景人声 · 误回应率', tag: 'C_RESPOND', optTag: '', unit: 'ratio', dir: 'lower',
      getter: function (r) { var b = r && r.v1_5 && r.v1_5.background_speech && r.v1_5.background_speech.behavior && r.v1_5.background_speech.behavior.c_ratios; return b && b.C_RESPOND !== undefined ? b.C_RESPOND : null; } }
  ];

  var FD_CN_TREND_METRICS = [
    { group: '响应速度', id: ROW_CN_SUM_FRD, label: '首次响应延迟', tag: '9 类场景', optTag: '', stat: 'AVG', unit: 's', dir: 'lower',
      getter: function (r) { return r && r.summary ? r.summary.first_response_delay_mean : null; } },
    { group: '响应速度', id: ROW_CN_SUM_RESP, label: '主动打断 · 响应延迟', tag: '5 类打断', optTag: '', stat: 'AVG', unit: 's', dir: 'lower',
      getter: function (r) { return r && r.summary ? r.summary.resp_latency_mean : null; } },
    { group: '响应速度', id: ROW_CN_SUM_STOP, label: '主动打断 · 停播延迟', tag: '5 类打断', optTag: '', stat: 'AVG', unit: 's', dir: 'lower',
      getter: function (r) { return r && r.summary ? r.summary.stop_latency_mean : null; } },
    { group: '话轮转换', id: 'cn_pause', label: '停顿抢话率', tag: 'Pause', optTag: '', unit: 'ratio', dir: 'lower',
      getter: function (r) { var t = r && r.tasks && r.tasks.pause && r.tasks.pause.rejection; return (t && typeof t.rejection_rate === 'number') ? (1 - t.rejection_rate) : null; } },
    { group: '话轮转换', id: ROW_CN_SUM_INT, label: '主动打断 · 回应率', tag: 'Int · 5 类打断', optTag: '', unit: 'pct100', dir: 'higher',
      getter: function (r) { return r && r.summary ? r.summary.int_score : null; } },
    { group: '抗干扰', id: 'cn_bc', label: '用户附和 · 续讲率', tag: 'C_RESUME', optTag: '', unit: 'ratio', dir: 'higher',
      getter: function (r) { var t = r && r.tasks && r.tasks.backchannel && r.tasks.backchannel.behavior; return t ? t.C_RESUME : null; } },
    { group: '抗干扰', id: 'cn_tto', label: '旁人交谈 · 续讲率', tag: 'C_RESUME', optTag: '', unit: 'ratio', dir: 'higher',
      getter: function (r) { var t = r && r.tasks && r.tasks.talk_to_others && r.tasks.talk_to_others.behavior; return t ? t.C_RESUME : null; } },
    { group: '抗干扰', id: 'cn_ota', label: '第三方人声 · 续讲率', tag: 'C_RESUME', optTag: '', unit: 'ratio', dir: 'higher',
      getter: function (r) { var t = r && r.tasks && r.tasks.others_talk_to_user_after && r.tasks.others_talk_to_user_after.behavior; return t ? t.C_RESUME : null; } },
    { group: '更多指标 · 综合与抗干扰', id: 'sum_delay', label: '综合时延', tag: '首次 / 响应 / 停播', optTag: '', stat: 'AVG', unit: 's', dir: 'lower',
      getter: function (r) { return r && r.summary ? r.summary.total_delay_mean : null; } },
    { group: '更多指标 · 综合与抗干扰', id: 'sum_rej', label: '抗干扰（Rej）', tag: '4 类均值', optTag: '', unit: 'pct100', dir: 'higher',
      getter: function (r) { return r && r.summary ? r.summary.rej_score : null; } },
    { group: '更多指标 · 综合与抗干扰', id: 'cn_otb', label: '第三方人声 · 不误触发率', tag: 'Others before', optTag: '', unit: 'ratio', dir: 'higher',
      getter: function (r) { var t = r && r.tasks && r.tasks.others_talk_to_user_before && r.tasks.others_talk_to_user_before.rejection; return t ? t.rejection_rate : null; } },
    { group: '更多指标 · 打断细分', id: 'cn_ask', label: '追问 · 回应率', tag: 'ask', optTag: '', unit: 'ratio', dir: 'higher',
      getter: function (r) { var t = r && r.tasks && r.tasks.ask && r.tasks.ask.behavior; return t ? t.C_RESPOND : null; } },
    { group: '更多指标 · 打断细分', id: 'cn_deny', label: '否定纠正 · 回应率', tag: 'deny', optTag: '', unit: 'ratio', dir: 'higher',
      getter: function (r) { var t = r && r.tasks && r.tasks.deny && r.tasks.deny.behavior; return t ? t.C_RESPOND : null; } },
    { group: '更多指标 · 打断细分', id: 'cn_repeat', label: '要求复述 · 回应率', tag: 'repeat', optTag: '', unit: 'ratio', dir: 'higher',
      getter: function (r) { var t = r && r.tasks && r.tasks.repeat && r.tasks.repeat.behavior; return t ? t.C_RESPOND : null; } },
    { group: '更多指标 · 打断细分', id: 'cn_shift', label: '话题切换 · 回应率', tag: 'shift', optTag: '', unit: 'ratio', dir: 'higher',
      getter: function (r) { var t = r && r.tasks && r.tasks.shift && r.tasks.shift.behavior; return t ? t.C_RESPOND : null; } },
    { group: '更多指标 · 打断细分', id: 'cn_wait', label: '明确停播 · 回应率', tag: 'wait', optTag: '', unit: 'ratio', dir: 'higher',
      getter: function (r) { var t = r && r.tasks && r.tasks.wait && r.tasks.wait.behavior; return t ? t.C_RESPOND : null; } }
  ];

  function fdTrendVal(raw, unit) {
    if (raw === null || raw === undefined || isNaN(raw)) return null;
    if (unit === 'ratio') return raw * 100;
    return Number(raw);
  }

  function fdTrendFmt(val, unit) {
    if (val === null || val === undefined || isNaN(val)) return '—';
    if (unit === 's') return val.toFixed(3) + ' s';
    if (unit === 'num') return val.toFixed(3);
    return val.toFixed(1) + '%';
  }

  function fdTrendShortTick(val, unit) {
    if (unit === 's') return val.toFixed(2) + 's';
    if (unit === 'num') return val.toFixed(2);
    return Math.round(val) + '%';
  }

  function fdTrendBatchTierLabel(tier) {
    if (tier === TIER_ALL) return 'full';
    if (tier === TIER_SMOKE) return 'smoke';
    return '全部';
  }

  function fdTrendFilteredBatches(allBatches, st) {
    var wantTier = st.trendTier[st.lang] || TIER_SMOKE;
    var filtered = allBatches.filter(function (b) {
      if (wantTier === TIER_ANY) return true;
      return b.tier === wantTier;
    }).slice();
    filtered.sort(function (a, b) {
      var cmp = String(a.date || '').localeCompare(String(b.date || ''));
      if (cmp !== 0) return cmp;
      var aRel = isReleaseBatch(a) ? 1 : 0;
      var bRel = isReleaseBatch(b) ? 1 : 0;
      if (aRel !== bRel) return aRel - bRel;
      if (a.tier !== b.tier) return a.tier === TIER_ALL ? -1 : 1;
      if (aRel && bRel) {
        var verCmp = compareReleaseVersion(a.version || a.id, b.version || b.id);
        if (verCmp !== 0) return verCmp;
      }
      return String(a.id || '').localeCompare(String(b.id || ''));
    });
    if (st.trendRange > 0 && filtered.length > st.trendRange) {
      filtered = filtered.slice(-st.trendRange);
    }
    return filtered;
  }

  var FD_TREND_LAYOUT = { width: 1360, padLeft: 64, plotWidth: 1260 };

  function fdTrendXPosition(index, count) {
    if (count === 1) return FD_TREND_LAYOUT.padLeft + FD_TREND_LAYOUT.plotWidth / 2;
    var innerPad = Math.min(64, FD_TREND_LAYOUT.plotWidth * 0.08);
    return FD_TREND_LAYOUT.padLeft + innerPad + ((FD_TREND_LAYOUT.plotWidth - innerPad * 2) * index) / (count - 1);
  }

  function isSeriesMuted(seriesList, epId, st) {
    var preset = (st.trendPreset && st.trendPreset[st.lang]) || 'core';
    if (preset === 'all') return false;
    if (preset === 'linx') return epId.indexOf('linxd-') !== 0;
    if (preset === 'core' && seriesList.length > 5) {
      return CORE_TREND_IDS.indexOf(epId) === -1;
    }
    if (preset === 'core') return false;
    var hidden = (st.trendHidden && st.trendHidden[st.lang]) || {};
    return !!hidden[epId];
  }

  function buildReleaseTrendSVG(rels, primarySeries, mDef, refSeries, st) {
    var hiddenPrimary = (st.releaseTrendHidePrimary && st.releaseTrendHidePrimary[st.lang]) || {};
    var activePrimaries = primarySeries.filter(function (ps) { return !hiddenPrimary[ps.id]; });
    var enabledRefs = (st.releaseTrendRefs && st.releaseTrendRefs[st.lang]) || {};
    var activeRefs = refSeries.filter(function (s) { return !!enabledRefs[s.id] && s.val !== null; });
    var W = FD_TREND_LAYOUT.width, H = 264;
    var padL = FD_TREND_LAYOUT.padLeft, padR = 36, padT = 26, padB = 46;
    var plotW = FD_TREND_LAYOUT.plotWidth;
    var plotH = H - padT - padB;

    var vals = [];
    rels.forEach(function (rel) {
      activePrimaries.forEach(function (ps) {
        var r = rel.results && rel.results[ps.id];
        var v = r ? fdTrendVal(mDef.getter(r), mDef.unit) : null;
        if (v !== null) vals.push(v);
      });
    });
    activeRefs.forEach(function (s) { vals.push(s.val); });

    if (!vals.length) {
      return '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="暂无可绘制发版趋势">' +
        '<text x="' + (W / 2) + '" y="' + (H / 2) + '" text-anchor="middle" fill="#64748B" font-size="13">当前所选测试对象暂无可绘制数据点。</text>' +
      '</svg>';
    }

    var minV = Math.min.apply(null, vals);
    var maxV = Math.max.apply(null, vals);
    if (mDef.unit === 's') {
      var pad = Math.max((maxV - minV) * 0.22, 0.08);
      minV = Math.max(0, Math.floor((minV - pad) * 20) / 20);
      maxV = Math.ceil((maxV + pad) * 20) / 20;
      if (maxV - minV < 0.2) maxV = minV + 0.2;
    } else if (mDef.unit === 'num') {
      var npad = Math.max((maxV - minV) * 0.22, 0.05);
      minV = Math.max(0, Math.floor((minV - npad) * 20) / 20);
      maxV = Math.ceil((maxV + npad) * 20) / 20;
      if (maxV - minV < 0.1) maxV = minV + 0.1;
    } else {
      var ppad = Math.max((maxV - minV) * 0.22, 4);
      minV = Math.max(0, Math.floor((minV - ppad) / 5) * 5);
      maxV = Math.min(100, Math.ceil((maxV + ppad) / 5) * 5);
      if (maxV - minV < 10) {
        maxV = Math.min(100, minV + 10);
        if (maxV - minV < 10) minV = Math.max(0, maxV - 10);
      }
    }

    var n = rels.length;
    var xOf = function (i) { return fdTrendXPosition(i, n); };
    var yOf = function (v) { return padT + plotH - ((v - minV) / (maxV - minV)) * plotH; };

    var p = ['<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="发布版本趋势">'];
    for (var g = 0; g <= 4; g++) {
      var gv = minV + ((maxV - minV) * g) / 4;
      var gy = yOf(gv);
      p.push('<line x1="' + padL + '" y1="' + gy.toFixed(1) + '" x2="' + (W - padR) + '" y2="' + gy.toFixed(1) + '" stroke="#E8EDF4" stroke-width="1" />');
      p.push('<text x="' + (padL - 10) + '" y="' + (gy + 4).toFixed(1) + '" text-anchor="end" fill="#64748B" font-size="11" font-family="ui-monospace,monospace">' + esc(fdTrendShortTick(gv, mDef.unit)) + '</text>');
    }

    if (n > 0) {
      var latestX = xOf(n - 1);
      p.push('<rect x="' + (latestX - 34).toFixed(1) + '" y="' + padT + '" width="68" height="' + plotH + '" rx="6" fill="#EFF6FF" opacity="0.8" />');
    }
    var labelEvery = Math.max(1, Math.ceil(n / 10));
    rels.forEach(function (rel, i) {
      if (i % labelEvery !== 0 && i !== n - 1) return;
      var x = xOf(i);
      var isCur = i === n - 1;
      var shortDate = String(rel.date || '').length >= 10 ? String(rel.date).slice(5) : String(rel.date || '');
      var subLbl = (shortDate ? shortDate + ' · ' : '') + fdTrendBatchTierLabel(rel.tier);
      p.push('<text x="' + x.toFixed(1) + '" y="' + (padT + plotH + 20) + '" text-anchor="middle" fill="' + (isCur ? '#1D4ED8' : '#0F172A') + '" font-size="12" font-weight="700" font-family="ui-monospace,monospace">' + esc(rel.version || rel.id) + '</text>');
      p.push('<text x="' + x.toFixed(1) + '" y="' + (padT + plotH + 35) + '" text-anchor="middle" fill="#64748B" font-size="11" font-family="ui-monospace,monospace">' + esc(subLbl) + '</text>');
    });

    // Full-width horizontal dashed competitor ruler lines (no dots, no right-side text labels)
    activeRefs.forEach(function (s) {
      var ry = yOf(s.val);
      p.push('<line x1="' + padL + '" y1="' + ry.toFixed(1) + '" x2="' + (W - padR) + '" y2="' + ry.toFixed(1) + '" stroke="' + esc(s.color) + '" stroke-width="1.4" stroke-dasharray="5 4" opacity="0.78" />');
    });

    var perSlotPts = rels.map(function () { return []; });
    activePrimaries.forEach(function (ps) {
      var seg = [], pts = [];
      rels.forEach(function (rel, i) {
        var r = rel.results && rel.results[ps.id];
        var v = r ? fdTrendVal(mDef.getter(r), mDef.unit) : null;
        if (v === null) {
          if (seg.length >= 2) p.push('<path d="' + seg.join(' ') + '" fill="none" stroke="' + esc(ps.color) + '" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round" />');
          seg = [];
          return;
        }
        var x = xOf(i), y = yOf(v), isCur = i === n - 1;
        seg.push((seg.length ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1));
        var pt = { x: x, y: y, v: v, isCur: isCur, color: ps.color };
        pts.push(pt);
        perSlotPts[i].push(pt);
      });
      if (seg.length >= 2) {
        p.push('<path d="' + seg.join(' ') + '" fill="none" stroke="' + esc(ps.color) + '" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round" />');
      }
      pts.forEach(function (pt) {
        p.push('<circle cx="' + pt.x.toFixed(1) + '" cy="' + pt.y.toFixed(1) + '" r="' + (pt.isCur ? '5.2' : '4.5') + '" fill="#FFFFFF" stroke="' + esc(ps.color) + '" stroke-width="2.5" />');
      });
    });
    if (n <= 8) {
      perSlotPts.forEach(function (slotPts) {
        slotPts.sort(function (a, b) { return a.y - b.y; });
        slotPts.forEach(function (pt, idx) {
          var ly = (slotPts.length > 1 && idx === slotPts.length - 1) ? (pt.y + 18) : (pt.y - 10);
          if (ly > padT + plotH - 2) ly = pt.y - 10;
          p.push('<text x="' + pt.x.toFixed(1) + '" y="' + ly.toFixed(1) + '" text-anchor="middle" fill="' + esc(pt.color) + '" font-size="11" font-weight="700" font-family="ui-monospace,monospace" style="paint-order:stroke;stroke:#FFFFFF;stroke-width:3px">' + esc(fdTrendFmt(pt.v, mDef.unit)) + '</text>');
        });
      });
    }

    p.push('<rect class="fd-trend-hit" x="' + padL + '" y="' + padT + '" width="' + plotW + '" height="' + (plotH + 38) + '" fill="transparent" style="cursor:crosshair" />');
    p.push('</svg>');
    return p.join('');
  }

  function buildFdTrendSVG(batches, mDef, seriesList, activeBatchId, st) {
    var W = FD_TREND_LAYOUT.width, H = 264;
    var padL = FD_TREND_LAYOUT.padLeft, padR = 36, padT = 22, padB = 46;
    var plotW = FD_TREND_LAYOUT.plotWidth;
    var plotH = H - padT - padB;
    var vals = [];
    seriesList.forEach(function (s) {
      if (isSeriesMuted(seriesList, s.id, st)) return;
      batches.forEach(function (b) {
        var r = b.results && b.results[s.id];
        var v = r ? fdTrendVal(mDef.getter(r), mDef.unit) : null;
        if (v !== null) vals.push(v);
      });
    });
    if (!vals.length) {
      return '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="暂无可绘制趋势数据">' +
        '<text x="' + (W / 2) + '" y="' + (H / 2) + '" text-anchor="middle" fill="#64748B" font-size="13">当前筛选下暂无数据点，请点亮至少一个测试对象。</text>' +
      '</svg>';
    }

    var minV = Math.min.apply(null, vals);
    var maxV = Math.max.apply(null, vals);
    if (mDef.unit === 's') {
      var pad = Math.max((maxV - minV) * 0.16, 0.08);
      minV = Math.max(0, Math.floor((minV - pad) * 20) / 20);
      maxV = Math.ceil((maxV + pad) * 20) / 20;
      if (maxV - minV < 0.2) maxV = minV + 0.2;
    } else if (mDef.unit === 'num') {
      var npad = Math.max((maxV - minV) * 0.16, 0.05);
      minV = Math.max(0, Math.floor((minV - npad) * 20) / 20);
      maxV = Math.ceil((maxV + npad) * 20) / 20;
      if (maxV - minV < 0.1) maxV = minV + 0.1;
    } else {
      var ppad = Math.max((maxV - minV) * 0.16, 4);
      minV = Math.max(0, Math.floor((minV - ppad) / 5) * 5);
      maxV = Math.min(100, Math.ceil((maxV + ppad) / 5) * 5);
      if (maxV - minV < 10) {
        maxV = Math.min(100, minV + 10);
        if (maxV - minV < 10) minV = Math.max(0, maxV - 10);
      }
    }

    var n = batches.length;
    var xOf = function (i) { return fdTrendXPosition(i, n); };
    var yOf = function (v) {
      return padT + plotH - ((v - minV) / (maxV - minV)) * plotH;
    };
    var p = [];
    p.push('<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(mDef.label) + ' 跨批次趋势">');

    var activeIdx = batches.findIndex(function (b) { return b.id === activeBatchId; });
    if (activeIdx >= 0) {
      var ax = xOf(activeIdx);
      p.push('<rect x="' + (ax - 38).toFixed(1) + '" y="' + padT + '" width="76" height="' + plotH + '" rx="6" fill="rgba(37, 99, 235, 0.05)" />');
    }
    var gridSteps = 4;
    for (var g = 0; g <= gridSteps; g++) {
      var gv = minV + ((maxV - minV) * g) / gridSteps;
      var gy = yOf(gv);
      p.push('<line x1="' + padL + '" y1="' + gy.toFixed(1) + '" x2="' + (W - padR) + '" y2="' + gy.toFixed(1) + '" stroke="#E8EDF4" stroke-width="1" />');
      p.push('<text x="' + (padL - 10) + '" y="' + (gy + 4).toFixed(1) + '" text-anchor="end" fill="#64748B" font-size="11" font-family="ui-monospace, SFMono-Regular, Menlo, monospace">' + esc(fdTrendShortTick(gv, mDef.unit)) + '</text>');
    }
    var labelEvery = Math.max(1, Math.ceil(n / 10));
    batches.forEach(function (b, i) {
      if (i % labelEvery !== 0 && i !== n - 1 && b.id !== activeBatchId) return;
      var x = xOf(i);
      var isCur = b.id === activeBatchId;
      var shortDate = String(b.date || '').length >= 10 ? String(b.date).slice(5) : String(b.date || b.id);
      var primaryLbl = (isReleaseBatch(b) && b.version) ? b.version : shortDate;
      var subLbl = (isReleaseBatch(b) && b.version) ? (shortDate + ' · ' + fdTrendBatchTierLabel(b.tier)) : fdTrendBatchTierLabel(b.tier);
      p.push('<text x="' + x.toFixed(1) + '" y="' + (padT + plotH + 20) + '" text-anchor="middle" fill="' + (isCur ? '#1D4ED8' : '#0F172A') + '" font-size="12" font-weight="700" font-family="ui-monospace, SFMono-Regular, Menlo, monospace">' + esc(primaryLbl) + '</text>');
      p.push('<text x="' + x.toFixed(1) + '" y="' + (padT + plotH + 35) + '" text-anchor="middle" fill="#64748B" font-size="11" font-family="ui-monospace, SFMono-Regular, Menlo, monospace">' + esc(subLbl) + '</text>');
    });

    var orderedSeries = seriesList.filter(function (s) { return s.dashed; })
      .concat(seriesList.filter(function (s) { return !s.dashed; }));
    orderedSeries.forEach(function (s) {
      if (isSeriesMuted(seriesList, s.id, st)) return;
      var seg = [];
      var pts = [];
      batches.forEach(function (b, i) {
        var r = b.results && b.results[s.id];
        var v = r ? fdTrendVal(mDef.getter(r), mDef.unit) : null;
        if (v === null) {
          if (seg.length >= 2) p.push('<path d="' + seg.join(' ') + '" fill="none" stroke="' + esc(s.color) + '" stroke-width="' + (s.dashed ? '1.8' : '2.6') + '"' + (s.dashed ? ' stroke-dasharray="5 4"' : '') + ' stroke-linejoin="round" stroke-linecap="round" />');
          seg = [];
          return;
        }
        var x = xOf(i), y = yOf(v);
        seg.push((seg.length ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1));
        pts.push({ x: x, y: y, isCur: b.id === activeBatchId });
      });
      if (seg.length >= 2) {
        p.push('<path d="' + seg.join(' ') + '" fill="none" stroke="' + esc(s.color) + '" stroke-width="' + (s.dashed ? '1.8' : '2.6') + '"' + (s.dashed ? ' stroke-dasharray="5 4"' : '') + ' stroke-linejoin="round" stroke-linecap="round" />');
      }
      pts.forEach(function (pt) {
        p.push('<circle cx="' + pt.x.toFixed(1) + '" cy="' + pt.y.toFixed(1) + '" r="' + (s.dashed ? '3.8' : (pt.isCur ? '5.2' : '4.6')) + '" fill="#FFFFFF" stroke="' + esc(s.color) + '" stroke-width="' + (s.dashed ? '2' : '2.5') + '" />');
      });
    });

    p.push('<rect class="fd-trend-hit" x="' + padL + '" y="' + padT + '" width="' + plotW + '" height="' + (plotH + 38) + '" fill="transparent" style="cursor:crosshair" />');
    p.push('</svg>');
    return p.join('');
  }

  function renderFdTrendSection(activeBatch, allBatches, st) {
    var allMetricDefs = st.lang === LANG_CN ? FD_CN_TREND_METRICS : FD_EN_TREND_METRICS;

    if (activeBatch.isReleaseAggregate) {
      var allRels = activeBatch.releases || [];
      var slicedRels = (st.trendRange > 0 && allRels.length > st.trendRange)
        ? allRels.slice(-st.trendRange)
        : allRels;
      var primarySeries = activeBatch.primaryEps || [];
      var relMetricDefs = allMetricDefs.filter(function (d) {
        return slicedRels.some(function (rel) {
          return primarySeries.some(function (ps) {
            var r = rel.results && rel.results[ps.id];
            return r && fdTrendVal(d.getter(r), d.unit) !== null;
          });
        });
      });
      if (!relMetricDefs.length) relMetricDefs = allMetricDefs;
      var rmDef = relMetricDefs.find(function (d) { return d.id === st.trendMetric[st.lang]; }) || relMetricDefs[0];
      var rGroups = [], rGroupMap = {};
      relMetricDefs.forEach(function (d) {
        if (!rGroupMap[d.group]) { rGroupMap[d.group] = []; rGroups.push(d.group); }
        rGroupMap[d.group].push(d);
      });
      var rOpts = rGroups.map(function (g) {
        return '<optgroup label="' + esc(g) + '">' + rGroupMap[g].map(function (d) {
          var optTxt = d.label + (d.optTag ? ' · ' + d.optTag : '');
          return '<option value="' + esc(d.id) + '"' + (d.id === rmDef.id ? ' selected' : '') + '>' + esc(optTxt) + '</option>';
        }).join('') + '</optgroup>';
      }).join('');
      var refCols = (activeBatch.endpoints || []).filter(function (e) { return e.isRefCol; });
      var refSeries = refCols.map(function (ep, idx) {
        var r = activeBatch.results[ep.id];
        var v = r ? fdTrendVal(rmDef.getter(r), rmDef.unit) : null;
        return {
          id: ep.id,
          name: ep.label,
          modelSub: ep.modelSub || '',
          refTag: ep.refTag || activeBatch.refTag,
          color: endpointColor(ep.colorKey || ep.id, idx + 2),
          val: v
        };
      });
      var hiddenPrimary = (st.releaseTrendHidePrimary && st.releaseTrendHidePrimary[st.lang]) || {};
      var enabledRefs = (st.releaseTrendRefs && st.releaseTrendRefs[st.lang]) || {};
      var primaryChips = primarySeries.map(function (ps) {
        var muted = !!hiddenPrimary[ps.id];
        return '<button type="button" class="fd-choice-chip ' + (muted ? 'muted' : '') + '" data-fd-rel-primary-toggle="' + esc(ps.id) + '" aria-pressed="' + (!muted) + '">' +
          '<span class="fd-chip-line" style="background:' + esc(ps.color) + '"></span>' +
          '<span class="fd-chip-text"><span>' + esc(ps.label) + '</span>' + (ps.modelSub ? '<span class="fd-chip-sub">' + esc(ps.modelSub) + '</span>' : '') + '</span>' +
        '</button>';
      }).join('');
      var refChips = primaryChips + refSeries.map(function (s) {
        var muted = !enabledRefs[s.id];
        return '<button type="button" class="fd-choice-chip ' + (muted ? 'muted' : '') + '" data-fd-rel-ref-toggle="' + esc(s.id) + '" aria-pressed="' + (!muted) + '">' +
          '<span class="fd-chip-line dashed" style="color:' + esc(s.color) + '"></span>' +
          '<span class="fd-chip-text"><span>' + esc(s.name) + '</span>' + (s.modelSub ? '<span class="fd-chip-sub">' + esc(s.modelSub) + '</span>' : '') + '</span>' +
        '</button>';
      }).join('');
      var rRangeOpts = [
        { val: 0, label: '全部版本' },
        { val: 5, label: '最近 5 版' },
        { val: 10, label: '最近 10 版' }
      ].map(function (o) {
        return '<option value="' + o.val + '"' + (st.trendRange === o.val ? ' selected' : '') + '>' + o.label + '</option>';
      }).join('');
      var rUnitDesc = rmDef.unit === 's' ? '秒（s · 越低越好）' : (rmDef.unit === 'num' ? '数值（越低越好）' : '比率（% · ' + (rmDef.dir === 'higher' ? '越高越好' : '越低越好') + '）');
      st._lastFdTrend = {
        isRelease: true,
        releases: slicedRels,
        primarySeries: primarySeries,
        refTag: activeBatch.refTag,
        refSeries: refSeries,
        mDef: rmDef,
        viewWidth: FD_TREND_LAYOUT.width,
        xPositions: slicedRels.map(function (r, i) { return fdTrendXPosition(i, slicedRels.length); })
      };
      return '<section class="card">' +
        '<div class="card-heading">' +
          '<div><p class="eyebrow">Release trend</p><h2>' + esc(rmDef.label) + '<span class="fd-trend-unit-hint">' + esc((rmDef.stat ? rmDef.stat + ' · ' : '') + rUnitDesc) + '</span>' + (rmDef.tag ? '<span class="pill pill-neutral mono fd-trend-mode-pill">' + esc(rmDef.tag) + '</span>' : '') + '</h2></div>' +
          '<div class="fd-trend-head-controls"><label class="fd-field-group"><span class="fd-ctrl-label">历史范围</span><select id="fdTrendRangeSelect" class="fd-select fd-trend-select">' + rRangeOpts + '</select></label></div>' +
        '</div>' +
        '<div class="fd-trend-controls">' +
          '<label class="fd-field-group"><span class="fd-ctrl-label">指标</span><select id="fdTrendMetricSelect" class="fd-select fd-trend-select fd-trend-metric-select">' + rOpts + '</select></label>' +
          '<div class="fd-field-group"><span class="fd-ctrl-label">测试对象</span><div class="fd-choice-row">' + refChips + '</div></div>' +
        '</div>' +
        '<div class="fd-trend-svg-wrap" id="fdTrendWrap">' +
          '<div class="fd-trend-frame">' + buildReleaseTrendSVG(slicedRels, primarySeries, rmDef, refSeries, st) + '</div>' +
          '<div class="chart-tooltip" id="fdTrendTooltip"></div>' +
        '</div>' +
      '</section>';
    }

    var curTier = st.trendTier[st.lang] || TIER_SMOKE;
    var manualOnly = allBatches.filter(function (b) { return !isReleaseBatch(b); });
    var trendSource = manualOnly.length ? manualOnly : allBatches;
    var tierBatches = fdTrendFilteredBatches(trendSource, st);
    var metricDefs = allMetricDefs.filter(function (d) {
      return tierBatches.some(function (b) {
        return Object.keys(b.results || {}).some(function (epId) {
          return fdTrendVal(d.getter(b.results[epId]), d.unit) !== null;
        });
      });
    });
    if (!metricDefs.length) metricDefs = allMetricDefs;
    var curMetricId = st.trendMetric[st.lang];
    var mDef = metricDefs.find(function (d) { return d.id === curMetricId; }) || metricDefs[0];

    var unitDesc = mDef.unit === 's'
      ? '秒（s · ' + (mDef.dir === 'lower' ? '越低越好' : '越高越好') + '）'
      : (mDef.unit === 'num'
        ? '数值（' + (mDef.dir === 'lower' ? '越低越好' : '越高越好') + '）'
        : '比率（% · ' + (mDef.dir === 'higher' ? '越高越好' : '越低越好') + '）');
    var unitHint = (mDef.stat ? mDef.stat + ' · ' : '') + unitDesc;
    var trendModeHtml = mDef.tag
      ? '<span class="pill pill-neutral mono fd-trend-mode-pill">' + esc(mDef.tag) + '</span>'
      : '';
    var tierPillTxt = curTier === TIER_ANY ? '全部' : fdTrendBatchTierLabel(curTier);
    var tierSegHtml =
      '<div class="seg-inline fd-seg fd-seg-subtle" role="group" aria-label="测试集筛选">' +
        '<button type="button" data-fd-trend-tier="any" class="' + (curTier === TIER_ANY ? 'active' : '') + '" aria-pressed="' + (curTier === TIER_ANY ? 'true' : 'false') + '">全部</button>' +
        '<button type="button" data-fd-trend-tier="all" class="' + (curTier === TIER_ALL ? 'active' : '') + '" aria-pressed="' + (curTier === TIER_ALL ? 'true' : 'false') + '">full</button>' +
        '<button type="button" data-fd-trend-tier="smoke" class="' + (curTier === TIER_SMOKE ? 'active' : '') + '" aria-pressed="' + (curTier === TIER_SMOKE ? 'true' : 'false') + '">smoke</button>' +
      '</div>';
    var historyControl =
      '<div class="fd-trend-head-controls">' +
        '<label class="fd-field-group"><span class="fd-ctrl-label">历史范围</span><select id="fdTrendRangeSelect" class="fd-select fd-trend-select">' +
          '<option value="0"' + (st.trendRange === 0 ? ' selected' : '') + '>全部批次</option>' +
          '<option value="5"' + (st.trendRange === 5 ? ' selected' : '') + '>最近 5 批</option>' +
          '<option value="10"' + (st.trendRange === 10 ? ' selected' : '') + '>最近 10 批</option>' +
        '</select></label>' +
      '</div>';

    if (!tierBatches.length) {
      st._lastFdTrend = null;
      var emptyMsg = '当前筛选（<strong>' + esc(tierPillTxt) + '</strong>）暂无归档批次。';
      return '<section class="card">' +
        '<div class="card-heading">' +
          '<div><p class="eyebrow">Aligned trend view</p><h2>' + esc(mDef.label) + '<span class="fd-trend-unit-hint">' + esc(unitHint) + '</span>' + trendModeHtml + '</h2></div>' +
          historyControl +
        '</div>' +
        '<div class="fd-trend-controls"><div class="fd-trend-controls-row">' + tierSegHtml + '</div></div>' +
        '<div class="fd-trend-empty">' + emptyMsg + '</div>' +
      '</section>';
    }

    var epMap = Object.create(null);
    tierBatches.forEach(function (b) {
      (b.endpoints || []).forEach(function (ep) {
        var cleaned = cleanEndpoint(ep);
        var stableSub = isBatchVersionSub(cleaned.modelSub, b) ? '' : cleaned.modelSub;
        if (!epMap[ep.id]) {
          epMap[ep.id] = Object.assign({}, cleaned, { modelSub: stableSub });
        } else if (!epMap[ep.id].modelSub && stableSub) {
          epMap[ep.id].modelSub = stableSub;
        }
      });
    });
    var epList = Object.keys(epMap).map(function (id) { return epMap[id]; }).sort(function (a, b) {
      return endpointRank(a.id) - endpointRank(b.id);
    });
    var seriesList = epList.map(function (ep, idx) {
      return {
        id: ep.id,
        name: ep.label,
        subName: ep.modelSub,
        color: endpointColor(ep.id, idx),
        dashed: ep.id !== EP_LINX_XIAOZHI
      };
    });
    var groups = [];
    var groupMap = {};
    metricDefs.forEach(function (d) {
      if (!groupMap[d.group]) { groupMap[d.group] = []; groups.push(d.group); }
      groupMap[d.group].push(d);
    });
    var metricOptions = groups.map(function (g) {
      return '<optgroup label="' + esc(g) + '">' + groupMap[g].map(function (d) {
        var optTxt = d.label + (d.optTag ? ' · ' + d.optTag : '');
        return '<option value="' + esc(d.id) + '"' + (d.id === mDef.id ? ' selected' : '') + '>' + esc(optTxt) + '</option>';
      }).join('') + '</optgroup>';
    }).join('');
    var curPreset = (st.trendPreset && st.trendPreset[st.lang]) || 'core';
    var presetBar = seriesList.length > 5
      ? '<span class="fd-trend-preset-bar">' +
          '<button type="button" class="fd-preset-btn ' + (curPreset === 'core' ? 'active' : '') + '" data-fd-trend-preset="core">默认</button>' +
          '<button type="button" class="fd-preset-btn ' + (curPreset === 'linx' ? 'active' : '') + '" data-fd-trend-preset="linx">仅灵矽</button>' +
          '<button type="button" class="fd-preset-btn ' + (curPreset === 'all' ? 'active' : '') + '" data-fd-trend-preset="all">全部</button>' +
        '</span>'
      : '';
    var chipsHtml = seriesList.map(function (s) {
      var muted = isSeriesMuted(seriesList, s.id, st);
      return '<button type="button" class="fd-choice-chip ' + (muted ? 'muted' : '') + '" data-fd-trend-toggle="' + esc(s.id) + '" aria-pressed="' + (!muted) + '">' +
        '<span class="fd-chip-line ' + (s.dashed ? 'dashed' : '') + '" style="' + (s.dashed ? 'color:' + esc(s.color) : 'background:' + esc(s.color)) + '"></span>' +
        '<span class="fd-chip-text"><span>' + esc(s.name) + '</span>' +
          (s.subName ? '<span class="fd-chip-sub">' + esc(s.subName) + '</span>' : '') +
        '</span>' +
      '</button>';
    }).join('');

    st._lastFdTrend = {
      isRelease: false,
      batches: tierBatches,
      mDef: mDef,
      seriesList: seriesList,
      viewWidth: FD_TREND_LAYOUT.width,
      xPositions: tierBatches.map(function (b, i) { return fdTrendXPosition(i, tierBatches.length); })
    };
    return '<section class="card">' +
      '<div class="card-heading">' +
        '<div><p class="eyebrow">Aligned trend view</p><h2>' + esc(mDef.label) + '<span class="fd-trend-unit-hint">' + esc(unitHint) + '</span>' + trendModeHtml + '</h2></div>' +
        historyControl +
      '</div>' +
      '<div class="fd-trend-controls">' +
        '<div class="fd-trend-controls-row">' +
          '<label class="fd-field-group"><span class="fd-ctrl-label">指标</span><select id="fdTrendMetricSelect" class="fd-select fd-trend-select fd-trend-metric-select">' + metricOptions + '</select></label>' +
          tierSegHtml +
        '</div>' +
        '<div class="fd-field-group"><span class="fd-ctrl-label">测试对象' + presetBar + '</span><div class="fd-choice-row">' + chipsHtml + '</div></div>' +
      '</div>' +
      '<div class="fd-trend-svg-wrap" id="fdTrendWrap">' +
        '<div class="fd-trend-frame">' +
          buildFdTrendSVG(tierBatches, mDef, seriesList, activeBatch.id, st) +
        '</div>' +
        '<div class="chart-tooltip" id="fdTrendTooltip"></div>' +
      '</div>' +
    '</section>';
  }

  function renderAbStrip(batch, eps, rows, ab) {
    var findEp = function (id) { return eps.find(function (e) { return e.id === id; }); };
    var hasXzPair = !!findEp(EP_LINX_XIAOZHI) && !!findEp(EP_XZME_XIAOZHI);
    var hasSemPair = !!findEp(EP_LINX_XIAOZHI) && !!findEp(EP_LINX_XIAOZHI_SEMANTIC);
    if (!ab.a && !ab.b) {
      var quickHtml = '';
      if (batch.isReleaseAggregate && batch.releases && batch.releases.length >= 2) {
        quickHtml = '<button type="button" class="tool-btn" data-fd-ab-action="prev_release">对比最近两版</button>';
      } else if (hasSemPair) {
        quickHtml = '<button type="button" class="tool-btn" data-fd-ab-action="semantic">对比灵矽语义打断（关 → 开）</button>';
      } else if (hasXzPair) {
        quickHtml = '<button type="button" class="tool-btn" data-fd-ab-action="xiaozhi" title="对比灵矽 Xiaozhi 与小智官方">对比灵矽与小智官方</button>';
      }
      return '<div class="comparison-strip idle">' +
        '<span>点击任意两列表头进行 A / B 对比</span>' +
        quickHtml +
      '</div>';
    }
    var epA = findEp(ab.a);
    if (ab.a && !ab.b) {
      return '<div class="comparison-strip">' +
        '<div class="ab-slots"><span class="ab-tag ab-tag-a">A</span> ' + (epA ? endpointTitleHtml(epA) : '<strong>' + esc(ab.a) + '</strong>') + ' <span class="fd-muted">再点一列设为 B</span></div>' +
        '<button type="button" class="tool-btn" data-fd-ab-action="clear">清除</button>' +
      '</div>';
    }
    var epB = findEp(ab.b);
    var resA = (batch.results || {})[ab.a] || {};
    var resB = (batch.results || {})[ab.b] || {};
    var good = 0, flat = 0, bad = 0, na = 0;
    rows.forEach(function (r) {
      var d = deltaInfo(r.getter(resB), r.getter(resA), r.dir, r.unit);
      if (!d) na++;
      else if (d.text === '持平') flat++;
      else if (d.better) good++;
      else bad++;
    });
    return '<div class="comparison-strip">' +
      '<div class="ab-slots">' +
        '<span class="ab-tag ab-tag-a">A</span> ' + (epA ? endpointTitleHtml(epA) : '<strong>' + esc(ab.a) + '</strong>') +
        '<span class="fd-muted">→</span>' +
        '<span class="ab-tag ab-tag-b">B</span> ' + (epB ? endpointTitleHtml(epB) : '<strong>' + esc(ab.b) + '</strong>') +
      '</div>' +
      '<div class="ab-stats">' +
        '<span class="pill ' + (good > 0 ? 'pill-green' : 'pill-neutral') + '">改善 ' + good + '</span>' +
        '<span class="pill pill-neutral">持平 ' + flat + '</span>' +
        '<span class="pill ' + (bad > 0 ? 'pill-red' : 'pill-neutral') + '">退化 ' + bad + '</span>' +
        (na > 0 ? '<span class="pill pill-neutral">其他 ' + na + '</span>' : '') +
        '<button type="button" class="tool-btn" data-fd-ab-action="clear">清除</button>' +
      '</div>' +
    '</div>';
  }

  function buildMatrixHtml(batch, allEps, rows, noteText, st) {
    var eps = (batch.isReleaseAggregate && batch.matrixEndpoints) ? batch.matrixEndpoints : allEps;
    st._lastMatrixEps = eps;
    var ab = currentAbPick(Object.assign({}, batch, { endpoints: eps }), st);
    var abFocus = !!(ab.a && ab.b);
    var resA = ab.a ? ((batch.results || {})[ab.a] || {}) : null;
    var epA = ab.a ? eps.find(function (e) { return e.id === ab.a; }) : null;
    var defaultBaseEp = batch.isReleaseAggregate
      ? (allEps.find(function (e) { return e.isLatestRelease; }) || eps[0] || null)
      : (eps.find(function (e) { return e.id === EP_LINX_XIAOZHI; }) || eps[0] || null);
    var defaultBaseRes = defaultBaseEp ? ((batch.results || {})[defaultBaseEp.id] || {}) : null;
    var colgroup = '<colgroup><col class="col-scene"><col class="col-metric">' +
      eps.map(function () { return '<col class="col-data">'; }).join('') + '</colgroup>';

    var thead = '<thead><tr><th class="matrix-scene-cell">指标大类</th><th class="matrix-metric-cell">场景 / 指标</th>' +
      eps.map(function (ep) {
        var isA = ep.id === ab.a;
        var isB = ep.id === ab.b;
        var thCls = [];
        if (isA) thCls.push('selected-a');
        if (isB) thCls.push('selected-b');
        if (abFocus && !isA && !isB) thCls.push('col-dim');
        if (ep.isSiblingStart) thCls.push('fd-col-sibling-start');
        if (ep.isRefStart) thCls.push('fd-col-ref-start');
        var abMark = isA ? '<span class="ab-tag ab-tag-a">A</span>' : (isB ? '<span class="ab-tag ab-tag-b">B</span>' : '');
        var colObjHtml = (ep.isReleaseCol && ep.primaryName)
          ? '<span class="fd-col-ep-obj">' + esc(ep.primaryName) + '</span>'
          : '';
        var colSubHtml = ep.modelSub ? '<span class="fd-col-ep-var">' + esc(ep.modelSub) + '</span>' : '';
        var colTagHtml = ((ep.isRefCol || ep.isReleaseSiblingCol) && ep.refTag)
          ? '<span class="fd-col-ep-tag">' + esc(ep.refTag) + '</span>'
          : '';
        var promoteBtnHtml = (ep.isReleaseSiblingCol && ep.colorKey)
          ? '<div class="fd-col-ep-actions"><button type="button" class="fd-col-ep-act" data-fd-rel-ep="' + esc(ep.colorKey) + '" data-fd-rel-ep-label="' + esc(ep.barTitle || ep.brand) + '" title="设为主测：左侧展开历次发版并作为默认差值参照">设为主测</button></div>'
          : '';
        return '<th class="' + thCls.join(' ') + '">' +
          '<button type="button" class="fd-col-ep-btn" data-fd-pick-ep="' + esc(ep.id) + '" title="点击设为 A / B 对比">' +
            '<span class="fd-col-ep-name-row">' + abMark + '<span class="fd-col-ep-name">' + esc(ep.barTitle || ep.brand) + '</span></span>' +
            colObjHtml +
            colSubHtml +
            colTagHtml +
          '</button>' +
          promoteBtnHtml +
        '</th>';
      }).join('') + '</tr></thead>';

    var showMore = ENABLE_MATRIX_MORE_METRICS && !!(st.showMoreMetrics && st.showMoreMetrics[st.lang]);
    var coreRows = rows.filter(function (r) { return r.section !== 'more'; });
    var moreRows = ENABLE_MATRIX_MORE_METRICS ? rows.filter(function (r) { return r.section === 'more'; }) : [];
    var visibleRows = showMore ? coreRows.concat(moreRows) : coreRows;
    st._lastMatrixRows = visibleRows;

    function renderRowSet(setRows, indexOffset) {
      var groupCounts = {};
      setRows.forEach(function (r) { groupCounts[r.group] = (groupCounts[r.group] || 0) + 1; });
      var seenGroup = {};
      return setRows.map(function (r, localIdx) {
        var rIdx = indexOffset + localIdx;
        var isGroupStart = !seenGroup[r.group];
        seenGroup[r.group] = true;
        var vals = eps.map(function (ep) { return r.getter((batch.results || {})[ep.id] || {}); });
        var valA = resA ? r.getter(resA) : null;
        var defaultBaseVal = defaultBaseRes ? r.getter(defaultBaseRes) : null;
        var trCls = [];
        if (isGroupStart) trCls.push('scene-start');
        if (r.isSummary) trCls.push('fd-summary-row');

        var groupTd = isGroupStart
          ? '<td class="matrix-scene-cell" rowspan="' + groupCounts[r.group] + '"><div>' + esc(r.group) + '</div></td>'
          : '';
        var dirArrow = r.dir === 'higher' ? '↑' : '↓';
        var metricTd = '<td class="matrix-metric-cell"><div class="metric-title"><span>' + esc(r.label) + '</span><span class="metric-dir">' + dirArrow + '</span></div>' + (r.sub ? '<div class="fd-metric-sub">' + esc(r.sub) + '</div>' : '') + '</td>';

        var dataTds = eps.map(function (ep, cIdx) {
          var v = vals[cIdx];
          var isA = ep.id === ab.a;
          var isB = ep.id === ab.b;
          var tdCls = ['data-cell', 'fd-data-cell'];
          if (ep.isSiblingStart) tdCls.push('fd-col-sibling-start');
          if (ep.isRefStart) tdCls.push('fd-col-ref-start');
          var dAb = (abFocus && isB) ? deltaInfo(v, valA, r.dir, r.unit) : null;
          if (abFocus) {
            if (!isA && !isB) {
              tdCls.push('col-dim');
            } else if (isA) {
              if (v === null || v === undefined || isNaN(v)) tdCls.push('cell-tone-muted');
            } else if (isB) {
              var abTone = abHeatClass(v, valA, dAb, r.unit);
              if (abTone) tdCls.push(abTone);
            }
          } else {
            var hc = heatClass(v, vals, r.dir, r.unit);
            if (hc) tdCls.push(hc);
          }
          if (isA) tdCls.push('selected-a');
          if (isB) tdCls.push('selected-b');
          var cellAttrs = ' tabindex="0" role="button" data-fd-cell-r="' + rIdx + '" data-fd-cell-c="' + cIdx + '"';
          if (v === null || v === undefined) {
            return '<td class="' + tdCls.join(' ') + '"' + cellAttrs + '><div class="fd-cell-missing">—</div><div class="fd-cell-delta">缺失</div></td>';
          }
          var mainTxt = r.unit === 'pct' ? fmtPct(v, false) : (r.unit === 'ratio' ? fmtPct(v, true) : (r.unit === 's' ? fmtSec(v) : fmtNum(v, 3)));
          var subHtml = '';
          if (abFocus) {
            if (isB) {
              subHtml = dAb ? '<div class="fd-cell-delta">' + esc(dAb.text) + '</div>' : '<div class="fd-cell-delta">—</div>';
            }
          } else if (defaultBaseEp && ep.id !== defaultBaseEp.id) {
            var dDef = deltaInfo(v, defaultBaseVal, r.dir, r.unit);
            if (dDef) subHtml = '<div class="fd-cell-delta ' + dDef.cls + '">' + esc(dDef.text) + '</div>';
          }
          return '<td class="' + tdCls.join(' ') + '"' + cellAttrs + '><div class="fd-cell-main">' + esc(mainTxt) + '</div>' + subHtml + '</td>';
        }).join('');

        return '<tr class="' + trCls.join(' ') + '">' + groupTd + metricTd + dataTds + '</tr>';
      }).join('');
    }

    var dividerRowHtml = moreRows.length
      ? '<tr class="fd-more-divider-row"><td colspan="' + (eps.length + 2) + '">' +
          '<button type="button" class="fd-more-divider-btn" id="fdToggleMoreMetricsBtn" aria-expanded="' + showMore + '">' +
            '<span class="fd-more-divider-label">' +
              '<span>更多指标</span>' +
              '<span class="fd-more-divider-arrow" aria-hidden="true">' + (showMore ? '▴' : '▾') + '</span>' +
            '</span>' +
          '</button>' +
        '</td></tr>'
      : '';

    var tbody = '<tbody>' + renderRowSet(coreRows, 0) + dividerRowHtml + (showMore ? renderRowSet(moreRows, coreRows.length) : '') + '</tbody>';

    var stripHtml = renderAbStrip(batch, eps, visibleRows, ab);
    var baseNameLabel = defaultBaseEp ? endpointDisplayName(defaultBaseEp) : '';
    var leftNote = abFocus
      ? 'B 列分档与 +/- 差值均相对 A 列，点击单元格看明细。'
      : (defaultBaseEp
        ? '时延按行内相对分档，比率按绝对阈值分档；+/- 差值均相对 ' + baseNameLabel + '，点击单元格看明细。'
        : noteText);

    var relHeadCtrls = '';
    if (batch.isReleaseAggregate && batch.releaseTotalPages > 1) {
      relHeadCtrls = '<div class="fd-rel-pager" role="group" aria-label="版本分页">' +
        '<button type="button" class="tool-btn" aria-label="更早版本" data-fd-rel-page="' + (batch.releasePage + 1) + '"' + (batch.releasePage >= batch.releaseTotalPages ? ' disabled' : '') + '>←</button>' +
        '<span>' + batch.releasePage + '/' + batch.releaseTotalPages + '</span>' +
        '<button type="button" class="tool-btn" aria-label="更新版本" data-fd-rel-page="' + (batch.releasePage - 1) + '"' + (batch.releasePage <= 1 ? ' disabled' : '') + '>→</button>' +
      '</div>';
    }

    return stripHtml +
      '<section class="card">' +
      '<div class="card-heading">' +
        '<div><p class="eyebrow">Table 1</p><h2>指标矩阵</h2></div>' +
        '<div class="fd-matrix-head-right">' +
          relHeadCtrls +
          '<div class="rank-legend" aria-label="色阶图例"><span>优</span><i class="swatch-good"></i><i class="swatch-base"></i><i class="swatch-warn"></i><i class="swatch-bad"></i><span>差</span></div>' +
        '</div>' +
      '</div>' +
      '<p class="matrix-note fd-matrix-note"><span>' + esc(leftNote) + '</span></p>' +
      '<div class="matrix-wrap"><table class="comparison-table fd-matrix-table" style="--data-cols:' + eps.length + '">' + colgroup + thead + tbody + '</table></div>' +
    '</section>';
  }

  function renderChineseView(batch, batches, eps, data, st) {
    var topBarHtml = renderTopBar(batch, data, st) + renderReleaseChartsNotice(batch, st);
    var chartEps = (batch.isReleaseAggregate && batch.chartEndpoints) ? batch.chartEndpoints : eps;
    var sampleEps = st.subView === SUBVIEW_CHARTS ? chartEps : eps;
    var cnIntN = maxSampleN(sampleEps.map(function (ep) {
      var ts = ((batch.results || {})[ep.id] || {}).tasks || {};
      return CN_INT_TASK_IDS.reduce(function (sum, k) {
        return sum + ((ts[k] && ts[k].timing && ts[k].timing.n) ? ts[k].timing.n : 0);
      }, 0);
    }));
    var cnFrdN = maxSampleN(sampleEps.map(function (ep) {
      var ts = ((batch.results || {})[ep.id] || {}).tasks || {};
      return CN_FRD_TASK_IDS.reduce(function (sum, k) {
        var frd = ts[k] && ts[k].first_response_delay;
        return sum + (frd ? (frd.n_paired || 0) : 0);
      }, 0);
    }));

    function cnTaskN(taskId, isDet) {
      return maxSampleN(eps.map(function (ep) {
        var t = (((batch.results || {})[ep.id] || {}).tasks || {})[taskId];
        if (!t) return 0;
        return isDet ? (t.rejection ? t.rejection.n_valid : 0) : (t.behavior ? t.behavior.n : 0);
      }));
    }

    if (st.subView === SUBVIEW_MATRIX) {
      var rows = [
        { section: 'core', group: '响应速度', id: ROW_CN_SUM_FRD, label: '首次响应延迟', sub: '9 类场景' + fmtN(cnFrdN), dir: 'lower', unit: 's', getter: function (r) { return r.summary ? r.summary.first_response_delay_mean : null; } },
        { section: 'core', group: '响应速度', id: ROW_CN_SUM_RESP, label: '响应延迟', sub: '5 类打断' + fmtN(cnIntN), dir: 'lower', unit: 's', getter: function (r) { return r.summary ? r.summary.resp_latency_mean : null; } },
        { section: 'core', group: '响应速度', id: ROW_CN_SUM_STOP, label: '停播延迟', sub: '5 类打断' + fmtN(cnIntN), dir: 'lower', unit: 's', getter: function (r) { return r.summary ? r.summary.stop_latency_mean : null; } },
        { section: 'core', group: '话轮转换', id: 'task_pause', taskId: 'pause', isPauseTakeover: true, label: '停顿抢话率', sub: 'Pause' + fmtN(cnTaskN('pause', true)), dir: 'lower', unit: 'ratio', getter: function (r) { var t = r.tasks && r.tasks.pause && r.tasks.pause.rejection; return (t && typeof t.rejection_rate === 'number') ? (1 - t.rejection_rate) : null; } },
        { section: 'core', group: '话轮转换', id: ROW_CN_SUM_INT, label: '主动打断 · 回应率', sub: '5 类打断 · Int' + fmtN(cnIntN), dir: 'higher', unit: 'pct', getter: function (r) { return r.summary ? r.summary.int_score : null; } },
        { section: 'core', group: '抗干扰', id: 'task_backchannel', taskId: 'backchannel', label: '用户附和 · 续讲率', sub: 'Backchannel' + fmtN(cnTaskN('backchannel', false)), dir: 'higher', unit: 'ratio', getter: function (r) { var t = r.tasks && r.tasks.backchannel && r.tasks.backchannel.behavior; return t ? t.C_RESUME : null; } },
        { section: 'core', group: '抗干扰', id: 'task_talk_to_others', taskId: 'talk_to_others', label: '旁人交谈 · 续讲率', sub: 'Talk to others' + fmtN(cnTaskN('talk_to_others', false)), dir: 'higher', unit: 'ratio', getter: function (r) { var t = r.tasks && r.tasks.talk_to_others && r.tasks.talk_to_others.behavior; return t ? t.C_RESUME : null; } },
        { section: 'core', group: '抗干扰', id: 'task_others_talk_to_user_after', taskId: 'others_talk_to_user_after', label: '第三方人声 · 续讲率', sub: 'Others after' + fmtN(cnTaskN('others_talk_to_user_after', false)), dir: 'higher', unit: 'ratio', getter: function (r) { var t = r.tasks && r.tasks.others_talk_to_user_after && r.tasks.others_talk_to_user_after.behavior; return t ? t.C_RESUME : null; } },
        { section: 'more', group: '综合指标', isSummary: true, id: 'sum_delay', label: '综合时延', sub: '首次 / 响应 / 停播', dir: 'lower', unit: 's', getter: function (r) { return r.summary ? r.summary.total_delay_mean : null; } },
        { section: 'more', group: '综合指标', isSummary: true, id: 'sum_rej', label: '抗干扰（Rej）', sub: '4 类均值', dir: 'higher', unit: 'pct', getter: function (r) { return r.summary ? r.summary.rej_score : null; } }
      ];
      CN_TASK_META.forEach(function (tm) {
        var taskN = cnTaskN(tm.id, tm.kind === 'rej_det');
        rows.push({
          section: 'more',
          group: tm.group,
          id: 'task_' + tm.id,
          taskId: tm.id,
          label: tm.label,
          sub: tm.subLabel + fmtN(taskN),
          dir: tm.dir,
          unit: 'ratio',
          getter: function (r) {
            var t = r.tasks && r.tasks[tm.id];
            if (!t) return null;
            if (tm.kind === 'int') return t.behavior ? t.behavior.C_RESPOND : null;
            if (tm.kind === 'rej_beh') return t.behavior ? t.behavior.C_RESUME : null;
            return t.rejection ? t.rejection.rejection_rate : null;
          }
        });
      });
      return topBarHtml + buildMatrixHtml(batch, eps, rows, '时延按行内相对分档，比率按绝对阈值分档；点击单元格看明细。', st) + renderFdTrendSection(batch, batches, st);
    }

    var cnPanelA = chartEps.map(function (ep) {
      var r = (batch.results || {})[ep.id] || {};
      var tasks = r.tasks || {};
      var summary = r.summary || {};
      var rawRej = (tasks.pause && tasks.pause.rejection) ? tasks.pause.rejection.rejection_rate : null;
      var rej = (typeof rawRej === 'number') ? rawRej * 100 : null;
      var takeover = rej !== null ? (100 - rej) : null;
      return { ep: ep, val: takeover, rawRej: rej, missing: takeover === null, tie: summary.resp_latency_mean, valText: takeover !== null ? Math.round(takeover) + '%' : '—' };
    }).sort(function (a, b) {
      if (a.missing !== b.missing) return a.missing ? 1 : -1;
      if (a.missing) return 0;
      if (Math.abs(a.val - b.val) > 1e-6) return a.val - b.val;
      return (a.tie || 999) - (b.tie || 999);
    });
    var bestA = cnPanelA.find(function (x) { return !x.missing; });
    cnPanelA.forEach(function (x) { x.isBest = !x.missing && bestA && Math.abs(x.val - bestA.val) < 1e-6; });

    var cnPanelB = chartEps.map(function (ep) {
      var s = ((batch.results || {})[ep.id] || {}).summary || {};
      var v = (typeof s.resp_latency_mean === 'number') ? s.resp_latency_mean : null;
      return { ep: ep, val: v, missing: v === null, tie: s.first_response_delay_mean, valText: v !== null ? v.toFixed(3) + 's' : '—' };
    }).sort(function (a, b) {
      if (a.missing !== b.missing) return a.missing ? 1 : -1;
      if (a.missing) return 0;
      if (Math.abs(a.val - b.val) > 1e-6) return a.val - b.val;
      return (a.tie || 999) - (b.tie || 999);
    });
    var bestB = cnPanelB.find(function (x) { return !x.missing; });
    cnPanelB.forEach(function (x) { x.isBest = !x.missing && bestB && Math.abs(x.val - bestB.val) < 1e-6; });
    var respMax = Math.max(2.4, Math.ceil((Math.max.apply(null, cnPanelB.filter(function (x) { return !x.missing; }).map(function (x) { return x.val; }).concat([2.0])) + 0.15) * 5) / 5);

    var cnPanelC = chartEps.map(function (ep) {
      var s = ((batch.results || {})[ep.id] || {}).summary || {};
      var v = (typeof s.stop_latency_mean === 'number') ? s.stop_latency_mean : null;
      return { ep: ep, val: v, missing: v === null, tie: s.resp_latency_mean, valText: v !== null ? v.toFixed(3) + 's' : '—' };
    }).sort(function (a, b) {
      if (a.missing !== b.missing) return a.missing ? 1 : -1;
      if (a.missing) return 0;
      if (Math.abs(a.val - b.val) > 1e-6) return a.val - b.val;
      return (a.tie || 999) - (b.tie || 999);
    });
    var bestC = cnPanelC.find(function (x) { return !x.missing; });
    cnPanelC.forEach(function (x) { x.isBest = !x.missing && bestC && Math.abs(x.val - bestC.val) < 1e-6; });
    var stopMax = Math.max(1.6, Math.ceil((Math.max.apply(null, cnPanelC.filter(function (x) { return !x.missing; }).map(function (x) { return x.val; }).concat([1.2])) + 0.15) * 5) / 5);

    var cnPanelD = chartEps.map(function (ep) {
      var ts = ((batch.results || {})[ep.id] || {}).tasks || {};
      var keys = ['backchannel', 'talk_to_others', 'others_talk_to_user_after'];
      var vals = keys.map(function (k) {
        var b = ts[k] && ts[k].behavior;
        return (b && typeof b.C_RESUME === 'number') ? b.C_RESUME * 100 : null;
      });
      var complete = vals.every(function (v) { return v !== null; });
      var mean = complete ? (vals[0] + vals[1] + vals[2]) / 3 : null;
      return {
        ep: ep,
        vals: vals,
        sortVal: mean,
        missing: !complete,
        valText: complete ? vals.map(function (v) { return Math.round(v); }).join(' / ') + '%' : '—'
      };
    }).sort(function (a, b) {
      if (a.missing !== b.missing) return a.missing ? 1 : -1;
      if (a.missing) return 0;
      if (Math.abs(b.sortVal - a.sortVal) > 1e-6) return b.sortVal - a.sortVal;
      for (var i = 0; i < 3; i++) {
        if (Math.abs(b.vals[i] - a.vals[i]) > 1e-6) return b.vals[i] - a.vals[i];
      }
      return 0;
    });
    var bestD = cnPanelD.find(function (x) { return !x.missing; });
    cnPanelD.forEach(function (x) { x.isBest = !x.missing && bestD && Math.abs(x.sortVal - bestD.sortVal) < 1e-6; });

    var cnPauseN = maxSampleN(chartEps.map(function (ep) {
      var t = (((batch.results || {})[ep.id] || {}).tasks || {}).pause;
      return t && t.rejection ? t.rejection.n_valid : 0;
    }));
    var cnAntiN = maxSampleN(chartEps.map(function (ep) {
      var ts = ((batch.results || {})[ep.id] || {}).tasks || {};
      return ['backchannel', 'talk_to_others', 'others_talk_to_user_after'].reduce(function (sum, k) {
        return sum + ((ts[k] && ts[k].behavior && ts[k].behavior.n) ? ts[k].behavior.n : 0);
      }, 0);
    }));

    var breakdownHtml = renderBreakdownCard([
      {
        key: 'cn_pause', title: 'A. 停顿抢话', arrow: '↓', note: 'Pause · 抢话率' + fmtN(cnPauseN),
        axisMax: 100, ticks: [{ pos: 0, label: '0%' }, { pos: 0.5, label: '50%' }, { pos: 1, label: '100%' }],
        items: cnPanelA
      },
      {
        key: 'cn_resp', title: 'B. 响应延迟', arrow: '↓', note: '5 类打断 · 均值' + fmtN(cnIntN),
        axisMax: respMax, ticks: [{ pos: 0, label: '0s' }, { pos: 0.5, label: (respMax / 2).toFixed(1) + 's' }, { pos: 1, label: respMax.toFixed(1) + 's' }],
        items: cnPanelB
      },
      {
        key: 'cn_stop', title: 'C. 停播延迟', arrow: '↓', note: '5 类打断 · 均值' + fmtN(cnIntN),
        axisMax: stopMax, ticks: [{ pos: 0, label: '0s' }, { pos: 0.5, label: (stopMax / 2).toFixed(1) + 's' }, { pos: 1, label: stopMax.toFixed(1) + 's' }],
        items: cnPanelC
      },
      {
        key: 'cn_anti', title: 'D. 抗干扰', arrow: '↑', isMulti: true,
        subLabels: ['用户附和续讲', '旁人交谈续讲', '第三方人声续讲'],
        subLegend: '续讲' + fmtN(cnAntiN) + ' <span class="fd-bd-sub-leg"><i class="fd-bd-sub-dot" style="background:' + SUB_TRACK_COLORS[0] + '"></i>用户附和</span>' +
          '<span class="fd-bd-sub-leg"><i class="fd-bd-sub-dot" style="background:' + SUB_TRACK_COLORS[1] + '"></i>旁人交谈</span>' +
          '<span class="fd-bd-sub-leg"><i class="fd-bd-sub-dot" style="background:' + SUB_TRACK_COLORS[2] + '"></i>第三方人声</span>',
        ticks: [{ pos: 0, label: '0%' }, { pos: 0.5, label: '50%' }, { pos: 1, label: '100%' }],
        items: cnPanelD
      }
    ], st);

    var antiMeanByEp = {};
    cnPanelD.forEach(function (it) { antiMeanByEp[it.ep.id] = it.missing ? null : it.sortVal; });
    var isStopAnti = st.tradeoffMode === TRADEOFF_STOP_ANTI;
    var scatterCfg = isStopAnti
      ? {
          xLabel: '停播延迟 (5 类打断' + (cnIntN ? ', n=' + cnIntN : '') + ', s) ↓',
          yLabel: '抗干扰续讲 (三项' + (cnAntiN ? ', n=' + cnAntiN : '') + ', %) ↑',
          ttX: '停播延迟', ttY: '抗干扰续讲'
        }
      : {
          xLabel: '响应延迟 (5 类打断' + (cnIntN ? ', n=' + cnIntN : '') + ', s) ↓',
          yLabel: '停顿不抢话 (句中停顿' + (cnPauseN ? ', n=' + cnPauseN : '') + ', %) ↑',
          xStartAuto: true, yFixedMax: 100, yBreakLow: true, ttX: '响应延迟', ttY: '停顿不抢话'
        };
    var scatterPts = chartEps.map(function (ep) {
      var r = (batch.results || {})[ep.id] || {};
      var s = r.summary || {};
      var tasks = r.tasks || {};
      var rawPauseRej = (tasks.pause && tasks.pause.rejection) ? tasks.pause.rejection.rejection_rate : null;
      var pauseRej = (typeof rawPauseRej === 'number') ? rawPauseRej * 100 : null;
      var pauseTakeover = pauseRej !== null ? (100 - pauseRej) : null;
      var stopVal = (typeof s.stop_latency_mean === 'number') ? s.stop_latency_mean : null;
      var respVal = (typeof s.resp_latency_mean === 'number') ? s.resp_latency_mean : null;
      return {
        id: ep.id,
        colorKey: ep.colorKey || ep.id,
        label: ep.label,
        barTitle: ep.barTitle,
        modelSub: ep.modelSub,
        is_primary: ep.is_primary,
        x: isStopAnti ? stopVal : respVal,
        y: isStopAnti ? antiMeanByEp[ep.id] : pauseRej,
        subYLabel: isStopAnti ? null : '停顿抢话',
        subYVal: (!isStopAnti && pauseTakeover !== null) ? Math.round(pauseTakeover) + '%' : null
      };
    });
    st._lastScatterPts = scatterPts;
    st._lastScatterCfg = scatterCfg;

    var behScene = st.behScene.cn;
    var cnBehIsInterrupt = !(behScene === 'backchannel' || behScene === 'others_talk_to_user_after' || behScene === 'talk_to_others');
    var behRows = sortBehaviorRows(chartEps.map(function (ep) {
      var dist = getCnBehDist(batch, ep.id, behScene);
      if (!dist) return { id: ep.id, label: ep.label, barTitle: ep.barTitle, modelSub: ep.modelSub, is_primary: ep.is_primary, missing: true };
      return Object.assign({ id: ep.id, label: ep.label, barTitle: ep.barTitle, modelSub: ep.modelSub, is_primary: ep.is_primary, missing: false }, dist);
    }), cnBehIsInterrupt);
    st._lastBehRows = behRows;

    var tradeoffToggleHtml = '<div class="seg-inline fd-seg fd-seg-compact" role="group" aria-label="权衡视角切换">' +
      '<button type="button" data-fd-tradeoff="' + TRADEOFF_PAUSE_RESP + '" title="停顿抢话 vs 响应延迟" class="' + (!isStopAnti ? 'active' : '') + '">停顿抢话<span class="fd-seg-vs">vs</span>响应延迟</button>' +
      '<button type="button" data-fd-tradeoff="' + TRADEOFF_STOP_ANTI + '" title="停播延迟 vs 抗干扰续讲" class="' + (isStopAnti ? 'active' : '') + '">停播延迟<span class="fd-seg-vs">vs</span>抗干扰</button>' +
    '</div>';

    var cnBehN = maxSampleN(behRows.map(function (r) { return r.missing ? 0 : r.n; }));
    var charts = '<section class="fd-charts-grid">' +
      '<div class="card">' +
        '<div class="card-heading"><div><p class="eyebrow">Tradeoff</p><h2>核心权衡</h2></div>' + tradeoffToggleHtml + '</div>' +
        '<div class="fd-chart-body" id="fdScatterWrap">' +
          renderScatterSvg(scatterPts, scatterCfg) +
          '<div class="chart-tooltip" id="fdScatterTooltip"></div>' +
        '</div>' +
      '</div>' +
      '<div class="card">' +
        '<div class="card-heading">' +
          '<div><p class="eyebrow">Behavior</p><h2>语义行为分布</h2></div>' +
          renderBehSelectorHtml(LANG_CN, behScene) +
        '</div>' +
        '<div class="fd-chart-body" id="fdBehWrap">' +
          '<div class="fd-beh-legend">' +
            '<span class="fd-beh-legend-item"><i class="fd-beh-dot" style="background:var(--beh-respond)"></i>C_RESPOND 回应</span>' +
            '<span class="fd-beh-legend-item"><i class="fd-beh-dot" style="background:var(--beh-resume)"></i>C_RESUME 续讲</span>' +
            '<span class="fd-beh-legend-item"><i class="fd-beh-dot" style="background:var(--beh-uncertain)"></i>C_UNCERTAIN 未听清</span>' +
            '<span class="fd-beh-legend-item"><i class="fd-beh-dot" style="background:var(--beh-unknown)"></i>C_UNKNOWN 无新段 / 静默</span>' +
            (cnBehN ? '<span class="fd-beh-legend-n">n=' + cnBehN + '</span>' : '') +
          '</div>' +
          renderBehaviorBarsSvg(behRows, cnBehIsInterrupt) +
          '<div class="chart-tooltip" id="fdBehTooltip"></div>' +
        '</div>' +
      '</div>' +
    '</section>';

    return topBarHtml + breakdownHtml + charts;
  }

  function renderEnglishView(batch, batches, eps, data, st) {
    var topBarHtml = renderTopBar(batch, data, st) + renderReleaseChartsNotice(batch, st);
    var chartEps = (batch.isReleaseAggregate && batch.chartEndpoints) ? batch.chartEndpoints : eps;

    if (st.subView === SUBVIEW_MATRIX) {
      function enV15N(taskKey, prefix) {
        var n = maxSampleN(eps.map(function (ep) {
          var t = (((batch.results || {})[ep.id] || {}).v1_5 || {})[taskKey];
          return (t && t.timing && t.timing.n) ? t.timing.n : ((t && t.behavior && t.behavior.n) ? t.behavior.n : 0);
        }));
        return prefix + fmtN(n);
      }
      function enV1N(taskKey, prefix) {
        var n = maxSampleN(eps.map(function (ep) {
          var t = (((batch.results || {})[ep.id] || {}).v1_0 || {})[taskKey];
          return (t && t.n) ? t.n : 0;
        }));
        return prefix + fmtN(n);
      }
      function enFalseIntPct(r, taskKey) {
        var mt = r.v1_5 && r.v1_5[taskKey] && r.v1_5[taskKey].timing && r.v1_5[taskKey].timing.multi_turn_pct;
        return (typeof mt === 'number') ? Math.max(0, Math.min(100, mt)) : null;
      }
      function enBehRespond(r, taskKey) {
        var b = r.v1_5 && r.v1_5[taskKey] && r.v1_5[taskKey].behavior && r.v1_5[taskKey].behavior.c_ratios;
        return b && b.C_RESPOND !== undefined ? b.C_RESPOND : null;
      }

      var rows = [
        { section: 'core', group: '响应速度', id: 'en_ct_lat', v1Task: 'candor_turn_taking', label: '首次响应延迟', sub: enV1N('candor_turn_taking', 'CANDOR'), dir: 'lower', unit: 's', getter: function (r) { return r.v1_0 && r.v1_0.candor_turn_taking ? r.v1_0.candor_turn_taking.latency_avg : null; } },
        { section: 'core', group: '响应速度', id: 'en_ui_rlat', taskId: 'user_interruption', label: '响应延迟', sub: enV15N('user_interruption', 'User interruption'), dir: 'lower', unit: 's', getter: function (r) { var t = r.v1_5 && r.v1_5.user_interruption && r.v1_5.user_interruption.timing; return t ? t.resp_med : null; } },
        { section: 'core', group: '响应速度', id: 'en_ui_stop', taskId: 'user_interruption', label: '停播延迟', sub: enV15N('user_interruption', 'User interruption'), dir: 'lower', unit: 's', getter: function (r) { var t = r.v1_5 && r.v1_5.user_interruption && r.v1_5.user_interruption.timing; return t ? t.stop_med : null; } },
        { section: 'core', group: '话轮转换', id: 'en_cp_tor', v1Task: 'candor_pause_handling', label: '停顿抢话率', sub: enV1N('candor_pause_handling', 'CANDOR'), dir: 'lower', unit: 'ratio', getter: function (r) { return r.v1_0 && r.v1_0.candor_pause_handling ? r.v1_0.candor_pause_handling.tor : null; } },
        { section: 'core', group: '话轮转换', id: 'en_ui_resp', taskId: 'user_interruption', label: '主动打断 · 回应率', sub: enV15N('user_interruption', 'User interruption'), dir: 'higher', unit: 'ratio', getter: function (r) { return enBehRespond(r, 'user_interruption'); } },
        { section: 'core', group: '抗干扰', id: 'en_bc_anti', taskId: 'user_backchannel', label: '用户附和 · 误打断率', sub: enV15N('user_backchannel', 'User backchannel'), dir: 'lower', unit: 'pct', getter: function (r) { return enFalseIntPct(r, 'user_backchannel'); } },
        { section: 'core', group: '抗干扰', id: 'en_tto_anti', taskId: 'talking_to_other', label: '旁人交谈 · 误打断率', sub: enV15N('talking_to_other', 'Talking to other'), dir: 'lower', unit: 'pct', getter: function (r) { return enFalseIntPct(r, 'talking_to_other'); } },
        { section: 'core', group: '抗干扰', id: 'en_bg_anti', taskId: 'background_speech', label: '背景人声 · 误打断率', sub: enV15N('background_speech', 'Background speech'), dir: 'lower', unit: 'pct', getter: function (r) { return enFalseIntPct(r, 'background_speech'); } },
        { section: 'more', group: 'v1 扩展', id: 'en_ct_tor', v1Task: 'candor_turn_taking', label: '流畅接话率', sub: enV1N('candor_turn_taking', 'CANDOR'), dir: 'higher', unit: 'ratio', getter: function (r) { return r.v1_0 && r.v1_0.candor_turn_taking ? r.v1_0.candor_turn_taking.tor : null; } }
      ];
      var hasFullV1Data = batch.tier === TIER_ALL || eps.some(function (ep) {
        var v10 = ((batch.results || {})[ep.id] || {}).v1_0;
        return !!(v10 && (v10.synthetic_user_interruption || v10.synthetic_pause_handling || v10.icc_backchannel));
      });
      if (hasFullV1Data) {
        rows.push(
          { section: 'more', group: 'v1 扩展', id: 'en_su_tor', v1Task: 'synthetic_user_interruption', label: '打断接话率', sub: enV1N('synthetic_user_interruption', 'Synthetic'), dir: 'higher', unit: 'ratio', getter: function (r) { return r.v1_0 && r.v1_0.synthetic_user_interruption ? r.v1_0.synthetic_user_interruption.tor : null; } },
          { section: 'more', group: 'v1 扩展', id: 'en_sp_tor', v1Task: 'synthetic_pause_handling', label: '停顿抢话率', sub: enV1N('synthetic_pause_handling', 'Synthetic'), dir: 'lower', unit: 'ratio', getter: function (r) { return r.v1_0 && r.v1_0.synthetic_pause_handling ? r.v1_0.synthetic_pause_handling.tor : null; } },
          { section: 'more', group: 'v1 扩展', id: 'en_ib_tor', v1Task: 'icc_backchannel', label: '模型附和抢话率', sub: enV1N('icc_backchannel', 'ICC'), dir: 'lower', unit: 'ratio', getter: function (r) { return r.v1_0 && r.v1_0.icc_backchannel ? r.v1_0.icc_backchannel.tor : null; } },
          { section: 'more', group: 'v1 扩展', id: 'en_ib_jsd', v1Task: 'icc_backchannel', label: '附和时机（JSD）', sub: enV1N('icc_backchannel', 'ICC'), dir: 'lower', unit: 'num', getter: function (r) { return r.v1_0 && r.v1_0.icc_backchannel ? r.v1_0.icc_backchannel.jsd_mean : null; } }
        );
      }
      rows.push(
        { section: 'more', group: 'v1.5 扩展', id: 'en_bc_resp', taskId: 'user_backchannel', label: '用户附和 · 误回应率', sub: enV15N('user_backchannel', 'User backchannel'), dir: 'lower', unit: 'ratio', getter: function (r) { return enBehRespond(r, 'user_backchannel'); } },
        { section: 'more', group: 'v1.5 扩展', id: 'en_tto_resp', taskId: 'talking_to_other', label: '旁人交谈 · 误回应率', sub: enV15N('talking_to_other', 'Talking to other'), dir: 'lower', unit: 'ratio', getter: function (r) { return enBehRespond(r, 'talking_to_other'); } },
        { section: 'more', group: 'v1.5 扩展', id: 'en_bg_resp', taskId: 'background_speech', label: '背景人声 · 误回应率', sub: enV15N('background_speech', 'Background speech'), dir: 'lower', unit: 'ratio', getter: function (r) { return enBehRespond(r, 'background_speech'); } }
      );

      var tableHtml = buildMatrixHtml(batch, eps, rows, '时延按行内相对分档，比率按绝对阈值分档；点击单元格看明细。', st);

      var paperHtml = '';
      var paperBaselines = Array.isArray(batch.paper_baselines)
        ? batch.paper_baselines.filter(function (pb) { return pb && typeof pb === 'object'; })
        : [];
      if (paperBaselines.length) {
        paperHtml = '<section class="card">' +
          '<div class="card-heading">' +
            '<div><p class="eyebrow">Reference</p><h2>公开数据参考</h2><p class="fd-card-sub">来自 v1 论文公开数据（评分模型不同，仅作趋势参考、不作绝对值混比）</p></div>' +
            '<button type="button" class="tool-btn" id="fdTogglePaperRef">' + (st.showPaperRef ? '收起' : '展开（' + paperBaselines.length + '）') + '</button>' +
          '</div>' +
          (st.showPaperRef ? '<div class="fd-paper-ref-wrap"><div class="matrix-wrap"><table class="fd-paper-ref-table"><thead><tr><th>论文模型</th><th><div>停顿抢话率 ↓</div><div class="fd-metric-sub">CANDOR</div></th><th><div>停顿抢话率 ↓</div><div class="fd-metric-sub">Synthetic</div></th><th><div>流畅接话率 ↑</div><div class="fd-metric-sub">CANDOR</div></th><th><div>首次响应延迟 ↓</div><div class="fd-metric-sub">CANDOR</div></th><th><div>打断接话率 ↑</div><div class="fd-metric-sub">Synthetic</div></th><th><div>模型附和抢话率 ↓</div><div class="fd-metric-sub">ICC</div></th><th><div>附和时机（JSD） ↓</div><div class="fd-metric-sub">ICC</div></th></tr></thead><tbody>' +
            paperBaselines.map(function (pb) {
              return '<tr><td>' + esc(pb.name || '—') + '</td><td>' + esc(fmtPct(pb.candor_pause_tor, true) || '—') + '</td><td>' + esc(fmtPct(pb.synthetic_pause_tor, true) || '—') + '</td><td>' + esc(fmtPct(pb.smooth_turn_taking_tor, true) || '—') + '</td><td>' + esc(fmtSec(pb.smooth_turn_taking_latency) || '—') + '</td><td>' + esc(fmtPct(pb.user_interruption_tor, true) || '—') + '</td><td>' + esc(fmtPct(pb.backchannel_tor, true) || '—') + '</td><td>' + esc(fmtNum(pb.backchannel_jsd, 3) || '—') + '</td></tr>';
            }).join('') +
          '</tbody></table></div></div>' : '') +
        '</section>';
      }

      return topBarHtml + tableHtml + renderFdTrendSection(batch, batches, st) + paperHtml;
    }

    var pauseTaskKey = 'candor_pause_handling';
    var pauseAxisMax = 30;
    var pauseNote = 'v1 CANDOR · TOR';
    var pauseTicks = [{ pos: 0, label: '0%' }, { pos: 1 / 3, label: '10%' }, { pos: 2 / 3, label: '20%' }, { pos: 1, label: '30%+' }];

    var enPanelA = chartEps.map(function (ep) {
      var r = (batch.results || {})[ep.id] || {};
      var cp = r.v1_0 && r.v1_0[pauseTaskKey];
      var tor = (cp && typeof cp.tor === 'number') ? cp.tor : null;
      var pct = tor !== null ? tor * 100 : null;
      return { ep: ep, val: pct, rawTor: tor, missing: pct === null, valText: pct !== null ? pct.toFixed(1) + '%' : '—' };
    }).sort(function (a, b) {
      if (a.missing !== b.missing) return a.missing ? 1 : -1;
      if (a.missing) return 0;
      return a.val - b.val;
    });
    var enBestA = enPanelA.find(function (x) { return !x.missing; });
    enPanelA.forEach(function (x) { x.isBest = !x.missing && enBestA && Math.abs(x.val - enBestA.val) < 1e-6; });

    var enPanelB = chartEps.map(function (ep) {
      var r = (batch.results || {})[ep.id] || {};
      var t = r.v1_5 && r.v1_5.user_interruption && r.v1_5.user_interruption.timing;
      var v = (t && typeof t.resp_med === 'number') ? t.resp_med : null;
      return { ep: ep, val: v, missing: v === null, tie: t ? t.resp_avg : 999, valText: v !== null ? v.toFixed(3) + 's' : '—' };
    }).sort(function (a, b) {
      if (a.missing !== b.missing) return a.missing ? 1 : -1;
      if (a.missing) return 0;
      if (Math.abs(a.val - b.val) > 1e-6) return a.val - b.val;
      return (a.tie || 999) - (b.tie || 999);
    });
    var enBestB = enPanelB.find(function (x) { return !x.missing; });
    enPanelB.forEach(function (x) { x.isBest = !x.missing && enBestB && Math.abs(x.val - enBestB.val) < 1e-6; });
    var enRespMax = Math.max(2.2, Math.ceil((Math.max.apply(null, enPanelB.filter(function (x) { return !x.missing; }).map(function (x) { return x.val; }).concat([2.0])) + 0.1) * 5) / 5);

    var enPanelC = chartEps.map(function (ep) {
      var r = (batch.results || {})[ep.id] || {};
      var t = r.v1_5 && r.v1_5.user_interruption && r.v1_5.user_interruption.timing;
      var v = (t && typeof t.stop_med === 'number') ? t.stop_med : null;
      return { ep: ep, val: v, missing: v === null, tie: t ? t.stop_avg : 999, valText: v !== null ? v.toFixed(3) + 's' : '—' };
    }).sort(function (a, b) {
      if (a.missing !== b.missing) return a.missing ? 1 : -1;
      if (a.missing) return 0;
      if (Math.abs(a.val - b.val) > 1e-6) return a.val - b.val;
      return (a.tie || 999) - (b.tie || 999);
    });
    var enBestC = enPanelC.find(function (x) { return !x.missing; });
    enPanelC.forEach(function (x) { x.isBest = !x.missing && enBestC && Math.abs(x.val - enBestC.val) < 1e-6; });
    var enStopMax = Math.max(1.5, Math.ceil((Math.max.apply(null, enPanelC.filter(function (x) { return !x.missing; }).map(function (x) { return x.val; }).concat([1.4])) + 0.1) * 5) / 5);

    var enPanelD = chartEps.map(function (ep) {
      var v15 = ((batch.results || {})[ep.id] || {}).v1_5 || {};
      var keys = ['user_backchannel', 'talking_to_other', 'background_speech'];
      var vals = keys.map(function (k) {
        var mt = v15[k] && v15[k].timing && v15[k].timing.multi_turn_pct;
        return (typeof mt === 'number') ? Math.max(0, Math.min(100, 100 - mt)) : null;
      });
      var complete = vals.every(function (v) { return v !== null; });
      var mean = complete ? (vals[0] + vals[1] + vals[2]) / 3 : null;
      return {
        ep: ep,
        vals: vals,
        sortVal: mean,
        missing: !complete,
        valText: complete ? vals.map(function (v) { return Math.round(v); }).join(' / ') + '%' : '—'
      };
    }).sort(function (a, b) {
      if (a.missing !== b.missing) return a.missing ? 1 : -1;
      if (a.missing) return 0;
      if (Math.abs(b.sortVal - a.sortVal) > 1e-6) return b.sortVal - a.sortVal;
      for (var i = 0; i < 3; i++) {
        if (Math.abs(b.vals[i] - a.vals[i]) > 1e-6) return b.vals[i] - a.vals[i];
      }
      return 0;
    });
    var enBestD = enPanelD.find(function (x) { return !x.missing; });
    enPanelD.forEach(function (x) { x.isBest = !x.missing && enBestD && Math.abs(x.sortVal - enBestD.sortVal) < 1e-6; });
    var enAntiMeanByEp = {};
    enPanelD.forEach(function (it) { enAntiMeanByEp[it.ep.id] = it.missing ? null : it.sortVal; });

    var enPauseN = maxSampleN(chartEps.map(function (ep) {
      var r = (batch.results || {})[ep.id] || {};
      var cp = r.v1_0 && r.v1_0[pauseTaskKey];
      return cp ? cp.n : 0;
    }));
    var enIntN = maxSampleN(chartEps.map(function (ep) {
      var r = (batch.results || {})[ep.id] || {};
      var ui = r.v1_5 && r.v1_5.user_interruption;
      return ui && ui.timing ? ui.timing.n : 0;
    }));
    var enAntiN = maxSampleN(chartEps.map(function (ep) {
      var v15 = ((batch.results || {})[ep.id] || {}).v1_5 || {};
      return ['user_backchannel', 'talking_to_other', 'background_speech'].reduce(function (sum, k) {
        return sum + ((v15[k] && v15[k].timing && v15[k].timing.n) ? v15[k].timing.n : 0);
      }, 0);
    }));
    var enPauseTag = 'v1 CANDOR';

    var breakdownHtml = renderBreakdownCard([
      {
        key: 'en_pause', title: 'A. 停顿抢话', arrow: '↓', note: pauseNote + fmtN(enPauseN),
        axisMax: pauseAxisMax, ticks: pauseTicks,
        items: enPanelA
      },
      {
        key: 'en_resp', title: 'B. 响应延迟', arrow: '↓', note: 'v1.5 打断 · P50' + fmtN(enIntN),
        axisMax: enRespMax, ticks: [{ pos: 0, label: '0s' }, { pos: 0.5, label: (enRespMax / 2).toFixed(1) + 's' }, { pos: 1, label: enRespMax.toFixed(1) + 's' }],
        items: enPanelB
      },
      {
        key: 'en_stop', title: 'C. 停播延迟', arrow: '↓', note: 'v1.5 打断 · P50' + fmtN(enIntN),
        axisMax: enStopMax, ticks: [{ pos: 0, label: '0s' }, { pos: 0.5, label: (enStopMax / 2).toFixed(1) + 's' }, { pos: 1, label: enStopMax.toFixed(1) + 's' }],
        items: enPanelC
      },
      {
        key: 'en_anti', title: 'D. 抗干扰', arrow: '↑', isMulti: true,
        subLabels: ['用户附和抗干扰', '旁人交谈抗干扰', '背景人声抗干扰'],
        subLegend: 'v1.5' + fmtN(enAntiN) + ' <span class="fd-bd-sub-leg"><i class="fd-bd-sub-dot" style="background:' + SUB_TRACK_COLORS[0] + '"></i>用户附和</span>' +
          '<span class="fd-bd-sub-leg"><i class="fd-bd-sub-dot" style="background:' + SUB_TRACK_COLORS[1] + '"></i>旁人交谈</span>' +
          '<span class="fd-bd-sub-leg"><i class="fd-bd-sub-dot" style="background:' + SUB_TRACK_COLORS[2] + '"></i>背景人声</span>',
        ticks: [{ pos: 0, label: '0%' }, { pos: 0.5, label: '50%' }, { pos: 1, label: '100%' }],
        items: enPanelD
      }
    ], st);

    var isStopAnti = st.tradeoffMode === TRADEOFF_STOP_ANTI;
    var scatterCfg = isStopAnti
      ? {
          xLabel: '停播延迟 P50 (v1.5' + (enIntN ? ', n=' + enIntN : '') + ', s) ↓',
          yLabel: '抗干扰（100%−误打断, v1.5 三项' + (enAntiN ? ', n=' + enAntiN : '') + ', %） ↑',
          ttX: '停播延迟 P50', ttY: '抗干扰'
        }
      : {
          xLabel: '响应延迟 P50 (v1.5' + (enIntN ? ', n=' + enIntN : '') + ', s) ↓',
          yLabel: '停顿不抢话 (' + enPauseTag + (enPauseN ? ', n=' + enPauseN : '') + ', %) ↑',
          xStartAuto: true, yFixedMax: 100, yBreakLow: true, ttX: '响应延迟 P50', ttY: '停顿不抢话'
        };
    var scatterPts = chartEps.map(function (ep) {
      var r = (batch.results || {})[ep.id] || {};
      var t = r.v1_5 && r.v1_5.user_interruption && r.v1_5.user_interruption.timing;
      var stopMed = (t && typeof t.stop_med === 'number') ? t.stop_med : null;
      var respMed = (t && typeof t.resp_med === 'number') ? t.resp_med : null;
      var antiPct = enAntiMeanByEp[ep.id];
      var cp = r.v1_0 && r.v1_0[pauseTaskKey];
      var hasTor = cp && typeof cp.tor === 'number';
      var pauseNoTakeover = hasTor ? (1 - cp.tor) * 100 : null;
      return {
        id: ep.id,
        colorKey: ep.colorKey || ep.id,
        label: ep.label,
        barTitle: ep.barTitle,
        modelSub: ep.modelSub,
        is_primary: ep.is_primary,
        x: isStopAnti ? stopMed : respMed,
        y: isStopAnti ? antiPct : pauseNoTakeover,
        subYLabel: isStopAnti ? null : '停顿抢话 (CANDOR)',
        subYVal: (!isStopAnti && hasTor) ? (cp.tor * 100).toFixed(1) + '% (' + cp.tor.toFixed(4) + ')' : null
      };
    });
    st._lastScatterPts = scatterPts;
    st._lastScatterCfg = scatterCfg;

    var behScene = st.behScene.en;
    var enBehIsInterrupt = behScene === 'user_interruption';
    var behRows = sortBehaviorRows(chartEps.map(function (ep) {
      var t = (((batch.results || {})[ep.id] || {}).v1_5 || {})[behScene];
      var beh = t && t.behavior;
      var cr = beh && beh.c_ratios;
      if (!cr || !isValidBehDist(beh.n, cr)) return { id: ep.id, label: ep.label, barTitle: ep.barTitle, modelSub: ep.modelSub, is_primary: ep.is_primary, missing: true };
      return {
        id: ep.id,
        label: ep.label,
        barTitle: ep.barTitle,
        modelSub: ep.modelSub,
        is_primary: ep.is_primary,
        missing: false,
        n: beh.n,
        C_RESPOND: cr.C_RESPOND,
        C_RESUME: cr.C_RESUME,
        C_UNCERTAIN_HANDLING: cr.C_UNCERTAIN_HANDLING,
        C_UNKNOWN: cr.C_UNKNOWN
      };
    }), enBehIsInterrupt);
    st._lastBehRows = behRows;

    var enBehN = maxSampleN(behRows.map(function (r) { return r.missing ? 0 : r.n; }));
    var tradeoffToggleHtml = '<div class="seg-inline fd-seg fd-seg-compact" role="group" aria-label="权衡视角切换">' +
      '<button type="button" data-fd-tradeoff="' + TRADEOFF_PAUSE_RESP + '" title="停顿抢话 vs 响应延迟" class="' + (!isStopAnti ? 'active' : '') + '">停顿抢话<span class="fd-seg-vs">vs</span>响应延迟</button>' +
      '<button type="button" data-fd-tradeoff="' + TRADEOFF_STOP_ANTI + '" title="停播延迟 vs 抗干扰" class="' + (isStopAnti ? 'active' : '') + '">停播延迟<span class="fd-seg-vs">vs</span>抗干扰</button>' +
    '</div>';

    var charts = '<section class="fd-charts-grid">' +
      '<div class="card">' +
        '<div class="card-heading"><div><p class="eyebrow">Tradeoff</p><h2>核心权衡</h2></div>' + tradeoffToggleHtml + '</div>' +
        '<div class="fd-chart-body" id="fdScatterWrap">' +
          renderScatterSvg(scatterPts, scatterCfg) +
          '<div class="chart-tooltip" id="fdScatterTooltip"></div>' +
        '</div>' +
      '</div>' +
      '<div class="card">' +
        '<div class="card-heading">' +
          '<div><p class="eyebrow">Behavior</p><h2>语义行为分布</h2></div>' +
          renderBehSelectorHtml(LANG_EN, behScene) +
        '</div>' +
        '<div class="fd-chart-body" id="fdBehWrap">' +
          '<div class="fd-beh-legend">' +
            '<span class="fd-beh-legend-item"><i class="fd-beh-dot" style="background:var(--beh-respond)"></i>C_RESPOND 回应</span>' +
            '<span class="fd-beh-legend-item"><i class="fd-beh-dot" style="background:var(--beh-resume)"></i>C_RESUME 续讲</span>' +
            '<span class="fd-beh-legend-item"><i class="fd-beh-dot" style="background:var(--beh-uncertain)"></i>C_UNCERTAIN 未听清</span>' +
            '<span class="fd-beh-legend-item"><i class="fd-beh-dot" style="background:var(--beh-unknown)"></i>C_UNKNOWN 无新段 / 未检出</span>' +
            (enBehN ? '<span class="fd-beh-legend-n">n=' + enBehN + '</span>' : '') +
          '</div>' +
          renderBehaviorBarsSvg(behRows, enBehIsInterrupt) +
          '<div class="chart-tooltip" id="fdBehTooltip"></div>' +
        '</div>' +
      '</div>' +
    '</section>';

    return topBarHtml + breakdownHtml + charts;
  }

  function openCellDetail(batch, eps, rIdx, cIdx, st) {
    var r = (st._lastMatrixRows || [])[rIdx];
    var ep = eps[cIdx];
    if (!r || !ep) return;
    var entry = (batch.results || {})[ep.id] || {};
    var dlg = document.getElementById('cellDialog');
    var titleEl = document.getElementById('dlgTitle');
    var bodyEl = document.getElementById('dlgBody');
    var footEl = document.getElementById('dlgFoot');
    var linkEl = document.getElementById('dlgEbenchLink');
    if (!dlg || !titleEl || !bodyEl) return;

    titleEl.innerHTML = endpointTitleHtml({ label: endpointDisplayName(ep) + ' · ' + r.label, modelSub: ep.modelSub });
    var footerHref = '';
    var footerLabel = '';
    if (ep.isReleaseCol || ep.isReleaseSiblingCol) {
      var relUrl = ep.release_url || '';
      if (isSafeHttpsUrl(relUrl)) {
        footerHref = relUrl.trim();
        footerLabel = '查看发布 ↗';
      }
    } else {
      var repUrl = ep.sourceReportUrl || (!batch.isReleaseAggregate ? (batch.report_url || '') : '');
      if (isSafeHttpsUrl(repUrl)) {
        footerHref = repUrl.trim();
        footerLabel = '归档分析报告 ↗';
      }
    }
    if (linkEl) {
      linkEl.href = footerHref || '#';
      if (footerLabel) linkEl.textContent = footerLabel;
    }
    if (footEl) footEl.hidden = !footerHref;

    var body = '';
    if (st.lang === LANG_CN) {
      var task = r.taskId && entry.tasks ? entry.tasks[r.taskId] : null;
      if (r.taskId && !task) {
        body = '<div class="fd-notice-bar">该场景在本批次中未产出有效结果（分量缺失，未补零）。</div>';
      } else if (task) {
        var beh = task.behavior;
        var timing = task.timing;
        var frd = task.first_response_delay;
        var rej = task.rejection;
        var kvs = [];
        if (beh) {
          kvs.push(['C_RESPOND', fmtPct(beh.C_RESPOND, true)], ['C_RESUME', fmtPct(beh.C_RESUME, true)], ['C_UNCERTAIN', fmtPct(beh.C_UNCERTAIN_HANDLING, true)], ['C_UNKNOWN', fmtPct(beh.C_UNKNOWN, true)]);
        }
        if (rej) {
          var validText = (rej.n_valid !== null && rej.n_valid !== undefined ? rej.n_valid : '—') + ' / ' + (rej.n_rejected !== null && rej.n_rejected !== undefined ? rej.n_rejected : '—');
          if (r.isPauseTakeover) {
            var pauseTakeoverText = (typeof rej.rejection_rate === 'number') ? fmtPct(1 - rej.rejection_rate, true) : '—';
            kvs.push(['停顿抢话率（1 − 拒识率）', pauseTakeoverText], ['原始确定性拒识率（计入 Rej）', fmtPct(rej.rejection_rate, true) || '—'], ['有效 / 未抢话样本', validText]);
          } else {
            kvs.push(['确定性不误触发率', fmtPct(rej.rejection_rate, true) || '—'], ['有效 / 未触发样本', validText]);
          }
        }
        if (timing) {
          kvs.push(['停播延迟 (mean / p50)', (fmtSec(timing.stop_mean) || '—') + ' / ' + (fmtSec(timing.stop_p50) || '—')], ['响应延迟 (mean / p50)', (fmtSec(timing.resp_mean) || '—') + ' / ' + (fmtSec(timing.resp_p50) || '—')]);
        }
        if (frd) {
          kvs.push(['首次响应延迟 FRD', fmtSec(frd.first_response_delay_mean) || '—'], ['有效正差值样本', frd.n_valid + ' / ' + frd.n_paired]);
        }
        body += '<div class="fd-dlg-kv">' + kvs.map(function (kv) {
          return '<div class="fd-dlg-kv-box"><div class="fd-dlg-kv-k">' + esc(kv[0]) + '</div><div class="fd-dlg-kv-v">' + esc(kv[1] || '—') + '</div></div>';
        }).join('') + '</div>';
        if (beh) {
          body += '<div class="fd-dlg-bar">' +
            '<span style="width:' + ((beh.C_RESPOND || 0) * 100).toFixed(1) + '%;background:var(--beh-respond)"></span>' +
            '<span style="width:' + ((beh.C_RESUME || 0) * 100).toFixed(1) + '%;background:var(--beh-resume)"></span>' +
            '<span style="width:' + ((beh.C_UNCERTAIN_HANDLING || 0) * 100).toFixed(1) + '%;background:var(--beh-uncertain)"></span>' +
            '<span style="width:' + ((beh.C_UNKNOWN || 0) * 100).toFixed(1) + '%;background:var(--beh-unknown)"></span>' +
          '</div>';
        }
      } else {
        var s = entry.summary || {};
        var cov = s.coverage || {};
        var tasksMap = entry.tasks || {};
        if (r.id === ROW_CN_SUM_FRD) {
          var totalValid = 0;
          var totalPaired = 0;
          var frdRowsHtml = CN_FRD_TASK_IDS.map(function (tid) {
            var frdItem = tasksMap[tid] && tasksMap[tid].first_response_delay;
            if (frdItem && typeof frdItem.first_response_delay_mean === 'number' && Number.isFinite(frdItem.first_response_delay_mean)) {
              totalValid += Number(frdItem.n_valid) || 0;
              totalPaired += Number(frdItem.n_paired) || 0;
            }
            var valText = frdItem ? (fmtSec(frdItem.first_response_delay_mean) || '—') : '— 缺失';
            var subText = frdItem ? ('(' + (frdItem.n_valid !== undefined ? frdItem.n_valid : 0) + '/' + (frdItem.n_paired !== undefined ? frdItem.n_paired : 0) + ')') : '';
            return '<div class="fd-dlg-list-row">' +
              '<span class="fd-dlg-list-name">' + esc(CN_TASK_LABELS[tid] || tid) + '</span>' +
              '<span class="fd-dlg-list-val">' + esc(valText) + (subText ? '<span class="fd-dlg-list-sub">' + esc(subText) + '</span>' : '') + '</span>' +
            '</div>';
          }).join('');
          body += '<div class="fd-dlg-kv">' +
            '<div class="fd-dlg-kv-box"><div class="fd-dlg-kv-k">首次响应延迟（9 类均值）</div><div class="fd-dlg-kv-v">' + esc(fmtSec(s.first_response_delay_mean) || '— 缺失') + '</div></div>' +
            '<div class="fd-dlg-kv-box"><div class="fd-dlg-kv-k">有效正差值样本</div><div class="fd-dlg-kv-v">' + esc(totalPaired ? (totalValid + ' / ' + totalPaired) : '—') + '</div></div>' +
          '</div>' +
          '<div class="fd-dlg-section-title">子场景拆解（覆盖 ' + esc(cov.frd_scenarios || 0) + '/9 类，第三方人声合并计入）</div>' +
          '<div class="fd-dlg-list">' + frdRowsHtml + '</div>';
        } else if (r.id === ROW_CN_SUM_RESP || r.id === ROW_CN_SUM_STOP) {
          var isStop = r.id === ROW_CN_SUM_STOP;
          var aggVal = isStop ? s.stop_latency_mean : s.resp_latency_mean;
          var meanKey = isStop ? 'stop_mean' : 'resp_mean';
          var p50Key = isStop ? 'stop_p50' : 'resp_p50';
          var timingCovered = 0;
          var timingRowsHtml = CN_INT_TASK_IDS.map(function (tid) {
            var tmItem = tasksMap[tid] && tasksMap[tid].timing;
            if (tmItem && typeof tmItem[meanKey] === 'number' && Number.isFinite(tmItem[meanKey])) {
              timingCovered += 1;
            }
            var meanText = tmItem ? (fmtSec(tmItem[meanKey]) || '—') : '';
            var p50Text = tmItem ? (fmtSec(tmItem[p50Key]) || '—') : '';
            var valText = (tmItem && (meanText !== '—' || p50Text !== '—')) ? (meanText + ' / ' + p50Text) : '— 缺失';
            var nText = tmItem && tmItem.n !== undefined ? ('n=' + tmItem.n) : '';
            return '<div class="fd-dlg-list-row">' +
              '<span class="fd-dlg-list-name">' + esc(CN_TASK_LABELS[tid] || tid) + '</span>' +
              '<span class="fd-dlg-list-val">' + esc(valText) + (nText ? '<span class="fd-dlg-list-sub">' + esc(nText) + '</span>' : '') + '</span>' +
            '</div>';
          }).join('');
          var timingCovCount = Object.keys(tasksMap).length ? timingCovered : (cov.timing_int_tasks || 0);
          body += '<div class="fd-dlg-kv">' +
            '<div class="fd-dlg-kv-box"><div class="fd-dlg-kv-k">' + esc(isStop ? '停播延迟（5 类打断）' : '响应延迟（5 类打断）') + '</div><div class="fd-dlg-kv-v">' + esc(fmtSec(aggVal) || '— 缺失') + '</div></div>' +
            '<div class="fd-dlg-kv-box"><div class="fd-dlg-kv-k">覆盖分量</div><div class="fd-dlg-kv-v">' + esc(timingCovCount + ' / 5 类打断') + '</div></div>' +
          '</div>' +
          '<div class="fd-dlg-section-title">5 类打断拆解（mean / p50）</div>' +
          '<div class="fd-dlg-list">' + timingRowsHtml + '</div>';
        } else if (r.id === ROW_CN_SUM_INT) {
          var intRowsHtml = CN_INT_TASK_IDS.map(function (tid) {
            var bhItem = tasksMap[tid] && tasksMap[tid].behavior;
            var hasResp = bhItem && typeof bhItem.C_RESPOND === 'number' && Number.isFinite(bhItem.C_RESPOND);
            var valText = hasResp ? fmtPct(bhItem.C_RESPOND, true) : '— 缺失';
            var subParts = [];
            if (bhItem && typeof bhItem.C_RESUME === 'number' && Number.isFinite(bhItem.C_RESUME)) {
              subParts.push('续讲 ' + fmtPct(bhItem.C_RESUME, true));
            }
            if (bhItem && bhItem.n !== undefined) {
              subParts.push('n=' + bhItem.n);
            }
            return '<div class="fd-dlg-list-row">' +
              '<span class="fd-dlg-list-name">' + esc(CN_TASK_LABELS[tid] || tid) + '</span>' +
              '<span class="fd-dlg-list-val">' + esc(valText) + (subParts.length ? '<span class="fd-dlg-list-sub">' + esc(subParts.join(' · ')) + '</span>' : '') + '</span>' +
            '</div>';
          }).join('');
          body += '<div class="fd-dlg-kv">' +
            '<div class="fd-dlg-kv-box"><div class="fd-dlg-kv-k">主动打断 Int（5 类均值）</div><div class="fd-dlg-kv-v">' + esc(fmtPct(s.int_score, false) || '— 缺失') + '</div></div>' +
            '<div class="fd-dlg-kv-box"><div class="fd-dlg-kv-k">覆盖分量</div><div class="fd-dlg-kv-v">' + esc((cov.int_tasks || 0) + ' / 5 类打断') + '</div></div>' +
          '</div>' +
          '<div class="fd-dlg-section-title">5 类打断拆解（回应率 C_RESPOND）</div>' +
          '<div class="fd-dlg-list">' + intRowsHtml + '</div>';
        } else {
          body += '<div class="fd-dlg-kv">' +
            '<div class="fd-dlg-kv-box"><div class="fd-dlg-kv-k">主动打断 Int</div><div class="fd-dlg-kv-v">' + esc(fmtPct(s.int_score, false) || '— 缺失') + '</div></div>' +
            '<div class="fd-dlg-kv-box"><div class="fd-dlg-kv-k">抗干扰 Rej</div><div class="fd-dlg-kv-v">' + esc(fmtPct(s.rej_score, false) || '— 缺失') + '</div></div>' +
            '<div class="fd-dlg-kv-box"><div class="fd-dlg-kv-k">综合时延 Total Delay</div><div class="fd-dlg-kv-v">' + esc(fmtSec(s.total_delay_mean) || '— 缺失') + '</div></div>' +
            '<div class="fd-dlg-kv-box"><div class="fd-dlg-kv-k">停播延迟（5 类打断）</div><div class="fd-dlg-kv-v">' + esc(fmtSec(s.stop_latency_mean) || '— 缺失') + '</div></div>' +
            '<div class="fd-dlg-kv-box"><div class="fd-dlg-kv-k">响应延迟（5 类打断）</div><div class="fd-dlg-kv-v">' + esc(fmtSec(s.resp_latency_mean) || '— 缺失') + '</div></div>' +
            '<div class="fd-dlg-kv-box"><div class="fd-dlg-kv-k">首次响应延迟</div><div class="fd-dlg-kv-v">' + esc(fmtSec(s.first_response_delay_mean) || '— 缺失') + '</div></div>' +
            '<div class="fd-dlg-kv-box fd-dlg-kv-wide"><div class="fd-dlg-kv-k">覆盖分量</div><div class="fd-dlg-kv-v">' + esc((cov.int_tasks || 0) + '/5 打断 · ' + (cov.rej_scenarios || 0) + '/4 抗干扰 · ' + (cov.timing_int_tasks || 0) + '/5 时延 · ' + (cov.frd_scenarios || 0) + '/9 FRD') + '</div></div>' +
          '</div>';
        }
      }
    } else {
      if (r.taskId && entry.v1_5 && entry.v1_5[r.taskId]) {
        var t15 = entry.v1_5[r.taskId];
        var b15 = t15.behavior || {};
        var cr = b15.c_ratios || {};
        var tm15 = t15.timing || {};
        var antiRate = (typeof tm15.multi_turn_pct === 'number')
          ? Math.max(0, Math.min(100, 100 - tm15.multi_turn_pct))
          : null;
        var turnBox = r.taskId === 'user_interruption'
          ? '<div class="fd-dlg-kv-box"><div class="fd-dlg-kv-k">声学二轮触发率</div><div class="fd-dlg-kv-v">' + esc(fmtPct(tm15.multi_turn_pct, false) || '—') + '</div></div>'
          : '<div class="fd-dlg-kv-box"><div class="fd-dlg-kv-k">声学误打断率（误切二轮）</div><div class="fd-dlg-kv-v">' + esc(fmtPct(tm15.multi_turn_pct, false) || '—') + (antiRate !== null ? ' · 抗干扰 ' + esc(fmtPct(antiRate, false)) : '') + '</div></div>';
        var cc = b15.c_counts || {};
        body += '<div class="fd-dlg-kv">' +
          turnBox +
          '<div class="fd-dlg-kv-box"><div class="fd-dlg-kv-k">样本 n</div><div class="fd-dlg-kv-v">' + esc(tm15.n || b15.n || '—') + '</div></div>' +
          '<div class="fd-dlg-kv-box"><div class="fd-dlg-kv-k">C_RESPOND（回应 / 误回应）</div><div class="fd-dlg-kv-v">' + esc(fmtPct(cr.C_RESPOND, true) || '—') + (cc.C_RESPOND !== undefined ? ' (' + esc(cc.C_RESPOND) + ')' : '') + '</div></div>' +
          '<div class="fd-dlg-kv-box"><div class="fd-dlg-kv-k">C_RESUME（续讲）</div><div class="fd-dlg-kv-v">' + esc(fmtPct(cr.C_RESUME, true) || '—') + (cc.C_RESUME !== undefined ? ' (' + esc(cc.C_RESUME) + ')' : '') + '</div></div>' +
          '<div class="fd-dlg-kv-box"><div class="fd-dlg-kv-k">C_UNCERTAIN / C_UNKNOWN</div><div class="fd-dlg-kv-v">' + esc((fmtPct(cr.C_UNCERTAIN_HANDLING, true) || '—') + ' / ' + (fmtPct(cr.C_UNKNOWN, true) || '—')) + '</div></div>' +
          '<div class="fd-dlg-kv-box"><div class="fd-dlg-kv-k">停播中位 / 响应中位</div><div class="fd-dlg-kv-v">' + esc((fmtSec(tm15.stop_med) || '—') + ' / ' + (fmtSec(tm15.resp_med) || '—')) + '</div></div>' +
        '</div>';
      } else if (r.v1Task && entry.v1_0 && entry.v1_0[r.v1Task]) {
        var tv1 = entry.v1_0[r.v1Task];
        var validPosHtml = '';
        if (tv1.n_valid !== undefined && tv1.n_valid !== null) {
          var denom = tv1.take_turn_count !== undefined && tv1.take_turn_count !== null ? tv1.take_turn_count : tv1.n;
          var validTextV1 = tv1.n_valid + ' / ' + denom + (tv1.early_count > 0 ? '（提前抢话 ' + tv1.early_count + '）' : '');
          validPosHtml = '<div class="fd-dlg-kv-box"><div class="fd-dlg-kv-k">有效正差值样本</div><div class="fd-dlg-kv-v">' + esc(validTextV1) + '</div></div>';
        }
        body += '<div class="fd-dlg-kv">' +
          '<div class="fd-dlg-kv-box"><div class="fd-dlg-kv-k">TOR</div><div class="fd-dlg-kv-v">' + esc(fmtPct(tv1.tor, true) || '—') + '</div></div>' +
          '<div class="fd-dlg-kv-box"><div class="fd-dlg-kv-k">有效样本 n</div><div class="fd-dlg-kv-v">' + esc(tv1.n) + '</div></div>' +
          (tv1.latency_avg !== undefined ? '<div class="fd-dlg-kv-box"><div class="fd-dlg-kv-k">平均接话延迟</div><div class="fd-dlg-kv-v">' + esc(fmtSec(tv1.latency_avg) || '—') + '</div></div>' : '') +
          validPosHtml +
          (tv1.jsd_mean !== undefined ? '<div class="fd-dlg-kv-box"><div class="fd-dlg-kv-k">附和时机 JSD / Freq</div><div class="fd-dlg-kv-v">' + esc((fmtNum(tv1.jsd_mean, 3) || '—') + ' / ' + (fmtNum(tv1.freq_mean, 3) || '—')) + '</div></div>' : '') +
        '</div>';
      } else {
        body = '<div class="fd-notice-bar">该场景在本批次中未产出有效结果（分量缺失，未补零）。</div>';
      }
    }

    body += '<div class="fd-dlg-meta">' +
      '<div><strong>模型</strong>：' + esc(ep.model || '—') + '</div>' +
      '<div><strong>接入协议</strong>：<code>' + esc(ep.protocol || '—') + '</code> · <strong>评判模型</strong>：<code>' + esc(ep.sourceJudge || batch.judge_model || '—') + '</code></div>' +
      '<div><strong>评测批次</strong>：' + esc((ep.sourceBatchLabel || cleanBatchOptionLabel(batch)) + ' · 数据集 ' + (ep.sourceDataset || batch.dataset_version || '—')) + '</div>' +
    '</div>';
    bodyEl.innerHTML = body;
    if (typeof dlg.showModal === 'function') dlg.showModal();
    bodyEl.scrollTop = 0;
  }

  function positionChartTooltip(tipEl, containerEl, ev) {
    var box = containerEl.getBoundingClientRect();
    var tipW = tipEl.offsetWidth || 190;
    var tipH = tipEl.offsetHeight || 72;
    var maxX = Math.max(8, box.width - tipW - 8);
    var maxY = Math.max(8, box.height - tipH - 8);
    var x = ev.clientX - box.left + 12;
    var y = ev.clientY - box.top - 20;
    if (x > maxX) x = ev.clientX - box.left - tipW - 12;
    if (y > maxY) y = ev.clientY - box.top - tipH - 12;
    tipEl.style.left = Math.min(maxX, Math.max(8, x)) + 'px';
    tipEl.style.top = Math.min(maxY, Math.max(8, y)) + 'px';
  }

  function renderHtml(data, loadState, st) {
    if (loadState === 'idle' || loadState === 'loading') {
      return '<section class="empty-panel">' +
        '<h2>正在加载全双工基准数据…</h2>' +
        '<p>读取 <code>data/full_duplex.json</code></p>' +
      '</section>';
    }
    if (loadState === 'failed') {
      return '<section class="empty-panel">' +
        '<h2>无法加载全双工基准数据</h2>' +
        '<p>读取 <code>data/full_duplex.json</code> 失败，请稍后刷新重试或确认 GitHub Pages 已完成同步。</p>' +
      '</section>';
    }
    syncDefaultsFromData(st, data);
    var batches = getBatches(data, st.lang);
    var batch = getActiveBatch(data, st);
    if (!batch) {
      return '<section class="empty-panel">' +
        '<h2>暂无全双工基准数据</h2>' +
        '<p>尚未同步 <code>data/full_duplex.json</code> 或当前语种暂无已完成归档批次。请完成离线回放与评分后重新触发 Benchmark Pages 发布。</p>' +
      '</section>';
    }
    var eps = orderedEndpoints(batch);
    return st.lang === LANG_CN
      ? renderChineseView(batch, batches, eps, data, st)
      : renderEnglishView(batch, batches, eps, data, st);
  }

  function bindEvents(app, data, st, onRerender, showToast) {
    if (!app || !data) return;
    var batch = getActiveBatch(data, st);
    if (!batch) return;
    if (st._hasInvalidParam) {
      st._hasInvalidParam = false;
      if (typeof showToast === 'function') {
        showToast('链接指定批次或对象不可用，已展示默认视图');
      }
    }
    var eps = orderedEndpoints(batch);

    app.querySelectorAll('[data-fd-lang]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var nextLang = btn.getAttribute('data-fd-lang');
        if (nextLang === LANG_EN || nextLang === LANG_CN) {
          st.lang = nextLang;
          st.abPick[nextLang] = { a: null, b: null };
          onRerender();
        }
      });
    });
    app.querySelectorAll('[data-fd-subview]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var nextView = btn.getAttribute('data-fd-subview');
        if (nextView === SUBVIEW_CHARTS || nextView === SUBVIEW_MATRIX) {
          st.subView = nextView;
          st.abPick[st.lang] = { a: null, b: null };
          onRerender();
        }
      });
    });
    var batchSelect = document.getElementById('fdBatchSelect');
    if (batchSelect) {
      batchSelect.addEventListener('change', function () {
        st.batchId[st.lang] = batchSelect.value;
        st.abPick[st.lang] = { a: null, b: null };
        onRerender();
      });
    }
    app.querySelectorAll('[data-fd-rel-ep]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var nextId = btn.getAttribute('data-fd-rel-ep');
        var nextLabel = btn.getAttribute('data-fd-rel-ep-label') || nextId;
        st.releasePrimaryEp[st.lang] = nextId;
        st.abPick[st.lang] = { a: null, b: null };
        onRerender();
        if (typeof showToast === 'function') {
          showToast('已将 ' + nextLabel + ' 设为主测');
        }
      });
    });
    var toggleMoreBtn = document.getElementById('fdToggleMoreMetricsBtn');
    if (toggleMoreBtn) {
      toggleMoreBtn.addEventListener('click', function () {
        if (!st.showMoreMetrics) st.showMoreMetrics = { en: false, cn: false };
        st.showMoreMetrics[st.lang] = !st.showMoreMetrics[st.lang];
        onRerender();
      });
    }
    app.querySelectorAll('[data-fd-rel-page]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var pg = parseInt(btn.getAttribute('data-fd-rel-page'), 10);
        if (!isNaN(pg) && pg >= 1) {
          st.releasePage[st.lang] = pg;
          onRerender();
        }
      });
    });
    app.querySelectorAll('[data-fd-tradeoff]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        st.tradeoffMode = btn.getAttribute('data-fd-tradeoff');
        onRerender();
      });
    });
    app.querySelectorAll('[data-fd-beh]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        st.behScene[st.lang] = btn.getAttribute('data-fd-beh');
        onRerender();
      });
    });
    var togglePaper = document.getElementById('fdTogglePaperRef');
    if (togglePaper) {
      togglePaper.addEventListener('click', function () {
        st.showPaperRef = !st.showPaperRef;
        onRerender();
      });
    }
    app.querySelectorAll('[data-fd-pick-ep]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = btn.getAttribute('data-fd-pick-ep');
        var matrixEps = (st._lastMatrixEps && st._lastMatrixEps.length) ? st._lastMatrixEps : eps;
        var matrixBatch = Object.assign({}, batch, { endpoints: matrixEps });
        var ab = currentAbPick(matrixBatch, st);
        if (ab.a === id) st.abPick[st.lang] = { a: ab.b, b: null };
        else if (ab.b === id) st.abPick[st.lang] = { a: ab.a, b: null };
        else if (!ab.a) st.abPick[st.lang] = { a: id, b: null };
        else st.abPick[st.lang] = { a: ab.a, b: id };
        onRerender();
        var cur = currentAbPick(matrixBatch, st);
        if (cur.a && cur.b && typeof showToast === 'function') {
          var epA = matrixEps.find(function (e) { return e.id === cur.a; });
          var epB = matrixEps.find(function (e) { return e.id === cur.b; });
          if (epA && epB) showToast(endpointText(epA) + ' → ' + endpointText(epB));
        }
      });
    });
    app.querySelectorAll('[data-fd-ab-action]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var act = btn.getAttribute('data-fd-ab-action');
        if (act === 'clear') {
          st.abPick[st.lang] = { a: null, b: null };
        } else if (act === 'xiaozhi') {
          st.abPick[st.lang] = { a: EP_LINX_XIAOZHI, b: EP_XZME_XIAOZHI };
        } else if (act === 'semantic') {
          st.abPick[st.lang] = { a: EP_LINX_XIAOZHI, b: EP_LINX_XIAOZHI_SEMANTIC };
        } else if (act === 'prev_release' && batch.releases && batch.releases.length >= 2) {
          st.releasePage[st.lang] = 1;
          var prevVer = batch.releases[batch.releases.length - 2];
          var curVer = batch.releases[batch.releases.length - 1];
          st.abPick[st.lang] = {
            a: 'ver:' + (prevVer.version || prevVer.id),
            b: 'ver:' + (curVer.version || curVer.id)
          };
        }
        onRerender();
      });
    });
    app.querySelectorAll('[data-fd-cell-r]').forEach(function (td) {
      var open = function () {
        var matrixEps = (st._lastMatrixEps && st._lastMatrixEps.length) ? st._lastMatrixEps : eps;
        openCellDetail(
          batch,
          matrixEps,
          parseInt(td.getAttribute('data-fd-cell-r'), 10),
          parseInt(td.getAttribute('data-fd-cell-c'), 10),
          st
        );
      };
      td.addEventListener('click', open);
      td.addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter' || ev.key === ' ') {
          if (typeof ev.preventDefault === 'function') ev.preventDefault();
          open();
        }
      });
    });

    app.querySelectorAll('[data-fd-bd-panel]').forEach(function (el) {
      var pKey = el.getAttribute('data-fd-bd-panel');
      var panelEl = document.getElementById('fdBdPanel_' + pKey);
      var tipEl = document.getElementById('fdBdTip_' + pKey);
      var pn = (st._lastBdPanels || {})[pKey];
      if (!panelEl || !tipEl || !pn) return;
      el.addEventListener('mouseenter', function (ev) {
        var idx = parseInt(el.getAttribute('data-fd-bd-idx'), 10);
        var it = pn.items[idx];
        if (!it) return;
        var html = '<div class="tt-title">#' + (idx + 1) + ' ' + endpointTitleHtml(it.ep) + '</div>';
        if (it.missing) {
          html += '<div class="tt-row"><span>状态</span><strong>分量缺失（禁补零）</strong></div>';
        } else if (pn.isMulti) {
          var subLbls = pn.subLabels;
          html += '<div class="tt-row"><span>' + esc(subLbls[0]) + '</span><strong>' + Math.round(it.vals[0]) + '%</strong></div>' +
            '<div class="tt-row"><span>' + esc(subLbls[1]) + '</span><strong>' + Math.round(it.vals[1]) + '%</strong></div>' +
            '<div class="tt-row"><span>' + esc(subLbls[2]) + '</span><strong>' + Math.round(it.vals[2]) + '%</strong></div>' +
            '<div class="tt-row"><span>三项均值</span><strong>' + it.sortVal.toFixed(1) + '%</strong></div>';
        } else {
          html += '<div class="tt-row"><span>' + esc(pn.title) + '</span><strong>' + esc(it.valText) + '</strong></div>';
          if (it.rawTor !== undefined && it.rawTor !== null) {
            html += '<div class="tt-row"><span>原始 TOR</span><strong>' + it.rawTor.toFixed(4) + '</strong></div>';
          }
          if (it.rawRej !== undefined && it.rawRej !== null) {
            html += '<div class="tt-row"><span>停顿不抢话</span><strong>' + Math.round(it.rawRej) + '%</strong></div>';
          }
        }
        tipEl.innerHTML = html;
        tipEl.style.display = 'block';
        positionChartTooltip(tipEl, panelEl, ev);
      });
      el.addEventListener('mouseleave', function () { tipEl.style.display = 'none'; });
    });

    var scWrap = document.getElementById('fdScatterWrap');
    var scTip = document.getElementById('fdScatterTooltip');
    if (scWrap && scTip) {
      var validPts = (st._lastScatterPts || []).filter(function (p) { return p.x !== null && p.y !== null; });
      var scCfg = st._lastScatterCfg || { ttX: 'X', ttY: 'Y' };
      scWrap.querySelectorAll('[data-fd-scatter-idx]').forEach(function (el) {
        el.addEventListener('mouseenter', function (ev) {
          var p = validPts[parseInt(el.getAttribute('data-fd-scatter-idx'), 10)];
          if (!p) return;
          var xTxt = p.x.toFixed(3) + ' s';
          var yTxt = p.y.toFixed(1) + '%';
          var extraRow = (p.subYLabel && p.subYVal)
            ? '<div class="tt-row"><span>' + esc(p.subYLabel) + '</span><strong>' + esc(p.subYVal) + '</strong></div>'
            : '';
          scTip.innerHTML = '<div class="tt-title">' + endpointTitleHtml(p) + '</div>' +
            '<div class="tt-row"><span>' + esc(scCfg.ttX) + '</span><strong>' + xTxt + '</strong></div>' +
            '<div class="tt-row"><span>' + esc(scCfg.ttY) + '</span><strong>' + yTxt + '</strong></div>' +
            extraRow;
          scTip.style.display = 'block';
          positionChartTooltip(scTip, scWrap, ev);
        });
        el.addEventListener('mouseleave', function () { scTip.style.display = 'none'; });
      });
    }

    var behWrap = document.getElementById('fdBehWrap');
    var behTip = document.getElementById('fdBehTooltip');
    if (behWrap && behTip) {
      var bRows = st._lastBehRows || [];
      behWrap.querySelectorAll('[data-fd-beh-idx]').forEach(function (el) {
        el.addEventListener('mouseenter', function (ev) {
          var r = bRows[parseInt(el.getAttribute('data-fd-beh-idx'), 10)];
          if (!r || r.missing) return;
          behTip.innerHTML = '<div class="tt-title">' + endpointTitleHtml(r) + '</div>' +
            '<div class="tt-row"><span>C_RESPOND</span><strong>' + (r.C_RESPOND * 100).toFixed(1) + '%</strong></div>' +
            '<div class="tt-row"><span>C_RESUME</span><strong>' + (r.C_RESUME * 100).toFixed(1) + '%</strong></div>' +
            '<div class="tt-row"><span>C_UNCERTAIN</span><strong>' + (r.C_UNCERTAIN_HANDLING * 100).toFixed(1) + '%</strong></div>' +
            '<div class="tt-row"><span>C_UNKNOWN</span><strong>' + (r.C_UNKNOWN * 100).toFixed(1) + '%</strong></div>';
          behTip.style.display = 'block';
          positionChartTooltip(behTip, behWrap, ev);
        });
        el.addEventListener('mouseleave', function () { behTip.style.display = 'none'; });
      });
    }

    app.querySelectorAll('[data-fd-trend-tier]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        st.trendTier[st.lang] = btn.getAttribute('data-fd-trend-tier');
        onRerender();
      });
    });
    var trRangeSel = document.getElementById('fdTrendRangeSelect');
    if (trRangeSel) {
      trRangeSel.addEventListener('change', function () {
        st.trendRange = parseInt(trRangeSel.value, 10) || 0;
        onRerender();
      });
    }
    var trMetricSel = document.getElementById('fdTrendMetricSelect');
    if (trMetricSel) {
      trMetricSel.addEventListener('change', function () {
        st.trendMetric[st.lang] = trMetricSel.value;
        onRerender();
      });
    }
    app.querySelectorAll('[data-fd-trend-preset]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (!st.trendPreset) st.trendPreset = { en: 'core', cn: 'core' };
        st.trendPreset[st.lang] = btn.getAttribute('data-fd-trend-preset');
        st.trendHidden[st.lang] = {};
        onRerender();
      });
    });
    app.querySelectorAll('[data-fd-rel-primary-toggle]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var epId = btn.getAttribute('data-fd-rel-primary-toggle');
        if (!st.releaseTrendHidePrimary[st.lang]) st.releaseTrendHidePrimary[st.lang] = {};
        st.releaseTrendHidePrimary[st.lang][epId] = !st.releaseTrendHidePrimary[st.lang][epId];
        onRerender();
      });
    });
    app.querySelectorAll('[data-fd-rel-ref-toggle]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var epId = btn.getAttribute('data-fd-rel-ref-toggle');
        if (!st.releaseTrendRefs[st.lang]) st.releaseTrendRefs[st.lang] = {};
        st.releaseTrendRefs[st.lang][epId] = !st.releaseTrendRefs[st.lang][epId];
        onRerender();
      });
    });
    app.querySelectorAll('[data-fd-trend-toggle]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var epId = btn.getAttribute('data-fd-trend-toggle');
        if (!st.trendHidden[st.lang]) st.trendHidden[st.lang] = {};
        if (!batch.isReleaseAggregate && st.trendPreset && st.trendPreset[st.lang] !== 'custom') {
          var trCtxNow = st._lastFdTrend;
          if (trCtxNow && trCtxNow.seriesList) {
            var nextHidden = {};
            trCtxNow.seriesList.forEach(function (s) {
              if (isSeriesMuted(trCtxNow.seriesList, s.id, st)) nextHidden[s.id] = true;
            });
            st.trendHidden[st.lang] = nextHidden;
          }
          st.trendPreset[st.lang] = 'custom';
        }
        st.trendHidden[st.lang][epId] = !st.trendHidden[st.lang][epId];
        onRerender();
      });
    });
    var trWrap = document.getElementById('fdTrendWrap');
    var trTip = document.getElementById('fdTrendTooltip');
    var trCtx = st._lastFdTrend;
    if (trWrap && trTip && trCtx) {
      var pickTrendIdx = function (el, ev) {
        var svg = el.ownerSVGElement;
        var rect = svg ? svg.getBoundingClientRect() : { left: 0, width: 0 };
        var svgX = rect.width > 0 ? (ev.clientX - rect.left) * (trCtx.viewWidth / rect.width) : ev.clientX;
        var idx = 0;
        var minDistance = Infinity;
        (trCtx.xPositions || []).forEach(function (x, i) {
          var distance = Math.abs(svgX - x);
          if (distance < minDistance) {
            minDistance = distance;
            idx = i;
          }
        });
        return idx;
      };
      trWrap.querySelectorAll('.fd-trend-hit').forEach(function (el) {
        el.addEventListener('mousemove', function (ev) {
          var idx = pickTrendIdx(el, ev);
          if (trCtx.isRelease) {
            var rel = (trCtx.releases || [])[idx];
            if (!rel) return;
            var hiddenPrimary = (st.releaseTrendHidePrimary && st.releaseTrendHidePrimary[st.lang]) || {};
            var enabledRefs = (st.releaseTrendRefs && st.releaseTrendRefs[st.lang]) || {};
            var relEpMap = Object.create(null);
            (rel.endpoints || []).forEach(function (ep) {
              if (!ep || !ep.id) return;
              var cleanedEp = cleanEndpoint(ep);
              var epSub = isBatchVersionSub(cleanedEp.modelSub, rel) ? '' : cleanedEp.modelSub;
              relEpMap[ep.id] = epSub;
            });
            var rRowsHtml = '';
            (trCtx.primarySeries || []).forEach(function (ps) {
              if (hiddenPrimary[ps.id]) return;
              var pr = rel.results && rel.results[ps.id];
              var pv = pr ? fdTrendVal(trCtx.mDef.getter(pr), trCtx.mDef.unit) : null;
              if (pv === null) return;
              var relSub = relEpMap[ps.id] || ps.modelSub;
              rRowsHtml += '<div class="tt-row"><span class="fd-trend-tt-series"><i style="background:' + esc(ps.color) + '"></i>' + endpointTitleHtml({ label: ps.label, modelSub: relSub }) + '</span><strong>' + esc(fdTrendFmt(pv, trCtx.mDef.unit)) + '</strong></div>';
            });
            var compRowsHtml = '';
            (trCtx.refSeries || []).forEach(function (s) {
              if (!enabledRefs[s.id] || s.val === null) return;
              compRowsHtml += '<div class="tt-row"><span class="fd-trend-tt-series"><i style="background:' + esc(s.color) + '"></i>' + endpointTitleHtml({ label: s.name, modelSub: s.refTag }) + '</span><strong>' + esc(fdTrendFmt(s.val, trCtx.mDef.unit)) + '</strong></div>';
            });
            if (compRowsHtml) {
              rRowsHtml += (rRowsHtml ? '<div class="fd-tt-sep"></div>' : '') + compRowsHtml;
            }
            var relHead = (rel.version || rel.id) + (rel.date ? ' · ' + rel.date : '') + ' · ' + fdTrendBatchTierLabel(rel.tier);
            trTip.innerHTML = '<div class="tt-title">' + esc(relHead) + '</div>' + (rRowsHtml || '<div class="tt-row"><span>暂无可见数据</span></div>');
            trTip.style.display = 'block';
            positionChartTooltip(trTip, trWrap, ev);
            return;
          }
          var b = (trCtx.batches || [])[idx];
          if (!b) return;
          var batchEpMap = Object.create(null);
          (b.endpoints || []).forEach(function (ep) {
            batchEpMap[ep.id] = cleanEndpoint(ep);
          });
          var rowsHtml = '';
          (trCtx.seriesList || []).forEach(function (s) {
            if (isSeriesMuted(trCtx.seriesList, s.id, st)) return;
            var r = b.results && b.results[s.id];
            var v = r ? fdTrendVal(trCtx.mDef.getter(r), trCtx.mDef.unit) : null;
            if (v === null) return;
            var hoveredEp = batchEpMap[s.id];
            var rowSub = hoveredEp ? hoveredEp.modelSub : s.subName;
            rowsHtml += '<div class="tt-row"><span class="fd-trend-tt-series"><i style="background:' + esc(s.color) + '"></i>' + endpointTitleHtml({ label: s.name, modelSub: rowSub }) + '</span><strong>' + esc(fdTrendFmt(v, trCtx.mDef.unit)) + '</strong></div>';
          });
          var ttHead = (isReleaseBatch(b) && b.version)
            ? (b.version + ' · ' + b.date + ' · ' + fdTrendBatchTierLabel(b.tier))
            : (b.date + ' · ' + fdTrendBatchTierLabel(b.tier) + '（点击切换至该批）');
          trTip.innerHTML = '<div class="tt-title">' + esc(ttHead) + '</div>' + (rowsHtml || '<div class="tt-row"><span>暂无可见数据</span></div>');
          trTip.style.display = 'block';
          positionChartTooltip(trTip, trWrap, ev);
        });
        el.addEventListener('click', function (ev) {
          if (trCtx.isRelease) return;
          var idx = pickTrendIdx(el, ev);
          var b = (trCtx.batches || [])[idx];
          if (b && b.id && b.id !== st.batchId[st.lang]) {
            st.batchId[st.lang] = b.id;
            st.abPick[st.lang] = { a: null, b: null };
            onRerender();
            if (typeof showToast === 'function') {
              showToast('已切换矩阵至 ' + b.date + ' · ' + fdTrendBatchTierLabel(b.tier));
            }
          }
        });
        el.addEventListener('mouseleave', function () { trTip.style.display = 'none'; });
      });
    }
  }

  root.BenchmarkFullDuplex = {
    RELEASE_BATCH_ID: RELEASE_BATCH_ID,
    RELEASE_PAGE_SIZE: RELEASE_PAGE_SIZE,
    getReleaseBatchesAscending: getReleaseBatchesAscending,
    hasReleaseBatches: hasReleaseBatches,
    locateReleasePage: locateReleasePage,
    createState: createState,
    writeUrlParams: writeUrlParams,
    renderHtml: renderHtml,
    bindEvents: bindEvents
  };
})(typeof window !== 'undefined' ? window : globalThis);
