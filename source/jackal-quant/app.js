/* Jackal 量化方法论整理与跨市场信号研习站
 * Style A (Book / Tutorial Edition): VitePress / GitBook / Stripe Docs
 * Zero-dependency Vanilla JS + local LightweightCharts v4.2.3
 */
(function () {
  "use strict";

  const $ = (id) => document.getElementById(id);

  // Light-editorial chart palette (#FFFFFF background, calm ink accents)
  const C_UP = "#15803D";
  const C_DOWN = "#B91C1C";
  const C_AMBER = "#92400E";
  const C_SLATE = "#1E293B";
  const C_EMA20 = "#1D4ED8";
  const C_SMA50 = "#B45309";
  const C_SMA200 = "#6D28D9";
  const C_GRID = "#F0EFEA";
  const C_AXIS = "#E4E2DC";
  const C_TEXT = "#6F6E69";
  const C_COMPARE_FALLBACK = ["#64748B", "#15803D", "#1D4ED8", "#B45309", "#B91C1C", "#6D28D9"];

  const APPENDIX_ROUTES = ["appendix-a", "appendix-b", "appendix-c", "appendix-d"];

  let ROUTE_ORDER = [
    "lesson-1",
    "lesson-2",
    "lesson-3",
    "lesson-4",
    "lesson-5",
    "lesson-6",
    "lesson-7",
    "lesson-8",
    "appendix-a",
    "appendix-b",
    "appendix-c",
    "appendix-d",
  ];

  const CIRCLED_NUMS = [
    "①", "②", "③", "④", "⑤", "⑥", "⑦", "⑧", "⑨", "⑩",
    "⑪", "⑫", "⑬", "⑭", "⑮", "⑯", "⑰", "⑱", "⑲", "⑳",
  ];

  const LAST_ROUTE_STORAGE_KEY = "jackal_quant_last_route";

  function isStaticSiteMode() {
    const meta = document.querySelector('meta[name="toolbox-mode"]');
    if (meta && meta.getAttribute("content") === "static") return true;
    if (document.documentElement.getAttribute("data-static-site") === "1") return true;
    return window.location.protocol === "file:";
  }

  const TOC_SHORT_TITLES = {
    "lesson-1": "宏观流动性与波动率状态",
    "lesson-2": "大跌期抗跌龙头与破位剔除",
    "lesson-3": "趋势结构、均线与市场宽度",
    "lesson-4": "基本面估值锚与产业预期差",
    "lesson-5": "右侧反转确认与 3-4-3 仓位",
    "lesson-6": "历史误判与信号失效复盘",
    "lesson-7": "实战亏损死法与避坑总表",
    "lesson-8": "每日 5 分钟程序化盯盘 SOP",
  };

  const ROUTE_TITLES = {
    "lesson-1": "第01章 · 宏观流动性与波动率状态",
    "lesson-2": "第02章 · 大跌期抗跌龙头与破位剔除",
    "lesson-3": "第03章 · 趋势结构、均线与市场宽度",
    "lesson-4": "第04章 · 基本面估值锚与产业预期差",
    "lesson-5": "第05章 · 右侧反转确认与 3-4-3 仓位",
    "lesson-6": "第06章 · 历史误判与信号失效复盘",
    "lesson-7": "第07章 · 实战亏损死法与避坑总表",
    "lesson-8": "第08章 · 每日 5 分钟程序化盯盘 SOP",
    "appendix-a": "附录 A · 今日真实行情信号扫描表",
    "appendix-b": "附录 B · 仓位与纪律试算练习",
    "appendix-c": "附录 C · 全量 185 条原帖验真账本",
    "appendix-d": "附录 D · 核心术语大白话词典",
  };

  const ROUTE_SHORT_BADGES = {
    "lesson-1": "第01章",
    "lesson-2": "第02章",
    "lesson-3": "第03章",
    "lesson-4": "第04章",
    "lesson-5": "第05章",
    "lesson-6": "第06章",
    "lesson-7": "第07章",
    "lesson-8": "第08章",
    "appendix-a": "附录A",
    "appendix-b": "附录B",
    "appendix-c": "附录C",
    "appendix-d": "附录D",
  };

  const state = {
    route: "lesson-1",
    staticMode: isStaticSiteMode(),
    staticOverviewFull: null,
    lessons: [],
    overview: null,
    allAssets: [],
    assetCache: {},
    selectedSymbol: null,
    selectedAsset: null,
    marketFilter: "ALL",
    sortBy: "confidence",
    overlaysVisible: {
      ema20: true,
      sma50: true,
      sma200: true,
      stop_atr: true,
      chandelier: true,
    },
    provenance: null,
    dataMode: null,
    corpusStats: null,
    sourcesData: null,
    sourcesFilter: "ALL",
    sourcesQuery: "",
    highlightedSourceId: null,
    expandedPostIds: new Set(),
    glossaryData: null,
    glossaryByKey: {},
    glossaryMatchRegex: null,
    glossaryAliasToKey: {},
    glossaryCatFilter: "ALL",
    glossaryQuery: "",
    highlightedTermKey: null,
    resilienceFilterOn: true,
    activeMarkerIdx: -1,
    currentLessonMarkers: [],
  };

  // Chart handles
  let lessonChart = null;
  let lessonChartRo = null;
  let signalKChart = null;
  let signalRsChart = null;
  let signalCandleSeries = null;
  let signalVolSeries = null;
  let signalOverlaySeries = {};
  let signalRsSeries = null;
  let signalChartsReady = false;

  // ==================== Helpers ====================
  function esc(val) {
    return String(val === null || val === undefined ? "" : val)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function stripUiEmoji(val) {
    return String(val === null || val === undefined ? "" : val)
      .replace(/[\u{1F300}-\u{1FAFF}\u2600-\u27BF\u231A-\u231B\u23E9-\u23FA\u25B2\u25BC\uFE0F]/gu, "")
      .replace(/[ \t]{2,}/g, " ")
      .trim();
  }

  function escapeRegExp(str) {
    return String(str || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }

  function buildGlossaryIndex(data) {
    state.glossaryData = data || null;
    state.glossaryByKey = {};
    state.glossaryAliasToKey = {};
    state.glossaryMatchRegex = null;

    const terms = (data && Array.isArray(data.terms)) ? data.terms : [];
    const aliasPairs = [];
    terms.forEach((t) => {
      if (!t || !t.key) return;
      state.glossaryByKey[t.key] = t;
      const aliases = Array.isArray(t.aliases) ? t.aliases : [t.term_display];
      aliases.forEach((al) => {
        const clean = String(al || "").trim();
        if (!clean || clean.length < 2) return;
        const lower = clean.toLowerCase();
        if (!state.glossaryAliasToKey[lower]) {
          state.glossaryAliasToKey[lower] = t.key;
          aliasPairs.push(clean);
        }
      });
    });

    // Sort longest first so "VIX / VIX3M" matches before "VIX", "EMA200" before "EMA20"
    aliasPairs.sort((a, b) => b.length - a.length);
    if (aliasPairs.length) {
      const parts = aliasPairs.map((al) => {
        const escaped = escapeRegExp(al);
        const startsAscii = /^[A-Za-z0-9]/.test(al);
        const endsAscii = /[A-Za-z0-9]$/.test(al);
        return (startsAscii ? "(?<![A-Za-z0-9_])" : "") + escaped + (endsAscii ? "(?![A-Za-z0-9_])" : "");
      });
      try {
        state.glossaryMatchRegex = new RegExp(parts.join("|"), "g");
      } catch (e) {
        // Safari/older fallback without lookbehind
        const fallbackParts = aliasPairs.map((al) => escapeRegExp(al));
        state.glossaryMatchRegex = new RegExp(fallbackParts.join("|"), "g");
      }
    }
  }

  function decorateGlossaryHtml(html, usedKeys) {
    if (!html || !state.glossaryMatchRegex) return html;
    const seen = usedKeys || null;
    const tokens = String(html).split(/(<[^>]+>)/g);
    let insideInteractive = 0;

    for (let i = 0; i < tokens.length; i++) {
      const tok = tokens[i];
      if (!tok) continue;
      if (tok.charAt(0) === "<") {
        const low = tok.toLowerCase();
        if (/^<(button|a|sub|sup|code)\b/.test(low)) insideInteractive++;
        else if (/^<\/(button|a|sub|sup|code)\b/.test(low) && insideInteractive > 0) insideInteractive--;
        continue;
      }
      if (insideInteractive > 0) continue;
      state.glossaryMatchRegex.lastIndex = 0;
      tokens[i] = tok.replace(state.glossaryMatchRegex, (match) => {
        const key = state.glossaryAliasToKey[match.toLowerCase()];
        if (!key || !state.glossaryByKey[key]) return match;
        if (seen && seen.has(key)) return match;
        if (seen) seen.add(key);
        return (
          '<button type="button" class="glossary-term" data-glossary-key="' +
          esc(key) +
          '">' +
          match +
          "</button>"
        );
      });
    }
    return tokens.join("");
  }

  function formatInlineTypography(val, opts) {
    const options = opts || {};
    const cleaned = options.keepEmoji ? String(val ?? "") : stripUiEmoji(val);
    let h = esc(cleaned);
    // Clean math subscripts & comparison operators (safe on HTML-escaped strings)
    h = h
      .replace(/α_down/g, "α<sub>down</sub>")
      .replace(/\balpha_down\b/g, "α<sub>down</sub>")
      .replace(/β_i/g, "β<sub>i</sub>")
      .replace(/r_\{i,k\}/g, "r<sub>i,k</sub>")
      .replace(/r_\{B,k\}/g, "r<sub>B,k</sub>")
      .replace(/Median_\{k ∈ D_stress\}/g, "Median<sub>k ∈ D_stress</sub>")
      .replace(/D_stress/g, "D<sub>stress</sub>")
      .replace(/\bRS_10d\b/g, "RS<sub>10d</sub>")
      .replace(/\bVol_MA20\b/g, "Vol<sub>MA20</sub>")
      .replace(/\bATR_14\b/g, "ATR<sub>14</sub>")
      .replace(/&gt;=/g, "≥")
      .replace(/&lt;=/g, "≤")
      .replace(/-&gt;/g, "→")
      .replace(/(^|[\s（(])\+-/g, "$1±");
    if (options.glossary) {
      h = decorateGlossaryHtml(h, options.glossaryUsedKeys || null);
    }
    return h;
  }

  function formatParagraphsHtml(val, opts) {
    const options = opts || {};
    const raw = String(val === null || val === undefined ? "" : val)
      .replace(/\r\n/g, "\n")
      .replace(/\r/g, "\n");
    const lines = raw
      .split("\n")
      .map((ln) => (options.keepEmoji ? ln.trim() : stripUiEmoji(ln)))
      .filter((ln) => ln.length > 0);
    if (!lines.length) return "";
    return lines
      .map((ln) => '<p class="prose-para">' + formatInlineTypography(ln, options) + "</p>")
      .join("");
  }

  function buildPostPreviewText(fullText, maxChars) {
    const limit = maxChars || 280;
    const norm = String(fullText || "").replace(/\r\n/g, "\n").replace(/\r/g, "\n").trim();
    if (norm.length <= limit) return norm;
    const slice = norm.slice(0, limit);
    // Prefer breaking cleanly at a newline or sentence end if reasonably close
    const lastNl = slice.lastIndexOf("\n");
    if (lastNl >= Math.floor(limit * 0.6)) {
      return slice.slice(0, lastNl).trimEnd() + "…";
    }
    return slice.trimEnd() + "…";
  }

  function getMarkerCircledNum(idx) {
    return CIRCLED_NUMS[idx] || "#" + (idx + 1);
  }

  function stripMarkerDatePrefix(label) {
    return stripUiEmoji(label).replace(/^\d{2}-\d{2}\s+/, "").trim();
  }

  function isSafeHttpUrl(url) {
    return typeof url === "string" && /^https?:\/\//i.test(url.trim());
  }

  function fmtNum(v, d) {
    const n = Number(v);
    if (v === null || v === undefined || v === "" || Number.isNaN(n)) return "—";
    return n.toLocaleString("en-US", {
      minimumFractionDigits: d,
      maximumFractionDigits: d,
    });
  }

  function fmtPrice(v) {
    const n = Number(v);
    if (v === null || v === undefined || v === "" || Number.isNaN(n)) return "—";
    if (Math.abs(n) >= 10) return fmtNum(n, 2);
    return fmtNum(n, 4);
  }

  function fmtSigned(v, d, suffix) {
    const n = Number(v);
    if (v === null || v === undefined || v === "" || Number.isNaN(n)) return "—";
    const s = (n > 0 ? "+" : "") + fmtNum(n, d);
    return suffix ? s + suffix : s;
  }

  function stripLeadingNum(title) {
    return stripUiEmoji(String(title || "").replace(/^(?:第\s*\d+\s*章|\d+)\s*[·・.、:—\-]\s*/, ""));
  }

  function normalizeTime(p) {
    if (p === null || p === undefined || p === "") return null;
    if (typeof p === "string") {
      const m = p.trim().match(/^(\d{4}-\d{2}-\d{2})/);
      if (m) return m[1];
      const asNum = Number(p);
      if (!Number.isNaN(asNum)) return normalizeTime(asNum);
      return p.slice(0, 10);
    }
    if (typeof p === "number") {
      const sec = p > 1e12 ? Math.floor(p / 1000) : Math.floor(p);
      if (sec > 1e8) {
        const d = new Date(sec * 1000);
        if (!Number.isNaN(d.getTime())) {
          return d.toISOString().slice(0, 10);
        }
      }
      return sec;
    }
    return p;
  }

  function showNotice(msg, isDanger) {
    const el = $("global-notice");
    if (!el) return;
    if (!msg) {
      el.className = "doc-notice";
      el.textContent = "";
      return;
    }
    el.className = isDanger ? "doc-notice show danger" : "doc-notice show";
    el.textContent = msg;
  }

  async function apiGet(url) {
    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) {
      const txt = await res.text().catch(() => res.statusText);
      throw new Error("HTTP " + res.status + ": " + txt);
    }
    return res.json();
  }

  async function apiPost(url, payload) {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload || {}),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.detail || data.error || "HTTP " + res.status);
    }
    return data;
  }

  // ==================== Dual-Mode Data Loader (Live API + Pure Static GitHub Pages) ====================
  function filterStaticOverview(rawOverview, marketFilter, sortBy) {
    const mkt = String(marketFilter || "ALL").toUpperCase();
    const sort = String(sortBy || "confidence");
    const allWatch = Array.isArray(rawOverview.watchlist) ? rawOverview.watchlist : [];
    const filteredWatch = allWatch
      .filter((s) => mkt === "ALL" || s.market === mkt)
      .slice();

    if (sort === "resilience") {
      filteredWatch.sort(
        (a, b) =>
          Number(b.resilience_alpha_pct || 0) - Number(a.resilience_alpha_pct || 0) ||
          Number(b.confidence_score || 0) - Number(a.confidence_score || 0)
      );
    } else if (sort === "change") {
      filteredWatch.sort(
        (a, b) =>
          Number(b.change_pct || 0) - Number(a.change_pct || 0) ||
          Number(b.confidence_score || 0) - Number(a.confidence_score || 0)
      );
    } else {
      filteredWatch.sort(
        (a, b) =>
          Number(b.confidence_score || 0) - Number(a.confidence_score || 0) ||
          Number(b.resilience_alpha_pct || 0) - Number(a.resilience_alpha_pct || 0)
      );
    }

    const ms = rawOverview.monitor_summary || {};
    const filterBucket = (arr) =>
      (Array.isArray(arr) ? arr : []).filter((it) => mkt === "ALL" || it.market === mkt);
    const opp = filterBucket(ms.right_side_opportunities);
    const watch = filterBucket(ms.watch_wait_confirmation);
    const alerts = filterBucket(ms.risk_and_crowding_alerts);

    return Object.assign({}, rawOverview, {
      market_filter: mkt,
      sort_by: sort,
      watchlist: filteredWatch,
      monitor_summary: Object.assign({}, ms, {
        total_scanned: opp.length + watch.length + alerts.length,
        bucket_counts: {
          opportunities: opp.length,
          watching: watch.length,
          alerts: alerts.length,
        },
        right_side_opportunities: opp,
        watch_wait_confirmation: watch,
        risk_and_crowding_alerts: alerts,
      }),
    });
  }

  async function fetchLessonsData() {
    if (state.staticMode) {
      return apiGet("./data/lessons.json");
    }
    try {
      return await apiGet("/api/lessons");
    } catch (e) {
      state.staticMode = true;
      return apiGet("./data/lessons.json");
    }
  }

  async function fetchOverviewData(marketFilter, sortBy) {
    if (state.staticMode) {
      if (!state.staticOverviewFull) {
        state.staticOverviewFull = await apiGet("./data/overview.json");
      }
      return filterStaticOverview(state.staticOverviewFull, marketFilter, sortBy);
    }
    const qs =
      "?market=" +
      encodeURIComponent(marketFilter || "ALL") +
      "&sort=" +
      encodeURIComponent(sortBy || "confidence");
    try {
      return await apiGet("/api/overview" + qs);
    } catch (e) {
      state.staticMode = true;
      state.staticOverviewFull = await apiGet("./data/overview.json");
      return filterStaticOverview(state.staticOverviewFull, marketFilter, sortBy);
    }
  }

  async function fetchSourcesData() {
    if (state.staticMode) {
      return apiGet("./data/sources.json");
    }
    try {
      return await apiGet("/api/sources");
    } catch (e) {
      state.staticMode = true;
      return apiGet("./data/sources.json");
    }
  }

  async function fetchGlossaryData() {
    if (state.staticMode) {
      return apiGet("./data/glossary.json");
    }
    try {
      return await apiGet("/api/glossary");
    } catch (e) {
      state.staticMode = true;
      return apiGet("./data/glossary.json");
    }
  }

  async function fetchAssetData(symbol) {
    const enc = encodeURIComponent(symbol);
    if (state.staticMode) {
      return apiGet("./data/assets/" + enc + ".json");
    }
    try {
      return await apiGet("/api/asset/" + enc);
    } catch (e) {
      state.staticMode = true;
      return apiGet("./data/assets/" + enc + ".json");
    }
  }

  // ==================== Pure Client-Side Mirror of engine/tactics_sizer.py ====================
  function calculateTacticsLocal(params) {
    const p = Object.assign({}, params || {});
    const ETF_SYMBOLS = new Set(["QQQ", "SPY", "IWM", "SMH", "SOXX", "XLK", "DIA"]);
    const MAJOR_CRYPTO = new Set(["BTC-USDT", "ETH-USDT", "BTC", "ETH"]);
    const ACTION_ALIASES = {
      NEW_PROBE_T1: "NEW_PROBE_T1",
      PROBE_T1: "NEW_PROBE_T1",
      T1: "NEW_PROBE_T1",
      T1_PROBE: "NEW_PROBE_T1",
      ADD_PROFIT_T2: "ADD_PROFIT_T2",
      T2: "ADD_PROFIT_T2",
      T2_ADD: "ADD_PROFIT_T2",
      ADD_PULLBACK_T3: "ADD_PULLBACK_T3",
      T3: "ADD_PULLBACK_T3",
      T3_ADD: "ADD_PULLBACK_T3",
      AVERAGE_DOWN_LOSS: "AVERAGE_DOWN_LOSS",
      AVERAGE_DOWN: "AVERAGE_DOWN_LOSS",
      ADD_LOSS: "AVERAGE_DOWN_LOSS",
    };
    const TRANCHE_SHARES = {
      NEW_PROBE_T1: 0.30,
      ADD_PROFIT_T2: 0.40,
      ADD_PULLBACK_T3: 0.30,
      AVERAGE_DOWN_LOSS: 0.30,
    };

    const num = (v, def) => {
      const x = Number(v);
      return v !== null && v !== undefined && v !== "" && Number.isFinite(x) ? x : def;
    };
    const roundTo = (v, d) => {
      const f = Math.pow(10, d);
      return Math.round(v * f) / f;
    };

    const symbol = String(p.symbol || "NVDA").toUpperCase().trim();
    const market = String(p.market || "US_EQUITY").toUpperCase().trim();
    const isCrypto = market === "CRYPTO";
    const annDays = isCrypto ? 365 : 252;

    const accountEquity = Math.max(100.0, num(p.account_equity, 100000.0));
    const currentDrawdownPct = Math.max(
      0.0,
      num(p.current_drawdown_pct !== undefined ? p.current_drawdown_pct : p.drawdown_pct, 0.0)
    );
    const dailyLossPct = Math.max(0.0, num(p.daily_loss_pct, 0.0));
    const confidenceScore = Math.max(0, Math.min(100, Math.round(num(p.confidence_score, 80))));

    const rawAction = String(p.action_type || p.action || "NEW_PROBE_T1").toUpperCase().trim();
    const actionType = ACTION_ALIASES[rawAction] || "NEW_PROBE_T1";
    const reversalState = String(p.reversal_state || "UPTREND_ACTIVE").toUpperCase().trim();

    const entryPrice = num(p.entry_price, 100.0);
    if (entryPrice <= 0) {
      throw new Error("entry_price must be > 0");
    }
    let atr14 = num(p.atr14, entryPrice * (isCrypto ? 0.035 : 0.022));
    if (atr14 <= 0) atr14 = entryPrice * (isCrypto ? 0.035 : 0.022);

    const defaultStopMult = isCrypto ? 2.5 : 2.0;
    let stopPrice = num(p.stop_price, entryPrice - defaultStopMult * atr14);
    if (stopPrice <= 0 || stopPrice >= entryPrice) {
      stopPrice = Math.max(0.01, entryPrice - defaultStopMult * atr14);
    }

    const stopDistance = entryPrice - stopPrice;
    const stopDistancePct = (stopDistance / entryPrice) * 100.0;
    const stopDistanceAtr = stopDistance / atr14;

    const unrealizedPnlAtr = num(p.unrealized_pnl_atr, 0.0);
    const leverage = Math.max(1.0, num(p.leverage, 1.0));
    const daysToEarnings = p.days_to_earnings;
    const fundingRateAnnPct = p.funding_rate_ann_pct;
    const fomcHoursAway = p.fomc_hours_away;
    const pullbackVolRatio = p.pullback_vol_ratio;

    let annVolPct;
    if (p.annualized_vol_pct !== undefined && p.annualized_vol_pct !== null && num(p.annualized_vol_pct, 0) > 0) {
      annVolPct = num(p.annualized_vol_pct, 32.0);
    } else if (p.annualized_vol !== undefined && p.annualized_vol !== null && num(p.annualized_vol, 0) > 0) {
      const av = num(p.annualized_vol, 0.32);
      annVolPct = av <= 3.0 ? av * 100.0 : av;
    } else {
      const estDailySigma = Math.max(0.004, (atr14 / entryPrice) / 1.25);
      annVolPct = estDailySigma * Math.sqrt(annDays) * 100.0;
    }
    const annVolDec = Math.max(0.05, annVolPct / 100.0);

    const baseRiskPct = num(p.base_risk_pct, isCrypto ? 0.50 : 0.75);
    const isEtf = p.is_etf !== undefined ? Boolean(p.is_etf) : ETF_SYMBOLS.has(symbol);
    let maxWeightPct;
    if (p.max_weight_pct !== undefined && p.max_weight_pct !== null) {
      maxWeightPct = num(p.max_weight_pct, 15.0);
    } else if (isCrypto) {
      maxWeightPct = MAJOR_CRYPTO.has(symbol) ? 20.0 : 8.0;
    } else {
      maxWeightPct = isEtf ? 25.0 : 15.0;
    }
    const targetPosVolPct = num(p.target_pos_vol_pct, isCrypto ? 5.5 : 6.0);

    // 4-Tier Drawdown Governor
    let ddGov;
    if (currentDrawdownPct >= 11.0 || dailyLossPct >= 3.0) {
      ddGov = {
        tier: 3,
        code: "TIER_3_FREEZE",
        label_zh: "Tier 3 熔断休眠 (DD≥11% 或单日亏≥3%)",
        risk_multiplier: 0.0,
        max_gross_exposure_pct: 0.0,
        min_confidence: 101,
        cooldown_zh: "强制冻结新开仓 72h（Crypto）/ 5 个交易日（美股），须先纸面/极小额连续盈利3笔再逐级恢复。",
      };
    } else if (currentDrawdownPct >= 7.5) {
      ddGov = {
        tier: 2,
        code: "TIER_2_DEFENSIVE",
        label_zh: "Tier 2 二级防御 (7.5% ≤ DD < 11.0%)",
        risk_multiplier: 0.35,
        max_gross_exposure_pct: 35.0,
        min_confidence: 85,
        cooldown_zh: "仅限 S 级（≥85分）共振龙头，风险预算压缩至 0.35x，审计近期是否违背逆势禁补纪律。",
      };
    } else if (currentDrawdownPct >= 4.0) {
      ddGov = {
        tier: 1,
        code: "TIER_1_THROTTLE",
        label_zh: "Tier 1 一级减速 (4.0% ≤ DD < 7.5%)",
        risk_multiplier: 0.65,
        max_gross_exposure_pct: 65.0,
        min_confidence: 75,
        cooldown_zh: "砍掉 B 级低胜率单，仅执行 A/S 级（≥75分）右侧龙头，清理组合最弱持仓。",
      };
    } else {
      ddGov = {
        tier: 0,
        code: "TIER_0_NORMAL",
        label_zh: "Tier 0 正常巡航 (DD < 4.0%)",
        risk_multiplier: 1.0,
        max_gross_exposure_pct: 100.0,
        min_confidence: 60,
        cooldown_zh: "组合健康，按 3-4-3 正金字塔标准节奏执行（T1 30% → T2 40% → T3 30%）。",
      };
    }

    let confMult = 0.0;
    let confMultLabel = "C级弱信号 (<60分 · 0.00x 仅观察不开仓)";
    if (confidenceScore >= 85) {
      confMult = 1.0;
      confMultLabel = "S级共振信号 (1.00x 满额风险预算)";
    } else if (confidenceScore >= 75) {
      confMult = 0.8;
      confMultLabel = "A级强势信号 (0.80x 标准主力预算)";
    } else if (confidenceScore >= 60) {
      confMult = 0.5;
      confMultLabel = "B级观察信号 (0.50x 半额试错预算)";
    }

    let blocked = false;
    const blockReasons = [];
    const warnings = [];
    const flags = [];
    let eventRiskMult = 1.0;

    // 1) [JQ-004] Anti-trend averaging down hard block
    if (actionType === "AVERAGE_DOWN_LOSS" && reversalState !== "REVERSAL_CONFIRMED") {
      blocked = true;
      flags.push("ANTI_TREND_AVERAGING_DOWN_BLOCKED");
      blockReasons.push(
        "触发 Jackal 铁律硬拦截 [JQ-004]：在趋势并没有确定反转的情况下激进补仓是危险的！" +
          "当前趋势状态为 " + reversalState + "（未达到 REVERSAL_CONFIRMED 右侧四重反转门控），" +
          "核准补仓数量强制归零（0）。请严守原止损位 $" + stopPrice.toFixed(2) + "，严禁越跌越补摊低均价。"
      );
    } else if (actionType === "AVERAGE_DOWN_LOSS" && reversalState === "REVERSAL_CONFIRMED") {
      flags.push("REVERSAL_CONFIRMED_FRESH_PROBE");
      warnings.push(
        "当前已通过右侧反转确认（REVERSAL_CONFIRMED），但严禁无预算马丁式重仓补仓：" +
          "仅允许按独立右侧 T1 试错仓（30%）轻仓试探，且必须重新锚定硬止损。"
      );
    }

    // 2) T2/T3 profit cushion hard block (< +1.0 ATR)
    if ((actionType === "ADD_PROFIT_T2" || actionType === "ADD_PULLBACK_T3") && unrealizedPnlAtr < 1.0) {
      blocked = true;
      flags.push("INSUFFICIENT_PROFIT_CUSHION");
      blockReasons.push(
        "利润垫不足拦截：顺势金字塔加仓（" + actionType + "）硬性要求已有持仓浮盈 ≥ +1.0 ATR，" +
          "当前仅 " + fmtSigned(unrealizedPnlAtr, 2, " ATR") + "。无利润垫加仓会导致合并均价贴近现价，一次正常洗盘即可击穿本金！"
      );
    }

    if (actionType === "ADD_PULLBACK_T3" && pullbackVolRatio !== null && pullbackVolRatio !== undefined && num(pullbackVolRatio, 0) >= 0.85) {
      flags.push("T3_PULLBACK_VOLUME_HIGH");
      warnings.push(
        "T3 回踩加仓提示：当前回踩成交量比 " + num(pullbackVolRatio, 0).toFixed(2) + "x（理想应缩量 <0.80x），抛压尚未完全枯竭，建议确认尾盘收阳后再加仓。"
      );
    }

    // 3) Tier 3 Freeze or Confidence below tier floor
    if (ddGov.tier === 3) {
      blocked = true;
      flags.push("DRAWDOWN_TIER3_FREEZE");
      blockReasons.push(
        "触发组合回撤 Tier 3 熔断 [JQ-007/JQ-008]：当前回撤 " + currentDrawdownPct.toFixed(1) + "% " +
          "（单日亏损 " + dailyLossPct.toFixed(1) + "%），风险乘数归零（0.00x），冻结一切新开仓！"
      );
    } else if (confidenceScore < ddGov.min_confidence) {
      blocked = true;
      flags.push("CONFIDENCE_BELOW_TIER_FLOOR");
      blockReasons.push(
        "信号置信度不足拦截：当前回撤档位（Tier " + ddGov.tier + "）要求信号置信度 ≥ " + ddGov.min_confidence + " 分，" +
          "当前仅 " + confidenceScore + " 分（" + confMultLabel + "），系统拦截开仓。"
      );
    }

    // 4) Unsafe Leverage
    let liquidationPrice = null;
    if (leverage > 1.0) {
      const liqDistFrac = 0.90 / leverage;
      liquidationPrice = Math.max(0.01, entryPrice * (1.0 - liqDistFrac));
      if (liquidationPrice >= stopPrice) {
        blocked = true;
        flags.push("UNSAFE_LEVERAGE_LIQ_BEFORE_STOP");
        blockReasons.push(
          "致命高杠杆拦截 [JQ-008]：当前 " + leverage.toFixed(2) + "x 杠杆下预估强平价 $" + liquidationPrice.toFixed(2) +
            " 已高于（先于）客观止损价 $" + stopPrice.toFixed(2) + "！价格尚未触及技术止损即会先遭遇强制爆仓，请立即降杠杆！"
        );
      } else if (isCrypto && leverage > 1.5) {
        flags.push("ELEVATED_CRYPTO_LEVERAGE");
        warnings.push(
          "Crypto 杠杆偏高提示：当前杠杆 " + leverage.toFixed(2) + "x 超过系统化建议上限 1.5x（预估强平价 $" + liquidationPrice.toFixed(2) + "），建议现货 1.0x 或逐仓 ≤1.5x 防止极端插针。"
        );
      } else if (!isCrypto && leverage > 1.0) {
        flags.push("US_OVERNIGHT_MARGIN_WARNING");
        warnings.push(
          "美股融资杠杆提示：美股存在隔夜跳空风险（" + leverage.toFixed(2) + "x 杠杆），强烈建议现金 1.0x 运作。"
        );
      }
    }

    // 5) Pre-earnings binary risk
    if (!isCrypto && daysToEarnings !== null && daysToEarnings !== undefined && num(daysToEarnings, 999) <= 2.0 && unrealizedPnlAtr < 2.5) {
      flags.push("PRE_EARNINGS_BINARY_RISK");
      eventRiskMult *= 0.50;
      warnings.push(
        "财报二元风险预警 [JQ-011]：距财报发布仅 " + Math.trunc(num(daysToEarnings, 0)) + " 天且无 ≥2.5 ATR 利润垫，系统已将本次仓位预算自动减半（0.50x）；更佳做法是等待财报落地后再按右侧规则介入。"
      );
    }

    // 6) Crypto high funding crowding
    if (isCrypto && fundingRateAnnPct !== null && fundingRateAnnPct !== undefined && num(fundingRateAnnPct, 0) > 35.0) {
      flags.push("HIGH_CRYPTO_FUNDING_CROWDING");
      eventRiskMult *= 0.60;
      warnings.push(
        "Crypto 资金费率拥挤红灯 [JQ-012]：永续年化资金费率 " + num(fundingRateAnnPct, 0).toFixed(1) + "% > 35%，多头杠杆高度拥挤极易诱发连环插针清算！系统已将风险敞口自动节流至 0.60x，严禁追高。"
      );
    }

    // 7) FOMC window
    if (fomcHoursAway !== null && fomcHoursAway !== undefined && num(fomcHoursAway, 999) <= 4.0) {
      flags.push("MACRO_EVENT_WINDOW");
      eventRiskMult *= 0.50;
      warnings.push(
        "宏观事件窗口预警：距 FOMC/CPI/非农等重大事件仅 " + num(fomcHoursAway, 0).toFixed(1) + " 小时，建议冻结新开 T1 试错仓。"
      );
    }

    // 8) Narrow stop
    if (stopDistanceAtr < 0.8) {
      flags.push("NARROW_STOP_NOISE");
      warnings.push(
        "止损过窄提示：当前止损距离仅 " + stopDistanceAtr.toFixed(2) + " ATR（<0.8 ATR），极易被正常日内噪音扫损，建议放宽至 " +
          defaultStopMult.toFixed(1) + " ATR（约 $" + (entryPrice - defaultStopMult * atr14).toFixed(2) + "）并相应缩小股数/币数。"
      );
    }

    const ddMult = ddGov.risk_multiplier;
    const effectiveRiskPct = baseRiskPct * confMult * ddMult * eventRiskMult;
    const fullRiskBudgetDollars = accountEquity * (effectiveRiskPct / 100.0);

    const qRisk = stopDistance > 0 ? fullRiskBudgetDollars / stopDistance : 0.0;
    const qVol = (accountEquity * (targetPosVolPct / 100.0)) / (annVolDec * entryPrice);
    const effectiveMaxWeightPct = Math.min(maxWeightPct, ddGov.max_gross_exposure_pct);
    const qMaxWeight = (accountEquity * (effectiveMaxWeightPct / 100.0)) / entryPrice;

    let fullTargetQty = 0.0;
    let bindingConstraint = "BLOCKED";
    if (!blocked && confMult > 0.0 && ddMult > 0.0) {
      const candidates = [
        ["RISK_BUDGET", qRisk],
        ["VOL_TARGET", qVol],
        [maxWeightPct <= ddGov.max_gross_exposure_pct ? "MAX_WEIGHT" : "DRAWDOWN_CAP", qMaxWeight],
      ];
      candidates.sort((a, b) => a[1] - b[1]);
      bindingConstraint = candidates[0][0];
      fullTargetQty = Math.max(0.0, candidates[0][1]);
    }

    const qtyPrec = isCrypto ? 4 : 2;
    const pricePrec = entryPrice >= 10 ? 2 : 4;
    const roundQty = (q) => {
      if (q <= 0) return 0.0;
      return isCrypto ? roundTo(q, qtyPrec) : Math.floor(q * 100.0) / 100.0;
    };

    const fullTargetQtyR = roundQty(fullTargetQty);
    const fullTargetNotional = roundTo(fullTargetQtyR * entryPrice, 2);
    const fullTargetWeightPct = roundTo((fullTargetNotional / accountEquity) * 100.0, 2);

    const t1Qty = roundQty(fullTargetQty * 0.30);
    const t2Qty = roundQty(fullTargetQty * 0.40);
    const t3Qty = roundQty(fullTargetQty * 0.30);
    const t2UnlockPrice = roundTo(entryPrice + 1.0 * atr14, pricePrec);
    const t3PullbackZone = roundTo(entryPrice + 1.4 * atr14, pricePrec);

    const tranchePlan = [
      {
        tranche: "T1",
        label_zh: "T1 试错仓 (30%)",
        weight_share_pct: 30,
        qty: t1Qty,
        notional: roundTo(t1Qty * entryPrice, 2),
        trigger_price: roundTo(entryPrice, pricePrec),
        stop_rule_zh: "初始硬止损 S1 = $" + stopPrice.toFixed(pricePrec) + "（约 -" + stopDistanceAtr.toFixed(2) + " ATR），亏损严格封顶",
        condition_zh: "右侧信号确认且通过回撤/事件门控后打入首笔试错仓；若浮亏严禁补仓。",
      },
      {
        tranche: "T2",
        label_zh: "T2 核心确认加仓 (+40%)",
        weight_share_pct: 40,
        qty: t2Qty,
        notional: roundTo(t2Qty * t2UnlockPrice, 2),
        trigger_price: t2UnlockPrice,
        stop_rule_zh: "加仓后将合并总仓位止损上移至保本位 $" + entryPrice.toFixed(pricePrec) + "（Breakeven）或最新 Higher Low",
        condition_zh: "必须等价格向上脱离成本 ≥ +1.0 ATR（达到 $" + t2UnlockPrice.toFixed(pricePrec) + "）产生利润垫后解锁。",
      },
      {
        tranche: "T3",
        label_zh: "T3 顺势回踩满配 (+30%)",
        weight_share_pct: 30,
        qty: t3Qty,
        notional: roundTo(t3Qty * t3PullbackZone, 2),
        trigger_price: t3PullbackZone,
        stop_rule_zh: "合并止损上移至 T2 关键支撑位，锁定整体立于不败之地",
        condition_zh: "主升浪首次缩量回踩 10EMA/20EMA 企稳（Vol < 0.8x Vol_MA20）且保有 ≥ +1.0 ATR 利润垫。",
      },
    ];

    const actionShare = TRANCHE_SHARES[actionType] || 0.30;
    const approvedQty = blocked ? 0.0 : roundQty(fullTargetQty * actionShare);
    const approvedNotional = roundTo(approvedQty * entryPrice, 2);
    const approvedWeightPct = roundTo((approvedNotional / accountEquity) * 100.0, 2);
    const approvedRiskDollars = roundTo(approvedQty * stopDistance, 2);
    const approvedRiskPct = roundTo((approvedRiskDollars / accountEquity) * 100.0, 3);

    const tp1Price = roundTo(entryPrice + 1.5 * stopDistance, pricePrec);
    const tp2Price = roundTo(entryPrice + 3.0 * stopDistance, pricePrec);
    const chandelierHint = roundTo(entryPrice - 3.0 * atr14, pricePrec);

    const profitTakingPlan = {
      r_unit: roundTo(stopDistance, pricePrec),
      tp1: {
        r_multiple: 1.5,
        target_price: tp1Price,
        trim_fraction: "1/3",
        action_zh: "到达 +1.5R ($" + tp1Price.toFixed(pricePrec) + ") 减仓 1/3 锁定现金利润，剩余 2/3 止损推至保本位 $" + entryPrice.toFixed(pricePrec) + "。",
      },
      tp2: {
        r_multiple: 3.0,
        target_price: tp2Price,
        trim_fraction: "1/3",
        action_zh: "到达 +3.0R ($" + tp2Price.toFixed(pricePrec) + ") 或触发拥挤度极值警报时再减仓 1/3，防止高潮顶大幅回吐。",
      },
      runner: {
        trim_fraction: "剩余 1/3 尾仓",
        trailing_rule_zh:
          "不设固定止盈上限，采用 Chandelier Exit（近20日最高价 - 3.0×ATR14，初始参考 $" +
          chandelierHint.toFixed(pricePrec) +
          "）或日线收盘有效跌破 20EMA 清空尾仓，吃尽大趋势肥尾。",
      },
    };

    let ruleExplanationZh;
    if (blocked) {
      ruleExplanationZh = blockReasons.join(" ");
    } else {
      const constraintMap = {
        RISK_BUDGET: "单笔固定风险预算 (ATR Stop)",
        VOL_TARGET: "年化目标波动率上限 (" + annDays + "d Vol-Target)",
        MAX_WEIGHT: "单标的最大权重硬上限 (" + Math.round(maxWeightPct) + "%)",
        DRAWDOWN_CAP: "回撤档位总仓位上限 (Tier " + ddGov.tier + ")",
      };
      const constraintZh = constraintMap[bindingConstraint] || bindingConstraint;
      ruleExplanationZh =
        "核准执行 " + actionType + "（占比 " + Math.round(actionShare * 100) + "%）：建议下单 " + approvedQty + " 单位" +
        "（名义仓位 $" + fmtNum(approvedNotional, 2) + "，占净值 " + approvedWeightPct.toFixed(2) + "%），" +
        "本笔最大止损风险 $" + fmtNum(approvedRiskDollars, 2) + "（占净值 " + approvedRiskPct.toFixed(2) + "%）。" +
        "当前紧约束为『" + constraintZh + "』；年化波动率按 " + annDays + " 日基数计为 " + annVolPct.toFixed(1) + "%。";
    }

    return {
      symbol: symbol,
      market: market,
      annualization_days: annDays,
      action_type: actionType,
      reversal_state: reversalState,
      blocked: blocked,
      block_reasons: blockReasons,
      warnings: warnings,
      flags: flags,
      approved_qty: approvedQty,
      approved_notional: approvedNotional,
      approved_weight_pct: approvedWeightPct,
      approved_risk_dollars: approvedRiskDollars,
      approved_risk_pct: approvedRiskPct,
      full_target_qty: fullTargetQtyR,
      full_target_notional: fullTargetNotional,
      full_target_weight_pct: fullTargetWeightPct,
      binding_constraint: bindingConstraint,
      sizing_components: {
        q_risk: roundQty(qRisk),
        q_vol: roundQty(qVol),
        q_max_weight: roundQty(qMaxWeight),
        annualized_vol_pct: roundTo(annVolPct, 2),
        base_risk_pct: roundTo(baseRiskPct, 3),
        confidence_multiplier: confMult,
        confidence_multiplier_label_zh: confMultLabel,
        drawdown_multiplier: ddMult,
        event_risk_multiplier: roundTo(eventRiskMult, 3),
        effective_risk_pct: roundTo(effectiveRiskPct, 3),
        stop_distance: roundTo(stopDistance, pricePrec),
        stop_distance_pct: roundTo(stopDistancePct, 2),
        stop_distance_atr: roundTo(stopDistanceAtr, 2),
        liquidation_price_est: liquidationPrice ? roundTo(liquidationPrice, pricePrec) : null,
      },
      drawdown_governor: ddGov,
      tranche_plan: tranchePlan,
      profit_taking_plan: profitTakingPlan,
      rule_explanation_zh: ruleExplanationZh,
    };
  }

  function formatReversalLabel(st) {
    const m = {
      UPTREND_ACTIVE: "主升顺势",
      REVERSAL_CONFIRMED: "右侧反转确认",
      CHOP_NEUTRAL: "震荡中性",
      DOWNTREND_LOCKED: "空头锁定 · 禁补",
    };
    return m[st] || st || "震荡中性";
  }

  function formatTrancheLabel(tr, rev) {
    const t = String(tr || "WATCH_ONLY").toUpperCase();
    if (rev === "DOWNTREND_LOCKED" || t.includes("BLOCK") || t.includes("LOCK")) {
      return "禁止补仓 · 等右侧反转";
    }
    if (t.includes("T1") || t.includes("PROBE")) return "T1 试错 (30%)";
    if (t.includes("T2") || t.includes("ADD_PROFIT")) return "T2 浮盈加仓 (+40%)";
    if (t.includes("T3") || t.includes("PULLBACK")) return "T3 回踩满配 (+30%)";
    return "观察等待";
  }

  function formatCategoryZh(cat) {
    const map = {
      TRADING_TACTICS: "交易手法",
      RELATIVE_STRENGTH: "抗跌强弱",
      REGIME_BREADTH: "市场宽度",
      VOLATILITY_TAIL: "波动与尾部",
      FUNDAMENTAL_AI_MACRO: "基本面与宏观",
      TOOLBOX_METHODOLOGY: "方法论与工具",
      MISTAKE_POSTMORTEM: "犯错与复盘",
      RISK_MANAGEMENT: "风控纪律",
    };
    return map[String(cat || "").toUpperCase()] || stripUiEmoji(cat) || "方法论";
  }

  function auditBucketMeta(bucket, fallbackBadge) {
    const b = String(bucket || "").toUpperCase();
    if (b === "VALIDATED_SIGNAL_OR_TACTIC" || b === "VALIDATED") {
      return {
        key: "VALIDATED",
        label: stripUiEmoji(fallbackBadge) || "验证有效",
        badgeCls: "badge-validated",
        cardCls: "case-validated",
        boxCls: "box-validated",
      };
    }
    if (b === "DIVERGED_OR_FAILED_CALL" || b === "DIVERGED" || b === "FAILED") {
      return {
        key: "DIVERGED",
        label: stripUiEmoji(fallbackBadge) || "走势背离·失效复盘",
        badgeCls: "badge-diverged",
        cardCls: "case-diverged",
        boxCls: "box-diverged",
      };
    }
    if (b === "EXPLICIT_MISTAKE_LESSON" || b === "MISTAKE") {
      return {
        key: "MISTAKE",
        label: stripUiEmoji(fallbackBadge) || "犯错避坑经验",
        badgeCls: "badge-mistake",
        cardCls: "case-mistake",
        boxCls: "box-mistake",
      };
    }
    return {
      key: "NOTE",
      label: stripUiEmoji(fallbackBadge) || "产业与宏观笔记",
      badgeCls: "badge-note",
      cardCls: "",
      boxCls: "",
    };
  }

  function inferCaseTone(item, lessonId) {
    const kind = String(item.outcome_kind || item.audit_bucket || "").toLowerCase();
    if (kind === "validated" || kind === "validated_signal_or_tactic") {
      return auditBucketMeta("VALIDATED_SIGNAL_OR_TACTIC", item.outcome_badge_zh);
    }
    if (kind === "diverged" || kind === "failed" || kind === "diverged_or_failed_call") {
      return auditBucketMeta("DIVERGED_OR_FAILED_CALL", item.outcome_badge_zh);
    }
    if (kind === "mistake" || kind === "explicit_mistake_lesson") {
      return auditBucketMeta("EXPLICIT_MISTAKE_LESSON", item.outcome_badge_zh);
    }
    if (kind === "note" || kind === "macro_or_fundamental_note") {
      return auditBucketMeta("MACRO_OR_FUNDAMENTAL_NOTE", item.outcome_badge_zh);
    }
    const badge = stripUiEmoji(item.outcome_badge_zh || item.kind || "");
    const lower = badge.toLowerCase();
    if (
      lower.includes("背离") ||
      lower.includes("失效") ||
      lower.includes("误判") ||
      lower.includes("反向") ||
      lower.includes("diverged") ||
      lower.includes("failed")
    ) {
      return auditBucketMeta("DIVERGED_OR_FAILED_CALL", badge);
    }
    if (
      lower.includes("犯错") ||
      lower.includes("教训") ||
      lower.includes("避坑") ||
      lower.includes("爆仓") ||
      lower.includes("mistake")
    ) {
      return auditBucketMeta("EXPLICIT_MISTAKE_LESSON", badge);
    }
    if (
      lower.includes("有效") ||
      lower.includes("验证") ||
      lower.includes("命中") ||
      lower.includes("跑赢") ||
      lower.includes("validated")
    ) {
      return auditBucketMeta("VALIDATED_SIGNAL_OR_TACTIC", badge);
    }
    if (lessonId === "lesson-6") {
      return auditBucketMeta("DIVERGED_OR_FAILED_CALL", badge || "走势背离·失效复盘");
    }
    if (lessonId === "lesson-7") {
      return auditBucketMeta("EXPLICIT_MISTAKE_LESSON", badge || "犯错避坑经验");
    }
    return auditBucketMeta("VALIDATED_SIGNAL_OR_TACTIC", badge || "实盘验真案例");
  }

  function buildLightChartOpts(LC) {
    return {
      layout: {
        background: { color: "#FFFFFF" },
        textColor: C_TEXT,
        fontFamily: '"SF Mono", ui-monospace, Menlo, monospace',
        fontSize: 11,
      },
      grid: {
        vertLines: { color: C_GRID },
        horzLines: { color: C_GRID },
      },
      crosshair: {
        mode: LC.CrosshairMode ? LC.CrosshairMode.Normal : 0,
        vertLine: { color: "#94A3B8", width: 1, style: 2 },
        horzLine: { color: "#94A3B8", width: 1, style: 2 },
      },
      rightPriceScale: {
        borderColor: C_AXIS,
      },
      timeScale: {
        borderColor: C_AXIS,
        timeVisible: false,
        rightOffset: 6,
      },
    };
  }

  // ==================== Mobile Slide-Over Drawer & Reading Progress ====================
  function openMobileDrawer() {
    const sb = $("doc-sidebar");
    const bd = $("sidebar-backdrop");
    const btn = $("mobile-toc-btn");
    if (sb) sb.classList.add("drawer-open");
    if (bd) bd.classList.add("show");
    if (btn) btn.setAttribute("aria-expanded", "true");
    document.body.classList.add("drawer-locked");
  }

  function closeMobileDrawer() {
    const sb = $("doc-sidebar");
    const bd = $("sidebar-backdrop");
    const btn = $("mobile-toc-btn");
    if (sb) sb.classList.remove("drawer-open");
    if (bd) bd.classList.remove("show");
    if (btn) btn.setAttribute("aria-expanded", "false");
    document.body.classList.remove("drawer-locked");
  }

  function toggleMobileDrawer() {
    const sb = $("doc-sidebar");
    if (sb && sb.classList.contains("drawer-open")) {
      closeMobileDrawer();
    } else {
      openMobileDrawer();
    }
  }

  function updateMobileTocLabel(route) {
    const lbl = $("mobile-toc-label");
    if (!lbl) return;
    const badge = ROUTE_SHORT_BADGES[route] || route;
    lbl.textContent = "目录 · " + badge;
  }

  function updateReadingProgress() {
    const bar = $("reading-progress-bar");
    if (!bar) return;
    const docEl = document.documentElement;
    const scrollTop = window.scrollY || docEl.scrollTop || 0;
    const maxScroll = Math.max(0, docEl.scrollHeight - window.innerHeight);
    const pct = maxScroll > 0 ? Math.min(100, Math.max(0, (scrollTop / maxScroll) * 100)) : 0;
    bar.style.width = pct.toFixed(1) + "%";
  }

  function saveLastRoute(route) {
    try {
      window.localStorage.setItem(LAST_ROUTE_STORAGE_KEY, route);
    } catch (e) {}
  }

  function loadSavedLastRoute() {
    try {
      const saved = window.localStorage.getItem(LAST_ROUTE_STORAGE_KEY);
      if (saved && ROUTE_ORDER.includes(saved)) return saved;
    } catch (e) {}
    return null;
  }

  // ==================== Book Routing ====================
  function navigateTo(route, opts) {
    const options = opts || {};
    const target = ROUTE_ORDER.includes(route) ? route : ROUTE_ORDER[0] || "lesson-1";
    state.route = target;
    saveLastRoute(target);
    updateMobileTocLabel(target);
    closeMobileDrawer();

    document.querySelectorAll(".sidebar-link").forEach((btn) => {
      btn.classList.toggle("active", btn.getAttribute("data-route") === target);
    });

    const isLesson = target.startsWith("lesson-");
    closeGlossaryPopover();
    $("view-lesson").classList.toggle("active", isLesson);
    $("view-appendix-a").classList.toggle("active", target === "appendix-a");
    $("view-appendix-b").classList.toggle("active", target === "appendix-b");
    $("view-appendix-c").classList.toggle("active", target === "appendix-c");
    if ($("view-appendix-d")) {
      $("view-appendix-d").classList.toggle("active", target === "appendix-d");
    }

    if (isLesson) {
      renderLesson(target);
      requestAnimationFrame(() => resizeLessonChart());
    } else if (target === "appendix-a") {
      requestAnimationFrame(() => {
        ensureSignalCharts();
        resizeSignalCharts();
        if (state.selectedAsset) renderSignalCharts(state.selectedAsset);
      });
    } else if (target === "appendix-b") {
      if (options.symbol) {
        loadAssetIntoTactics(options.symbol);
      }
    } else if (target === "appendix-c") {
      if (options.sourceId) {
        state.highlightedSourceId = options.sourceId;
        state.sourcesFilter = "ALL";
        state.sourcesQuery = "";
        if ($("sources-search")) $("sources-search").value = "";
        syncSourcesFilterTabUI();
        renderSources();
        requestAnimationFrame(() => {
          const card = document.querySelector(
            '[data-source-id="' + options.sourceId + '"]'
          );
          if (card) card.scrollIntoView({ behavior: "smooth", block: "center" });
        });
      }
    } else if (target === "appendix-d") {
      if (options.termKey) {
        state.highlightedTermKey = options.termKey;
        state.glossaryCatFilter = "ALL";
        state.glossaryQuery = "";
        if ($("glossary-search")) $("glossary-search").value = "";
        syncGlossaryCatTabUI();
      }
      renderAppendixD();
      if (options.termKey) {
        requestAnimationFrame(() => {
          const card = document.querySelector(
            '[data-glossary-card="' + options.termKey + '"]'
          );
          if (card) card.scrollIntoView({ behavior: "smooth", block: "center" });
        });
      }
    }

    if (!options.skipHash && window.location.hash !== "#" + target) {
      try {
        history.replaceState(null, "", "#" + target);
      } catch (e) {}
    }

    if (!options.keepScroll && !options.sourceId && !options.termKey) {
      window.scrollTo({ top: 0, behavior: "instant" });
    }
    requestAnimationFrame(updateReadingProgress);
  }

  // ==================== Header Provenance ====================
  function updateHeaderProvenance(prov, dataMode, corpusStats) {
    if (prov) state.provenance = prov;
    if (dataMode) state.dataMode = dataMode;
    if (corpusStats) state.corpusStats = corpusStats;

    const p = state.provenance || {};
    const cs = state.corpusStats || {};
    const mode = String(p.mode || state.dataMode || "").toUpperCase();
    const usDate = p.us_as_of_date || "";
    const crDate = p.crypto_as_of_date || "";
    const latestDate = usDate || crDate || "";
    const isReal =
      mode === "REAL_MARKET_DATA" ||
      mode === "LIVE_PUBLIC_OVERLAY" ||
      Boolean(latestDate);

    const totalPosts = Number(cs.total_posts || 185);
    const totalChars = Number(cs.total_chars || 95971);
    const wanChars = (totalChars / 10000).toFixed(1);

    const dot = $("data-status-dot");
    const txt = $("data-status-text");
    if (dot) dot.className = isReal ? "meta-dot" : "meta-dot warn";
    if (txt) {
      const corpusPrefix =
        "基于 @Jackal_quant " +
        totalPosts +
        " 篇真实原帖 (" +
        wanChars +
        "万字) 验真提炼";
      if (isReal && latestDate) {
        txt.textContent = corpusPrefix + " · 真实日线截至 " + latestDate;
      } else if (isReal) {
        txt.textContent = corpusPrefix + " · 真实日线行情已就绪";
      } else {
        txt.textContent = corpusPrefix + " · 本地回退数据";
      }
    }

    const foot = $("footer-status");
    if (foot) {
      foot.textContent =
        "Jackal 量化方法论整理与跨市场信号研习站 · " +
        totalPosts +
        " 篇真实原帖验真" +
        (latestDate ? " · 真实日线截至 " + latestDate : "");
    }
  }

  // ==================== Dynamic 3-Part / 8-Chapter Book TOC ====================
  async function loadLessons() {
    const data = await fetchLessonsData();
    state.lessons = Array.isArray(data) ? data : data.lessons || [];
    if (data && (data.data_provenance || data.corpus_stats || data.full_history_stats)) {
      updateHeaderProvenance(
        data.data_provenance,
        data.data_mode,
        data.full_history_stats || data.corpus_stats
      );
    }
    syncSidebarLessonTitles();
    if (state.route.startsWith("lesson-")) {
      renderLesson(state.route);
    }
  }

  function syncSidebarLessonTitles() {
    const container = $("sidebar-parts-container");
    if (!container || !state.lessons.length) return;

    ROUTE_ORDER = state.lessons.map((l) => l.id).concat(APPENDIX_ROUTES);

    // Group chapters in order by part_title / part_id
    const groups = [];
    const groupMap = new Map();
    state.lessons.forEach((les, idx) => {
      const num = les.number || String(idx + 1).padStart(2, "0");
      const cleanTitle = stripLeadingNum(les.title);
      const fallbackShort =
        cleanTitle.length > 15 ? cleanTitle.split("：")[0] : cleanTitle;
      const shortTitle =
        stripUiEmoji(les.toc_title || "") ||
        TOC_SHORT_TITLES[les.id] ||
        fallbackShort;
      ROUTE_TITLES[les.id] = "第" + num + "章 · " + shortTitle;
      ROUTE_SHORT_BADGES[les.id] = "第" + num + "章";

      const partKey = les.part_id || les.part_title || "part-default";
      const partTitle = stripUiEmoji(
        les.part_title ||
          (idx < 5
            ? "第一编：有效量化信号与交易体系"
            : idx < 7
            ? "第二编：误判复盘与犯错避坑经验"
            : "第三编：程序化盯盘 SOP")
      );
      if (!groupMap.has(partKey)) {
        const g = { key: partKey, title: partTitle, items: [] };
        groupMap.set(partKey, g);
        groups.push(g);
      }
      groupMap.get(partKey).items.push({
        id: les.id,
        num: num,
        shortTitle: shortTitle,
      });
    });

    container.innerHTML = groups
      .map((g) => {
        const itemsHtml = g.items
          .map((it) => {
            const active = state.route === it.id ? " active" : "";
            return (
              '<li><button type="button" class="sidebar-link' +
              active +
              '" data-route="' +
              esc(it.id) +
              '"><span class="sb-pill">' +
              esc(it.num) +
              '</span><span class="sb-text">' +
              esc(it.shortTitle) +
              "</span></button></li>"
            );
          })
          .join("");
        return (
          '<div class="sidebar-group">' +
          '<div class="sidebar-group-title">' +
          esc(g.title) +
          "</div>" +
          '<ul class="sidebar-list">' +
          itemsHtml +
          "</ul>" +
          "</div>"
        );
      })
      .join("");

    container.querySelectorAll(".sidebar-link").forEach((btn) => {
      btn.addEventListener("click", () => {
        navigateTo(btn.getAttribute("data-route"));
      });
    });

    updateMobileTocLabel(state.route);

    // Keep Appendix A "Prev Chapter" synced to the last lesson (e.g. lesson-8)
    const lastLesson = state.lessons[state.lessons.length - 1];
    if (lastLesson) {
      const prevBtn = $("appendix-a-prev-btn");
      const prevTitle = $("appendix-a-prev-title");
      if (prevBtn) prevBtn.setAttribute("data-nav-target", lastLesson.id);
      if (prevTitle) {
        prevTitle.textContent = "← " + (ROUTE_TITLES[lastLesson.id] || lastLesson.id);
      }
    }
  }

  function destroyLessonChart() {
    if (lessonChartRo) {
      try {
        lessonChartRo.disconnect();
      } catch (e) {}
      lessonChartRo = null;
    }
    if (lessonChart) {
      try {
        lessonChart.remove();
      } catch (e) {}
      lessonChart = null;
    }
  }

  function resizeLessonChart() {
    const el = $("lesson-case-chart");
    if (lessonChart && el && el.clientWidth > 0) {
      lessonChart.applyOptions({
        width: el.clientWidth,
        height: el.clientHeight,
      });
      try {
        lessonChart.timeScale().fitContent();
      } catch (e) {}
    }
  }

  // ==================== Lesson Rendering (Chapters 01 ~ 08) ====================
  function renderLesson(lessonId) {
    const idx = state.lessons.findIndex((l) => l.id === lessonId);
    const lesson = idx >= 0 ? state.lessons[idx] : state.lessons[0];
    const container = $("view-lesson");
    if (!lesson || !container) return;

    const num = lesson.number || String(idx + 1).padStart(2, "0");
    const figNum = idx >= 0 ? idx + 1 : 1;
    const partTitle = stripUiEmoji(lesson.part_title || "量化信号与交易体系教程");
    const quote = lesson.jackal_quote || {};
    const sections = Array.isArray(lesson.sections) ? lesson.sections : [];
    const formula = lesson.formula_box || null;
    const chartCase = lesson.chart_case || null;
    const realCases = Array.isArray(lesson.real_post_cases)
      ? lesson.real_post_cases
      : [];
    const mistakeCards = Array.isArray(lesson.mistake_cards)
      ? lesson.mistake_cards
      : Array.isArray(lesson.failure_modes)
      ? lesson.failure_modes
      : [];
    const widget = lesson.interactive_widget || null;
    const pitfalls = Array.isArray(lesson.pitfalls) ? lesson.pitfalls : [];
    const indicators = Array.isArray(lesson.indicators_covered)
      ? lesson.indicators_covered
      : [];

    const routeIdx = ROUTE_ORDER.indexOf(lesson.id);
    const prevRoute = routeIdx > 0 ? ROUTE_ORDER[routeIdx - 1] : null;
    const nextRoute =
      routeIdx >= 0 && routeIdx < ROUTE_ORDER.length - 1
        ? ROUTE_ORDER[routeIdx + 1]
        : "appendix-a";

    let html = "";

    // Breadcrumb & Title
    html +=
      '<div class="doc-kicker">' +
      "<span>" +
      esc(partTitle) +
      "</span>" +
      '<span class="kicker-sep">/</span>' +
      "<span>第" +
      esc(num) +
      "章</span>" +
      (lesson.read_minutes
        ? '<span class="kicker-sep">·</span><span>阅读约 ' +
          esc(lesson.read_minutes) +
          " 分钟</span>"
        : "") +
      (lesson.source_badge
        ? '<span class="kicker-sep">·</span><span>' +
          formatInlineTypography(lesson.source_badge) +
          "</span>"
        : "") +
      "</div>" +
      '<h1 class="doc-h1">' +
      formatInlineTypography(stripLeadingNum(lesson.title)) +
      "</h1>" +
      (lesson.subtitle
        ? '<p class="doc-lead">' + formatInlineTypography(lesson.subtitle) + "</p>"
        : "");

    if (indicators.length) {
      html +=
        '<p class="macro-inline-note"><strong>本章涉及的核心监控指标：</strong>' +
        indicators.map((x) => formatInlineTypography(x, { glossary: true })).join(" · ") +
        "</p>";
    }

    // Per-chapter plain-Chinese glossary box ("本章关键术语速懂")
    const chapterGlossary =
      Array.isArray(lesson.glossary_terms) && lesson.glossary_terms.length
        ? lesson.glossary_terms
        : ((state.glossaryData &&
            state.glossaryData.chapter_glossary_keys &&
            state.glossaryData.chapter_glossary_keys[lesson.id]) || [])
            .map((k) => state.glossaryByKey[k])
            .filter(Boolean);

    if (chapterGlossary.length) {
      html +=
        '<section class="chapter-glossary-card" aria-label="本章关键术语速懂">' +
        '<div class="cg-head">' +
        '<div class="cg-head-left">' +
        '<span class="cg-title">本章关键术语速懂</span>' +
        '<span class="cg-sub">3 秒看懂本章核心词，点击正文虚线下划线术语可随时呼出解释</span>' +
        "</div>" +
        '<button type="button" class="text-link-btn cg-all-btn" data-nav-target="appendix-d">全部 28 条术语词典 →</button>' +
        "</div>" +
        '<div class="cg-grid">' +
        chapterGlossary
          .map(
            (term) =>
              '<div class="cg-item">' +
              '<div class="cg-term-row">' +
              '<button type="button" class="glossary-term cg-term-btn" data-glossary-key="' +
              esc(term.key) +
              '">' +
              formatInlineTypography(term.term_display) +
              "</button>" +
              "</div>" +
              '<p class="cg-desc">' +
              formatInlineTypography(term.one_liner_zh) +
              "</p>" +
              "</div>"
          )
          .join("") +
        "</div>" +
        "</section>";
    }

    // Editorial Quote (preserve clean paragraph breaks)
    if (quote.text) {
      const cid = quote.corpus_id || "";
      const qUrl = isSafeHttpUrl(quote.url) ? quote.url : "";
      html +=
        '<blockquote class="editorial-quote">' +
        '<div class="quote-meta-top">' +
        "<span>@Jackal_quant 观点锚点</span>" +
        '<span class="quote-tag">' +
        (quote.is_verbatim ? "逐字原话" : "公开复盘整理") +
        (cid ? " · " + esc(cid) : "") +
        "</span>" +
        "</div>" +
        '<div class="quote-body">' +
        formatParagraphsHtml(quote.text) +
        "</div>" +
        '<footer class="quote-footer">' +
        "<span>出处：" +
        formatInlineTypography(quote.source || "公开资料整理") +
        "</span>" +
        '<span style="display:inline-flex;gap:12px;align-items:center;flex-wrap:wrap;">' +
        (qUrl
          ? '<a href="' +
            esc(qUrl) +
            '" target="_blank" rel="noopener noreferrer" class="ext-link">查看 X 原帖 ↗</a>'
          : "") +
        (cid
          ? '<button type="button" class="text-link-btn" data-jump-source="' +
            esc(cid) +
            '">在附录 C 核验 ' +
            esc(cid) +
            " →</button>"
          : "") +
        "</span>" +
        "</footer>" +
        "</blockquote>";
    }

    // Prose sections (inline dotted-underline tooltips on first key occurrence per chapter)
    const chapterUsedGlossaryKeys = new Set();
    sections.forEach((sec) => {
      const paras = Array.isArray(sec.paragraphs)
        ? sec.paragraphs
        : sec.body
        ? [sec.body]
        : [];
      html +=
        '<section class="doc-section">' +
        (sec.heading ? "<h2>" + formatInlineTypography(sec.heading) + "</h2>" : "") +
        paras
          .map((p) =>
            formatParagraphsHtml(p, {
              glossary: true,
              glossaryUsedKeys: chapterUsedGlossaryKeys,
            })
          )
          .join("") +
        (sec.key_takeaway
          ? '<div class="takeaway-note"><strong>要点小结：</strong>' +
            formatInlineTypography(sec.key_takeaway, {
              glossary: true,
              glossaryUsedKeys: chapterUsedGlossaryKeys,
            }) +
            "</div>"
          : "") +
        "</section>";
    });

    // Formula box
    if (formula && (formula.formula || formula.plain_explanation)) {
      const vars = Array.isArray(formula.variables) ? formula.variables : [];
      html +=
        '<section class="formula-block">' +
        '<div class="formula-label">' +
        formatInlineTypography(formula.title || "核心指标公式与变量定义") +
        "</div>" +
        (formula.formula
          ? '<div class="formula-code">' + formatInlineTypography(formula.formula) + "</div>"
          : "") +
        (formula.plain_explanation
          ? '<p class="formula-plain">' +
            formatInlineTypography(formula.plain_explanation, { glossary: true }) +
            "</p>"
          : "") +
        (vars.length
          ? '<table class="formula-vars"><tbody>' +
            vars
              .map(
                (v) =>
                  "<tr><td>" +
                  formatInlineTypography(v.symbol || v.name || "", { glossary: true }) +
                  "</td><td>" +
                  formatInlineTypography(v.meaning || v.description || "", { glossary: true }) +
                  "</td></tr>"
              )
              .join("") +
            "</tbody></table>"
          : "") +
        "</section>";
    }

    // Numbered Textbook Figure (Real Historical Market Chart + Compact Numbered Tweet Markers)
    if (chartCase) {
      const compare = Array.isArray(chartCase.compare_series)
        ? chartCase.compare_series
        : [];
      const bars = Array.isArray(chartCase.bars) ? chartCase.bars : [];
      const markers = Array.isArray(chartCase.tweet_markers)
        ? chartCase.tweet_markers
        : [];
      const useCompare = shouldUseCompareChart(lesson, chartCase);

      if (useCompare || bars.length > 0) {
        let legendHtml = "";
        if (useCompare) {
          legendHtml = compare
            .map((s, i) => {
              const col = s.color || C_COMPARE_FALLBACK[i % C_COMPARE_FALLBACK.length];
              return (
                '<span class="legend-item"><span class="sw" style="background:' +
                esc(col) +
                '"></span>' +
                esc(s.symbol || s.label) +
                "</span>"
              );
            })
            .join("");
        } else {
          const ov = chartCase.overlays || {};
          legendHtml =
            '<span class="legend-item"><span class="sw" style="background:' +
            C_UP +
            '"></span>日线收盘</span>' +
            (ov.ema20 ? '<span class="legend-item"><span class="sw sw-ema20"></span>EMA20</span>' : "") +
            (ov.sma50 ? '<span class="legend-item"><span class="sw sw-sma50"></span>SMA50</span>' : "") +
            (ov.sma200 ? '<span class="legend-item"><span class="sw sw-sma200"></span>SMA200</span>' : "") +
            (!ov.sma200 && ov.ema200 ? '<span class="legend-item"><span class="sw sw-sma200"></span>EMA200</span>' : "") +
            (ov.stop_atr ? '<span class="legend-item"><span class="sw sw-stop"></span>ATR止损</span>' : "") +
            (ov.chandelier_stop ? '<span class="legend-item"><span class="sw sw-chand"></span>Chandelier</span>' : "");
        }
        if (markers.length) {
          const hasValid = markers.some((m) => !isDivergedMarker(m));
          const hasDiv = markers.some((m) => isDivergedMarker(m));
          if (hasValid) {
            legendHtml +=
              '<span class="legend-item"><span class="sw-marker-valid"></span>原帖验真点</span>';
          }
          if (hasDiv) {
            legendHtml +=
              '<span class="legend-item"><span class="sw-marker-diverged"></span>背离/误判点</span>';
          }
        }

        html +=
          '<figure class="doc-figure">' +
          '<div class="figure-bar">' +
          '<span class="figure-title">图 ' +
          figNum +
          " — " +
          formatInlineTypography(chartCase.title || "真实历史日线案例") +
          "</span>" +
          '<div class="figure-legend">' +
          legendHtml +
          "</div>" +
          "</div>" +
          (markers.length
            ? '<div class="figure-marker-bar" id="lesson-marker-bar"></div>'
            : "") +
          '<div id="lesson-case-chart" class="chart-box-main"></div>' +
          (markers.length
            ? '<div class="figure-marker-legend" id="lesson-marker-legend"></div>'
            : "") +
          (chartCase.caption
            ? '<figcaption class="figure-caption">' +
              formatInlineTypography(chartCase.caption) +
              "</figcaption>"
            : "") +
          "</figure>";
      }
    }

    // Structured Mistake / Guardrail Matrix Cards (e.g. Chapter 07)
    if (mistakeCards.length) {
      html += renderMistakeCardsSection(mistakeCards);
    }

    // Real-Post Cases & Subsequent Market Outcome Section
    if (realCases.length) {
      html += renderRealPostCasesSection(realCases, lesson);
    }

    // Textbook Interactive Exercise
    html += '<section class="exercise-box" id="lesson-exercise-mount"></section>';

    // Pitfalls
    if (pitfalls.length) {
      html +=
        '<section class="doc-section">' +
        "<h2>常见误区与反例</h2>" +
        '<ul class="pitfalls-list">' +
        pitfalls.map((pt) => "<li>" + formatInlineTypography(pt) + "</li>").join("") +
        "</ul>" +
        "</section>";
    }

    // Book Chapter Footer (Prev / Next)
    html += '<nav class="chapter-footer" aria-label="章节翻页">';
    if (prevRoute) {
      html +=
        '<button type="button" class="chapter-nav-btn" data-nav-target="' +
        esc(prevRoute) +
        '">' +
        '<span class="cn-dir">上一章</span>' +
        '<span class="cn-title">← ' +
        esc(ROUTE_TITLES[prevRoute] || prevRoute) +
        "</span></button>";
    }
    if (nextRoute) {
      html +=
        '<button type="button" class="chapter-nav-btn align-right" data-nav-target="' +
        esc(nextRoute) +
        '">' +
        '<span class="cn-dir">下一章</span>' +
        '<span class="cn-title">' +
        esc(ROUTE_TITLES[nextRoute] || nextRoute) +
        " →</span></button>";
    }
    html += "</nav>";

    container.innerHTML = html;

    // Bind jump links
    container.querySelectorAll("[data-jump-source]").forEach((btn) => {
      btn.addEventListener("click", () => {
        navigateTo("appendix-c", { sourceId: btn.getAttribute("data-jump-source") });
      });
    });
    container.querySelectorAll("[data-nav-target]").forEach((btn) => {
      btn.addEventListener("click", () => {
        navigateTo(btn.getAttribute("data-nav-target"));
      });
    });

    renderLessonFigureChart(lesson, chartCase);
    const widgetType = (widget && widget.type) || "";
    mountLessonExercise(widgetType, (widget && widget.config) || {}, figNum);
  }

  function renderMistakeCardsSection(cards) {
    return (
      '<section class="doc-section">' +
      "<h2>错误行为 · 数学恶果 · 程序化护栏对照</h2>" +
      '<div class="mistake-cards-stack">' +
      cards
        .map((c, i) => {
          const cid = stripUiEmoji(c.id || "M-0" + (i + 1));
          const behavior = stripUiEmoji(
            c.behavior_zh || c.mistake_zh || c.error_behavior_zh || "—"
          );
          const title = stripUiEmoji(
            c.title_zh || c.title || cid + " · " + behavior
          );
          const conseq = stripUiEmoji(
            c.math_damage_zh || c.consequence_zh || c.math_consequence_zh || c.outcome_zh || "—"
          );
          const guard = stripUiEmoji(
            c.guardrail_zh || c.rule_zh || c.prevention_zh || "—"
          );
          const tag = stripUiEmoji(c.source_ref || c.tag_zh || c.frequency_zh || "");
          return (
            '<div class="mistake-card">' +
            '<div class="mistake-card-head">' +
            '<span class="mistake-card-title">' +
            formatInlineTypography(title) +
            "</span>" +
            (tag ? '<span class="inline-tag">' + esc(tag) + "</span>" : "") +
            "</div>" +
            '<div class="mistake-card-grid">' +
            '<div class="mistake-col">' +
            '<div class="mistake-col-label">典型错误行为</div>' +
            formatInlineTypography(behavior) +
            "</div>" +
            '<div class="mistake-col col-conseq">' +
            '<div class="mistake-col-label">数学与仓位恶果</div>' +
            formatInlineTypography(conseq) +
            "</div>" +
            '<div class="mistake-col col-guard">' +
            '<div class="mistake-col-label">程序化风控护栏</div>' +
            formatInlineTypography(guard) +
            "</div>" +
            "</div>" +
            "</div>"
          );
        })
        .join("") +
      "</div>" +
      "</section>"
    );
  }

  function renderRealPostCasesSection(cases, lesson) {
    const isMistakeChap = lesson.id === "lesson-6" || lesson.id === "lesson-7";
    const intro = isMistakeChap
      ? "以下案例均直接摘自 @Jackal_quant 真实历史原帖，并按严格闭盘零未来函数对齐事后 5 日与 20 日真实行情，还原当时判断背景、事后走反原因与对应的风控护栏。"
      : "以下案例均直接摘自 @Jackal_quant 真实历史原帖，对照发帖当日真实收盘价与事后 5 日 / 20 日真实走势，检验该方法在实盘行情中的生效条件与边界。";

    const cardsHtml = cases
      .map((c) => {
        const tone = inferCaseTone(c, lesson.id);
        const dateStr = c.date || normalizeTime(c.created_at_iso) || "—";
        const ticker = c.ticker || c.primary_ticker || "";
        const url = isSafeHttpUrl(c.url) ? c.url : "";
        const excerpt = c.excerpt_zh || c.quote_zh || c.text || "";
        const closeAt = c.close_at_post;
        const ret5 = c.ret_5d_pct;
        const ret20 = c.ret_20d_pct;
        const maxGain20 = c.max_gain_20d_pct;
        const maxDd20 = c.max_dd_20d_pct;
        const excess20 = c.excess_20d_pct;
        const analysis = stripUiEmoji(
          c.analysis_zh || c.audit_verdict_zh || c.lesson_takeaway_zh || ""
        );
        const failCause = stripUiEmoji(c.failure_cause_zh || "");
        const guardrail = stripUiEmoji(c.guardrail_zh || "");

        const metricCells = [];
        if (closeAt !== null && closeAt !== undefined && closeAt !== "") {
          metricCells.push(
            '<div class="case-metric-cell"><span class="mk">发帖日收盘</span><span class="mv">$' +
              fmtPrice(closeAt) +
              "</span></div>"
          );
        }
        if (ret5 !== null && ret5 !== undefined && ret5 !== "") {
          const cls5 = Number(ret5) >= 0 ? "pos" : "neg";
          metricCells.push(
            '<div class="case-metric-cell"><span class="mk">事后 5 日涨跌</span><span class="mv ' +
              cls5 +
              '">' +
              fmtSigned(ret5, 2, "%") +
              "</span></div>"
          );
        }
        if (ret20 !== null && ret20 !== undefined && ret20 !== "") {
          const cls20 = Number(ret20) >= 0 ? "pos" : "neg";
          metricCells.push(
            '<div class="case-metric-cell"><span class="mk">事后 20 日涨跌</span><span class="mv ' +
              cls20 +
              '">' +
              fmtSigned(ret20, 2, "%") +
              "</span></div>"
          );
        }
        if (maxGain20 !== null && maxGain20 !== undefined && maxGain20 !== "") {
          const clsMg = Number(maxGain20) >= 0 ? "pos" : "neg";
          metricCells.push(
            '<div class="case-metric-cell"><span class="mk"><button type="button" class="glossary-term" data-glossary-key="excursion_20d">20日内最高冲高</button></span><span class="mv ' +
              clsMg +
              '">' +
              fmtSigned(maxGain20, 2, "%") +
              "</span></div>"
          );
        }
        if (maxDd20 !== null && maxDd20 !== undefined && maxDd20 !== "") {
          const clsDd = Number(maxDd20) >= 0 ? "pos" : "neg";
          metricCells.push(
            '<div class="case-metric-cell"><span class="mk"><button type="button" class="glossary-term" data-glossary-key="excursion_20d">20日内最低下探</button></span><span class="mv ' +
              clsDd +
              '">' +
              fmtSigned(maxDd20, 2, "%") +
              "</span></div>"
          );
        } else if (excess20 !== null && excess20 !== undefined && excess20 !== "") {
          const clsEx = Number(excess20) >= 0 ? "pos" : "neg";
          metricCells.push(
            '<div class="case-metric-cell"><span class="mk">20 日相对超额</span><span class="mv ' +
              clsEx +
              '">' +
              fmtSigned(excess20, 2, "%") +
              "</span></div>"
          );
        }

        const analysisLabel =
          tone.key === "DIVERGED"
            ? "事后走反归因与复盘："
            : tone.key === "MISTAKE"
            ? "犯错教训拆解："
            : "生效机理与复盘拆解：";

        const caseTitle = stripUiEmoji(c.title_zh || "");

        return (
          '<article class="case-card ' +
          tone.cardCls +
          '">' +
          '<div class="case-head">' +
          '<div class="case-meta-left">' +
          '<span class="case-date">' +
          esc(dateStr) +
          "</span>" +
          (ticker ? '<span class="case-ticker">' + esc(ticker) + "</span>" : "") +
          '<span class="audit-badge ' +
          tone.badgeCls +
          '">' +
          esc(tone.label) +
          "</span>" +
          "</div>" +
          (url
            ? '<a href="' +
              esc(url) +
              '" target="_blank" rel="noopener noreferrer" class="ext-link">查看 X 原帖 ↗</a>'
            : "") +
          "</div>" +
          (caseTitle
            ? '<div class="case-title">' + formatInlineTypography(caseTitle) + "</div>"
            : "") +
          (excerpt
            ? '<blockquote class="case-excerpt">' + formatParagraphsHtml(excerpt) + "</blockquote>"
            : "") +
          (metricCells.length
            ? '<div class="case-metrics-strip">' + metricCells.join("") + "</div>"
            : "") +
          (analysis
            ? '<div class="case-analysis"><strong>' +
              analysisLabel +
              "</strong>" +
              formatInlineTypography(analysis) +
              "</div>"
            : "") +
          (failCause || guardrail
            ? '<div class="case-guardrail">' +
              (failCause
                ? "<strong>失灵因素：</strong>" + formatInlineTypography(failCause)
                : "") +
              (failCause && guardrail ? "<br/>" : "") +
              (guardrail
                ? "<strong>对应风控护栏：</strong>" + formatInlineTypography(guardrail)
                : "") +
              "</div>"
            : "") +
          "</article>"
        );
      })
      .join("");

    return (
      '<section class="doc-section" id="lesson-real-cases">' +
      "<h2>原帖实盘案例与事后走势对照</h2>" +
      '<p class="section-intro">' +
      esc(intro) +
      "</p>" +
      '<div class="cases-stack">' +
      cardsHtml +
      "</div>" +
      "</section>"
    );
  }

  // ==================== K-Line Chart & Tweet-Date Markers ====================
  function shouldUseCompareChart(lesson, chartCase) {
    if (!chartCase) return false;
    const compare = Array.isArray(chartCase.compare_series)
      ? chartCase.compare_series
      : [];
    const bars = Array.isArray(chartCase.bars) ? chartCase.bars : [];
    if (!compare.length) return false;
    if (chartCase.chart_type === "compare") return true;
    if (!bars.length) return true;
    return lesson.id === "lesson-2";
  }

  function isDivergedMarker(m) {
    const k = String((m && (m.kind || m.audit_bucket || m.type)) || "").toLowerCase();
    return (
      k.includes("diverg") ||
      k.includes("fail") ||
      k.includes("mistake") ||
      k.includes("warn") ||
      k.includes("wrong") ||
      k.includes("bear_miss")
    );
  }

  function buildChartMarkers(rawMarkers, validTimes) {
    if (!Array.isArray(rawMarkers) || !rawMarkers.length || !validTimes.length) {
      return [];
    }

    const sortedTimes = Array.from(new Set(validTimes)).sort();
    const firstT = sortedTimes[0];
    const lastT = sortedTimes[sortedTimes.length - 1];

    function snapTime(t) {
      if (!t) return null;
      if (sortedTimes.includes(t)) return t;
      // Snap forward to next available trading session (handles weekend / post-close tweets)
      for (let i = 0; i < sortedTimes.length; i++) {
        if (sortedTimes[i] >= t) {
          // Skip markers far before chart start
          if (i === 0 && typeof t === "string" && typeof firstT === "string") {
            const diffDays =
              (new Date(firstT).getTime() - new Date(t).getTime()) / 86400000;
            if (diffDays > 14) return null;
          }
          return sortedTimes[i];
        }
      }
      // If slightly after last bar, snap to last bar
      if (typeof t === "string" && typeof lastT === "string") {
        const diffDays =
          (new Date(t).getTime() - new Date(lastT).getTime()) / 86400000;
        if (diffDays <= 7) return lastT;
      }
      return null;
    }

    const enriched = [];
    rawMarkers.forEach((m) => {
      const rawT = normalizeTime(m.bar_date || m.date || m.time || m.ts);
      const snapped = snapTime(rawT);
      if (!snapped) return;

      const isDiv = isDivergedMarker(m);
      const isNeutral =
        String(m.kind || "").toLowerCase() === "neutral" ||
        String(m.kind || "").toLowerCase() === "note";

      const fullLabel = stripMarkerDatePrefix(m.label || m.text || "") || (isDiv ? "误判复盘" : "原帖验真");
      enriched.push({
        time: snapped,
        date: String(m.date || snapped),
        isDiv: isDiv,
        isNeutral: isNeutral,
        cleanLabel: fullLabel,
        ret5: m.ret_5d_pct,
        ret20: m.ret_20d_pct,
        maxGain20: m.max_gain_20d_pct,
        maxDd20: m.max_dd_20d_pct,
        url: isSafeHttpUrl(m.url) ? m.url : "",
        postId: String(m.post_id || ""),
      });
    });

    // Strictly sort ascending by snapped bar time BEFORE assigning ① ② ③...
    enriched.sort((a, b) => (a.time < b.time ? -1 : a.time > b.time ? 1 : 0));

    return enriched.map((item, idx) => {
      const numLabel = getMarkerCircledNum(idx);
      return {
        // Compact 1-char marker on canvas (zero overlapping text soup!)
        lcMarker: {
          time: item.time,
          position: item.isDiv ? "aboveBar" : item.isNeutral ? "aboveBar" : "belowBar",
          color: item.isDiv ? C_DOWN : item.isNeutral ? C_SLATE : C_UP,
          shape: item.isDiv ? "arrowDown" : item.isNeutral ? "circle" : "arrowUp",
          text: numLabel,
          size: 1,
        },
        meta: Object.assign({}, item, {
          idx: idx,
          numLabel: numLabel,
        }),
      };
    });
  }

  function formatMarkerMetricsInline(m) {
    const parts = [];
    if (m.ret5 !== null && m.ret5 !== undefined && m.ret5 !== "") {
      const c5 = Number(m.ret5) >= 0 ? "pos" : "neg";
      parts.push('<span>5D <strong class="' + c5 + '">' + fmtSigned(m.ret5, 1, "%") + "</strong></span>");
    }
    if (m.ret20 !== null && m.ret20 !== undefined && m.ret20 !== "") {
      const c20 = Number(m.ret20) >= 0 ? "pos" : "neg";
      parts.push('<span>20D <strong class="' + c20 + '">' + fmtSigned(m.ret20, 1, "%") + "</strong></span>");
    }
    if (m.maxGain20 !== null && m.maxGain20 !== undefined && m.maxGain20 !== "") {
      const cmg = Number(m.maxGain20) >= 0 ? "pos" : "neg";
      parts.push('<span>20日冲高 <strong class="' + cmg + '">' + fmtSigned(m.maxGain20, 1, "%") + "</strong></span>");
    }
    if (m.maxDd20 !== null && m.maxDd20 !== undefined && m.maxDd20 !== "") {
      const cdd = Number(m.maxDd20) >= 0 ? "pos" : "neg";
      parts.push('<span>20日下探 <strong class="' + cdd + '">' + fmtSigned(m.maxDd20, 1, "%") + "</strong></span>");
    }
    return parts.join("");
  }

  function updateLessonMarkerBar(markerIdx) {
    const bar = $("lesson-marker-bar");
    const list = state.currentLessonMarkers || [];
    if (!bar) return;

    state.activeMarkerIdx = markerIdx;
    document.querySelectorAll("#lesson-marker-legend .marker-legend-item").forEach((el) => {
      const i = Number(el.getAttribute("data-marker-idx"));
      el.classList.toggle("active", i === markerIdx);
    });

    if (markerIdx < 0 || !list[markerIdx]) {
      bar.className = "figure-marker-bar";
      if (!list.length) {
        bar.style.display = "none";
        return;
      }
      const first = list[0];
      const last = list[list.length - 1];
      bar.innerHTML =
        '<span class="fmb-left"><strong class="mono">' +
        esc(first.numLabel) +
        "–" +
        esc(last.numLabel) +
        "</strong><span>共 " +
        list.length +
        " 个原帖标注点 · 移动图表十字线或点击下方图注清单查看完整说明</span></span>";
      return;
    }

    const m = list[markerIdx];
    bar.className =
      "figure-marker-bar " + (m.isDiv ? "tone-diverged" : m.isNeutral ? "" : "tone-validated");
    const tagTxt = m.isDiv ? "背离/误判点" : m.isNeutral ? "盘面记录" : "原帖验真点";
    bar.innerHTML =
      '<div class="fmb-left">' +
      '<span class="ml-num ' +
      (m.isDiv ? "num-diverged" : m.isNeutral ? "num-neutral" : "num-valid") +
      '">' +
      esc(m.numLabel) +
      "</span>" +
      '<span class="ml-date">' +
      esc(m.date) +
      "</span>" +
      '<span class="audit-badge ' +
      (m.isDiv ? "badge-diverged" : m.isNeutral ? "badge-note" : "badge-validated") +
      '">' +
      esc(tagTxt) +
      "</span>" +
      "<strong>" +
      formatInlineTypography(m.cleanLabel) +
      "</strong>" +
      "</div>" +
      '<div class="fmb-right">' +
      formatMarkerMetricsInline(m) +
      (m.url
        ? '<a href="' +
          esc(m.url) +
          '" target="_blank" rel="noopener noreferrer" class="ml-link">原帖 ↗</a>'
        : "") +
      "</div>";
  }

  function renderLessonMarkerLegend(markerMetaList) {
    const mount = $("lesson-marker-legend");
    state.currentLessonMarkers = markerMetaList || [];
    if (!mount) return;
    if (!markerMetaList.length) {
      mount.style.display = "none";
      updateLessonMarkerBar(-1);
      return;
    }

    mount.style.display = "";
    mount.innerHTML =
      '<div class="marker-legend-head">' +
      "<span>图注事件清单（按发帖时间编号 " +
      esc(markerMetaList[0].numLabel) +
      "–" +
      esc(markerMetaList[markerMetaList.length - 1].numLabel) +
      "）</span>" +
      '<span class="muted-text" style="font-weight:400;">悬停或点击条目联动上方提示栏</span>' +
      "</div>" +
      '<div class="marker-legend-list">' +
      markerMetaList
        .map((m) => {
          const itemCls = m.isDiv ? "item-diverged" : m.isNeutral ? "" : "item-validated";
          const numCls = m.isDiv ? "num-diverged" : m.isNeutral ? "num-neutral" : "num-valid";
          const metricsHtml = formatMarkerMetricsInline(m);
          return (
            '<div class="marker-legend-item ' +
            itemCls +
            '" data-marker-idx="' +
            m.idx +
            '" tabindex="0">' +
            '<div class="ml-main">' +
            '<span class="ml-num ' +
            numCls +
            '">' +
            esc(m.numLabel) +
            "</span>" +
            '<div class="ml-body">' +
            '<div class="ml-top">' +
            '<span class="ml-date">' +
            esc(m.date) +
            "</span>" +
            '<span class="ml-label">' +
            formatInlineTypography(m.cleanLabel) +
            "</span>" +
            "</div>" +
            (metricsHtml ? '<div class="ml-meta">' + metricsHtml + "</div>" : "") +
            "</div>" +
            "</div>" +
            (m.url
              ? '<a href="' +
                esc(m.url) +
                '" target="_blank" rel="noopener noreferrer" class="ml-link">原帖 ↗</a>'
              : "") +
            "</div>"
          );
        })
        .join("") +
      "</div>";

    mount.querySelectorAll(".marker-legend-item").forEach((row) => {
      const idx = Number(row.getAttribute("data-marker-idx"));
      row.addEventListener("mouseenter", () => updateLessonMarkerBar(idx));
      row.addEventListener("click", (e) => {
        if (e.target.closest("a")) return;
        updateLessonMarkerBar(idx);
      });
      row.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          updateLessonMarkerBar(idx);
        }
      });
    });

    // Default active bar shows marker ① so the reader immediately sees crisp event context
    updateLessonMarkerBar(0);
  }

  function renderLessonFigureChart(lesson, chartCase) {
    destroyLessonChart();
    const el = $("lesson-case-chart");
    if (!el || !chartCase || !window.LightweightCharts) return;

    const LC = window.LightweightCharts;
    lessonChart = LC.createChart(
      el,
      Object.assign({}, buildLightChartOpts(LC), {
        width: el.clientWidth || 740,
        height: el.clientHeight || 330,
      })
    );

    const compare = Array.isArray(chartCase.compare_series)
      ? chartCase.compare_series
      : [];
    const bars = Array.isArray(chartCase.bars) ? chartCase.bars : [];
    const rawMarkers = Array.isArray(chartCase.tweet_markers)
      ? chartCase.tweet_markers
      : [];
    const useCompare = shouldUseCompareChart(lesson, chartCase);
    let builtMarkers = [];

    if (useCompare) {
      let primaryLine = null;
      let primaryTimes = [];
      compare.forEach((s, idx) => {
        const pts = (s.points || [])
          .map((p) => ({
            time: normalizeTime(p.time ?? p.date),
            value: Number(p.value),
          }))
          .filter((p) => p.time !== null && !Number.isNaN(p.value));
        if (!pts.length) return;
        const line = lessonChart.addLineSeries({
          color: s.color || C_COMPARE_FALLBACK[idx % C_COMPARE_FALLBACK.length],
          lineWidth: s.is_benchmark ? 2.2 : 1.7,
          lineStyle: s.is_benchmark && LC.LineStyle ? LC.LineStyle.Dashed : 0,
          priceLineVisible: false,
          lastValueVisible: true,
          title: s.symbol || "",
        });
        line.setData(pts);
        if (!primaryLine || (!s.is_benchmark && idx === 1)) {
          primaryLine = line;
          primaryTimes = pts.map((p) => p.time);
        }
      });
      if (primaryLine && rawMarkers.length) {
        builtMarkers = buildChartMarkers(rawMarkers, primaryTimes);
        if (builtMarkers.length) {
          primaryLine.setMarkers(builtMarkers.map((x) => x.lcMarker));
        }
      }
    } else if (bars.length) {
      const candles = lessonChart.addCandlestickSeries({
        upColor: C_UP,
        downColor: C_DOWN,
        borderVisible: false,
        wickUpColor: C_UP,
        wickDownColor: C_DOWN,
      });
      const candleData = bars
        .map((b) => ({
          time: normalizeTime(b.time ?? b.date),
          open: Number(b.open),
          high: Number(b.high),
          low: Number(b.low),
          close: Number(b.close),
        }))
        .filter((b) => b.time !== null && !Number.isNaN(b.close));
      candles.setData(candleData);

      if (rawMarkers.length) {
        builtMarkers = buildChartMarkers(
          rawMarkers,
          candleData.map((b) => b.time)
        );
        if (builtMarkers.length) {
          candles.setMarkers(builtMarkers.map((x) => x.lcMarker));
        }
      }

      const ov = chartCase.overlays || {};
      const addOv = (arr, color, dashed) => {
        if (!Array.isArray(arr) || !arr.length) return;
        const pts = arr
          .map((p) => ({
            time: normalizeTime(p.time ?? p.date),
            value: Number(p.value),
          }))
          .filter((p) => p.time !== null && !Number.isNaN(p.value));
        if (!pts.length) return;
        const ls = lessonChart.addLineSeries({
          color: color,
          lineWidth: 1.4,
          lineStyle: dashed && LC.LineStyle ? LC.LineStyle.Dashed : 0,
          priceLineVisible: false,
          lastValueVisible: false,
        });
        ls.setData(pts);
      };
      addOv(ov.ema20, C_EMA20, false);
      addOv(ov.sma50, C_SMA50, false);
      addOv(ov.sma200 || ov.ema200, C_SMA200, false);
      addOv(ov.stop_atr, C_DOWN, true);
      addOv(ov.chandelier_stop, C_UP, true);
    }

    const markerMetas = builtMarkers.map((x) => x.meta);
    renderLessonMarkerLegend(markerMetas);

    // Sync crosshair hover with active marker bar & legend row
    if (markerMetas.length && typeof lessonChart.subscribeCrosshairMove === "function") {
      const markerMs = markerMetas.map((m) => new Date(m.time).getTime());
      lessonChart.subscribeCrosshairMove((param) => {
        if (!param || !param.time) return;
        let hoveredDate = null;
        if (typeof param.time === "string") {
          hoveredDate = param.time;
        } else if (typeof param.time === "object" && param.time.year) {
          hoveredDate =
            String(param.time.year) +
            "-" +
            String(param.time.month).padStart(2, "0") +
            "-" +
            String(param.time.day).padStart(2, "0");
        }
        if (!hoveredDate) return;
        const exact = markerMetas.findIndex((m) => m.time === hoveredDate);
        if (exact >= 0) {
          if (state.activeMarkerIdx !== exact) updateLessonMarkerBar(exact);
          return;
        }
        // Snap smoothly when crosshair is within 3 calendar days of a marker
        const hMs = new Date(hoveredDate).getTime();
        if (!Number.isNaN(hMs)) {
          let bestIdx = -1;
          let bestDiff = 3 * 86400000 + 1;
          for (let i = 0; i < markerMs.length; i++) {
            const diff = Math.abs(markerMs[i] - hMs);
            if (diff < bestDiff) {
              bestDiff = diff;
              bestIdx = i;
            }
          }
          if (bestIdx >= 0 && state.activeMarkerIdx !== bestIdx) {
            updateLessonMarkerBar(bestIdx);
          }
        }
      });
    }

    try {
      lessonChart.timeScale().fitContent();
    } catch (e) {}

    if (window.ResizeObserver) {
      lessonChartRo = new ResizeObserver(() => resizeLessonChart());
      lessonChartRo.observe(el);
    }
  }

  // ==================== Textbook Interactive Exercises ====================
  function mountLessonExercise(type, cfg) {
    const mount = $("lesson-exercise-mount");
    if (!mount) return;
    mount.style.display = "";

    if (type === "tail_regime_explorer") {
      renderExercise1(mount, cfg);
    } else if (type === "resilience_filter_toggle") {
      renderExercise2(mount, cfg);
    } else if (type === "averaging_down_simulator") {
      renderExercise3(mount, cfg);
    } else if (type === "pyramid_343_simulator") {
      renderExercise4(mount, cfg);
    } else if (type === "trend_structure_checklist") {
      renderExerciseTrendChecklist(mount, cfg);
    } else if (type === "fundamental_tier_matrix") {
      renderExerciseFundamentalMatrix(mount, cfg);
    } else if (type === "misfire_postmortem_replay") {
      renderExerciseMisfireReplay(mount, cfg);
    } else if (
      type === "daily_sop_checklist" ||
      type === "sop_checklist" ||
      type === "pretrade_sop_checklist"
    ) {
      renderExerciseSopChecklist(mount, cfg);
    } else {
      mount.style.display = "none";
    }
  }

  // Exercise 1: VIX & Daily Shock Regime Explorer
  function renderExercise1(mount, cfg) {
    const liveVix = Number(cfg.live_vix ?? 23.8);
    const liveRatio = Number(cfg.live_vix_ratio ?? 0.97);
    const liveAsOf = cfg.live_us_as_of || "最新收盘";

    mount.innerHTML =
      '<div class="exercise-head">' +
      '<span class="exercise-label">动手推演 — 波动率期限结构与尾部冲击风险预算</span>' +
      '<span class="mono muted-text">当前真实读数 (' +
      esc(liveAsOf) +
      ")：VIX " +
      fmtNum(liveVix, 2) +
      " · 期限比 " +
      fmtNum(liveRatio, 2) +
      "</span>" +
      "</div>" +
      '<div class="exercise-body">' +
      '<div class="preset-inline" id="ex1-presets">' +
      '<span class="muted-text">情景预设：</span>' +
      '<button type="button" data-vix="15.5" data-ratio="0.88" data-sigma="0.8">常态多头</button>' +
      '<button type="button" class="active" data-vix="' +
      liveVix +
      '" data-ratio="' +
      liveRatio +
      '" data-sigma="1.4">今日真实读数</button>' +
      '<button type="button" data-vix="29.5" data-ratio="1.15" data-sigma="4.0">11/5 级尾部冲击</button>' +
      "</div>" +
      '<div class="controls-grid">' +
      '<div class="slider-field">' +
      '<div class="slider-top"><span>VIX 恐慌指数</span><span class="slider-val" id="ex1-vix-v"></span></div>' +
      '<input id="ex1-vix" type="range" min="11" max="45" step="0.5" value="' +
      liveVix +
      '" />' +
      "</div>" +
      '<div class="slider-field">' +
      '<div class="slider-top"><span>VIX / VIX3M 期限比</span><span class="slider-val" id="ex1-ratio-v"></span></div>' +
      '<input id="ex1-ratio" type="range" min="0.80" max="1.30" step="0.01" value="' +
      liveRatio +
      '" />' +
      "</div>" +
      '<div class="slider-field">' +
      '<div class="slider-top"><span>单日指数下跌幅度 (σ)</span><span class="slider-val" id="ex1-sigma-v"></span></div>' +
      '<input id="ex1-sigma" type="range" min="0.0" max="5.0" step="0.1" value="1.4" />' +
      "</div>" +
      "</div>" +
      '<div class="result-strip">' +
      '<div class="result-cell"><div class="k">市场波动状态</div><div class="v" id="ex1-regime">—</div></div>' +
      '<div class="result-cell"><div class="k">建议风险预算乘数</div><div class="v" id="ex1-mult">—</div></div>' +
      '<div class="result-cell"><div class="k">建议保留现金比例</div><div class="v" id="ex1-cash">—</div></div>' +
      "</div>" +
      '<div class="callout-box" id="ex1-note"></div>' +
      "</div>";

    function update() {
      const vix = Number($("ex1-vix").value);
      const ratio = Number($("ex1-ratio").value);
      const sigma = Number($("ex1-sigma").value);

      $("ex1-vix-v").textContent = fmtNum(vix, 1);
      $("ex1-ratio-v").textContent = fmtNum(ratio, 2);
      $("ex1-sigma-v").textContent = "-" + fmtNum(sigma, 1) + "σ";

      let regime = "常态顺风";
      let mult = 1.0;
      let cash = "20%+";
      let cls = "ok";
      let note =
        "波动率温和且期限结构维持正斜率（VIX/VIX3M < 1.00），未出现被动去杠杆踩踏。可按正常单笔风险预算执行 T1 试错与顺势跟踪。";

      if (sigma >= 3.0 || vix >= 28 || ratio >= 1.08) {
        regime = "尾部危机 · 减速";
        mult = sigma >= 3.5 || vix >= 32 ? 0.25 : 0.35;
        cash = sigma >= 3.5 ? "70%+" : "60%+";
        cls = "danger";
        note =
          "进入极端尾部区间：单日跌幅或期限结构倒挂会触发波动率目标基金与 CTA 机械卖盘。此时应将新增风险预算压缩至 " +
          fmtNum(mult, 2) +
          "x，保留 " +
          cash +
          " 现金权力（Cash Power），拒绝左侧接飞刀，等待 VIX/VIX3M 见顶回落至 1.00 以下。";
      } else if (sigma >= 2.0 || vix >= 20 || ratio >= 1.0) {
        regime = "波动抬升 · 审慎";
        mult = 0.65;
        cash = "40%+";
        cls = "warn";
        note =
          "VIX 处于 20 以上或逼近期限倒挂临界点：跨标的同涨同跌相关性上升，追高胜率下降。建议将单笔风险预算收缩至 0.65x，只观察真正走出抗跌买盘的领涨品种。";
      }

      $("ex1-regime").textContent = regime;
      $("ex1-mult").textContent = fmtNum(mult, 2) + "x";
      $("ex1-cash").textContent = cash;
      const nEl = $("ex1-note");
      nEl.className = "callout-box " + cls;
      nEl.textContent = note;
    }

    ["ex1-vix", "ex1-ratio", "ex1-sigma"].forEach((id) =>
      $(id).addEventListener("input", update)
    );
    mount.querySelectorAll("#ex1-presets button").forEach((btn) => {
      btn.addEventListener("click", () => {
        $("ex1-vix").value = btn.getAttribute("data-vix");
        $("ex1-ratio").value = btn.getAttribute("data-ratio");
        $("ex1-sigma").value = btn.getAttribute("data-sigma");
        mount
          .querySelectorAll("#ex1-presets button")
          .forEach((b) => b.classList.toggle("active", b === btn));
        update();
      });
    });
    update();
  }

  // Exercise 2: Resilience Filter Toggle (Real Data Rows from lessons_data.py)
  function renderExercise2(mount, cfg) {
    const rows = Array.isArray(cfg.rows) ? cfg.rows : [];
    const stressCount = cfg.stress_days_count ?? "";

    mount.innerHTML =
      '<div class="exercise-head">' +
      '<span class="exercise-label">动手推演 — 剔除前期破位股（&lt;200MA / 近 20 日急跌）前后排序对照</span>' +
      '<span class="mono muted-text">' +
      (stressCount ? "基于近 65 日内 " + stressCount + " 个真实大盘承压日统计" : "真实行情数据对照") +
      "</span>" +
      "</div>" +
      '<div class="exercise-body">' +
      '<div class="toggle-bar">' +
      "<div>" +
      '<div class="toggle-title">开启 / 关闭：剔除前期已暴跌破位股（&lt;200MA 或近 20 日回撤 &gt;15%）</div>' +
      '<div class="toggle-sub">对应 @Jackal_quant 原话（JQ-003）：“除了 AVGO 以外（因为已经经历过暴跌）…”</div>' +
      "</div>" +
      '<div class="toggle-btns" id="ex2-toggle">' +
      '<button type="button" data-on="1" class="' +
      (state.resilienceFilterOn ? "active" : "") +
      '">开启剔除（Jackal 规则）</button>' +
      '<button type="button" data-on="0" class="' +
      (!state.resilienceFilterOn ? "active" : "") +
      '">关闭剔除（原始跌幅榜）</button>' +
      "</div>" +
      "</div>" +
      '<div class="table-wrap"><table class="doc-table compact">' +
      '<thead><tr><th>排序</th><th>标的</th><th class="num">承压日抗跌 α<sub>down</sub></th><th class="num">近 20 日回撤</th><th>筛选状态</th></tr></thead>' +
      '<tbody id="ex2-tbody"></tbody>' +
      "</table></div>" +
      '<div class="callout-box" id="ex2-note" style="margin-top:14px;"></div>' +
      "</div>";

    function renderRows() {
      const on = state.resilienceFilterOn;
      let ordered;
      if (on) {
        const kept = rows
          .filter((r) => !r.excluded_broken)
          .sort((a, b) => Number(b.alpha_down_pct) - Number(a.alpha_down_pct));
        const excl = rows
          .filter((r) => r.excluded_broken)
          .sort((a, b) => Number(b.alpha_down_pct) - Number(a.alpha_down_pct));
        ordered = kept.concat(excl);
      } else {
        ordered = rows
          .slice()
          .sort((a, b) => Number(b.alpha_down_pct) - Number(a.alpha_down_pct));
      }

      let rank = 0;
      $("ex2-tbody").innerHTML = ordered
        .map((r, i) => {
          const isBroken = Boolean(r.excluded_broken);
          const isExcludedNow = on && isBroken;
          const isTrapNow = !on && isBroken;
          const rankTxt = isExcludedNow ? "剔除" : "#" + (on ? ++rank : i + 1);
          const cls = isExcludedNow ? "row-excluded" : isTrapNow ? "row-trap" : "";
          const alpha = Number(r.alpha_down_pct || 0);
          const dd20 = r.recent_20d_drawdown_pct;
          const status = isExcludedNow
            ? "已过滤：" + (r.exclude_reason_zh || "跌破 200MA 或近期暴跌")
            : isTrapNow
            ? "假抗跌陷阱：" + (r.exclude_reason_zh || "前期已破位，并非机构真托盘")
            : "入选候选：结构完整，大盘承压日买盘韧性真实有效";
          return (
            '<tr class="' +
            cls +
            '">' +
            '<td class="mono col-nowrap">' +
            esc(rankTxt) +
            "</td>" +
            '<td class="col-nowrap"><strong class="mono">' +
            esc(r.symbol) +
            '</strong> <span class="muted-text">' +
            esc(r.name_zh || "") +
            "</span></td>" +
            '<td class="num mono col-nowrap ' +
            (alpha >= 0 ? "pos" : "neg") +
            '">' +
            fmtSigned(alpha, 2, "%") +
            "</td>" +
            '<td class="num mono col-nowrap">' +
            (dd20 !== undefined ? fmtSigned(dd20, 1, "%") : "—") +
            "</td>" +
            "<td>" +
            formatInlineTypography(status) +
            "</td></tr>"
          );
        })
        .join("");

      const nEl = $("ex2-note");
      if (on) {
        nEl.className = "callout-box ok";
        nEl.textContent =
          "开启破位过滤后：已经跌破 200 日均线或近期大幅破位的标的被前置剔除，留在前排的是结构完好、在大盘急跌日真正获得机构买盘托底的强势品种。";
      } else {
        nEl.className = "callout-box danger";
        nEl.textContent =
          "关闭过滤的风险：直接按承压日相对涨幅排序，会把前面已经暴跌过、短线暂时跌不动的破位股（标红行）错误排到前列，大盘企稳后反而容易继续阴跌。";
      }
    }

    mount.querySelectorAll("#ex2-toggle button").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.resilienceFilterOn = btn.getAttribute("data-on") === "1";
        mount
          .querySelectorAll("#ex2-toggle button")
          .forEach((b) => b.classList.toggle("active", b === btn));
        renderRows();
      });
    });
    renderRows();
  }

  // Exercise 3: Left-Side Averaging Down vs Right-Side Disciplined Stop
  function renderExercise3(mount, cfg) {
    const stepsData = Array.isArray(cfg.steps) ? cfg.steps : [];
    const defaultSteps = Number(cfg.default_steps ?? 3);
    const atrPct = Number(cfg.atr_step_pct ?? 4.0);

    mount.innerHTML =
      '<div class="exercise-head">' +
      '<span class="exercise-label">动手推演 — 左侧“越跌越补” vs 右侧“止损等待反转”后果对比</span>' +
      '<span class="mono muted-text">假设每 1 ATR ≈ ' +
      fmtNum(atrPct, 1) +
      "% · 初始止损 1R = 0.75% 净值</span>" +
      "</div>" +
      '<div class="exercise-body">' +
      '<div class="controls-grid cols-2">' +
      '<div class="slider-field">' +
      '<div class="slider-top"><span>连续逆势下跌次数（每次 -1 ATR）</span><span class="slider-val" id="ex3-steps-v"></span></div>' +
      '<input id="ex3-steps" type="range" min="1" max="5" step="1" value="' +
      defaultSteps +
      '" />' +
      "</div>" +
      '<div class="slider-field">' +
      '<div class="slider-top"><span>当前相对入场价指数（起点 100）</span><span class="slider-val" id="ex3-px-v">—</span></div>' +
      '<div class="muted-text" style="font-size:12.5px;">拖动左侧滑块观察连续下跌时亏损与回本难度的非线性放大</div>' +
      "</div>" +
      "</div>" +
      '<div class="compare-cols">' +
      '<div class="compare-box bad">' +
      '<div class="compare-box-title">左侧做法：每跌 1 ATR 翻倍补仓</div>' +
      '<div class="compare-row"><span>累计持仓倍数</span><strong class="mono" id="ex3-l-units">—</strong></div>' +
      '<div class="compare-row"><span>累计浮亏（以 R 计）</span><strong class="mono neg" id="ex3-l-r">—</strong></div>' +
      '<div class="compare-row"><span>账户净值回撤</span><strong class="mono neg" id="ex3-l-dd">—</strong></div>' +
      '<div class="compare-row"><span>需要反弹多少才能回本</span><strong class="mono neg" id="ex3-l-reb">—</strong></div>' +
      "</div>" +
      '<div class="compare-box good">' +
      '<div class="compare-box-title">右侧做法：严守 1R 止损，等四重确认重进</div>' +
      '<div class="compare-row"><span>最大仓位倍数</span><strong class="mono">1.0x（严禁摊平）</strong></div>' +
      '<div class="compare-row"><span>锁定亏损（以 R 计）</span><strong class="mono" id="ex3-r-r">—</strong></div>' +
      '<div class="compare-row"><span>账户净值回撤</span><strong class="mono pos" id="ex3-r-dd">—</strong></div>' +
      '<div class="compare-row"><span>需要赚回多少即可回本</span><strong class="mono pos" id="ex3-r-reb">—</strong></div>' +
      "</div>" +
      "</div>" +
      '<div class="callout-box danger" id="ex3-note"></div>' +
      "</div>";

    function update() {
      const k = Number($("ex3-steps").value);
      $("ex3-steps-v").textContent = "连续跌 " + k + " 次 -1 ATR";

      const row = stepsData.find((s) => Number(s.drop_atr) === k);
      let lUnits, lLossR, lDd, lReb, rLossR, rDd, rReb, pxIdx;
      if (row) {
        pxIdx = row.price_index;
        lUnits = row.avg_down_units;
        lLossR = row.avg_down_loss_r;
        lDd = row.avg_down_equity_drawdown_pct;
        lReb = row.avg_down_rebound_to_breakeven_pct;
        rLossR = row.disciplined_loss_r;
        rDd = row.disciplined_equity_drawdown_pct;
        rReb = row.disciplined_rebound_needed_pct;
      } else {
        pxIdx = Math.max(20, 100 - k * atrPct);
        lUnits = Math.pow(2, k);
        lLossR = k * lUnits * 0.35;
        lDd = Math.min(90, lLossR * 0.75);
        lReb = (lDd / (100 - lDd)) * 100;
        rLossR = 1.0;
        rDd = 0.75;
        rReb = 0.76;
      }

      $("ex3-px-v").textContent = fmtNum(pxIdx, 1) + "（跌幅 -" + fmtNum(100 - pxIdx, 1) + "%）";
      $("ex3-l-units").textContent = fmtNum(lUnits, 1) + "x";
      $("ex3-l-r").textContent = "-" + fmtNum(lLossR, 2) + "R";
      $("ex3-l-dd").textContent = "-" + fmtNum(lDd, 2) + "%";
      $("ex3-l-reb").textContent = "+" + fmtNum(lReb, 1) + "%";
      $("ex3-r-r").textContent = "-" + fmtNum(rLossR, 2) + "R";
      $("ex3-r-dd").textContent = "-" + fmtNum(rDd, 2) + "%";
      $("ex3-r-reb").textContent = "+" + fmtNum(rReb, 1) + "%";

      $("ex3-note").textContent =
        "当下跌延续至第 " +
        k +
        " 个 -1 ATR 时，左侧越跌越补已经将仓位放大至 " +
        fmtNum(lUnits, 1) +
        " 倍，累计亏损达 -" +
        fmtNum(lLossR, 2) +
        "R，需要反弹 +" +
        fmtNum(lReb, 1) +
        "% 才能解套；而执行止损纪律仅付出 -" +
        fmtNum(rLossR, 2) +
        "R 的可控试错成本，本金几乎完整，随时可以在右侧四重门控解锁后重新参与。";
    }

    $("ex3-steps").addEventListener("input", update);
    update();
  }

  // Exercise 4: 3-4-3 Pyramid Cost Cushion Simulator
  function renderExercise4(mount, cfg) {
    const presets = Array.isArray(cfg.presets) ? cfg.presets : [];
    const first = presets[0] || {
      symbol: "NVDA",
      name_zh: "英伟达",
      last_close: 123.28,
      atr14: 9.2,
    };

    mount.innerHTML =
      '<div class="exercise-head">' +
      '<span class="exercise-label">动手推演 — 3-4-3 正金字塔 vs 1-9 倒金字塔追高：成本安全垫对比</span>' +
      '<span class="mono muted-text">结合真实标的收盘价与 ATR14 演示</span>' +
      "</div>" +
      '<div class="exercise-body">' +
      (presets.length
        ? '<div class="preset-inline" id="ex4-presets"><span class="muted-text">带入真实标的：</span>' +
          presets
            .map(
              (p, i) =>
                '<button type="button" class="' +
                (i === 0 ? "active" : "") +
                '" data-px="' +
                esc(p.last_close) +
                '" data-atr="' +
                esc(p.atr14) +
                '">' +
                esc(p.symbol) +
                " ($" +
                fmtPrice(p.last_close) +
                ")</button>"
            )
            .join("") +
          "</div>"
        : "") +
      '<div class="controls-grid cols-2">' +
      '<div class="slider-field">' +
      '<div class="slider-top"><span>初始突破入场价 ($)</span><span class="slider-val" id="ex4-px-v"></span></div>' +
      '<input id="ex4-px" type="range" min="20" max="700" step="1" value="' +
      Math.min(700, Math.max(20, Math.round(Number(first.last_close) || 120))) +
      '" />' +
      "</div>" +
      '<div class="slider-field">' +
      '<div class="slider-top"><span>高点回撤洗盘幅度 (ATR)</span><span class="slider-val" id="ex4-pb-v"></span></div>' +
      '<input id="ex4-pb" type="range" min="0.5" max="2.4" step="0.1" value="1.5" />' +
      "</div>" +
      "</div>" +
      '<div class="compare-cols">' +
      '<div class="compare-box good">' +
      '<div class="compare-box-title">3-4-3 正金字塔（30% @0 · 40% @+1.0 ATR · 30% @+1.6 ATR）</div>' +
      '<div class="compare-row"><span>加权平均持仓成本</span><strong class="mono" id="ex4-p-cost">—</strong></div>' +
      '<div class="compare-row"><span>相对高点成本安全垫</span><strong class="mono pos" id="ex4-p-cush">—</strong></div>' +
      '<div class="compare-row"><span>遭遇回撤后当前盈亏</span><strong class="mono" id="ex4-p-pnl">—</strong></div>' +
      "</div>" +
      '<div class="compare-box bad">' +
      '<div class="compare-box-title">1-9 倒金字塔追高（10% @0 · 90% @+2.2 ATR）</div>' +
      '<div class="compare-row"><span>加权平均持仓成本</span><strong class="mono" id="ex4-i-cost">—</strong></div>' +
      '<div class="compare-row"><span>相对高点成本安全垫</span><strong class="mono neg" id="ex4-i-cush">—</strong></div>' +
      '<div class="compare-row"><span>遭遇回撤后当前盈亏</span><strong class="mono" id="ex4-i-pnl">—</strong></div>' +
      "</div>" +
      "</div>" +
      '<div class="callout-box" id="ex4-note"></div>' +
      "</div>";

    let curAtr = Number(first.atr14 || 6.0);
    let curPx = Number(first.last_close || 120);

    function update() {
      const e = curPx;
      const atr = Math.max(0.5, curAtr);
      const pb = Number($("ex4-pb").value);

      $("ex4-px-v").textContent = "$" + fmtPrice(e) + "（ATR $" + fmtPrice(atr) + "）";
      $("ex4-pb-v").textContent = "-" + fmtNum(pb, 1) + " ATR";

      const peak = e + 2.5 * atr;
      const afterPb = peak - pb * atr;

      const pCost = 0.3 * e + 0.4 * (e + 1.0 * atr) + 0.3 * (e + 1.6 * atr);
      const pCush = (peak - pCost) / atr;
      const pPnl = (afterPb - pCost) / atr;

      const iCost = 0.1 * e + 0.9 * (e + 2.2 * atr);
      const iCush = (peak - iCost) / atr;
      const iPnl = (afterPb - iCost) / atr;

      $("ex4-p-cost").textContent = "$" + fmtPrice(pCost);
      $("ex4-p-cush").textContent = "+" + fmtNum(pCush, 2) + " ATR";
      const pEl = $("ex4-p-pnl");
      pEl.textContent = fmtSigned(pPnl, 2, " ATR");
      pEl.className = "mono " + (pPnl >= 0 ? "pos" : "neg");

      $("ex4-i-cost").textContent = "$" + fmtPrice(iCost);
      $("ex4-i-cush").textContent = "+" + fmtNum(iCush, 2) + " ATR";
      const iEl = $("ex4-i-pnl");
      iEl.textContent = fmtSigned(iPnl, 2, " ATR");
      iEl.className = "mono " + (iPnl >= 0 ? "pos" : "neg");

      const nEl = $("ex4-note");
      nEl.className = "callout-box " + (pPnl >= 0 && iPnl < 0 ? "ok" : "warn");
      nEl.textContent =
        "在趋势走出 +2.5 ATR 后遇到一次 -" +
        fmtNum(pb, 1) +
        " ATR 的正常洗盘：3-4-3 方案平均成本仅 $" +
        fmtPrice(pCost) +
        "，回撤后仍保持 " +
        fmtSigned(pPnl, 2, " ATR") +
        "；而高位重仓追进的 1-9 方案平均成本高达 $" +
        fmtPrice(iCost) +
        "，立刻跌为 " +
        fmtSigned(iPnl, 2, " ATR") +
        "，心态与风控都会被迫在低点出局。";
    }

    $("ex4-px").addEventListener("input", (ev) => {
      curPx = Number(ev.target.value);
      curAtr = Math.max(1, curPx * 0.045);
      update();
    });
    $("ex4-pb").addEventListener("input", update);
    mount.querySelectorAll("#ex4-presets button").forEach((btn) => {
      btn.addEventListener("click", () => {
        curPx = Number(btn.getAttribute("data-px"));
        curAtr = Number(btn.getAttribute("data-atr"));
        $("ex4-px").value = Math.min(700, Math.max(20, Math.round(curPx)));
        mount
          .querySelectorAll("#ex4-presets button")
          .forEach((b) => b.classList.toggle("active", b === btn));
        update();
      });
    });
    update();
  }

  // Exercise: Trend Structure & Market Breadth Checklist (Ch 03)
  function renderExerciseTrendChecklist(mount, cfg) {
    const usBr = Number(cfg.live_us_breadth_ma50 ?? 20.0);
    const crBr = Number(cfg.live_crypto_breadth_ma50 ?? 0.0);
    const qqqClose = Number(cfg.live_qqq_close ?? 0);
    const rules = Array.isArray(cfg.rules) ? cfg.rules : [];

    mount.innerHTML =
      '<div class="exercise-head">' +
      '<span class="exercise-label">动手推演 — 趋势结构与市场宽度四项体检表</span>' +
      '<span class="mono muted-text">实盘读数：QQQ $' +
      fmtPrice(qqqClose) +
      " · 美股 >50MA " +
      fmtNum(usBr, 1) +
      "% · Crypto >50MA " +
      fmtNum(crBr, 1) +
      "%</span>" +
      "</div>" +
      '<div class="exercise-body">' +
      '<div class="controls-grid cols-2">' +
      '<div class="slider-field">' +
      '<div class="slider-top"><span>模拟美股 >50MA 宽度 (%)</span><span class="slider-val" id="exb-br-v"></span></div>' +
      '<input id="exb-br" type="range" min="10" max="85" step="1" value="' +
      Math.min(85, Math.max(10, Math.round(usBr))) +
      '" />' +
      "</div>" +
      '<div class="slider-field">' +
      '<div class="slider-top"><span>模拟成交量相对 20 日均量倍数</span><span class="slider-val" id="exb-vol-v"></span></div>' +
      '<input id="exb-vol" type="range" min="0.5" max="2.0" step="0.05" value="0.80" />' +
      "</div>" +
      "</div>" +
      '<div class="callout-box" id="exb-note" style="margin-bottom:14px;"></div>' +
      (rules.length
        ? '<div class="table-wrap"><table class="doc-table compact">' +
          "<thead><tr><th>体检维度</th><th>通过标准（健康趋势）</th><th>典型陷阱（假突破 / 宽度背离）</th></tr></thead>" +
          "<tbody>" +
          rules
            .map(
              (r) =>
                "<tr><td><strong>" +
                esc(stripUiEmoji(r.name || "")) +
                "</strong></td><td class=\"pos\">" +
                esc(stripUiEmoji(r.pass_rule || "")) +
                "</td><td class=\"neg\">" +
                esc(stripUiEmoji(r.fail_trap || "")) +
                "</td></tr>"
            )
            .join("") +
          "</tbody></table></div>"
        : "") +
      "</div>";

    function update() {
      const br = Number($("exb-br").value);
      const vol = Number($("exb-vol").value);
      $("exb-br-v").textContent = br + "%";
      $("exb-vol-v").textContent = fmtNum(vol, 2) + "x";
      const n = $("exb-note");
      if (br < 35 && vol < 0.9) {
        n.className = "callout-box danger";
        n.textContent =
          "高危组合（宽度 " +
          br +
          "% + 缩量 " +
          fmtNum(vol, 2) +
          "x）：当前触发「弱宽度 + 缩量反抽警示」，指数微弹极易是空头回补而非机构真回流，严禁追高开新仓。";
      } else if (br >= 55 && vol >= 1.2) {
        n.className = "callout-box ok";
        n.textContent =
          "健康多头共振（宽度 " +
          br +
          "% + 放量 " +
          fmtNum(vol, 2) +
          "x）：多数成分股站上 50MA 且突破伴随真实成交量确认，回踩 20EMA 可按 3-4-3 试错跟进。";
      } else {
        n.className = "callout-box warn";
        n.textContent =
          "结构分化观察区（宽度 " +
          br +
          "% · 量比 " +
          fmtNum(vol, 2) +
          "x）：广度或量能尚不充分，只跟踪极少数走出右侧确认的现金牛龙头，控制卫星仓比例。";
      }
    }

    $("exb-br").addEventListener("input", update);
    $("exb-vol").addEventListener("input", update);
    update();
  }

  // Exercise: Fundamental 3-Tier Asset Matrix (Ch 04)
  function renderExerciseFundamentalMatrix(mount, cfg) {
    const tiers = Array.isArray(cfg.tiers) ? cfg.tiers : [];
    mount.innerHTML =
      '<div class="exercise-head">' +
      '<span class="exercise-label">实战速查 — 资产负债表与现金流三梯队仓位分层矩阵</span>' +
      '<span class="mono muted-text">点击梯队按钮对照选股池与操作纪律</span>' +
      "</div>" +
      '<div class="exercise-body">' +
      (tiers.length
        ? '<div class="preset-inline" id="exf-tabs">' +
          tiers
            .map(
              (t, i) =>
                '<button type="button" class="' +
                (i === 0 ? "active" : "") +
                '" data-fidx="' +
                i +
                '">' +
                esc(stripUiEmoji(t.tier || "梯队 " + (i + 1))) +
                "</button>"
            )
            .join("") +
          "</div>" +
          '<div class="callout-box" id="exf-detail" style="margin-bottom:14px;"></div>' +
          '<div class="table-wrap"><table class="doc-table compact">' +
          "<thead><tr><th>仓位梯队</th><th>代表标的</th><th>资产负债表特征</th><th>操作与仓位纪律</th></tr></thead>" +
          "<tbody>" +
          tiers
            .map(
              (t, i) =>
                '<tr data-frow="' +
                i +
                '"><td><strong>' +
                esc(stripUiEmoji(t.tier || "")) +
                '</strong></td><td class="mono">' +
                esc(stripUiEmoji(t.examples || "")) +
                "</td><td>" +
                esc(stripUiEmoji(t.balance_sheet || "")) +
                "</td><td>" +
                esc(stripUiEmoji(t.tactics || "")) +
                "</td></tr>"
            )
            .join("") +
          "</tbody></table></div>"
        : '<p class="muted-text">暂无分层数据。</p>') +
      "</div>";

    function showTier(i) {
      const t = tiers[i];
      if (!t) return;
      const cls = i === 0 ? "ok" : i === 1 ? "warn" : "danger";
      const d = $("exf-detail");
      d.className = "callout-box " + cls;
      d.innerHTML =
        "<strong>" +
        esc(stripUiEmoji(t.tier || "")) +
        "（代表：" +
        esc(stripUiEmoji(t.examples || "")) +
        "）：</strong>" +
        esc(stripUiEmoji(t.balance_sheet || "")) +
        " — " +
        esc(stripUiEmoji(t.tactics || ""));
    }

    mount.querySelectorAll("#exf-tabs button").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.getAttribute("data-fidx") || 0);
        mount
          .querySelectorAll("#exf-tabs button")
          .forEach((b) => b.classList.toggle("active", b === btn));
        showTier(idx);
      });
    });
    if (tiers.length) showTier(0);
  }

  // Exercise: 185-Post Misfire & Failure-Mode Replay (Ch 06)
  function renderExerciseMisfireReplay(mount, cfg) {
    const total = Number(cfg.total_posts ?? 185);
    const verified = Number(cfg.directional_verified ?? 57);
    const hitCount = Number(cfg.directional_validated ?? 36);
    const hitRate = Number(cfg.hit_rate_pct ?? 63.2);
    const diverged = Number(cfg.diverged_count ?? 21);
    const modes = Array.isArray(cfg.failure_modes) ? cfg.failure_modes : [];

    mount.innerHTML =
      '<div class="exercise-head">' +
      '<span class="exercise-label">全量 185 帖事后验真总览 — 4 类核心信号失灵模式统计与护栏</span>' +
      '<span class="mono muted-text">方向性可验证判断 ' +
      hitCount +
      "/" +
      verified +
      "（胜率 " +
      fmtNum(hitRate, 1) +
      "%）· 背离复盘 " +
      diverged +
      " 篇</span>" +
      "</div>" +
      '<div class="exercise-body">' +
      '<div class="result-strip">' +
      '<div class="result-cell"><div class="k">全量回测原帖数</div><div class="v">' +
      total +
      " 篇</div></div>" +
      '<div class="result-cell"><div class="k">方向性判断事后胜率</div><div class="v pos">' +
      fmtNum(hitRate, 1) +
      "%（" +
      hitCount +
      "/" +
      verified +
      "）</div></div>" +
      '<div class="result-cell"><div class="k">走反 / 失效复盘样本</div><div class="v neg">' +
      diverged +
      " 篇</div></div>" +
      "</div>" +
      (modes.length
        ? '<div class="preset-inline" id="exm-mode-tabs"><span class="muted-text">点击拆解失灵归因：</span>' +
          modes
            .map(
              (m, i) =>
                '<button type="button" class="' +
                (i === 0 ? "active" : "") +
                '" data-midx="' +
                i +
                '">' +
                esc(stripUiEmoji(m.label_zh || m.code)) +
                " (" +
                esc(m.count) +
                ")</button>"
            )
            .join("") +
          "</div>" +
          '<div class="compare-cols" style="margin-bottom:0;">' +
          '<div class="compare-box bad">' +
          '<div class="compare-box-title" id="exm-bad-title">典型失灵案例</div>' +
          '<div id="exm-bad-body" style="font-size:13.5px;line-height:1.7;"></div>' +
          "</div>" +
          '<div class="compare-box good">' +
          '<div class="compare-box-title">程序化风控护栏（避免重伤）</div>' +
          '<div id="exm-good-body" style="font-size:13.5px;line-height:1.7;"></div>' +
          "</div>" +
          "</div>"
        : "") +
      "</div>";

    function showMode(i) {
      const m = modes[i];
      if (!m) return;
      $("exm-bad-title").textContent =
        stripUiEmoji(m.label_zh || m.code) + "（关联 " + m.count + " 次样本）";
      $("exm-bad-body").textContent = stripUiEmoji(m.typical_example || "—");
      $("exm-good-body").textContent = stripUiEmoji(m.guardrail || "—");
    }

    mount.querySelectorAll("#exm-mode-tabs button").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.getAttribute("data-midx") || 0);
        mount
          .querySelectorAll("#exm-mode-tabs button")
          .forEach((b) => b.classList.toggle("active", b === btn));
        showMode(idx);
      });
    });
    if (modes.length) showMode(0);
  }

  // Exercise: Daily 5-Minute Pre-Trade SOP Checklist (Ch 08)
  function renderExerciseSopChecklist(mount, cfg) {
    const rawSteps = Array.isArray(cfg.steps)
      ? cfg.steps
      : Array.isArray(cfg.items)
      ? cfg.items
      : [];
    const steps = rawSteps.length
      ? rawSteps
      : [
          {
            minute: "第 1 分钟",
            title: "检查宏观与波动率总闸门",
            action: "核对 VIX、VIX/VIX3M 期限比与美股 >50MA 宽度，确定当日总风险预算乘数。",
            target_view: "appendix-a",
          },
          {
            minute: "第 2 分钟",
            title: "先排雷：扫描风险与拥挤红灯池",
            action: "在附录 A 优先排查持仓是否触发空头锁定、破位残骸或财报跳空窗口。",
            target_view: "appendix-a",
          },
          {
            minute: "第 3 分钟",
            title: "再选优：筛选抗跌龙头与右侧确认标的",
            action: "锁定通过 ≥3/4 右侧门控、无缩量反抽警示的高质量标的。",
            target_view: "appendix-a",
          },
          {
            minute: "第 4 分钟",
            title: "进附录 B 试算以损定仓与 3-4-3 批次",
            action: "输入账户净值、当前回撤与 ATR 止损位，严格按核准数量执行。",
            target_view: "appendix-b",
          },
          {
            minute: "第 5 分钟",
            title: "记录日志并对照 185 篇验真账本避坑",
            action: "写下止损价与三段止盈剧本，犹豫时去附录 C 检索历史同类信号先例。",
            target_view: "appendix-c",
          },
        ];

    const liveMeta = cfg.live_as_of_date
      ? "实盘快照 " +
        cfg.live_as_of_date +
        " · VIX " +
        fmtNum(cfg.live_vix, 2) +
        " · 美股宽度 " +
        fmtNum(cfg.live_us_breadth, 1) +
        "%"
      : "盘前 / 盘后每日执行";

    mount.innerHTML =
      '<div class="exercise-head">' +
      '<span class="exercise-label">动手推演 — 每日 5 分钟程序化盯盘核对清单</span>' +
      '<span class="mono muted-text" id="sop-progress">已完成 0 / ' +
      steps.length +
      " 项 · " +
      esc(liveMeta) +
      "</span>" +
      "</div>" +
      '<div class="exercise-body">' +
      '<div class="sop-checklist" id="sop-list">' +
      steps
        .map((st, idx) => {
          const isStr = typeof st === "string";
          const minute = isStr ? "步骤 " + (idx + 1) : stripUiEmoji(st.minute || "");
          const title = isStr ? st : stripUiEmoji(st.title || st.text_zh || "");
          const action = isStr ? "" : stripUiEmoji(st.action || "");
          const target = !isStr && st.target_view ? st.target_view : "";
          return (
            '<label class="sop-item" data-sop-idx="' +
            idx +
            '"><input type="checkbox" /><span class="sop-item-text">' +
            (minute ? '<strong class="mono" style="margin-right:6px;">' + esc(minute) + "</strong>" : "") +
            "<strong>" +
            esc(title) +
            "</strong>" +
            (action ? '<div class="muted-text" style="font-size:13px;margin-top:2px;">' + esc(action) + "</div>" : "") +
            "</span>" +
            (target
              ? '<button type="button" class="text-link-btn sop-jump-btn" data-sop-nav="' +
                esc(target) +
                '" style="margin-left:auto;white-space:nowrap;">前往 →</button>'
              : "") +
            "</label>"
          );
        })
        .join("") +
      "</div>" +
      '<div class="callout-box" id="sop-verdict">请按顺序逐项完成全部核验，未完成前保持观察与现金等待。</div>' +
      '<div class="sop-actions">' +
      '<button type="button" class="btn-solid" id="sop-go-a">打开附录 A · 今日真实行情扫描表 →</button>' +
      '<button type="button" class="btn-outline" id="sop-go-b">打开附录 B · 仓位与纪律试算 →</button>' +
      '<button type="button" class="btn-outline" id="sop-go-c">打开附录 C · 185 帖验真账本 →</button>' +
      "</div>" +
      "</div>";

    function updateSop() {
      const checks = Array.from(mount.querySelectorAll('#sop-list input[type="checkbox"]'));
      let done = 0;
      checks.forEach((cb) => {
        const lbl = cb.closest(".sop-item");
        if (cb.checked) {
          done += 1;
          if (lbl) lbl.classList.add("checked");
        } else if (lbl) {
          lbl.classList.remove("checked");
        }
      });
      $("sop-progress").textContent =
        "已完成 " + done + " / " + checks.length + " 项 · " + liveMeta;
      const v = $("sop-verdict");
      if (done === checks.length) {
        v.className = "callout-box ok";
        v.textContent =
          "全部 " +
          checks.length +
          " 项风控与信号门控核对完毕：可前往附录 A 选取高分右侧标的，并在附录 B 生成严格以损定仓的 3-4-3 计划。";
      } else {
        v.className = "callout-box";
        v.textContent =
          "当前已完成 " +
          done +
          " 项（尚缺 " +
          (checks.length - done) +
          " 项）：任何一步未通过时，默认动作都是保留现金、拒绝临时拍脑袋加仓。";
      }
    }

    mount.querySelectorAll('#sop-list input[type="checkbox"]').forEach((cb) => {
      cb.addEventListener("change", updateSop);
    });
    mount.querySelectorAll("[data-sop-nav]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        navigateTo(btn.getAttribute("data-sop-nav"));
      });
    });
    $("sop-go-a").addEventListener("click", () => navigateTo("appendix-a"));
    $("sop-go-b").addEventListener("click", () => navigateTo("appendix-b"));
    $("sop-go-c").addEventListener("click", () => navigateTo("appendix-c"));
    updateSop();
  }

  // ==================== Appendix A: Programmatic Monitor & Table ====================
  function ensureSignalCharts() {
    if (signalChartsReady || !window.LightweightCharts) return;
    const elK = $("signal-kline-chart");
    const elR = $("signal-rs-chart");
    if (!elK || !elR) return;

    const LC = window.LightweightCharts;
    const base = buildLightChartOpts(LC);

    signalKChart = LC.createChart(
      elK,
      Object.assign({}, base, {
        width: elK.clientWidth || 740,
        height: elK.clientHeight || 330,
      })
    );
    signalCandleSeries = signalKChart.addCandlestickSeries({
      upColor: C_UP,
      downColor: C_DOWN,
      borderVisible: false,
      wickUpColor: C_UP,
      wickDownColor: C_DOWN,
    });
    signalVolSeries = signalKChart.addHistogramSeries({
      priceFormat: { type: "volume" },
      priceScaleId: "",
    });
    signalVolSeries.priceScale().applyOptions({
      scaleMargins: { top: 0.85, bottom: 0 },
    });

    const dashed = LC.LineStyle ? LC.LineStyle.Dashed : 2;
    signalOverlaySeries.ema20 = signalKChart.addLineSeries({
      color: C_EMA20,
      lineWidth: 1.5,
      priceLineVisible: false,
      lastValueVisible: false,
    });
    signalOverlaySeries.sma50 = signalKChart.addLineSeries({
      color: C_SMA50,
      lineWidth: 1.5,
      priceLineVisible: false,
      lastValueVisible: false,
    });
    signalOverlaySeries.sma200 = signalKChart.addLineSeries({
      color: C_SMA200,
      lineWidth: 1.5,
      priceLineVisible: false,
      lastValueVisible: false,
    });
    signalOverlaySeries.stop_atr = signalKChart.addLineSeries({
      color: C_DOWN,
      lineWidth: 1.2,
      lineStyle: dashed,
      priceLineVisible: false,
      lastValueVisible: false,
    });
    signalOverlaySeries.chandelier = signalKChart.addLineSeries({
      color: C_UP,
      lineWidth: 1.2,
      lineStyle: dashed,
      priceLineVisible: false,
      lastValueVisible: false,
    });

    signalRsChart = LC.createChart(
      elR,
      Object.assign({}, base, {
        width: elR.clientWidth || 740,
        height: elR.clientHeight || 115,
        rightPriceScale: {
          borderColor: C_AXIS,
          scaleMargins: { top: 0.14, bottom: 0.14 },
        },
      })
    );
    signalRsSeries = signalRsChart.addAreaSeries({
      lineColor: "#1E293B",
      lineWidth: 1.6,
      topColor: "rgba(30,41,59,0.14)",
      bottomColor: "rgba(30,41,59,0.01)",
      priceLineVisible: false,
    });

    let kLock = false;
    let rLock = false;
    signalKChart.timeScale().subscribeVisibleLogicalRangeChange((r) => {
      if (!r || kLock) return;
      rLock = true;
      try {
        signalRsChart.timeScale().setVisibleLogicalRange(r);
      } catch (e) {}
      rLock = false;
    });
    signalRsChart.timeScale().subscribeVisibleLogicalRangeChange((r) => {
      if (!r || rLock) return;
      kLock = true;
      try {
        signalKChart.timeScale().setVisibleLogicalRange(r);
      } catch (e) {}
      kLock = false;
    });

    if (window.ResizeObserver) {
      const ro = new ResizeObserver(resizeSignalCharts);
      ro.observe(elK);
      ro.observe(elR);
    } else {
      window.addEventListener("resize", resizeSignalCharts);
    }
    signalChartsReady = true;
  }

  function resizeSignalCharts() {
    const elK = $("signal-kline-chart");
    const elR = $("signal-rs-chart");
    if (signalKChart && elK && elK.clientWidth > 0) {
      signalKChart.applyOptions({
        width: elK.clientWidth,
        height: elK.clientHeight,
      });
    }
    if (signalRsChart && elR && elR.clientWidth > 0) {
      signalRsChart.applyOptions({
        width: elR.clientWidth,
        height: elR.clientHeight,
      });
    }
  }

  async function loadOverview(autoSelect) {
    const data = await fetchOverviewData(state.marketFilter, state.sortBy);
    state.overview = data;

    if (state.marketFilter === "ALL") {
      state.allAssets = data.watchlist || [];
      populateTacticsSymbolSelect(state.allAssets);
    } else if (!state.allAssets.length) {
      const allData = await fetchOverviewData("ALL", "confidence");
      state.allAssets = allData.watchlist || [];
      populateTacticsSymbolSelect(state.allAssets);
    }

    updateHeaderProvenance(data.data_provenance, data.data_mode);
    renderMacroInlineNote(data);
    renderMonitorBuckets(data);
    renderSignalsTable(data);

    const wl = data.watchlist || [];
    if (
      autoSelect ||
      !state.selectedSymbol ||
      !wl.some((item) => item.symbol === state.selectedSymbol)
    ) {
      if (wl.length) {
        await selectSignalAsset(wl[0].symbol, false);
      }
    }
  }

  function renderMacroInlineNote(overview) {
    const r = (overview && overview.regime_summary) || {};
    const ms = (overview && overview.monitor_summary) || {};
    const parts = [
      "美股环境：" + (r.us_equity_regime_zh || "—"),
      "VIX " + fmtNum(r.vix, 2),
      "美股 >50MA 宽度 " + fmtNum(r.breadth_pct_above_ma50, 1) + "%",
      "BTC 永续费率 " + fmtSigned(r.btc_funding_rate_ann_pct, 1, "%/年"),
    ];
    $("macro-inline-note").innerHTML =
      "<strong>当日宏观背景：</strong>" +
      '<span class="mono">' +
      esc(parts.join(" · ")) +
      "</span>" +
      (ms.market_stance_zh
        ? "<br/>" + esc(stripUiEmoji(ms.market_stance_zh))
        : "");
  }

  function renderMonitorBuckets(overview) {
    const ms = (overview && overview.monitor_summary) || {};
    const opp = Array.isArray(ms.right_side_opportunities)
      ? ms.right_side_opportunities
      : [];
    const watch = Array.isArray(ms.watch_wait_confirmation)
      ? ms.watch_wait_confirmation
      : [];
    const alerts = Array.isArray(ms.risk_and_crowding_alerts)
      ? ms.risk_and_crowding_alerts
      : [];

    const groups = [
      {
        cls: "grp-opp",
        title: "一、右侧机会关注（" + opp.length + " 只）",
        sub: "趋势结构与门控已确认，附明确失效止损位",
        items: opp,
        empty: "当前筛选范围内暂无同时满足高分与顺势右侧条件的标的，保持现金耐心等待。",
        renderDesc: (it) =>
          stripUiEmoji(
            it.action_summary_zh ||
              it.trigger_summary_zh ||
              it.action_note_zh ||
              "右侧趋势顺势确认"
          ),
      },
      {
        cls: "grp-watch",
        title: "二、观察等待确认（" + watch.length + " 只）",
        sub: "尚缺部分反转或量价门控，明确列出下一步待确认条件",
        items: watch,
        empty: "当前无待确认观察标的。",
        renderDesc: (it) =>
          stripUiEmoji(
            it.next_trigger_zh ||
              (Array.isArray(it.missing_conditions) && it.missing_conditions.length
                ? "下一步等待：" + it.missing_conditions[0]
                : "等待量价与均线共振确认")
          ),
      },
      {
        cls: "grp-risk",
        title: "三、风险与拥挤预警（" + alerts.length + " 只）",
        sub: "空头锁定（严禁浮亏摊平补仓）或高拥挤警戒",
        items: alerts,
        empty: "当前无触发空头锁定或拥挤警戒标的。",
        renderDesc: (it) =>
          stripUiEmoji(
            it.rule_action_zh ||
              (Array.isArray(it.alert_reasons) && it.alert_reasons.length
                ? it.alert_reasons[0]
                : "空头未反转，严禁逆势补仓")
          ),
      },
    ];

    const stack = $("monitor-buckets-stack");
    stack.innerHTML = groups
      .map((g) => {
        const bodyHtml = g.items.length
          ? g.items
              .map((it) => {
                const active = it.symbol === state.selectedSymbol ? " active" : "";
                return (
                  '<button type="button" class="bucket-row-btn' +
                  active +
                  '" data-bucket-sym="' +
                  esc(it.symbol) +
                  '">' +
                  '<div class="bucket-row-main">' +
                  '<span class="bucket-row-sym">' +
                  esc(it.symbol) +
                  "</span>" +
                  '<span class="muted-text">' +
                  esc(it.name_zh || "") +
                  "</span> — " +
                  esc(g.renderDesc(it)) +
                  "</div>" +
                  '<div class="bucket-row-meta">$' +
                  fmtPrice(it.last_close) +
                  " · 评分 " +
                  esc(it.confidence_score) +
                  "/100</div>" +
                  "</button>"
                );
              })
              .join("")
          : '<div class="bucket-empty-row">' + esc(g.empty) + "</div>";

        return (
          '<div class="bucket-group ' +
          g.cls +
          '">' +
          '<div class="bucket-group-head">' +
          '<span class="bucket-group-title">' +
          esc(g.title) +
          "</span>" +
          '<span class="bucket-group-sub">' +
          esc(g.sub) +
          "</span>" +
          "</div>" +
          '<div class="bucket-items">' +
          bodyHtml +
          "</div>" +
          "</div>"
        );
      })
      .join("");

    stack.querySelectorAll("[data-bucket-sym]").forEach((btn) => {
      btn.addEventListener("click", () => {
        selectSignalAsset(btn.getAttribute("data-bucket-sym"), true);
      });
    });
  }

  function renderSignalsTable(overview) {
    const wl = (overview && overview.watchlist) || [];
    const tbody = $("signals-table-body");
    if (!wl.length) {
      tbody.innerHTML =
        '<tr><td colspan="8" style="text-align:center;color:var(--muted);padding:20px;">当前筛选条件下暂无标的</td></tr>';
      return;
    }

    tbody.innerHTML = wl
      .map((item) => {
        const sel = item.symbol === state.selectedSymbol ? " selected" : "";
        const mkt = item.market === "CRYPTO" ? "CRYPTO" : "US";
        const chgCls = Number(item.change_pct) >= 0 ? "pos" : "neg";
        const aCls = Number(item.resilience_alpha_pct) >= 0 ? "pos" : "neg";
        return (
          '<tr class="' +
          sel +
          '" data-row-sym="' +
          esc(item.symbol) +
          '">' +
          '<td><strong class="mono">' +
          esc(item.symbol) +
          '</strong><span class="inline-tag">' +
          mkt +
          "</span></td>" +
          "<td>" +
          esc(item.name_zh || "") +
          "</td>" +
          '<td class="num mono">$' +
          fmtPrice(item.last_close) +
          (item.last_date
            ? '<span class="subdate">' + esc(item.last_date) + "</span>"
            : "") +
          "</td>" +
          '<td class="num mono ' +
          chgCls +
          '">' +
          fmtSigned(item.change_pct, 2, "%") +
          "</td>" +
          '<td><span class="state-text state-' +
          esc(item.reversal_state) +
          '">' +
          esc(formatReversalLabel(item.reversal_state)) +
          "</span></td>" +
          '<td class="num mono ' +
          aCls +
          '">' +
          fmtSigned(item.resilience_alpha_pct, 2, "%") +
          (item.excluded_waterfall
            ? '<span class="subdate neg">破位剔除</span>'
            : "") +
          "</td>" +
          '<td class="num mono"><strong>' +
          esc(item.confidence_score) +
          '</strong> <span class="muted-text">' +
          esc(item.confidence_tier) +
          "</span></td>" +
          "<td>" +
          esc(formatTrancheLabel(item.recommended_tranche, item.reversal_state)) +
          "</td>" +
          "</tr>"
        );
      })
      .join("");

    tbody.querySelectorAll("tr[data-row-sym]").forEach((tr) => {
      tr.addEventListener("click", () => {
        selectSignalAsset(tr.getAttribute("data-row-sym"), false);
      });
    });
  }

  async function selectSignalAsset(symbol, scrollToChart) {
    state.selectedSymbol = symbol;
    document.querySelectorAll("#signals-table-body tr").forEach((tr) => {
      tr.classList.toggle("selected", tr.getAttribute("data-row-sym") === symbol);
    });
    document.querySelectorAll("[data-bucket-sym]").forEach((btn) => {
      btn.classList.toggle("active", btn.getAttribute("data-bucket-sym") === symbol);
    });

    const detail = await fetchAssetData(symbol);
    state.assetCache[symbol] = detail;
    state.selectedAsset = detail;
    renderAssetDetail(detail);

    if (scrollToChart) {
      const sec = $("asset-detail-section");
      if (sec) sec.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  function renderAssetDetail(asset) {
    const bars = asset.bars || [];
    const lastDate = bars.length
      ? normalizeTime(bars[bars.length - 1].date || bars[bars.length - 1].time)
      : "";
    $("detail-heading").textContent =
      "图 A-1 · " + asset.symbol + "（" + (asset.name_zh || "") + "）真实日线与指标拆解";
    $("detail-subline").innerHTML =
      '<span class="mono">$' +
      fmtPrice(asset.last_close) +
      '</span> <span class="mono ' +
      (Number(asset.change_pct) >= 0 ? "pos" : "neg") +
      '">' +
      fmtSigned(asset.change_pct, 2, "%") +
      "</span> · 收盘日 " +
      esc(lastDate || "—") +
      " · 综合评分 " +
      esc(asset.confidence_score) +
      "/100（" +
      esc(asset.confidence_tier) +
      "级） · " +
      esc(formatReversalLabel(asset.reversal_state));

    $("detail-figure-title").textContent =
      asset.symbol + " 日线价格、均线与结构止损轨";

    const relatedLesson = asset.related_lesson_id || "lesson-1";
    const lessonBtn = $("btn-detail-to-lesson");
    lessonBtn.textContent =
      "阅读对应原理：" + (ROUTE_TITLES[relatedLesson] || relatedLesson) + " →";
    lessonBtn.setAttribute("data-lesson-target", relatedLesson);

    const gatesRaw = asset.reversal_gates || {};
    let gates = Array.isArray(gatesRaw.gates)
      ? gatesRaw.gates
      : Array.isArray(gatesRaw.checklist)
      ? gatesRaw.checklist
      : [];
    if (!gates.length && typeof gatesRaw === "object") {
      [
        ["structure", "结构门 (Higher Low)"],
        ["ma_slope", "均线斜率门 (20EMA)"],
        ["volume_flow", "量价承接门"],
        ["relative_strength", "相对强弱门 (RS)"],
      ].forEach(([k, lbl]) => {
        if (gatesRaw[k] !== undefined) {
          const val = gatesRaw[k];
          gates.push({
            label_zh: typeof val === "object" ? val.label_zh || lbl : lbl,
            passed: typeof val === "object" ? Boolean(val.passed ?? val.ok) : Boolean(val),
          });
        }
      });
    }
    $("detail-gates-body").innerHTML = gates
      .map((g) => {
        const ok = Boolean(g.passed ?? g.ok);
        return (
          '<div class="gate-row ' +
          (ok ? "pass" : "") +
          '"><span>' +
          esc(stripUiEmoji(g.label_zh || g.name_zh || g.name || "门控")) +
          '</span><strong class="mono ' +
          (ok ? "pos" : "neg") +
          '">' +
          (ok ? "通过" : "未过") +
          "</strong></div>"
        );
      })
      .join("");

    const comps = asset.components || [];
    $("detail-breakdown-body").innerHTML = comps
      .map((c) => {
        const isPen = Boolean(c.is_penalty) || Number(c.score) < 0;
        const val = isPen
          ? fmtNum(c.score, 0) + " 分"
          : fmtNum(c.score, 0) + " / " + fmtNum(c.max_score, 0);
        return (
          "<tr><td><strong>" +
          esc(stripUiEmoji(c.label_zh || c.key)) +
          '</strong></td><td class="num mono ' +
          (isPen && Number(c.score) < 0 ? "neg" : "") +
          '">' +
          esc(val) +
          "</td><td>" +
          esc(stripUiEmoji(c.detail_zh || "")) +
          "</td></tr>"
        );
      })
      .join("");

    const lc = asset.learning_card || {};
    const refIds = String(lc.jackal_source_ref_zh || "").match(/JQ-\d{3}/g) || [];
    $("detail-learning-body").innerHTML =
      '<div class="prose-note"><strong>为什么给出当前读数：</strong>' +
      esc(stripUiEmoji(lc.why_triggered_zh || "—")) +
      "</div>" +
      '<div class="prose-note danger"><strong>失效与止损边界：</strong>' +
      esc(stripUiEmoji(lc.invalidation_zh || "—")) +
      "</div>" +
      '<div class="prose-note"><strong>常见交易误区提示：</strong>' +
      esc(stripUiEmoji(lc.retail_trap_warning_zh || "—")) +
      (refIds.length
        ? ' <button type="button" class="text-link-btn" data-detail-src="' +
          esc(refIds[0]) +
          '">查看原帖依据 ' +
          esc(refIds[0]) +
          " →</button>"
        : "") +
      "</div>";

    $("detail-learning-body")
      .querySelectorAll("[data-detail-src]")
      .forEach((btn) => {
        btn.addEventListener("click", () => {
          navigateTo("appendix-c", { sourceId: btn.getAttribute("data-detail-src") });
        });
      });

    if (state.route === "appendix-a") {
      ensureSignalCharts();
      renderSignalCharts(asset);
    }
  }

  function renderSignalCharts(asset) {
    if (!signalKChart || !signalCandleSeries) return;
    $("detail-rs-bench").textContent = "vs " + (asset.benchmark_symbol || "QQQ");
    const latest = (asset.overlays && asset.overlays.latest) || {};
    $("detail-metrics-strip").textContent =
      "ATR14 $" +
      fmtPrice(latest.atr14) +
      " · 结构止损 $" +
      fmtPrice(latest.stop_atr) +
      " · 尾仓吊灯 $" +
      fmtPrice(latest.chandelier_stop);

    const bars = (asset.bars || []).map((b) => ({
      time: normalizeTime(b.time ?? b.date),
      open: Number(b.open),
      high: Number(b.high),
      low: Number(b.low),
      close: Number(b.close),
      volume: Number(b.volume || 0),
    }));

    signalCandleSeries.setData(bars);
    signalVolSeries.setData(
      bars.map((b) => ({
        time: b.time,
        value: b.volume,
        color: b.close >= b.open ? "rgba(21,128,61,0.22)" : "rgba(185,28,28,0.22)",
      }))
    );

    const ov = asset.overlays || {};
    const norm = (arr) =>
      (arr || []).map((p) => ({
        time: normalizeTime(p.time ?? p.date),
        value: Number(p.value),
      }));

    signalOverlaySeries.ema20.setData(state.overlaysVisible.ema20 ? norm(ov.ema20) : []);
    signalOverlaySeries.sma50.setData(state.overlaysVisible.sma50 ? norm(ov.sma50) : []);
    signalOverlaySeries.sma200.setData(state.overlaysVisible.sma200 ? norm(ov.sma200) : []);
    signalOverlaySeries.stop_atr.setData(state.overlaysVisible.stop_atr ? norm(ov.stop_atr) : []);
    signalOverlaySeries.chandelier.setData(
      state.overlaysVisible.chandelier ? norm(ov.chandelier_stop) : []
    );

    if (bars.length) {
      const last = bars[bars.length - 1];
      const locked = asset.reversal_state === "DOWNTREND_LOCKED";
      const bull = !locked && Number(asset.confidence_score || 0) >= 65;
      signalCandleSeries.setMarkers([
        {
          time: last.time,
          position: locked ? "aboveBar" : "belowBar",
          color: locked ? C_DOWN : bull ? C_UP : C_SLATE,
          shape: locked ? "arrowDown" : bull ? "arrowUp" : "circle",
          text: locked
            ? "禁补 (" + asset.confidence_score + ")"
            : asset.confidence_tier + "级 " + asset.confidence_score,
        },
      ]);
    }

    if (signalRsSeries) {
      signalRsSeries.setData(norm(ov.rs_line));
    }

    try {
      signalKChart.timeScale().fitContent();
      signalRsChart.timeScale().fitContent();
    } catch (e) {}
  }

  // ==================== Appendix B: Tactics & Sizing Exercise ====================
  function populateTacticsSymbolSelect(assets) {
    const sel = $("tactics-symbol");
    if (!sel) return;
    const prev = sel.value;
    sel.innerHTML =
      assets
        .map(
          (a) =>
            '<option value="' +
            esc(a.symbol) +
            '">' +
            esc(a.symbol) +
            " · " +
            esc(a.name_zh || "") +
            "（收盘 $" +
            fmtPrice(a.last_close) +
            "）</option>"
        )
        .join("") +
      '<option value="__CUSTOM__">自定义标的（手动输入价格与 ATR）</option>';

    if (prev && Array.from(sel.options).some((o) => o.value === prev)) {
      sel.value = prev;
    } else if (assets.length) {
      sel.value = assets[0].symbol;
      loadAssetIntoTactics(assets[0].symbol);
    }
  }

  async function loadAssetIntoTactics(symbol) {
    const sel = $("tactics-symbol");
    if (sel && Array.from(sel.options).some((o) => o.value === symbol)) {
      sel.value = symbol;
    }
    if (symbol === "__CUSTOM__") {
      $("tactics-asset-hint").textContent = "自定义输入模式";
      await runTacticsCalculation();
      return;
    }
    let detail = state.assetCache[symbol];
    if (!detail) {
      detail = await fetchAssetData(symbol);
      state.assetCache[symbol] = detail;
    }
    const def = detail.tactics_defaults || {};
    const px = Number(def.entry_price || detail.last_close || 100);
    const stop = Number(def.stop_price || px * 0.94);
    const atr = Number(def.atr14 || px * 0.04);

    $("tactics-entry").value = px.toFixed(px >= 10 ? 2 : 4);
    $("tactics-stop").value = stop.toFixed(stop >= 10 ? 2 : 4);
    $("tactics-atr").value = atr.toFixed(atr >= 10 ? 2 : 4);
    $("tactics-rev-state").value =
      def.reversal_state || detail.reversal_state || "CHOP_NEUTRAL";

    $("tactics-asset-hint").textContent =
      detail.symbol +
      " · 评分 " +
      detail.confidence_score +
      "/100 · " +
      formatReversalLabel(detail.reversal_state);

    syncPnlFieldDefault();
    await runTacticsCalculation();
  }

  function syncPnlFieldDefault() {
    const act = $("tactics-action").value;
    const pnl = $("tactics-pnl-atr");
    const wrap = $("wrap-tactics-pnl");
    if (act === "NEW_PROBE_T1") {
      wrap.style.opacity = "0.55";
    } else {
      wrap.style.opacity = "1";
      if (act === "AVERAGE_DOWN_LOSS" && Number(pnl.value) >= 0) {
        pnl.value = "-1.5";
      } else if (
        (act === "ADD_PROFIT_T2" || act === "ADD_PULLBACK_T3") &&
        Number(pnl.value) <= 0
      ) {
        pnl.value = "1.2";
      }
    }
  }

  async function runTacticsCalculation() {
    const sym = $("tactics-symbol").value;
    const isCustom = !sym || sym === "__CUSTOM__";
    const cached = !isCustom ? state.assetCache[sym] : null;
    const def = (cached && cached.tactics_defaults) || {};

    const payload = {
      symbol: isCustom ? "CUSTOM" : sym,
      market: isCustom ? "US_EQUITY" : (cached && cached.market) || def.market || "US_EQUITY",
      account_equity: Number($("tactics-equity").value || 100000),
      current_drawdown_pct: Number($("tactics-drawdown").value || 0),
      action_type: $("tactics-action").value,
      entry_price: Number($("tactics-entry").value || 100),
      stop_price: Number($("tactics-stop").value || 94),
      atr14: Number($("tactics-atr").value || 2),
      annualized_vol_pct: Number(def.annualized_vol_pct || 32),
      confidence_score: Number(def.confidence_score ?? (cached ? cached.confidence_score : 75)),
      reversal_state: $("tactics-rev-state").value,
      leverage: Number($("tactics-leverage").value || 1.0),
      unrealized_pnl_atr: Number($("tactics-pnl-atr").value || 0),
      days_to_earnings: def.days_to_earnings ?? null,
      funding_rate_ann_pct: def.funding_rate_ann_pct ?? null,
    };

    try {
      let res;
      if (state.staticMode) {
        res = calculateTacticsLocal(payload);
      } else {
        try {
          res = await apiPost("/api/tactics/calculate", payload);
        } catch (apiErr) {
          res = calculateTacticsLocal(payload);
        }
      }
      renderTacticsOutput(res, payload);
    } catch (err) {
      $("tactics-result-body").innerHTML =
        '<div class="callout-box warn">计算失败：' + esc(err.message) + "</div>";
    }
  }

  function renderTacticsOutput(res, req) {
    const out = $("tactics-result-body");
    const blocked = Boolean(res.blocked);
    const warnings = Array.isArray(res.warnings) ? res.warnings : [];
    const blockReasons = Array.isArray(res.block_reasons) ? res.block_reasons : [];
    const ddGov = res.drawdown_governor || res.drawdown_tier || {};
    const tranchePlan = Array.isArray(res.tranche_plan) ? res.tranche_plan : [];
    const tpPlan = res.profit_taking_plan || {};

    const isCrypto = req.market === "CRYPTO";
    const unit = isCrypto ? "枚" : "股";
    const dec = isCrypto ? 4 : 2;
    const approvedQty = Number(res.approved_qty ?? 0);
    const fullQty = Number(res.full_target_qty ?? 0);
    const dollarRisk = Number(res.approved_risk_dollars ?? res.dollar_risk ?? 0);
    const riskPct = Number(res.approved_risk_pct ?? res.risk_pct_of_equity ?? 0);
    const notional = Number(
      res.approved_notional ?? approvedQty * Number(req.entry_price || 0)
    );

    let html = "";

    if (blocked) {
      const reason =
        blockReasons.join(" ") ||
        res.rule_explanation_zh ||
        "触发风控纪律硬拦截，本笔核准数量为 0。";
      const isAvg =
        req.action_type === "AVERAGE_DOWN_LOSS" ||
        reason.includes("在趋势并没有确定反转的情况下激进补仓是危险的");
      const quote = isAvg
        ? "「在趋势并没有确定反转的情况下激进补仓是危险的」—— @Jackal_quant（JQ-004 逐字原话）"
        : "「生存优先：未满足反转确认、利润垫或回撤熔断条件时，严禁扩大敞口」—— @Jackal_quant 方法论纪律";
      html +=
        '<div class="rule-block-notice" id="rule-block-notice">' +
        '<div class="rule-block-title">风控纪律拦截 · 本笔核准数量 = 0 ' +
        unit +
        "</div>" +
        '<div class="rule-block-quote">' +
        esc(quote) +
        "</div>" +
        '<div class="rule-block-detail">' +
        esc(stripUiEmoji(reason)) +
        "</div>" +
        "</div>";
    }

    if (warnings.length) {
      html +=
        '<div class="callout-box warn" style="margin-bottom:16px;">' +
        warnings.map((w) => esc(stripUiEmoji(w))).join("<br/>") +
        "</div>";
    }

    const tierStr =
      ddGov.tier !== undefined ? "Tier " + ddGov.tier : ddGov.label_zh || "Tier 0";
    const multStr =
      ddGov.risk_multiplier !== undefined
        ? fmtNum(ddGov.risk_multiplier, 2) + "x"
        : "1.00x";

    html +=
      '<div class="output-kpis">' +
      '<div class="output-kpi"><div class="k">本笔核准数量</div><div class="v ' +
      (blocked ? "neg" : "pos") +
      '">' +
      fmtNum(approvedQty, dec) +
      " " +
      unit +
      '</div><div class="sub">满配目标 ' +
      fmtNum(fullQty, dec) +
      " " +
      unit +
      "</div></div>" +
      '<div class="output-kpi"><div class="k">本笔名义金额</div><div class="v">$' +
      fmtNum(notional, 0) +
      '</div><div class="sub">入场 $' +
      fmtPrice(req.entry_price) +
      "</div></div>" +
      '<div class="output-kpi"><div class="k">最大止损风险</div><div class="v">$' +
      fmtNum(dollarRisk, 0) +
      '</div><div class="sub">占净值 ' +
      fmtNum(riskPct, 2) +
      "% · 止损 $" +
      fmtPrice(req.stop_price) +
      "</div></div>" +
      '<div class="output-kpi"><div class="k">回撤风控档位</div><div class="v">' +
      esc(tierStr) +
      '</div><div class="sub">风险系数 ' +
      esc(multStr) +
      "</div></div>" +
      "</div>";

    const rows = tranchePlan.length
      ? tranchePlan
      : [
          { tranche: "T1", label_zh: "T1 试错仓", weight_share_pct: 30, qty: fullQty * 0.3, trigger_price: req.entry_price, condition_zh: "右侧结构确认后首次建仓" },
          { tranche: "T2", label_zh: "T2 浮盈确认加仓", weight_share_pct: 40, qty: fullQty * 0.4, trigger_price: req.entry_price + req.atr14, condition_zh: "浮盈 ≥ +1.0 ATR 且止损推保本" },
          { tranche: "T3", label_zh: "T3 缩量回踩满配", weight_share_pct: 30, qty: fullQty * 0.3, trigger_price: req.entry_price + 1.4 * req.atr14, condition_zh: "缩量回踩 20EMA 企稳补足" },
        ];

    html +=
      '<div class="table-wrap"><table class="doc-table compact">' +
      '<thead><tr><th>3-4-3 执行批次</th><th class="num">权重</th><th class="num">数量 (' +
      unit +
      ')</th><th class="num">参考触发价</th><th>执行条件</th></tr></thead>' +
      "<tbody>" +
      rows
        .map(
          (tr) =>
            '<tr><td class="col-nowrap"><strong>' +
            esc(tr.label_zh || tr.tranche) +
            '</strong></td><td class="num mono col-nowrap">' +
            esc(tr.weight_share_pct) +
            '%</td><td class="num mono col-nowrap">' +
            fmtNum(tr.qty, dec) +
            '</td><td class="num mono col-nowrap">$' +
            fmtPrice(tr.trigger_price) +
            '</td><td class="muted-text">' +
            formatInlineTypography(tr.condition_zh || tr.stop_rule_zh || "严格执行结构止损") +
            "</td></tr>"
        )
        .join("") +
      "</tbody></table></div>";

    const rUnit = Math.abs(req.entry_price - req.stop_price);
    const tp1Px = (tpPlan.tp1 && tpPlan.tp1.target_price) || req.entry_price + 1.5 * rUnit;
    const tp2Px = (tpPlan.tp2 && tpPlan.tp2.target_price) || req.entry_price + 3.0 * rUnit;
    const runner =
      (tpPlan.runner && tpPlan.runner.trailing_rule_zh) ||
      "剩余 1/3 尾仓由 20EMA 或 Chandelier (3×ATR) 移动跟踪";

    html +=
      '<div class="tp-list">' +
      '<div class="tp-item"><span>第一止盈位 (+1.5R · 减仓 1/3 并将止损推至保本)</span><strong class="mono pos">$' +
      fmtPrice(tp1Px) +
      "</strong></div>" +
      '<div class="tp-item"><span>第二止盈位 (+3.0R · 再减仓 1/3 锁定利润)</span><strong class="mono pos">$' +
      fmtPrice(tp2Px) +
      "</strong></div>" +
      '<div class="tp-item"><span>尾仓退出规则</span><span>' +
      esc(stripUiEmoji(runner)) +
      "</span></div>" +
      (!blocked && res.rule_explanation_zh
        ? '<div class="tp-item"><span class="muted-text">审查结论</span><span>' +
          esc(stripUiEmoji(res.rule_explanation_zh)) +
          "</span></div>"
        : "") +
      "</div>";

    out.innerHTML = html;
  }

  // ==================== Appendix C: Full 185-Post Audited Truth Ledger ====================
  async function loadSources() {
    const data = await fetchSourcesData();
    state.sourcesData = data;
    updateHeaderProvenance(
      data && data.data_provenance,
      data && data.data_mode,
      data && data.full_history_stats
    );
    renderSources();
  }

  function syncSourcesFilterTabUI() {
    document.querySelectorAll("#sources-filter-tabs button").forEach((btn) => {
      btn.classList.toggle(
        "active",
        btn.getAttribute("data-src-filter") === state.sourcesFilter
      );
    });
  }

  function isLongEssayPost(p) {
    const len = Number(p.char_len || (p.text || "").length || 0);
    return len >= 500;
  }

  function renderSources() {
    const data = state.sourcesData;
    const container = $("sources-content");
    if (!data || !container) return;

    const auditedPosts = Array.isArray(data.audited_posts) ? data.audited_posts : [];
    const stats = data.full_history_stats || {};
    const t1 = Array.isArray(data.tier1_verbatim) ? data.tier1_verbatim : [];
    const t2 = Array.isArray(data.tier2_postmortem) ? data.tier2_postmortem : [];
    const t3 = Array.isArray(data.tier3_engineered) ? data.tier3_engineered : [];
    const mkt = Array.isArray(data.market_data_sources)
      ? data.market_data_sources
      : [];

    // Compute counts cleanly (prefer API stats, fallback to live array counts)
    const countAll = auditedPosts.length || Number(stats.total_posts || 0);
    const countValidated = auditedPosts.length
      ? auditedPosts.filter((p) => auditBucketMeta(p.audit_bucket).key === "VALIDATED").length
      : Number(stats.validated_count || 0);
    const countDiverged = auditedPosts.length
      ? auditedPosts.filter((p) => auditBucketMeta(p.audit_bucket).key === "DIVERGED").length
      : Number(stats.diverged_count || 0);
    const countMistake = auditedPosts.length
      ? auditedPosts.filter((p) => auditBucketMeta(p.audit_bucket).key === "MISTAKE").length
      : Number(stats.mistake_lessons_count || 0);
    const countLong500 = auditedPosts.length
      ? auditedPosts.filter(isLongEssayPost).length
      : Number(stats.long_essays_count || 0);
    const statsLongEssays = Number(stats.long_essays_count ?? countLong500);
    const totalChars = Number(
      stats.total_chars ||
        auditedPosts.reduce((acc, p) => acc + Number(p.char_len || (p.text || "").length || 0), 0)
    );
    const dateRange =
      stats.date_range ||
      (auditedPosts.length
        ? (auditedPosts[0].date || "").slice(0, 7) +
          " ~ " +
          (auditedPosts[auditedPosts.length - 1].date || "").slice(0, 7)
        : "2025-10 ~ 2026-12");

    // Populate top summary metrics bar
    if ($("stat-total-posts")) {
      $("stat-total-posts").textContent = countAll + " 篇";
      $("stat-total-chars").textContent =
        "累计 " +
        (totalChars > 0 ? fmtNum(totalChars, 0) + " 字（" + (totalChars / 10000).toFixed(1) + "万字）" : "完整原帖收录");
      $("stat-long-essays").textContent = statsLongEssays + " 篇";
      $("stat-date-range").textContent = String(dateRange);
      $("stat-audit-split").textContent =
        countValidated + " / " + countDiverged + " / " + countMistake;
      $("stat-audit-split-sub").textContent =
        "有效 " + countValidated + " · 偏差复盘 " + countDiverged + " · 犯错教训 " + countMistake;
    }

    // Populate tab counts
    if ($("tab-cnt-all")) $("tab-cnt-all").textContent = String(countAll);
    if ($("tab-cnt-validated")) $("tab-cnt-validated").textContent = String(countValidated);
    if ($("tab-cnt-diverged")) $("tab-cnt-diverged").textContent = String(countDiverged);
    if ($("tab-cnt-mistake")) $("tab-cnt-mistake").textContent = String(countMistake);
    if ($("tab-cnt-long")) $("tab-cnt-long").textContent = String(countLong500);
    if ($("tab-cnt-engineered")) $("tab-cnt-engineered").textContent = String(t3.length);

    const q = state.sourcesQuery.trim().toLowerCase();
    const matchObj = (item) => !q || JSON.stringify(item).toLowerCase().includes(q);
    const filterKey = state.sourcesFilter || "ALL";

    // Filter audited posts
    let filteredPosts = auditedPosts.filter((p) => {
      const bKey = auditBucketMeta(p.audit_bucket).key;
      if (filterKey === "VALIDATED" && bKey !== "VALIDATED") return false;
      if (filterKey === "DIVERGED" && bKey !== "DIVERGED") return false;
      if (filterKey === "MISTAKE" && bKey !== "MISTAKE") return false;
      if (filterKey === "LONG_ESSAY" && !isLongEssayPost(p)) return false;
      if (!q) return true;
      const hay = [
        p.id,
        p.corpus_id,
        p.date,
        p.primary_ticker,
        Array.isArray(p.tickers) ? p.tickers.join(" ") : "",
        p.text,
        p.audit_verdict_zh,
        p.failure_cause_zh,
        p.lesson_takeaway_zh,
        p.category,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });

    // Sort newest first for convenient reading unless searching by JQ-id
    filteredPosts = filteredPosts.slice().sort((a, b) => {
      const da = String(a.date || a.created_at_iso || "");
      const db = String(b.date || b.created_at_iso || "");
      return db.localeCompare(da);
    });

    const filteredT3 = t3.filter(matchObj);
    const filteredMkt = mkt.filter(matchObj);

    if ($("sources-match-count")) {
      if (filterKey === "ENGINEERED") {
        $("sources-match-count").textContent =
          "工程化参数 " + filteredT3.length + " 项 · 行情标的 " + filteredMkt.length + " 只";
      } else {
        $("sources-match-count").textContent =
          "当前显示 " + filteredPosts.length + " / " + countAll + " 条原帖";
      }
    }

    let html = "";

    // If user jumped to a JQ-xxx curated entry, show a highlighted curated anchor card if not directly matched in audited_posts
    if (state.highlightedSourceId) {
      const allCurated = t1.concat(t2);
      const matchedCurated = allCurated.find((x) => x.id === state.highlightedSourceId);
      if (matchedCurated) {
        html +=
          '<section class="doc-section" style="margin-top:8px;">' +
          "<h2>当前跳转核验条目（" +
          esc(matchedCurated.id) +
          "）</h2>" +
          renderCuratedSourceItem(matchedCurated, Boolean(matchedCurated.is_verbatim)) +
          "</section>";
      }
    }

    if (filterKey === "ENGINEERED") {
      html += renderTier3AndMarketSections(filteredT3, filteredMkt);
    } else {
      // Main 185-Post Audited Ledger
      if (auditedPosts.length > 0) {
        const headingMap = {
          ALL: "全量原帖事后验真记录（" + filteredPosts.length + " 条）",
          VALIDATED: "验证有效信号与方法论原帖（" + filteredPosts.length + " 条）",
          DIVERGED: "走势背离与信号失效复盘原帖（" + filteredPosts.length + " 条）",
          MISTAKE: "犯错与风控避坑教训原帖（" + filteredPosts.length + " 条）",
          LONG_ESSAY: "500 字以上深度长文原帖（" + filteredPosts.length + " 篇）",
        };
        html +=
          '<section class="doc-section" style="margin-top:8px;" id="src-audited-ledger">' +
          "<h2>" +
          esc(headingMap[filterKey] || headingMap.ALL) +
          "</h2>" +
          '<p class="section-intro">每条记录均保留发帖日期、原帖全文（长文默认折叠，点击「展开全文」可逐字阅读）、真实闭盘事后 5 日 / 20 日涨跌幅、客观诊断结论及 X 原帖直达链接。</p>' +
          (filteredPosts.length
            ? filteredPosts.map((p, idx) => renderAuditedPostCard(p, idx)).join("")
            : '<p class="muted-text" style="padding:18px 0;">当前筛选与搜索条件下没有匹配的原帖记录。</p>') +
          "</section>";
      } else {
        // Fallback to Tier 1 + Tier 2 if backend hasn't populated audited_posts yet
        const ft1 = t1.filter(matchObj);
        const ft2 = t2.filter(matchObj);
        html +=
          '<section class="doc-section" id="src-tier-verbatim">' +
          "<h2>一、@Jackal_quant 逐字原话（" +
          ft1.length +
          " 条）</h2>" +
          (ft1.length
            ? ft1.map((e) => renderCuratedSourceItem(e, true)).join("")
            : '<p class="muted-text">没有匹配的条目。</p>') +
          "</section>" +
          '<section class="doc-section" id="src-tier-postmortem">' +
          "<h2>二、公开深度复盘与观点摘要（" +
          ft2.length +
          " 条）</h2>" +
          (ft2.length
            ? ft2.map((e) => renderCuratedSourceItem(e, false)).join("")
            : '<p class="muted-text">没有匹配的条目。</p>') +
          "</section>";
      }

      // Include Tier 3 + Market Data Audit Table at the bottom when viewing ALL
      if (filterKey === "ALL") {
        html += renderTier3AndMarketSections(filteredT3, filteredMkt);
      }
    }

    container.innerHTML = html;
  }

  function renderAuditedPostCard(post, idx) {
    const pid = String(post.id || "post-" + idx);
    const meta = auditBucketMeta(post.audit_bucket);
    const fullText = String(post.text || "");
    const charLen = Number(post.char_len || fullText.length || 0);
    const isCollapsible = fullText.length > 280;
    const isExpanded = state.expandedPostIds.has(pid);
    const displayText =
      isCollapsible && !isExpanded ? buildPostPreviewText(fullText, 280) : fullText;

    const dateStr = post.date || normalizeTime(post.created_at_iso) || "—";
    const primaryTicker = post.primary_ticker || "";
    const extraTickers = Array.isArray(post.tickers)
      ? post.tickers.filter((t) => t && t !== primaryTicker).slice(0, 4)
      : [];
    const url = isSafeHttpUrl(post.url) ? post.url : "";
    const isHi =
      state.highlightedSourceId &&
      (state.highlightedSourceId === pid || state.highlightedSourceId === post.corpus_id);

    const closeAt = post.close_at_post;
    const ret5 = post.ret_5d_pct;
    const ret20 = post.ret_20d_pct;
    const maxGain20 = post.max_gain_20d_pct;
    const maxDd20 = post.max_dd_20d_pct;
    const excess20 = post.excess_20d_pct;

    const hasMarket =
      closeAt !== null && closeAt !== undefined && closeAt !== "" ||
      ret5 !== null && ret5 !== undefined && ret5 !== "" ||
      ret20 !== null && ret20 !== undefined && ret20 !== "";

    const verdict = stripUiEmoji(post.audit_verdict_zh || "");
    const failureCause = stripUiEmoji(post.failure_cause_zh || "");
    const takeaway = stripUiEmoji(post.lesson_takeaway_zh || "");

    let marketStripHtml = "";
    if (hasMarket) {
      const items = [];
      if (closeAt !== null && closeAt !== undefined && closeAt !== "") {
        items.push(
          '<span class="pm-item">发帖日收盘 <strong>$' +
            fmtPrice(closeAt) +
            "</strong></span>"
        );
      }
      if (ret5 !== null && ret5 !== undefined && ret5 !== "") {
        const c5 = Number(ret5) >= 0 ? "pos" : "neg";
        items.push(
          '<span class="pm-item">事后 5 日 <strong class="' +
            c5 +
            '">' +
            fmtSigned(ret5, 2, "%") +
            "</strong></span>"
        );
      }
      if (ret20 !== null && ret20 !== undefined && ret20 !== "") {
        const c20 = Number(ret20) >= 0 ? "pos" : "neg";
        items.push(
          '<span class="pm-item">事后 20 日 <strong class="' +
            c20 +
            '">' +
            fmtSigned(ret20, 2, "%") +
            "</strong></span>"
        );
      }
      if (maxGain20 !== null && maxGain20 !== undefined && maxGain20 !== "") {
        const cmg = Number(maxGain20) >= 0 ? "pos" : "neg";
        items.push(
          '<span class="pm-item"><button type="button" class="glossary-term" data-glossary-key="excursion_20d">20日内最高冲高</button> <strong class="' +
            cmg +
            '">' +
            fmtSigned(maxGain20, 2, "%") +
            "</strong></span>"
        );
      }
      if (maxDd20 !== null && maxDd20 !== undefined && maxDd20 !== "") {
        const cdd = Number(maxDd20) >= 0 ? "pos" : "neg";
        items.push(
          '<span class="pm-item"><button type="button" class="glossary-term" data-glossary-key="excursion_20d">20日内最低下探</button> <strong class="' +
            cdd +
            '">' +
            fmtSigned(maxDd20, 2, "%") +
            "</strong></span>"
        );
      }
      if (excess20 !== null && excess20 !== undefined && excess20 !== "") {
        const cex = Number(excess20) >= 0 ? "pos" : "neg";
        items.push(
          '<span class="pm-item">20 日相对超额 <strong class="' +
            cex +
            '">' +
            fmtSigned(excess20, 2, "%") +
            "</strong></span>"
        );
      }
      marketStripHtml = '<div class="post-market-strip">' + items.join("") + "</div>";
    }

    return (
      '<article class="audit-post-card' +
      (isHi ? " highlight-entry" : "") +
      '" data-source-id="' +
      esc(post.corpus_id || pid) +
      '" data-post-id="' +
      esc(pid) +
      '">' +
      '<div class="audit-post-head">' +
      '<div class="audit-post-meta">' +
      '<span class="case-date">' +
      esc(dateStr) +
      "</span>" +
      (primaryTicker
        ? '<span class="case-ticker">' + esc(primaryTicker) + "</span>"
        : "") +
      '<span class="audit-badge ' +
      meta.badgeCls +
      '">' +
      esc(meta.label) +
      "</span>" +
      (charLen >= 500
        ? '<span class="inline-tag">深度长文 · ' + fmtNum(charLen, 0) + "字</span>"
        : "") +
      (post.category
        ? '<span class="inline-tag">' + esc(formatCategoryZh(post.category)) + "</span>"
        : "") +
      extraTickers.map((t) => '<span class="inline-tag">' + esc(t) + "</span>").join("") +
      "</div>" +
      (url
        ? '<a href="' +
          esc(url) +
          '" target="_blank" rel="noopener noreferrer" class="ext-link">X 原帖链接 ↗</a>'
        : "") +
      "</div>" +
      '<div class="post-text-box ' +
      meta.boxCls +
      '">' +
      '<div class="post-text-body">' +
      formatParagraphsHtml(displayText) +
      "</div>" +
      (isCollapsible
        ? '<div><button type="button" class="expand-text-btn" data-toggle-post="' +
          esc(pid) +
          '">' +
          (isExpanded
            ? "收起全文"
            : "展开全文（共 " + fmtNum(charLen, 0) + " 字）") +
          "</button></div>"
        : "") +
      "</div>" +
      marketStripHtml +
      (verdict
        ? '<div class="post-verdict-row"><strong>客观验真诊断：</strong>' +
          formatInlineTypography(verdict) +
          "</div>"
        : "") +
      (takeaway && takeaway !== verdict
        ? '<div class="post-verdict-row"><strong>方法论提炼：</strong>' +
          formatInlineTypography(takeaway) +
          "</div>"
        : "") +
      (failureCause
        ? '<div class="post-failure-note' +
          (meta.key === "MISTAKE" ? " tone-amber" : "") +
          '"><strong>' +
          (meta.key === "MISTAKE" ? "风险与避坑要点：" : "走反归因与防范：") +
          "</strong>" +
          formatInlineTypography(failureCause) +
          "</div>"
        : "") +
      "</article>"
    );
  }

  function renderTier3AndMarketSections(t3, mkt) {
    let html = "";
    html +=
      '<section class="doc-section" id="src-tier-engineered">' +
      "<h2>团队补充的量化工程化参数说明（" +
      t3.length +
      " 项）</h2>" +
      '<p class="section-intro">以下打分权重、ATR 倍数、3-4-3 比例及回撤档位为本站团队为实现确定性量化计算而补充的透明工程假设，而非 @Jackal_quant 原帖硬编码数值。</p>' +
      '<div class="table-wrap"><table class="doc-table compact">' +
      "<thead><tr><th>编号与模块</th><th>对应的 @Jackal_quant 原则</th><th>本站工程化参数设定</th></tr></thead>" +
      "<tbody>" +
      (t3.length
        ? t3
            .map(
              (item) =>
                "<tr>" +
                '<td class="col-nowrap"><strong class="mono">' +
                esc(item.id || "") +
                "</strong><br/>" +
                formatInlineTypography(item.title_zh || "") +
                "</td>" +
                "<td>" +
                formatInlineTypography(item.principle_zh || "") +
                "</td>" +
                "<td>" +
                formatInlineTypography(item.parameterization_zh || "") +
                "</td>" +
                "</tr>"
            )
            .join("")
        : '<tr><td colspan="3" class="muted-text" style="text-align:center;">没有匹配的条目。</td></tr>') +
      "</tbody></table></div>" +
      "</section>";

    html +=
      '<section class="doc-section" id="src-tier-market">' +
      "<h2>真实行情数据源核验表（" +
      mkt.length +
      " 个标的）</h2>" +
      '<p class="section-intro">公开记录每个监测与验真标的的真实数据接口来源、有效闭盘 K 线数量、起止日期及最新真实收盘价。</p>' +
      '<div class="table-wrap"><table class="doc-table compact">' +
      '<thead><tr><th>代码</th><th>名称</th><th>市场</th><th>真实数据源</th><th class="num">闭盘K线数</th><th>起止日期</th><th class="num">最新真实收盘价</th></tr></thead>' +
      "<tbody>" +
      (mkt.length
        ? mkt
            .map(
              (m) =>
                "<tr>" +
                '<td class="mono col-nowrap"><strong>' +
                esc(m.symbol) +
                "</strong></td>" +
                '<td class="col-nowrap">' +
                esc(m.name_zh || "") +
                "</td>" +
                '<td class="col-nowrap"><span class="inline-tag">' +
                esc(m.market === "CRYPTO" ? "CRYPTO" : "US") +
                "</span></td>" +
                '<td class="col-nowrap">' +
                esc(m.source || "") +
                "</td>" +
                '<td class="num mono col-nowrap">' +
                esc(m.bar_count) +
                '</td><td class="mono col-nowrap">' +
                esc(m.first_date || "—") +
                " ~ " +
                esc(m.last_date || "—") +
                '</td><td class="num mono col-nowrap"><strong>$' +
                fmtPrice(m.last_close) +
                "</strong></td></tr>"
            )
            .join("")
        : '<tr><td colspan="7" class="muted-text" style="text-align:center;">暂无行情核验记录。</td></tr>') +
      "</tbody></table></div>" +
      "</section>";

    return html;
  }

  function renderCuratedSourceItem(item, isVerbatim) {
    const id = item.id || "";
    const hi = state.highlightedSourceId === id ? " highlight-entry" : "";
    const tickers = Array.isArray(item.tickers) ? item.tickers : [];
    const url = isSafeHttpUrl(item.url) ? item.url : "";
    return (
      '<div class="source-entry' +
      hi +
      '" data-source-id="' +
      esc(id) +
      '">' +
      '<div class="source-entry-head">' +
      '<span class="source-id-code">' +
      esc(id) +
      "</span>" +
      '<span class="inline-tag">' +
      (isVerbatim ? "逐字原话" : "公开复盘摘要") +
      "</span>" +
      (item.category
        ? '<span class="inline-tag">' + esc(formatCategoryZh(item.category)) + "</span>"
        : "") +
      tickers.map((t) => '<span class="inline-tag">' + esc(t) + "</span>").join("") +
      (url
        ? '<a href="' +
          esc(url) +
          '" target="_blank" rel="noopener noreferrer" class="ext-link" style="margin-left:auto;">X 原帖链接 ↗</a>'
        : "") +
      "</div>" +
      '<div class="source-entry-title">' +
      formatInlineTypography(item.title_zh || "") +
      "</div>" +
      '<blockquote class="source-entry-quote">' +
      formatParagraphsHtml(item.quote_or_summary_zh || "") +
      "</blockquote>" +
      (item.quant_takeaway_zh
        ? '<div class="source-entry-takeaway"><strong>量化映射：</strong>' +
          formatInlineTypography(item.quant_takeaway_zh) +
          "</div>"
        : "") +
      '<div class="source-entry-meta">出处：' +
      esc(stripUiEmoji(item.source_attribution || "")) +
      "</div>" +
      "</div>"
    );
  }

  // ==================== Refresh Action ====================
  async function handleRefreshQuotes() {
    const btn = $("btn-refresh-quotes");
    if (!btn) return;
    if (state.staticMode) {
      const asOf =
        (state.provenance && (state.provenance.us_as_of_date || state.provenance.crypto_as_of_date)) ||
        "最新快照";
      showNotice(
        "当前为 GitHub Pages 纯静态版本，行情快照已预烘焙（截至 " +
          asOf +
          "）；如需实时拉取新闭盘行情，请在本地重新导出或启动 quant_toolbox_web 服务。",
        false
      );
      setTimeout(() => showNotice("", false), 5500);
      return;
    }
    const orig = btn.textContent;
    btn.disabled = true;
    btn.textContent = "正在拉取最新行情…";
    try {
      const res = await apiPost("/api/refresh", {});
      state.assetCache = {};
      await Promise.all([loadOverview(false), loadSources()]);
      if (state.selectedSymbol) {
        await selectSignalAsset(state.selectedSymbol, false);
      }
      showNotice(res.note_zh || "已重新拉取真实闭盘行情并更新扫描结论。", false);
      setTimeout(() => showNotice("", false), 5000);
    } catch (err) {
      showNotice("行情刷新未完成（已保持当前本地真实快照）：" + err.message, false);
    } finally {
      btn.disabled = false;
      btn.textContent = orig;
    }
  }

  // ==================== Glossary Popover & Appendix D ====================
  let glossaryHideTimer = null;
  let glossaryActiveKey = null;
  let glossaryPinned = false;
  let glossaryAnchorEl = null;

  function clearGlossaryHideTimer() {
    if (glossaryHideTimer) {
      clearTimeout(glossaryHideTimer);
      glossaryHideTimer = null;
    }
  }

  function closeGlossaryPopover() {
    clearGlossaryHideTimer();
    const pop = $("glossary-popover");
    if (pop) {
      pop.classList.remove("open");
      pop.setAttribute("aria-hidden", "true");
    }
    glossaryActiveKey = null;
    glossaryPinned = false;
    glossaryAnchorEl = null;
  }

  function positionGlossaryPopover(anchorEl) {
    const pop = $("glossary-popover");
    if (!pop || !anchorEl) return;
    const rect = anchorEl.getBoundingClientRect();
    const vw = window.innerWidth || document.documentElement.clientWidth || 1024;
    const vh = window.innerHeight || document.documentElement.clientHeight || 768;
    const popW = Math.min(360, vw - 24);
    pop.style.width = popW + "px";

    // Measure height after making visible off-screen if needed
    const popH = pop.offsetHeight || 190;
    let left = rect.left + rect.width / 2 - popW / 2;
    left = Math.max(12, Math.min(left, vw - popW - 12));

    let top = rect.bottom + 8;
    if (top + popH > vh - 12 && rect.top - popH - 8 >= 12) {
      top = rect.top - popH - 8;
    } else if (top + popH > vh - 12) {
      top = Math.max(12, vh - popH - 12);
    }

    pop.style.left = Math.round(left) + "px";
    pop.style.top = Math.round(top) + "px";
  }

  function openGlossaryPopover(termKey, anchorEl, pinned) {
    const pop = $("glossary-popover");
    const term = state.glossaryByKey[termKey];
    if (!pop || !term || !anchorEl) return;

    clearGlossaryHideTimer();
    glossaryActiveKey = termKey;
    glossaryPinned = Boolean(pinned);
    glossaryAnchorEl = anchorEl;

    const chTitle = ROUTE_TITLES[term.related_chapter_id] || "";
    pop.innerHTML =
      '<div class="gp-head">' +
      '<div class="gp-title-wrap">' +
      '<div class="gp-term">' +
      formatInlineTypography(term.term_display) +
      "</div>" +
      (term.full_name
        ? '<div class="gp-full">' + esc(term.full_name) + "</div>"
        : "") +
      "</div>" +
      '<button type="button" class="gp-close" data-gp-close="1" aria-label="关闭">×</button>' +
      "</div>" +
      '<p class="gp-one-liner">' +
      formatInlineTypography(term.one_liner_zh) +
      "</p>" +
      (term.thresholds_zh
        ? '<div class="gp-thresholds"><strong>怎么读阈值：</strong>' +
          formatInlineTypography(term.thresholds_zh) +
          "</div>"
        : "") +
      '<div class="gp-foot">' +
      (term.related_chapter_id && chTitle
        ? '<button type="button" class="text-link-btn gp-link" data-gp-chapter="' +
          esc(term.related_chapter_id) +
          '">' +
          esc(ROUTE_SHORT_BADGES[term.related_chapter_id] || "相关章节") +
          " 详解 →</button>"
        : "<span></span>") +
      '<button type="button" class="text-link-btn gp-link" data-gp-dict="' +
      esc(term.key) +
      '">附录 D 词典 →</button>' +
      "</div>";

    pop.classList.add("open");
    pop.setAttribute("aria-hidden", "false");
    positionGlossaryPopover(anchorEl);
  }

  async function loadGlossary() {
    try {
      const data = await fetchGlossaryData();
      buildGlossaryIndex(data);
      const allCnt = $("gl-cnt-all");
      if (allCnt && data && data.total_count) {
        allCnt.textContent = String(data.total_count);
      }
      if (state.route === "appendix-d") {
        renderAppendixD();
      }
    } catch (e) {
      // Non-fatal fallback
    }
  }

  function syncGlossaryCatTabUI() {
    document.querySelectorAll("#glossary-cat-tabs button").forEach((btn) => {
      btn.classList.toggle(
        "active",
        (btn.getAttribute("data-glossary-cat") || "ALL") === state.glossaryCatFilter
      );
    });
  }

  function renderAppendixD() {
    const mount = $("glossary-content");
    if (!mount) return;
    const data = state.glossaryData;
    if (!data || !Array.isArray(data.categories)) {
      mount.innerHTML = '<div class="doc-loading">正在加载核心术语大白话词典…</div>';
      return;
    }

    const q = (state.glossaryQuery || "").trim().toLowerCase();
    const catFilter = state.glossaryCatFilter || "ALL";

    let totalMatches = 0;
    const sectionsHtml = [];

    data.categories.forEach((cat) => {
      if (catFilter !== "ALL" && cat.id !== catFilter) return;
      const terms = (cat.terms || []).filter((t) => {
        if (!q) return true;
        const hay = [
          t.key,
          t.term_display,
          t.full_name,
          t.category,
          t.one_liner_zh,
          t.thresholds_zh,
          t.example_zh,
          (t.aliases || []).join(" "),
        ]
          .join(" ")
          .toLowerCase();
        return hay.includes(q);
      });
      if (!terms.length) return;
      totalMatches += terms.length;

      sectionsHtml.push(
        '<section class="doc-section glossary-cat-section" data-cat-id="' +
          esc(cat.id) +
          '">' +
          '<div class="glossary-cat-head">' +
          "<h2>" +
          esc(cat.title) +
          ' <span class="glossary-cat-count mono">(' +
          terms.length +
          ")</span></h2>" +
          (cat.subtitle
            ? '<p class="section-intro">' + esc(cat.subtitle) + "</p>"
            : "") +
          "</div>" +
          '<div class="glossary-grid">' +
          terms
            .map((t) => {
              const isHi = state.highlightedTermKey === t.key;
              const chId = t.related_chapter_id || "";
              const chTitle = ROUTE_TITLES[chId] || "";
              return (
                '<article class="glossary-entry-card' +
                (isHi ? " highlight-entry" : "") +
                '" data-glossary-card="' +
                esc(t.key) +
                '">' +
                '<div class="ge-top">' +
                '<div>' +
                '<h3 class="ge-term">' +
                formatInlineTypography(t.term_display) +
                "</h3>" +
                (t.full_name
                  ? '<div class="ge-full">' + esc(t.full_name) + "</div>"
                  : "") +
                "</div>" +
                (chId
                  ? '<button type="button" class="ge-chapter-btn" data-glossary-jump-chapter="' +
                    esc(chId) +
                    '" title="' +
                    esc(chTitle) +
                    '">' +
                    esc(ROUTE_SHORT_BADGES[chId] || chId) +
                    " →</button>"
                  : "") +
                "</div>" +
                '<p class="ge-one-liner">' +
                formatInlineTypography(t.one_liner_zh) +
                "</p>" +
                '<div class="ge-detail-box">' +
                '<div class="ge-row"><span class="ge-lbl">怎么读数字与阈值</span><span class="ge-val">' +
                formatInlineTypography(t.thresholds_zh) +
                "</span></div>" +
                '<div class="ge-row"><span class="ge-lbl">真实数字举例</span><span class="ge-val">' +
                formatInlineTypography(t.example_zh) +
                "</span></div>" +
                "</div>" +
                "</article>"
              );
            })
            .join("") +
          "</div>" +
          "</section>"
      );
    });

    const cntEl = $("glossary-match-count");
    if (cntEl) {
      cntEl.textContent = "匹配 " + totalMatches + " / " + (data.total_count || totalMatches) + " 条术语";
    }

    if (!sectionsHtml.length) {
      mount.innerHTML =
        '<div class="empty-inline">未找到包含「' +
        esc(state.glossaryQuery) +
        "」的术语，请尝试搜索 VIX、OAS、EMA200、ATR、CapEx 或清空关键词。</div>";
    } else {
      mount.innerHTML = sectionsHtml.join("");
    }
  }

  // ==================== Event Wiring ====================
  function wireEvents() {
    document.querySelectorAll(".sidebar-link").forEach((btn) => {
      btn.addEventListener("click", () => {
        navigateTo(btn.getAttribute("data-route"));
      });
    });

    if ($("mobile-toc-btn")) {
      $("mobile-toc-btn").addEventListener("click", toggleMobileDrawer);
    }
    if ($("mobile-toc-close")) {
      $("mobile-toc-close").addEventListener("click", closeMobileDrawer);
    }
    if ($("sidebar-backdrop")) {
      $("sidebar-backdrop").addEventListener("click", closeMobileDrawer);
    }
    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        closeMobileDrawer();
        closeGlossaryPopover();
      }
    });
    window.addEventListener("scroll", () => {
      updateReadingProgress();
      if (glossaryActiveKey && glossaryAnchorEl && !glossaryPinned) {
        closeGlossaryPopover();
      } else if (glossaryActiveKey && glossaryAnchorEl && glossaryPinned) {
        positionGlossaryPopover(glossaryAnchorEl);
      }
    }, { passive: true });
    window.addEventListener("resize", () => {
      updateReadingProgress();
      if (glossaryActiveKey && glossaryAnchorEl) {
        positionGlossaryPopover(glossaryAnchorEl);
      }
    }, { passive: true });

    // Delegated inline glossary tooltip hover (desktop) + tap/click (desktop & mobile)
    document.addEventListener("mouseover", (e) => {
      const termBtn = e.target && e.target.closest ? e.target.closest(".glossary-term") : null;
      if (termBtn) {
        const key = termBtn.getAttribute("data-glossary-key");
        if (key && !glossaryPinned) {
          openGlossaryPopover(key, termBtn, false);
        }
        return;
      }
      if (e.target && e.target.closest && e.target.closest("#glossary-popover")) {
        clearGlossaryHideTimer();
      }
    });

    document.addEventListener("mouseout", (e) => {
      const fromTerm = e.target && e.target.closest ? e.target.closest(".glossary-term") : null;
      const fromPop = e.target && e.target.closest ? e.target.closest("#glossary-popover") : null;
      if ((fromTerm || fromPop) && !glossaryPinned) {
        const toEl = e.relatedTarget;
        if (toEl && toEl.closest && (toEl.closest("#glossary-popover") || toEl.closest(".glossary-term"))) {
          return;
        }
        clearGlossaryHideTimer();
        glossaryHideTimer = setTimeout(() => {
          if (!glossaryPinned) closeGlossaryPopover();
        }, 180);
      }
    });

    document.addEventListener("click", (e) => {
      const target = e.target;
      if (!target || !target.closest) return;

      const closeBtn = target.closest("[data-gp-close]");
      if (closeBtn) {
        closeGlossaryPopover();
        return;
      }

      const gpChap = target.closest("[data-gp-chapter]");
      if (gpChap) {
        const ch = gpChap.getAttribute("data-gp-chapter");
        closeGlossaryPopover();
        if (ch) navigateTo(ch);
        return;
      }

      const gpDict = target.closest("[data-gp-dict]");
      if (gpDict) {
        const tk = gpDict.getAttribute("data-gp-dict");
        closeGlossaryPopover();
        navigateTo("appendix-d", { termKey: tk });
        return;
      }

      const termBtn = target.closest(".glossary-term");
      if (termBtn) {
        e.preventDefault();
        e.stopPropagation();
        const key = termBtn.getAttribute("data-glossary-key");
        if (!key) return;
        if (glossaryPinned && glossaryActiveKey === key && glossaryAnchorEl === termBtn) {
          closeGlossaryPopover();
        } else {
          openGlossaryPopover(key, termBtn, true);
        }
        return;
      }

      if (!target.closest("#glossary-popover")) {
        closeGlossaryPopover();
      }
    });

    // Appendix D category tabs, search & chapter jump links
    document.querySelectorAll("#glossary-cat-tabs button").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.glossaryCatFilter = btn.getAttribute("data-glossary-cat") || "ALL";
        state.highlightedTermKey = null;
        syncGlossaryCatTabUI();
        renderAppendixD();
      });
    });

    if ($("glossary-search")) {
      $("glossary-search").addEventListener("input", (e) => {
        state.glossaryQuery = e.target.value || "";
        state.highlightedTermKey = null;
        renderAppendixD();
      });
    }

    if ($("glossary-content")) {
      $("glossary-content").addEventListener("click", (e) => {
        const btn = e.target && e.target.closest ? e.target.closest("[data-glossary-jump-chapter]") : null;
        if (!btn) return;
        const ch = btn.getAttribute("data-glossary-jump-chapter");
        if (ch) navigateTo(ch);
      });
    }

    $("brand-home-link").addEventListener("click", (e) => {
      e.preventDefault();
      navigateTo("lesson-1");
    });

    document.querySelectorAll("[data-nav-target]").forEach((btn) => {
      btn.addEventListener("click", () => {
        navigateTo(btn.getAttribute("data-nav-target"));
      });
    });

    // Appendix A controls
    document.querySelectorAll("#market-filter-bar button").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.marketFilter = btn.getAttribute("data-market") || "ALL";
        document
          .querySelectorAll("#market-filter-bar button")
          .forEach((b) => b.classList.toggle("active", b === btn));
        loadOverview(false).catch((e) => showNotice(e.message, true));
      });
    });

    $("signals-sort").addEventListener("change", (e) => {
      state.sortBy = e.target.value;
      loadOverview(false).catch((e2) => showNotice(e2.message, true));
    });

    $("btn-refresh-quotes").addEventListener("click", handleRefreshQuotes);

    document.querySelectorAll("#overlay-toggles button").forEach((btn) => {
      btn.addEventListener("click", () => {
        const k = btn.getAttribute("data-ov");
        state.overlaysVisible[k] = !state.overlaysVisible[k];
        btn.classList.toggle("active", state.overlaysVisible[k]);
        if (state.selectedAsset) renderSignalCharts(state.selectedAsset);
      });
    });

    $("btn-detail-to-lesson").addEventListener("click", () => {
      const target =
        $("btn-detail-to-lesson").getAttribute("data-lesson-target") || "lesson-1";
      navigateTo(target);
    });

    $("btn-detail-to-tactics").addEventListener("click", () => {
      navigateTo("appendix-b", { symbol: state.selectedSymbol });
    });

    // Appendix B worksheet events
    $("tactics-symbol").addEventListener("change", (e) => {
      loadAssetIntoTactics(e.target.value).catch((err) => showNotice(err.message, true));
    });

    document.querySelectorAll("#dd-presets button").forEach((btn) => {
      btn.addEventListener("click", () => {
        $("tactics-drawdown").value = btn.getAttribute("data-dd");
        document
          .querySelectorAll("#dd-presets button")
          .forEach((b) => b.classList.toggle("active", b === btn));
        runTacticsCalculation();
      });
    });

    $("tactics-action").addEventListener("change", () => {
      syncPnlFieldDefault();
      runTacticsCalculation();
    });

    ["tactics-drawdown", "tactics-rev-state"].forEach((id) => {
      $(id).addEventListener("change", () => runTacticsCalculation());
    });

    $("tactics-form").addEventListener("submit", (e) => {
      e.preventDefault();
      runTacticsCalculation();
    });

    $("btn-demo-block").addEventListener("click", async () => {
      const locked = state.allAssets.find((a) => a.reversal_state === "DOWNTREND_LOCKED");
      if (locked) {
        await loadAssetIntoTactics(locked.symbol);
      } else {
        $("tactics-rev-state").value = "DOWNTREND_LOCKED";
      }
      $("tactics-action").value = "AVERAGE_DOWN_LOSS";
      $("tactics-pnl-atr").value = "-1.8";
      syncPnlFieldDefault();
      await runTacticsCalculation();
    });

    // Appendix C filter tabs + search + in-place full-text expand/collapse
    document.querySelectorAll("#sources-filter-tabs button").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.sourcesFilter = btn.getAttribute("data-src-filter") || "ALL";
        state.highlightedSourceId = null;
        syncSourcesFilterTabUI();
        renderSources();
      });
    });

    $("sources-search").addEventListener("input", (e) => {
      state.sourcesQuery = e.target.value || "";
      state.highlightedSourceId = null;
      renderSources();
    });

    $("sources-content").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-toggle-post]");
      if (!btn) return;
      const pid = btn.getAttribute("data-toggle-post");
      const posts =
        (state.sourcesData && state.sourcesData.audited_posts) || [];
      const post = posts.find((p, i) => String(p.id || "post-" + i) === pid);
      if (!post) return;

      const card = btn.closest(".audit-post-card");
      const bodyEl = card && card.querySelector(".post-text-body");
      const fullText = String(post.text || "");
      const charLen = Number(post.char_len || fullText.length || 0);

      if (state.expandedPostIds.has(pid)) {
        state.expandedPostIds.delete(pid);
        if (bodyEl) bodyEl.innerHTML = formatParagraphsHtml(buildPostPreviewText(fullText, 280));
        btn.textContent = "展开全文（共 " + fmtNum(charLen, 0) + " 字）";
      } else {
        state.expandedPostIds.add(pid);
        if (bodyEl) bodyEl.innerHTML = formatParagraphsHtml(fullText);
        btn.textContent = "收起全文";
      }
      requestAnimationFrame(updateReadingProgress);
    });

    window.addEventListener("hashchange", () => {
      const h = (window.location.hash || "").replace(/^#/, "");
      if (ROUTE_ORDER.includes(h) && h !== state.route) {
        navigateTo(h, { skipHash: true });
      }
    });
  }

  // ==================== Bootstrap ====================
  async function bootstrap() {
    wireEvents();
    const initialHash = (window.location.hash || "").replace(/^#/, "");
    const savedRoute = loadSavedLastRoute();
    const initialRoute = ROUTE_ORDER.includes(initialHash)
      ? initialHash
      : savedRoute || "lesson-1";
    try {
      await loadGlossary();
      await Promise.all([loadLessons(), loadOverview(true), loadSources()]);
      const resolvedRoute = ROUTE_ORDER.includes(initialRoute)
        ? initialRoute
        : ROUTE_ORDER[0] || "lesson-1";
      navigateTo(resolvedRoute, { skipHash: !initialHash, keepScroll: true });
      updateReadingProgress();
      window.__toolboxReady = true;
    } catch (err) {
      showNotice("页面初始化失败：" + err.message, true);
      console.error(err);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bootstrap);
  } else {
    bootstrap();
  }
})();
