import React, { useState, useMemo, useCallback } from "react";
import {
  BarChart, Bar, LineChart, Line, ComposedChart, AreaChart, Area,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  ReferenceLine, Cell as RCell,
} from "recharts";
import {
  LayoutDashboard, TrendingUp, LineChart as LineIcon, GitBranch,
  Repeat, SlidersHorizontal, FileText, Info, ChevronRight,
} from "lucide-react";

/* ============================================================================
   DESIGN TOKENS  (JPMAM system — flows = navy/blue, market = gold/neutral)
============================================================================ */
const C = {
  navy: "#003087",
  navy2: "#2C5697",
  navy3: "#6E8CBE",
  navy4: "#B9C7DE",
  gold: "#B8962E",
  gold2: "#D0B255",
  gold3: "#E7D7A0",
  teal: "#00786A",
  amber: "#C8570A",
  ink: "#161A2B",
  slate: "#5A6072",
  faint: "#8A8F9E",
  panel: "#F5F5F3",
  panel2: "#ECECE8",
  line: "#E2E2DC",
  white: "#FFFFFF",
};
const MONO = "'SF Mono','JetBrains Mono','Roboto Mono',ui-monospace,Menlo,monospace";
const SANS =
  "Inter,-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";

/* ============================================================================
   DIMENSIONS
============================================================================ */
const PRODUCTS = [
  { id: "EQ", name: "Equities", short: "Equities", aumPct: 0.20, feeBps: 45 },
  { id: "FI", name: "Fixed Income", short: "Fixed Income", aumPct: 0.22, feeBps: 28 },
  { id: "ALT", name: "Alternatives", short: "Alternatives", aumPct: 0.07, feeBps: 85 },
  { id: "MA", name: "Multi-Asset Solutions", short: "Multi-Asset", aumPct: 0.11, feeBps: 40 },
  { id: "GL", name: "Global Liquidity", short: "Global Liquidity", aumPct: 0.40, feeBps: 13 },
];
const PMAP = Object.fromEntries(PRODUCTS.map((p) => [p.id, p]));

const REGIONS = [
  { id: "AMER", name: "Americas", pct: 0.55 },
  { id: "EMEA", name: "EMEA", pct: 0.30 },
  { id: "APAC", name: "APAC", pct: 0.15 },
];
const CHANNELS = [
  { id: "RET", name: "Retail" },
  { id: "INST", name: "Institutional" },
];
const VEHICLES = [
  { id: "MF", name: "Mutual Fund" },
  { id: "ETF", name: "ETF" },
  { id: "RSMA", name: "Retail SMA" },
  { id: "ISMA", name: "Institutional SMA" },
];
const VMAP = Object.fromEntries(VEHICLES.map((v) => [v.id, v]));

const COUNTRIES = {
  AMER: [
    { id: "US", name: "United States", mix: 0.80 },
    { id: "CA", name: "Canada", mix: 0.08 },
    { id: "BR", name: "Brazil", mix: 0.05 },
    { id: "AMER_ROR", name: "Rest of Americas", mix: 0.07 },
  ],
  EMEA: [
    { id: "UK", name: "United Kingdom", mix: 0.35 },
    { id: "DE", name: "Germany", mix: 0.22 },
    { id: "CH", name: "Switzerland", mix: 0.18 },
    { id: "AE", name: "UAE", mix: 0.10 },
    { id: "EMEA_ROR", name: "Rest of EMEA", mix: 0.15 },
  ],
  APAC: [
    { id: "JP", name: "Japan", mix: 0.30 },
    { id: "HK", name: "Hong Kong", mix: 0.22 },
    { id: "SG", name: "Singapore", mix: 0.20 },
    { id: "AU", name: "Australia", mix: 0.18 },
    { id: "APAC_ROR", name: "Rest of APAC", mix: 0.10 },
  ],
};

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const ACTUAL_THRU = 6; // months 0-5 actual, 6-11 forecast
const QUARTERS = { Q1: [0, 1, 2], Q2: [3, 4, 5], Q3: [6, 7, 8], Q4: [9, 10, 11] };

const TOTAL_START_AUM = 1_000_000; // $mm  => $1.0tn

/* Channel institutional weight by product */
const INST_WEIGHT = { GL: 0.88, ALT: 0.92, FI: 0.60, EQ: 0.45, MA: 0.45 };

/* Vehicle weights by product x channel (sum ~1 within each) */
const VEH_MIX = {
  GL:  { RET: { MF: 1.0 },                          INST: { MF: 0.45, ISMA: 0.55 } },
  ALT: { RET: { MF: 0.60, ETF: 0.40 },              INST: { ISMA: 0.85, MF: 0.15 } },
  FI:  { RET: { MF: 0.58, ETF: 0.37, RSMA: 0.05 },  INST: { ISMA: 0.60, MF: 0.25, ETF: 0.15 } },
  EQ:  { RET: { MF: 0.52, ETF: 0.43, RSMA: 0.05 },  INST: { ISMA: 0.55, ETF: 0.35, MF: 0.10 } },
  MA:  { RET: { MF: 0.70, ETF: 0.25, RSMA: 0.05 },  INST: { ISMA: 0.60, MF: 0.40 } },
};

/* Default return matrix (annualized) — editable in Market tab */
const RETURN_MATRIX_DEFAULT = {
  EQ:  { Bear: -0.12, Base: 0.07, Bull: 0.16 },
  FI:  { Bear: -0.02, Base: 0.04, Bull: 0.07 },
  ALT: { Bear: -0.04, Base: 0.08, Bull: 0.14 },
  MA:  { Bear: -0.07, Base: 0.05, Bull: 0.11 },
  GL:  { Bear: 0.045, Base: 0.040, Bull: 0.035 }, // yield accrual — inverted
};

/* Stage conversion defaults */
const STAGES = {
  INT:  { name: "Intermediate", sign: 1, conv: 0.30, kind: "in" },
  FIN:  { name: "Final Stage", sign: 1, conv: 0.65, kind: "in" },
  ANF:  { name: "Awarded – Not Funded", sign: 1, conv: 0.95, kind: "in" },
  BAR:  { name: "Business at Risk", sign: -1, conv: 0.40, kind: "out" },
  LNW:  { name: "Lost – Not Withdrawn", sign: -1, conv: 0.95, kind: "out" },
};
const IN_STAGES = ["INT", "FIN", "ANF"];
const OUT_STAGES = ["BAR", "LNW"];

/* GL rate-environment flow multiplier by scenario (Component A) */
const GL_RATE_FLOW_MULT = { Bear: 1.18, Base: 1.0, Bull: 0.82 };

/* ============================================================================
   DETERMINISTIC RNG + HELPERS
============================================================================ */
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function hashKey(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
const jitter = (key, spread) => (mulberry32(hashKey(key))() - 0.5) * 2 * spread;

const sum = (a) => a.reduce((x, y) => x + y, 0);
const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));

/* Monetary formatting — internal unit is $mm */
function fmtMM(v, dp = 0) {
  const a = Math.abs(v);
  const s = v < 0 ? "-" : "";
  if (a >= 1_000_000) return `${s}$${(a / 1_000_000).toFixed(dp + 1)}tn`;
  if (a >= 1000) return `${s}$${(a / 1000).toFixed(dp === 0 ? 1 : dp)}bn`;
  return `${s}$${a.toFixed(dp)}mm`;
}
function fmtSigned(v, dp = 0) {
  const s = v > 0 ? "+" : "";
  return s + fmtMM(v, dp);
}
const fmtPct = (v, dp = 1) => `${v > 0 ? "+" : ""}${(v * 100).toFixed(dp)}%`;
const fmtPctPlain = (v, dp = 1) => `${(v * 100).toFixed(dp)}%`;

/* seasonality (avg 1.0) */
const NET_SEASON = [1.12, 1.02, 1.16, 0.94, 0.9, 0.98, 1.06, 0.96, 1.12, 1.0, 0.96, 0.88];
const GROSS_SEASON = [1.05, 0.98, 1.08, 1.0, 0.96, 1.0, 1.04, 0.98, 1.06, 1.0, 0.98, 0.9];

/* ============================================================================
   DATA GENERATION  (deterministic, runs once)
   Cell key = REGION|CHANNEL|PRODUCT|VEHICLE. 3*2*5*4 = 120 planning grains.
============================================================================ */
function buildCells() {
  const cells = [];
  for (const p of PRODUCTS) {
    const productAUM = TOTAL_START_AUM * p.aumPct;
    for (const r of REGIONS) {
      const regionAUM = productAUM * r.pct * (1 + jitter(`ra|${p.id}|${r.id}`, 0.04));
      for (const ch of CHANNELS) {
        const instW = INST_WEIGHT[p.id];
        const chW = ch.id === "INST" ? instW : 1 - instW;
        const chAUM = regionAUM * chW;
        const vmix = VEH_MIX[p.id][ch.id] || {};
        for (const [vId, vW] of Object.entries(vmix)) {
          const startAUM = chAUM * vW * (1 + jitter(`va|${p.id}|${r.id}|${ch.id}|${vId}`, 0.05));
          if (startAUM < 1) continue;
          cells.push(makeCell(p, r, ch, vId, startAUM));
        }
      }
    }
  }
  return cells;
}

function makeCell(p, r, ch, vId, startAUM) {
  const key = `${r.id}|${ch.id}|${p.id}|${vId}`;

  /* structural annual net organic rate (expected, in BOTH budget & actual) */
  let annualNet = { EQ: -0.008, FI: -0.004, ALT: 0.05, MA: 0.012, GL: 0.06 }[p.id];
  if (r.id === "APAC") annualNet += 0.03;                       // APAC broad strength
  if (r.id === "EMEA" && p.id === "FI") annualNet -= 0.06;      // EMEA FI redemption pressure
  if ((p.id === "EQ" || p.id === "FI") && vId === "ETF") annualNet += 0.045; // rotation into ETF
  if ((p.id === "EQ" || p.id === "FI") && vId === "MF") annualNet -= 0.035;  // rotation out of MF
  annualNet += jitter(`an|${key}`, 0.006);

  const grossRateMo = (p.id === "GL" ? 0.15 : 0.022) * (1 + jitter(`gr|${key}`, 0.12));

  const budgetSubs = new Array(12).fill(0);
  const budgetRed = new Array(12).fill(0);
  const actualSubs = new Array(12).fill(0);
  const actualRed = new Array(12).fill(0);

  for (let m = 0; m < 12; m++) {
    const netMo = startAUM * (annualNet / 12) * NET_SEASON[m];
    const grossMo = startAUM * grossRateMo * GROSS_SEASON[m] * (1 + jitter(`gm|${key}|${m}`, 0.06));
    let subs = (grossMo + netMo) / 2;
    let red = (grossMo - netMo) / 2;
    subs = Math.max(subs, grossMo * 0.15);
    red = Math.max(red, grossMo * 0.15);
    budgetSubs[m] = subs;
    budgetRed[m] = red;

    if (m < ACTUAL_THRU) {
      /* actuals = budget + variance surprises (this is what Keep/Rephase acts on) */
      let sMul = 1 + jitter(`asv|${key}|${m}`, 0.03);
      let rMul = 1 + jitter(`arv|${key}|${m}`, 0.03);
      if (p.id === "GL" && ch.id === "INST") sMul *= 1.06;                 // GL beating plan
      if (p.id === "EMEA" && false) {}
      if (r.id === "EMEA" && p.id === "FI" && m >= 3) rMul *= 1.25;        // Q2 pressure worse
      if (r.id === "APAC") sMul *= 1.05;                                   // APAC beating
      if (p.id === "EQ" && vId === "MF") rMul *= 1.08;                     // rotation faster
      if ((p.id === "EQ" || p.id === "FI") && vId === "ETF") sMul *= 1.08; // ETF momentum
      if (p.id === "ALT" && vId === "ETF") sMul *= 1.10;                   // Alt ETF momentum
      actualSubs[m] = budgetSubs[m] * sMul;
      actualRed[m] = budgetRed[m] * rMul;
    }
  }

  return {
    key, regionId: r.id, channelId: ch.id, productId: p.id, vehicleId: vId,
    startAUM, budgetSubs, budgetRed, actualSubs, actualRed,
  };
}

/* ---- Seeded pipeline (~12 opportunities) ---- */
function buildPipeline() {
  return [
    { id: "PL01", client: "US Public Pension — Cash Mandate", productId: "GL", channelId: "INST", vehicleId: "ISMA", regionId: "AMER", countryId: "US", month: 7, gross: 8000, stage: "ANF" },
    { id: "PL02", client: "GPIF Sub-advisory — Global Equity", productId: "EQ", channelId: "INST", vehicleId: "ISMA", regionId: "APAC", countryId: "JP", month: 8, gross: 1500, stage: "FIN" },
    { id: "PL03", client: "German Insurer — Core FI", productId: "FI", channelId: "INST", vehicleId: "ISMA", regionId: "EMEA", countryId: "DE", month: 9, gross: 900, stage: "INT" },
    { id: "PL04", client: "US Endowment — Private Credit", productId: "ALT", channelId: "INST", vehicleId: "ISMA", regionId: "AMER", countryId: "US", month: 10, gross: 600, stage: "FIN" },
    { id: "PL05", client: "Canadian Wealth Platform — Balanced", productId: "MA", channelId: "RET", vehicleId: "MF", regionId: "AMER", countryId: "CA", month: 8, gross: 300, stage: "INT" },
    { id: "PL06", client: "UK LGPS Pool — Sterling Credit", productId: "FI", channelId: "INST", vehicleId: "ISMA", regionId: "EMEA", countryId: "UK", month: 6, gross: 2000, stage: "BAR" },
    { id: "PL07", client: "US RIA Aggregator — Large Cap", productId: "EQ", channelId: "RET", vehicleId: "MF", regionId: "AMER", countryId: "US", month: 7, gross: 1200, stage: "BAR" },
    { id: "PL08", client: "Swiss Corporate Treasury — MMF", productId: "GL", channelId: "INST", vehicleId: "ISMA", regionId: "EMEA", countryId: "CH", month: 6, gross: 3500, stage: "LNW" },
    { id: "PL09", client: "Singapore SWF — Infra Equity", productId: "ALT", channelId: "INST", vehicleId: "ISMA", regionId: "APAC", countryId: "SG", month: 11, gross: 450, stage: "FIN" },
    { id: "PL10", client: "Australia Super — Global Equity ETF", productId: "EQ", channelId: "INST", vehicleId: "ETF", regionId: "APAC", countryId: "AU", month: 10, gross: 700, stage: "INT" },
    { id: "PL11", client: "US Insurance GA — Muni FI", productId: "FI", channelId: "INST", vehicleId: "MF", regionId: "AMER", countryId: "US", month: 9, gross: 1100, stage: "FIN" },
    { id: "PL12", client: "US Corporate Treasury — MMF (funded)", productId: "GL", channelId: "INST", vehicleId: "ISMA", regionId: "AMER", countryId: "US", month: 4, gross: 2500, stage: "ANF" },
  ];
}

/* one pre-set rephase: Institutional x EMEA, April (month index 3) */
const DEFAULT_REPHASE = { "INST|EMEA|3": true };

/* ============================================================================
   COMPUTE ENGINE
   Pure function of state -> per-cell monthly series that reconcile:
   Ending AUM = Beginning AUM + Net flows (incl weighted pipeline) + Market
============================================================================ */
function monthlyReturn(annual) {
  return Math.pow(1 + annual, 1 / 12) - 1;
}

function weightedOpp(opp, stageOverride) {
  const st = STAGES[opp.stage];
  const conv = stageOverride && stageOverride[opp.stage] != null ? stageOverride[opp.stage] : st.conv;
  return opp.gross * conv * st.sign;
}

function computeSeries(cells, opts) {
  const {
    planningMode, forecastBasis, marketScenario, flowSubMult, flowRedMult,
    returnMatrix, tilt, pipeline, keepRephase, stageConv,
  } = opts;
  const isBudget = planningMode === "Budget";

  /* pipeline weighted amounts -> map "region|channel|product|vehicle|month" */
  const pipeMap = {};
  if (!isBudget) {
    for (const o of pipeline) {
      if (o.month < ACTUAL_THRU) continue; // in-actuals items are attribution only
      const w = weightedOpp(o, stageConv);
      const k = `${o.regionId}|${o.channelId}|${o.productId}|${o.vehicleId}|${o.month}`;
      pipeMap[k] = (pipeMap[k] || 0) + w;
    }
  }

  const series = [];
  for (const c of cells) {
    const subs = new Array(12).fill(0);
    const red = new Array(12).fill(0);
    const pipe = new Array(12).fill(0);

    /* seasonalized ratio & run-rate baselines from actuals */
    const ytdActS = sum(c.actualSubs.slice(0, ACTUAL_THRU));
    const ytdBudS = sum(c.budgetSubs.slice(0, ACTUAL_THRU));
    const ytdActR = sum(c.actualRed.slice(0, ACTUAL_THRU));
    const ytdBudR = sum(c.budgetRed.slice(0, ACTUAL_THRU));
    const ratioS = ytdBudS > 0 ? ytdActS / ytdBudS : 1;
    const ratioR = ytdBudR > 0 ? ytdActR / ytdBudR : 1;
    const rr3S = (c.actualSubs[3] + c.actualSubs[4] + c.actualSubs[5]) / 3;
    const rr3R = (c.actualRed[3] + c.actualRed[4] + c.actualRed[5]) / 3;

    for (let m = 0; m < 12; m++) {
      if (isBudget) { subs[m] = c.budgetSubs[m]; red[m] = c.budgetRed[m]; continue; }
      if (m < ACTUAL_THRU) { subs[m] = c.actualSubs[m]; red[m] = c.actualRed[m]; continue; }

      /* forecast basis */
      let fS, fR;
      if (forecastBasis === "Manual") { fS = c.budgetSubs[m]; fR = c.budgetRed[m]; }
      else if (forecastBasis === "Run-rate") { fS = rr3S * GROSS_SEASON[m]; fR = rr3R * GROSS_SEASON[m]; }
      else if (forecastBasis === "Seasonalized") { fS = c.budgetSubs[m] * ratioS; fR = c.budgetRed[m] * ratioR; }
      else { /* Blend */
        fS = 0.5 * rr3S * GROSS_SEASON[m] + 0.5 * c.budgetSubs[m] * ratioS;
        fR = 0.5 * rr3R * GROSS_SEASON[m] + 0.5 * c.budgetRed[m] * ratioR;
      }

      /* scenario flow multipliers (future only) */
      fS *= flowSubMult;
      fR *= flowRedMult;
      /* GL rate-environment flow linkage tied to market scenario */
      if (c.productId === "GL") fS *= GL_RATE_FLOW_MULT[marketScenario];

      subs[m] = fS; red[m] = fR;
      const pk = `${c.regionId}|${c.channelId}|${c.productId}|${c.vehicleId}|${m}`;
      if (pipeMap[pk]) pipe[m] += pipeMap[pk];
    }

    /* roll-forward */
    const begin = new Array(12).fill(0);
    const net = new Array(12).fill(0);
    const mkt = new Array(12).fill(0);
    const end = new Array(12).fill(0);
    let bal = c.startAUM;
    for (let m = 0; m < 12; m++) {
      begin[m] = bal;
      net[m] = subs[m] - red[m] + pipe[m];
      const scen = m < ACTUAL_THRU ? "Base" : marketScenario;
      const annual = (returnMatrix[c.productId][scen] || 0) + (tilt[c.productId]?.[c.regionId] || 0);
      mkt[m] = bal * monthlyReturn(annual);
      end[m] = begin[m] + net[m] + mkt[m];
      bal = end[m];
    }

    series.push({
      ...c, subs, red, pipe, net, begin, mkt, end,
      budgetNet: c.budgetSubs.map((s, m) => s - c.budgetRed[m]),
    });
  }
  return series;
}

/* Keep/Rephase FY adjustment at Channel x Region.
   Rephase = the completed-month variance vs budget is timing; its reversal is
   straightlined across forecast months, netting FY impact to zero for that month. */
function keepRephaseAdjust(series, keepRephase, planningMode) {
  if (planningMode === "Budget") return { adjByCR: {}, totalRephased: 0, chips: [] };
  const adjByCR = {}; // "channel|region" -> $ removed from FY (negative of variance)
  const chips = [];
  let totalRephased = 0;
  for (const ch of CHANNELS) {
    for (const r of REGIONS) {
      const crCells = series.filter((s) => s.channelId === ch.id && s.regionId === r.id);
      let crAdj = 0;
      for (let m = 0; m < ACTUAL_THRU; m++) {
        const actNet = sum(crCells.map((s) => s.net[m]));
        const budNet = sum(crCells.map((s) => s.budgetNet[m]));
        const variance = actNet - budNet;
        const rephased = !!keepRephase[`${ch.id}|${r.id}|${m}`];
        chips.push({ channelId: ch.id, regionId: r.id, month: m, variance, rephased });
        if (rephased) { crAdj -= variance; totalRephased += variance; }
      }
      adjByCR[`${ch.id}|${r.id}`] = crAdj;
    }
  }
  return { adjByCR, totalRephased, chips };
}

/* ============================================================================
   AGGREGATION HELPERS
============================================================================ */
function filterCells(series, f) {
  return series.filter(
    (s) =>
      (f.vehicleId === "ALL" || s.vehicleId === f.vehicleId) &&
      (f.regionId === "ALL" || s.regionId === f.regionId) &&
      (f.channelId === "ALL" || s.channelId === f.channelId)
  );
}
function aggMonthly(subset, field) {
  const out = new Array(12).fill(0);
  for (const s of subset) for (let m = 0; m < 12; m++) out[m] += s[field][m];
  return out;
}
const periodSum = (arr, months) => sum(months.map((m) => arr[m]));

/* ============================================================================
   UI PRIMITIVES
============================================================================ */
function Card({ children, style, pad = 16 }) {
  return (
    <div style={{ background: C.white, border: `1px solid ${C.line}`, borderRadius: 10, padding: pad, ...style }}>
      {children}
    </div>
  );
}
function SectionHead({ eyebrow, title, sub, right }) {
  return (
    <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", marginBottom: 18, gap: 16, flexWrap: "wrap" }}>
      <div>
        {eyebrow && <div style={{ fontSize: 11, letterSpacing: 1.4, textTransform: "uppercase", color: C.gold, fontWeight: 700 }}>{eyebrow}</div>}
        <div style={{ fontSize: 22, fontWeight: 700, color: C.ink, marginTop: 4, letterSpacing: -0.3 }}>{title}</div>
        {sub && <div style={{ fontSize: 13, color: C.slate, marginTop: 4, maxWidth: 720 }}>{sub}</div>}
      </div>
      {right}
    </div>
  );
}
function Num({ children, color = C.ink, size = 14, weight = 600 }) {
  return <span style={{ fontFamily: MONO, fontVariantNumeric: "tabular-nums", color, fontSize: size, fontWeight: weight }}>{children}</span>;
}
function StatCard({ label, value, color = C.ink, sub, subColor, accent }) {
  return (
    <div style={{ background: C.white, border: `1px solid ${C.line}`, borderRadius: 10, padding: 14, borderTop: accent ? `3px solid ${accent}` : `1px solid ${C.line}`, minWidth: 0 }}>
      <div style={{ fontSize: 10.5, letterSpacing: 0.8, textTransform: "uppercase", color: C.faint, fontWeight: 700, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{label}</div>
      <div style={{ fontFamily: MONO, fontVariantNumeric: "tabular-nums", fontSize: 21, fontWeight: 700, color, marginTop: 6 }}>{value}</div>
      {sub && <div style={{ fontSize: 11.5, color: subColor || C.slate, marginTop: 3, fontFamily: MONO }}>{sub}</div>}
    </div>
  );
}
function Chip({ active, children, onClick, color = C.navy }) {
  return (
    <button onClick={onClick} style={{
      fontFamily: SANS, fontSize: 12, fontWeight: 600, padding: "6px 12px", borderRadius: 7, cursor: "pointer",
      border: `1px solid ${active ? color : C.line}`, background: active ? color : C.white,
      color: active ? C.white : C.slate, transition: "all .12s",
    }}>{children}</button>
  );
}
function Segmented({ options, value, onChange, color = C.navy }) {
  return (
    <div style={{ display: "inline-flex", background: C.panel2, borderRadius: 8, padding: 3, gap: 2 }}>
      {options.map((o) => {
        const v = typeof o === "string" ? o : o.v;
        const l = typeof o === "string" ? o : o.l;
        const active = v === value;
        return (
          <button key={v} onClick={() => onChange(v)} style={{
            fontFamily: SANS, fontSize: 12, fontWeight: 600, padding: "5px 11px", borderRadius: 6, cursor: "pointer",
            border: "none", background: active ? C.white : "transparent", color: active ? color : C.slate,
            boxShadow: active ? "0 1px 2px rgba(0,0,0,.08)" : "none",
          }}>{l}</button>
        );
      })}
    </div>
  );
}
function MixBar({ segments }) {
  const total = sum(segments.map((s) => s.value)) || 1;
  return (
    <div style={{ display: "flex", height: 24, borderRadius: 5, overflow: "hidden", border: `1px solid ${C.line}` }}>
      {segments.map((s, i) => (
        <div key={i} title={`${s.label} ${fmtMM(s.value)}`} style={{ width: `${(s.value / total) * 100}%`, background: s.color, minWidth: s.value > 0 ? 2 : 0 }} />
      ))}
    </div>
  );
}
const PRODUCT_COLORS = { GL: C.navy, FI: C.navy2, EQ: C.gold, MA: C.teal, ALT: C.amber };
const REGION_COLORS = { AMER: C.navy, EMEA: C.navy2, APAC: C.gold };
const CHANNEL_COLORS = { RET: C.gold, INST: C.navy };
const VEHICLE_COLORS = { MF: C.navy, ETF: C.gold, RSMA: C.navy3, ISMA: C.navy2 };

/* chart tooltip */
function ChartTip({ active, payload, label, fmt = (v) => fmtMM(v) }) {
  if (!active || !payload || !payload.length) return null;
  return (
    <div style={{ background: C.white, border: `1px solid ${C.line}`, borderRadius: 8, padding: "8px 10px", fontFamily: SANS, fontSize: 12, boxShadow: "0 4px 14px rgba(0,0,0,.1)" }}>
      {label != null && <div style={{ fontWeight: 700, color: C.ink, marginBottom: 4 }}>{label}</div>}
      {payload.map((p, i) => (
        <div key={i} style={{ display: "flex", justifyContent: "space-between", gap: 14, color: C.slate }}>
          <span style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <span style={{ width: 9, height: 9, borderRadius: 2, background: p.color || p.fill }} />{p.name}
          </span>
          <span style={{ fontFamily: MONO, fontWeight: 600, color: C.ink }}>{fmt(p.value)}</span>
        </div>
      ))}
    </div>
  );
}

/* ============================================================================
   APP
============================================================================ */
const FLOW_PRESET = { Base: { s: 1, r: 1 }, Bull: { s: 1.15, r: 0.9 }, Bear: { s: 0.85, r: 1.15 } };
const NAV = [
  { id: "dashboard", label: "Book of Business", icon: LayoutDashboard, group: "Current state" },
  { id: "flows", label: "Flows Forecast", icon: TrendingUp, group: "Forecast" },
  { id: "market", label: "Market Impact", icon: LineIcon, group: "Forecast" },
  { id: "pipeline", label: "Pipeline", icon: GitBranch, group: "Forecast" },
  { id: "keeprephase", label: "Keep vs. Rephase", icon: Repeat, group: "Forecast" },
  { id: "scenario", label: "Scenario Builder", icon: SlidersHorizontal, group: "Forecast" },
  { id: "narrative", label: "OC Narrative", icon: FileText, group: "Output" },
  { id: "assumptions", label: "Assumptions", icon: Info, group: "Output" },
];

export default function App() {
  const [cells] = useState(buildCells);
  const [section, setSection] = useState("dashboard");
  const [planningMode, setPlanningMode] = useState("Reforecast");
  const [forecastBasis, setForecastBasis] = useState("Seasonalized");
  const [marketScenario, setMarketScenario] = useState("Base");
  const [flowSubMult, setFlowSubMult] = useState(1);
  const [flowRedMult, setFlowRedMult] = useState(1);

  const [vehicleId, setVehicleId] = useState("ALL");
  const [regionId, setRegionId] = useState("ALL");
  const [channelId, setChannelId] = useState("ALL");
  const [period, setPeriod] = useState("FY");
  const [country, setCountry] = useState("ALL");

  const [returnMatrix, setReturnMatrix] = useState(RETURN_MATRIX_DEFAULT);
  const [tilt, setTilt] = useState({});
  const [feeBps, setFeeBps] = useState(Object.fromEntries(PRODUCTS.map((p) => [p.id, p.feeBps])));
  const [pipeline, setPipeline] = useState(buildPipeline);
  const [stageConv, setStageConv] = useState(Object.fromEntries(Object.entries(STAGES).map(([k, v]) => [k, v.conv])));
  const [keepRephase, setKeepRephase] = useState(DEFAULT_REPHASE);
  const [countryMix, setCountryMix] = useState(() =>
    Object.fromEntries(REGIONS.map((r) => [r.id, Object.fromEntries(COUNTRIES[r.id].map((c) => [c.id, c.mix]))]))
  );

  const isBudget = planningMode === "Budget";
  const filters = { vehicleId, regionId, channelId };

  const baseOpts = { planningMode, forecastBasis, returnMatrix, tilt, pipeline, keepRephase, stageConv };
  const live = useMemo(
    () => computeSeries(cells, { ...baseOpts, marketScenario, flowSubMult, flowRedMult }),
    [cells, planningMode, forecastBasis, marketScenario, flowSubMult, flowRedMult, returnMatrix, tilt, pipeline, keepRephase, stageConv]
  );
  const scen = useMemo(() => {
    const mk = (sc) => computeSeries(cells, { ...baseOpts, marketScenario: sc, flowSubMult: FLOW_PRESET[sc].s, flowRedMult: FLOW_PRESET[sc].r });
    return { Bear: mk("Bear"), Base: mk("Base"), Bull: mk("Bull") };
  }, [cells, planningMode, forecastBasis, returnMatrix, tilt, pipeline, keepRephase, stageConv]);

  const kr = useMemo(() => keepRephaseAdjust(live, keepRephase, planningMode), [live, keepRephase, planningMode]);

  /* period months */
  const months = useMemo(() => {
    if (period === "FY") return [0,1,2,3,4,5,6,7,8,9,10,11];
    if (QUARTERS[period]) return QUARTERS[period];
    const idx = MONTHS.indexOf(period);
    return idx >= 0 ? [idx] : [0,1,2,3,4,5,6,7,8,9,10,11];
  }, [period]);

  /* filtered aggregates on live scenario */
  const A = useMemo(() => {
    const sub = filterCells(live, filters);
    const net = aggMonthly(sub, "net");
    const subsA = aggMonthly(sub, "subs");
    const redA = aggMonthly(sub, "red");
    const pipeA = aggMonthly(sub, "pipe");
    const mkt = aggMonthly(sub, "mkt");
    const begin = aggMonthly(sub, "begin");
    const end = aggMonthly(sub, "end");
    const budgetNet = aggMonthly(sub, "budgetNet");
    const startAUM = sum(sub.map((s) => s.startAUM));
    const currentAUM = end[5];
    const endingAUM = end[11];
    const ytdNet = periodSum(net, [0,1,2,3,4,5]);
    const ytdMkt = periodSum(mkt, [0,1,2,3,4,5]);
    const ytdBudNet = periodSum(budgetNet, [0,1,2,3,4,5]);
    const fyNet = sum(net);
    const fyMkt = sum(mkt);
    const fyBudNet = sum(budgetNet);
    const periodNet = periodSum(net, months);
    const periodMkt = periodSum(mkt, months);
    return { sub, net, subsA, redA, pipeA, mkt, begin, end, budgetNet, startAUM, currentAUM, endingAUM, ytdNet, ytdMkt, ytdBudNet, fyNet, fyMkt, fyBudNet, periodNet, periodMkt };
  }, [live, vehicleId, regionId, channelId, months]);

  /* KR adjustment for the current filter (approx: scale FY by CR membership) */
  const krFYadj = useMemo(() => {
    let adj = 0;
    for (const ch of CHANNELS) for (const r of REGIONS) {
      if ((channelId === "ALL" || channelId === ch.id) && (regionId === "ALL" || regionId === r.id)) {
        adj += kr.adjByCR[`${ch.id}|${r.id}`] || 0;
      }
    }
    return isBudget ? 0 : adj;
  }, [kr, channelId, regionId, isBudget]);

  const fyNetAfterKR = A.fyNet + krFYadj;

  /* per-product FY (live) for revenue + product views (respects region/channel/vehicle filter, ignores product) */
  const byProduct = useMemo(() => {
    return PRODUCTS.map((p) => {
      const sub = filterCells(live, filters).filter((s) => s.productId === p.id);
      const net = aggMonthly(sub, "net");
      const mkt = aggMonthly(sub, "mkt");
      const budgetNet = aggMonthly(sub, "budgetNet");
      const begin = aggMonthly(sub, "begin");
      const fyNet = sum(net), fyMkt = sum(mkt), fyBud = sum(budgetNet);
      const rev = fyNet * (feeBps[p.id] / 10000);
      return { p, sub, net, mkt, begin, fyNet, fyMkt, fyBud, rev, startAUM: sum(sub.map((s) => s.startAUM)) };
    });
  }, [live, vehicleId, regionId, channelId, feeBps]);

  const fyRevenue = sum(byProduct.map((x) => x.rev));
  const orgGrowthYTD = A.startAUM > 0 ? (A.ytdNet / A.startAUM) * 2 : 0; // annualized
  const orgGrowthFY = A.startAUM > 0 ? fyNetAfterKR / A.startAUM : 0;
  const priorFY = A.fyBudNet * 1.15;
  const yoy = priorFY !== 0 ? fyNetAfterKR / priorFY - 1 : 0;

  /* scenario ending AUM (filtered) */
  const scenEnd = useMemo(() => {
    const e = (S) => sum(filterCells(S, filters).map((s) => s.end[11]));
    return { Bear: e(scen.Bear), Base: e(scen.Base), Bull: e(scen.Bull) };
  }, [scen, vehicleId, regionId, channelId]);

  const ctx = {
    cells, live, scen, kr, A, byProduct, filters, months, period, planningMode, isBudget,
    forecastBasis, marketScenario, flowSubMult, flowRedMult, setFlowSubMult, setFlowRedMult, setMarketScenario,
    vehicleId, regionId, channelId, country, setCountry,
    returnMatrix, setReturnMatrix, tilt, setTilt, feeBps, setFeeBps, pipeline, setPipeline,
    stageConv, setStageConv, keepRephase, setKeepRephase, countryMix, setCountryMix,
    fyNetAfterKR, krFYadj, fyRevenue, orgGrowthYTD, orgGrowthFY, yoy, priorFY, scenEnd, setSection,
  };

  const navGroups = ["Current state", "Forecast", "Output"];
  const modePill = { Budget: C.gold, Reforecast: C.navy, Flash: C.teal }[planningMode];

  return (
    <div style={{ display: "flex", minHeight: "100vh", background: C.panel, fontFamily: SANS, color: C.ink }}>
      {/* ---------------- FIXED LEFT NAV ---------------- */}
      <nav style={{ width: 252, flexShrink: 0, background: C.navy, color: C.white, position: "sticky", top: 0, height: "100vh", overflowY: "auto", display: "flex", flexDirection: "column" }}>
        <div style={{ padding: "20px 18px 14px" }}>
          <div style={{ fontSize: 12, letterSpacing: 2, color: C.gold2, fontWeight: 700 }}>JPMAM</div>
          <div style={{ fontSize: 17, fontWeight: 700, marginTop: 3, letterSpacing: -0.2 }}>Flows &amp; AUM Forecast</div>
          <div style={{ fontSize: 11, color: C.navy4, marginTop: 2 }}>Book of Business · FY 2026</div>
        </div>

        <div style={{ padding: "6px 14px" }}>
          <div style={navLabelStyle}>Planning Mode</div>
          <div style={{ display: "flex", gap: 4, marginTop: 6 }}>
            {["Budget", "Reforecast", "Flash"].map((m) => (
              <button key={m} onClick={() => { setPlanningMode(m); if (m === "Flash") setPeriod(MONTHS[5]); }}
                style={{ flex: 1, fontSize: 11, fontWeight: 700, padding: "7px 4px", borderRadius: 6, cursor: "pointer", border: "none",
                  background: planningMode === m ? C.gold : "rgba(255,255,255,.09)", color: planningMode === m ? C.navy : C.navy4 }}>
                {m === "Reforecast" ? "Reforecast" : m}
              </button>
            ))}
          </div>
        </div>

        {!isBudget && (
          <div style={{ padding: "10px 14px 4px" }}>
            <div style={navLabelStyle}>Forecast Basis</div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 4, marginTop: 6 }}>
              {["Manual", "Run-rate", "Seasonalized", "Blend"].map((b) => (
                <button key={b} onClick={() => setForecastBasis(b)}
                  style={{ fontSize: 10.5, fontWeight: 600, padding: "6px 4px", borderRadius: 6, cursor: "pointer", border: `1px solid ${forecastBasis === b ? C.gold2 : "rgba(255,255,255,.14)"}`,
                    background: forecastBasis === b ? "rgba(184,150,46,.22)" : "transparent", color: forecastBasis === b ? C.gold2 : C.navy4 }}>
                  {b}{b === "Seasonalized" ? " ★" : ""}
                </button>
              ))}
            </div>
          </div>
        )}

        <div style={{ padding: "14px 10px 10px", marginTop: 6 }}>
          {navGroups.map((g) => (
            <div key={g} style={{ marginBottom: 6 }}>
              <div style={{ ...navLabelStyle, padding: "0 8px 4px" }}>{g}</div>
              {NAV.filter((n) => n.group === g).map((n) => {
                const Icon = n.icon; const active = section === n.id;
                return (
                  <button key={n.id} onClick={() => setSection(n.id)} style={{
                    display: "flex", alignItems: "center", gap: 10, width: "100%", textAlign: "left",
                    padding: "9px 10px", borderRadius: 7, cursor: "pointer", border: "none", marginBottom: 1,
                    background: active ? C.white : "transparent", color: active ? C.navy : "rgba(255,255,255,.82)",
                    fontSize: 13, fontWeight: active ? 700 : 500,
                  }}>
                    <Icon size={16} color={active ? C.navy : C.navy4} /> {n.label}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
        <div style={{ marginTop: "auto", padding: 14, fontSize: 10.5, color: C.navy4, borderTop: "1px solid rgba(255,255,255,.1)" }}>
          Flows = <span style={{ color: C.navy4, fontWeight: 700 }}>navy</span> · Market = <span style={{ color: C.gold2, fontWeight: 700 }}>gold</span>. Reconciled only in the AUM bridge.
        </div>
      </nav>

      {/* ---------------- MAIN ---------------- */}
      <main style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column" }}>
        {/* filter bar */}
        <div style={{ position: "sticky", top: 0, zIndex: 20, background: C.white, borderBottom: `1px solid ${C.line}`, padding: "10px 22px", display: "flex", gap: 18, alignItems: "center", flexWrap: "wrap" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
            <span style={{ width: 8, height: 8, borderRadius: 8, background: modePill }} />
            <span style={{ fontSize: 12, fontWeight: 700, color: C.ink }}>{planningMode}</span>
            {!isBudget && <span style={{ fontSize: 11, color: C.faint }}>· {forecastBasis}</span>}
          </div>
          <FilterGroup label="Vehicle">
            <MiniSelect value={vehicleId} onChange={setVehicleId} options={[{ v: "ALL", l: "All vehicles" }, ...VEHICLES.map((v) => ({ v: v.id, l: v.name }))]} />
          </FilterGroup>
          <FilterGroup label="Region">
            <MiniSelect value={regionId} onChange={(v) => { setRegionId(v); setCountry("ALL"); }} options={[{ v: "ALL", l: "All regions" }, ...REGIONS.map((r) => ({ v: r.id, l: r.name }))]} />
            {regionId !== "ALL" && (
              <MiniSelect value={country} onChange={setCountry} options={[{ v: "ALL", l: "All countries" }, ...COUNTRIES[regionId].map((c) => ({ v: c.id, l: c.name }))]} />
            )}
          </FilterGroup>
          <FilterGroup label="Channel">
            <MiniSelect value={channelId} onChange={setChannelId} options={[{ v: "ALL", l: "All channels" }, ...CHANNELS.map((c) => ({ v: c.id, l: c.name }))]} />
          </FilterGroup>
          <FilterGroup label="Period">
            <MiniSelect value={period} onChange={setPeriod} options={[{ v: "FY", l: "Full year" }, ...Object.keys(QUARTERS).map((q) => ({ v: q, l: q })), ...MONTHS.map((m) => ({ v: m, l: m }))]} />
          </FilterGroup>
          <div style={{ marginLeft: "auto", display: "flex", gap: 6, alignItems: "center" }}>
            <span style={{ fontSize: 11, color: C.faint }}>Market</span>
            <Segmented options={["Bear", "Base", "Bull"]} value={marketScenario} onChange={setMarketScenario} color={C.gold} />
          </div>
        </div>

        <div style={{ padding: "22px 22px 60px", maxWidth: 1240 }}>
          {section === "dashboard" && <Dashboard ctx={ctx} />}
          {section === "flows" && <Flows ctx={ctx} />}
          {section === "market" && <Market ctx={ctx} />}
          {section === "pipeline" && <Pipeline ctx={ctx} />}
          {section === "keeprephase" && <KeepRephase ctx={ctx} />}
          {section === "scenario" && <Scenario ctx={ctx} />}
          {section === "narrative" && <Narrative ctx={ctx} />}
          {section === "assumptions" && <Assumptions ctx={ctx} />}
        </div>
      </main>
    </div>
  );
}

const navLabelStyle = { fontSize: 10, letterSpacing: 1.2, textTransform: "uppercase", color: "rgba(255,255,255,.55)", fontWeight: 700 };
function FilterGroup({ label, children }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
      <span style={{ fontSize: 10.5, letterSpacing: 0.6, textTransform: "uppercase", color: C.faint, fontWeight: 700 }}>{label}</span>
      {children}
    </div>
  );
}
function MiniSelect({ value, onChange, options }) {
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)} style={{
      fontFamily: SANS, fontSize: 12, fontWeight: 600, color: C.ink, background: C.panel, border: `1px solid ${C.line}`,
      borderRadius: 7, padding: "6px 8px", cursor: "pointer", outline: "none",
    }}>
      {options.map((o) => <option key={o.v} value={o.v}>{o.l}</option>)}
    </select>
  );
}

/* ============================================================================
   SIGNATURE: AUM BRIDGE WATERFALL  (the one place flows + market meet)
============================================================================ */
function Waterfall({ steps, height = 300 }) {
  let run = 0;
  const data = steps.map((s) => {
    if (s.kind === "total") { const row = { name: s.label, base: 0, span: s.value, color: s.color || C.navy, value: s.value, kind: s.kind }; run = s.value; return row; }
    const base = s.value >= 0 ? run : run + s.value;
    const row = { name: s.label, base, span: Math.abs(s.value), color: s.color, value: s.value, kind: s.kind };
    run += s.value; return row;
  });
  const maxV = Math.max(...data.map((d) => d.base + d.span)) * 1.08;
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} margin={{ top: 26, right: 10, left: 6, bottom: 4 }}>
        <CartesianGrid vertical={false} stroke={C.line} />
        <XAxis dataKey="name" tick={{ fontSize: 11, fill: C.slate, fontFamily: SANS }} axisLine={{ stroke: C.line }} tickLine={false} interval={0} />
        <YAxis tickFormatter={(v) => fmtMM(v)} tick={{ fontSize: 10, fill: C.faint, fontFamily: MONO }} axisLine={false} tickLine={false} domain={[0, maxV]} width={64} />
        <Tooltip content={<ChartTip fmt={(v) => fmtMM(v)} />} cursor={{ fill: "rgba(0,48,135,.04)" }} />
        <Bar dataKey="base" stackId="w" fill="transparent" />
        <Bar dataKey="span" stackId="w" radius={[3, 3, 0, 0]} isAnimationActive={false}
          label={{ position: "top", formatter: (v, e) => "", fontSize: 10 }}>
          {data.map((d, i) => <RCell key={i} fill={d.color} />)}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
function BridgeLegend() {
  return (
    <div style={{ display: "flex", gap: 18, fontSize: 11.5, color: C.slate, flexWrap: "wrap" }}>
      <Lg color={C.navy} label="AUM level" />
      <Lg color={C.navy2} label="Flows contribution" />
      <Lg color={C.gold} label="Market contribution" />
    </div>
  );
}
function Lg({ color, label }) {
  return <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><span style={{ width: 11, height: 11, borderRadius: 3, background: color }} />{label}</span>;
}

/* ============================================================================
   EXEC METRIC CARDS  (flows and market P&L always separate)
============================================================================ */
function ExecCards({ ctx }) {
  const { A, orgGrowthFY, fyRevenue, yoy, fyNetAfterKR, period } = ctx;
  const pcolor = A.periodNet >= 0 ? C.teal : C.amber;
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(6, minmax(0,1fr))", gap: 10, marginBottom: 20 }}>
      <StatCard label={`${period === "FY" ? "FY" : period} Net Flows`} value={fmtSigned(A.periodNet)} color={pcolor} accent={C.navy} sub="flows only" />
      <StatCard label="FY Organic Growth" value={fmtPct(orgGrowthFY)} color={orgGrowthFY >= 0 ? C.teal : C.amber} accent={C.navy} sub="flows ÷ beg AUM" />
      <StatCard label="FY Market P&amp;L" value={fmtSigned(A.fyMkt)} color={A.fyMkt >= 0 ? C.ink : C.amber} accent={C.gold} sub="markets only" />
      <StatCard label="FY Revenue Impact" value={fmtSigned(fyRevenue, 1)} color={C.ink} accent={C.gold} sub="net flows × fee" />
      <StatCard label="YoY Net Flows" value={fmtPct(yoy)} color={yoy >= 0 ? C.teal : C.amber} accent={C.navy} sub="vs PY FY" />
      <StatCard label="Ending AUM" value={fmtMM(A.endingAUM)} color={C.navy} accent={C.navy} sub={`from ${fmtMM(A.startAUM)}`} />
    </div>
  );
}

/* ============================================================================
   DASHBOARD  (Current State — landing)
============================================================================ */
function Dashboard({ ctx }) {
  const { A, live, filters, orgGrowthYTD, isBudget } = ctx;
  const variance = A.ytdNet - A.ytdBudNet;

  const mixBy = (dimKey, members, colors, labelFn) => {
    const sub = A.sub;
    return members.map((m) => ({
      label: labelFn(m), color: colors[m],
      value: sum(sub.filter((s) => s[dimKey] === m).map((s) => s.end[5])),
    })).filter((x) => x.value > 0).sort((a, b) => b.value - a.value);
  };
  const prodMix = mixBy("productId", PRODUCTS.map((p) => p.id), PRODUCT_COLORS, (id) => PMAP[id].short);
  const regionMix = mixBy("regionId", REGIONS.map((r) => r.id), REGION_COLORS, (id) => REGIONS.find((r) => r.id === id).name);
  const chanMix = mixBy("channelId", CHANNELS.map((c) => c.id), CHANNEL_COLORS, (id) => CHANNELS.find((c) => c.id === id).name);
  const vehMix = mixBy("vehicleId", VEHICLES.map((v) => v.id), VEHICLE_COLORS, (id) => VMAP[id].name);

  /* MF -> ETF rotation (EQ + FI) YTD */
  const rot = live.filter((s) => (s.productId === "EQ" || s.productId === "FI"));
  const mfNet = sum(rot.filter((s) => s.vehicleId === "MF").map((s) => periodSum(s.net, [0,1,2,3,4,5])));
  const etfNet = sum(rot.filter((s) => s.vehicleId === "ETF").map((s) => periodSum(s.net, [0,1,2,3,4,5])));

  const bridge = [
    { label: "Starting AUM", kind: "total", value: A.startAUM, color: C.navy },
    { label: "YTD Net Flows", kind: "flow", value: A.ytdNet, color: C.navy2 },
    { label: "YTD Market", kind: "market", value: A.ytdMkt, color: C.gold },
    { label: "Current AUM", kind: "total", value: A.currentAUM, color: C.navy },
  ];

  return (
    <div>
      <SectionHead eyebrow="Current State" title="Book of Business" sub="Where the book stands through June actuals — and whether the year-to-date move is a flows story or a markets story." />
      <ExecCards ctx={ctx} />

      <div style={{ display: "grid", gridTemplateColumns: "1.4fr 1fr", gap: 16, marginBottom: 16 }}>
        <Card>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 8 }}>
            <div><div style={{ fontSize: 11, letterSpacing: 1.2, textTransform: "uppercase", color: C.gold, fontWeight: 700 }}>Signature · AUM Bridge</div>
              <div style={{ fontSize: 16, fontWeight: 700, marginTop: 2 }}>Starting → Flows → Market → Current</div></div>
            <BridgeLegend />
          </div>
          <Waterfall steps={bridge} />
          <div style={{ fontSize: 12, color: C.slate, marginTop: 6 }}>
            Of the {fmtSigned(A.currentAUM - A.startAUM)} YTD AUM change, <b style={{ color: C.navy2 }}>{fmtSigned(A.ytdNet)}</b> is flows and <b style={{ color: C.gold }}>{fmtSigned(A.ytdMkt)}</b> is markets.
          </div>
        </Card>

        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <Card>
            <div style={statLabel}>YTD Flows vs Budget</div>
            <div style={{ display: "flex", alignItems: "baseline", gap: 10, marginTop: 4 }}>
              <Num size={22} weight={700} color={variance >= 0 ? C.teal : C.amber}>{fmtSigned(variance)}</Num>
              <span style={{ fontSize: 12, color: C.slate }}>vs budget {fmtSigned(A.ytdBudNet)}</span>
            </div>
            <div style={{ fontSize: 12, color: C.slate, marginTop: 6 }}>Actual YTD net flows {fmtSigned(A.ytdNet)}. {variance >= 0 ? "Running ahead of plan." : "Running behind plan."}</div>
          </Card>
          <Card>
            <div style={statLabel}>YTD Organic Growth <span style={{ color: C.faint, textTransform: "none", letterSpacing: 0 }}>(annualized, flows-only)</span></div>
            <Num size={22} weight={700} color={orgGrowthYTD >= 0 ? C.teal : C.amber}>{fmtPct(orgGrowthYTD)}</Num>
            <div style={{ fontSize: 12, color: C.slate, marginTop: 4 }}>Excludes market by definition — pure client money movement.</div>
          </Card>
          <Card style={{ borderLeft: `3px solid ${C.gold}` }}>
            <div style={statLabel}>MF → ETF Rotation <span style={{ color: C.faint, textTransform: "none", letterSpacing: 0 }}>(Equities + FI, YTD)</span></div>
            <div style={{ display: "flex", gap: 18, marginTop: 6 }}>
              <div><div style={{ fontSize: 11, color: C.faint }}>Mutual Fund</div><Num size={17} color={C.amber}>{fmtSigned(mfNet)}</Num></div>
              <div style={{ alignSelf: "center", color: C.faint }}>→</div>
              <div><div style={{ fontSize: 11, color: C.faint }}>ETF</div><Num size={17} color={C.teal}>{fmtSigned(etfNet)}</Num></div>
            </div>
          </Card>
        </div>
      </div>

      <Card>
        <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 14 }}>Current AUM mix</div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 22, rowGap: 16 }}>
          <MixBlock title="By product" segs={prodMix} />
          <MixBlock title="By region" segs={regionMix} />
          <MixBlock title="By channel" segs={chanMix} />
          <MixBlock title="By vehicle" segs={vehMix} />
        </div>
      </Card>
    </div>
  );
}
const statLabel = { fontSize: 10.5, letterSpacing: 0.8, textTransform: "uppercase", color: C.faint, fontWeight: 700 };
function MixBlock({ title, segs }) {
  const total = sum(segs.map((s) => s.value)) || 1;
  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
        <span style={{ fontSize: 12, fontWeight: 700, color: C.ink }}>{title}</span>
        <Num size={12} color={C.slate}>{fmtMM(total)}</Num>
      </div>
      <MixBar segments={segs} />
      <div style={{ display: "flex", flexWrap: "wrap", gap: "3px 12px", marginTop: 7 }}>
        {segs.map((s, i) => (
          <span key={i} style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: 11, color: C.slate }}>
            <span style={{ width: 9, height: 9, borderRadius: 2, background: s.color }} />{s.label}
            <span style={{ fontFamily: MONO, color: C.faint }}>{Math.round((s.value / total) * 100)}%</span>
          </span>
        ))}
      </div>
    </div>
  );
}

/* ============================================================================
   FLOWS FORECAST  (Component A — flows only)
============================================================================ */
function MonthlyFlowsChart({ ctx }) {
  const { A } = ctx;
  const data = MONTHS.map((mo, m) => ({
    name: mo,
    Actual: m < ACTUAL_THRU ? A.net[m] : null,
    Forecast: m >= ACTUAL_THRU ? A.net[m] : null,
    Budget: A.budgetNet[m],
    Pipeline: m >= ACTUAL_THRU ? A.pipeA[m] : null,
  }));
  return (
    <ResponsiveContainer width="100%" height={260}>
      <ComposedChart data={data} margin={{ top: 8, right: 8, left: 6, bottom: 0 }}>
        <CartesianGrid vertical={false} stroke={C.line} />
        <XAxis dataKey="name" tick={{ fontSize: 11, fill: C.slate }} axisLine={{ stroke: C.line }} tickLine={false} />
        <YAxis tickFormatter={(v) => fmtMM(v)} tick={{ fontSize: 10, fill: C.faint, fontFamily: MONO }} axisLine={false} tickLine={false} width={58} />
        <Tooltip content={<ChartTip />} cursor={{ fill: "rgba(0,48,135,.04)" }} />
        <ReferenceLine y={0} stroke={C.slate} />
        <Legend wrapperStyle={{ fontSize: 11, fontFamily: SANS }} />
        <Bar dataKey="Actual" fill={C.navy} radius={[3, 3, 0, 0]} isAnimationActive={false} />
        <Bar dataKey="Forecast" fill={C.navy3} radius={[3, 3, 0, 0]} isAnimationActive={false} />
        <Line dataKey="Budget" stroke={C.gold} strokeWidth={2} dot={false} strokeDasharray="4 3" />
      </ComposedChart>
    </ResponsiveContainer>
  );
}

function Flows({ ctx }) {
  const { live, filters, byProduct, fyNetAfterKR, krFYadj, A, yoy, orgGrowthFY, pipeline, isBudget, kr, countryMix } = ctx;
  const [view, setView] = useState("region");

  const qNet = Object.keys(QUARTERS).map((q) => ({ q, v: periodSum(A.net, QUARTERS[q]) }));

  /* region cards */
  const regionCards = REGIONS.map((r) => {
    const sub = filterCells(live, filters).filter((s) => s.regionId === r.id);
    const net = aggMonthly(sub, "net"); const mkt = aggMonthly(sub, "mkt"); const bud = aggMonthly(sub, "budgetNet");
    const fyNet = sum(net); const fyMkt = sum(mkt); const fyBud = sum(bud);
    const krStatus = REGIONS && CHANNELS.some((ch) => kr.chips.some((c) => c.regionId === r.id && c.channelId === ch.id && c.rephased));
    const prods = PRODUCTS.map((p) => ({ p, v: sum(sub.filter((s) => s.productId === p.id).map((s) => sum(s.net))) }))
      .filter((x) => Math.abs(x.v) > 1).sort((a, b) => Math.abs(b.v) - Math.abs(a.v)).slice(0, 3);
    const pipes = pipeline.filter((o) => o.regionId === r.id).map((o) => ({ o, w: weightedOpp(o, ctx.stageConv) }))
      .sort((a, b) => Math.abs(b.w) - Math.abs(a.w)).slice(0, 2);
    const cmix = countryMix[r.id];
    const countries = COUNTRIES[r.id].map((c) => ({ c, net: fyNet * (cmix[c.id] || 0), mkt: fyMkt * (cmix[c.id] || 0) }));
    return { r, fyNet, fyMkt, fyBud, krStatus, prods, pipes, countries };
  });

  return (
    <div>
      <SectionHead eyebrow="Component A · Flows only" title="Flows Forecast"
        sub="Subscriptions minus redemptions — actuals through June, forecast basis thereafter, plus weighted pipeline. Market performance is excluded here by design." />
      <ExecCards ctx={ctx} />

      <Card style={{ marginBottom: 16 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 6 }}>
          <div style={{ fontSize: 15, fontWeight: 700 }}>Monthly net flows vs budget</div>
          <div style={{ display: "flex", gap: 14, fontSize: 12 }}>
            <span style={{ color: C.slate }}>FY impact after Keep/Rephase <Num color={fyNetAfterKR >= 0 ? C.teal : C.amber}>{fmtSigned(fyNetAfterKR)}</Num></span>
            {!isBudget && Math.abs(krFYadj) > 1 && <span style={{ color: C.gold, fontWeight: 600 }}>rephase adj {fmtSigned(krFYadj)}</span>}
          </div>
        </div>
        <MonthlyFlowsChart ctx={ctx} />
        <div style={{ display: "flex", gap: 20, marginTop: 8, flexWrap: "wrap" }}>
          {qNet.map((x) => <span key={x.q} style={{ fontSize: 12, color: C.slate }}>{x.q} <Num color={x.v >= 0 ? C.teal : C.amber}>{fmtSigned(x.v)}</Num></span>)}
          <span style={{ fontSize: 12, color: C.slate }}>YoY <Num color={yoy >= 0 ? C.teal : C.amber}>{fmtPct(yoy)}</Num></span>
          <span style={{ fontSize: 12, color: C.slate }}>Organic <Num color={orgGrowthFY >= 0 ? C.teal : C.amber}>{fmtPct(orgGrowthFY)}</Num></span>
        </div>
      </Card>

      <div style={{ display: "flex", gap: 8, marginBottom: 14 }}>
        <Segmented options={[{ v: "region", l: "Region-first" }, { v: "product", l: "Product-first" }, { v: "heat", l: "Pivot heat map" }]} value={view} onChange={setView} />
      </div>

      {view === "region" && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(340px,1fr))", gap: 14 }}>
          {regionCards.map(({ r, fyNet, fyMkt, fyBud, krStatus, prods, pipes, countries }) => (
            <Card key={r.id}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div style={{ fontSize: 16, fontWeight: 700, color: C.navy }}>{r.name}</div>
                {krStatus && <span style={{ fontSize: 10.5, fontWeight: 700, color: C.gold, background: C.gold3, padding: "3px 7px", borderRadius: 5 }}>REPHASE ACTIVE</span>}
              </div>
              <div style={{ display: "flex", gap: 16, marginTop: 8 }}>
                <div><div style={statLabel}>FY Net Flows</div><Num size={18} color={fyNet >= 0 ? C.teal : C.amber}>{fmtSigned(fyNet)}</Num></div>
                <div><div style={statLabel}>vs Budget</div><Num size={18} color={fyNet - fyBud >= 0 ? C.teal : C.amber}>{fmtSigned(fyNet - fyBud)}</Num></div>
                <div><div style={{ ...statLabel, color: C.gold }}>Market P&amp;L</div><Num size={18} color={C.gold}>{fmtSigned(fyMkt)}</Num></div>
              </div>
              <div style={{ fontSize: 11, color: C.faint, marginTop: 8, textTransform: "uppercase", letterSpacing: 0.6, fontWeight: 700 }}>Top products (net)</div>
              {prods.map(({ p, v }) => (
                <div key={p.id} style={{ display: "flex", justifyContent: "space-between", fontSize: 12.5, padding: "2px 0" }}>
                  <span><span style={{ display: "inline-block", width: 8, height: 8, borderRadius: 2, background: PRODUCT_COLORS[p.id], marginRight: 6 }} />{p.short}</span>
                  <Num size={12.5} color={v >= 0 ? C.teal : C.amber}>{fmtSigned(v)}</Num>
                </div>
              ))}
              {pipes.length > 0 && <>
                <div style={{ fontSize: 11, color: C.faint, marginTop: 8, textTransform: "uppercase", letterSpacing: 0.6, fontWeight: 700 }}>Top pipeline drivers</div>
                {pipes.map(({ o, w }) => (
                  <div key={o.id} style={{ display: "flex", justifyContent: "space-between", fontSize: 12, padding: "2px 0", color: C.slate }}>
                    <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", maxWidth: 210 }}>{STAGES[o.stage].name} · {o.client}</span>
                    <Num size={12} color={w >= 0 ? C.teal : C.amber}>{fmtSigned(w)}</Num>
                  </div>
                ))}
              </>}
              <details style={{ marginTop: 10 }}>
                <summary style={{ cursor: "pointer", fontSize: 12, color: C.navy, fontWeight: 600 }}>Country drill-down (mix-allocated)</summary>
                <table style={{ width: "100%", borderCollapse: "collapse", marginTop: 6 }}>
                  <thead><tr>{["Country", "Net flows", "Market"].map((h, i) => <th key={h} style={{ ...thS, textAlign: i ? "right" : "left" }}>{h}</th>)}</tr></thead>
                  <tbody>
                    {countries.map(({ c, net, mkt }) => (
                      <tr key={c.id}>
                        <td style={tdS}>{c.name}</td>
                        <td style={{ ...tdS, textAlign: "right", fontFamily: MONO, color: net >= 0 ? C.teal : C.amber }}>{fmtSigned(net)}</td>
                        <td style={{ ...tdS, textAlign: "right", fontFamily: MONO, color: C.gold }}>{fmtSigned(mkt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </details>
            </Card>
          ))}
        </div>
      )}

      {view === "product" && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(340px,1fr))", gap: 14 }}>
          {byProduct.map(({ p, sub, fyNet, fyMkt, fyBud, rev, startAUM }) => {
            const contribs = [];
            for (const r of REGIONS) for (const ch of CHANNELS) {
              const v = sum(sub.filter((s) => s.regionId === r.id && s.channelId === ch.id).map((s) => sum(s.net)));
              if (Math.abs(v) > 1) contribs.push({ label: `${r.name} · ${ch.name}`, v });
            }
            contribs.sort((a, b) => Math.abs(b.v) - Math.abs(a.v));
            return (
              <Card key={p.id}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <div style={{ fontSize: 16, fontWeight: 700, color: PRODUCT_COLORS[p.id] }}>{p.name}</div>
                  <span style={{ fontSize: 11, color: C.faint, fontFamily: MONO }}>{ctx.feeBps[p.id]}bps</span>
                </div>
                <div style={{ display: "flex", gap: 16, marginTop: 8 }}>
                  <div><div style={statLabel}>FY Net</div><Num size={18} color={fyNet >= 0 ? C.teal : C.amber}>{fmtSigned(fyNet)}</Num></div>
                  <div><div style={statLabel}>vs Bud</div><Num size={18} color={fyNet - fyBud >= 0 ? C.teal : C.amber}>{fmtSigned(fyNet - fyBud)}</Num></div>
                  <div><div style={{ ...statLabel, color: C.gold }}>Revenue</div><Num size={18} color={C.gold}>{fmtSigned(rev, 1)}</Num></div>
                </div>
                <div style={{ fontSize: 11, color: C.faint, marginTop: 8, textTransform: "uppercase", letterSpacing: 0.6, fontWeight: 700 }}>Top region × channel</div>
                {contribs.slice(0, 4).map((c, i) => (
                  <div key={i} style={{ display: "flex", justifyContent: "space-between", fontSize: 12.5, padding: "2px 0" }}>
                    <span style={{ color: C.slate }}>{c.label}</span><Num size={12.5} color={c.v >= 0 ? C.teal : C.amber}>{fmtSigned(c.v)}</Num>
                  </div>
                ))}
                <div style={{ fontSize: 11.5, color: C.slate, marginTop: 8 }}>Market P&amp;L <Num size={12} color={C.gold}>{fmtSigned(fyMkt)}</Num> · shown separately from flows.</div>
              </Card>
            );
          })}
        </div>
      )}

      {view === "heat" && <HeatMap ctx={ctx} />}
    </div>
  );
}
const thS = { fontSize: 10.5, color: C.faint, fontWeight: 700, textTransform: "uppercase", letterSpacing: 0.5, padding: "4px 6px", borderBottom: `1px solid ${C.line}` };
const tdS = { fontSize: 12, color: C.ink, padding: "3px 6px", borderBottom: `1px solid ${C.panel2}` };

/* ============================================================================
   PIVOT HEAT MAP  (metric toggle: Net flows / Market P&L / Revenue impact)
============================================================================ */
function heatColor(v, max, metric) {
  if (max === 0) return C.white;
  const t = clamp(Math.abs(v) / max, 0, 1);
  const a = 0.12 + t * 0.78;
  if (metric === "mkt") return `rgba(184,150,46,${a})`;
  return v >= 0 ? `rgba(0,120,106,${a})` : `rgba(200,87,10,${a})`;
}
function HeatMap({ ctx }) {
  const { live, filters, feeBps } = ctx;
  const [rowDim, setRowDim] = useState("region");
  const [metric, setMetric] = useState("net");
  const rows = rowDim === "region" ? REGIONS.map((r) => ({ id: r.id, name: r.name, key: "regionId" })) : CHANNELS.map((c) => ({ id: c.id, name: c.name, key: "channelId" }));
  const sub = filterCells(live, filters);
  const cellVal = (rid, rkey, pid) => {
    const cc = sub.filter((s) => s[rkey] === rid && s.productId === pid);
    if (metric === "net") return sum(cc.map((s) => sum(s.net)));
    if (metric === "mkt") return sum(cc.map((s) => sum(s.mkt)));
    return sum(cc.map((s) => sum(s.net))) * (feeBps[pid] / 10000);
  };
  const grid = rows.map((r) => ({ r, vals: PRODUCTS.map((p) => cellVal(r.id, r.key, p.id)) }));
  const max = Math.max(1, ...grid.flatMap((g) => g.vals.map((v) => Math.abs(v))));
  const dp = metric === "rev" ? 1 : 0;
  return (
    <Card>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12, flexWrap: "wrap", gap: 10 }}>
        <div style={{ fontSize: 15, fontWeight: 700 }}>Pivot heat map</div>
        <div style={{ display: "flex", gap: 10 }}>
          <Segmented options={[{ v: "region", l: "Regions" }, { v: "channel", l: "Channels" }]} value={rowDim} onChange={setRowDim} />
          <Segmented options={[{ v: "net", l: "Net flows" }, { v: "mkt", l: "Market P&L" }, { v: "rev", l: "Revenue" }]} value={metric} onChange={setMetric} color={metric === "mkt" ? C.gold : C.navy} />
        </div>
      </div>
      <table style={{ width: "100%", borderCollapse: "collapse" }}>
        <thead><tr><th style={{ ...thS, textAlign: "left" }}></th>{PRODUCTS.map((p) => <th key={p.id} style={{ ...thS, textAlign: "right" }}>{p.short}</th>)}<th style={{ ...thS, textAlign: "right" }}>Total</th></tr></thead>
        <tbody>
          {grid.map(({ r, vals }) => (
            <tr key={r.id}>
              <td style={{ ...tdS, fontWeight: 700 }}>{r.name}</td>
              {vals.map((v, i) => (
                <td key={i} style={{ ...tdS, textAlign: "right", fontFamily: MONO, background: heatColor(v, max, metric), fontWeight: 600 }}>{fmtSigned(v, dp)}</td>
              ))}
              <td style={{ ...tdS, textAlign: "right", fontFamily: MONO, fontWeight: 700 }}>{fmtSigned(sum(vals), dp)}</td>
            </tr>
          ))}
          <tr>
            <td style={{ ...tdS, fontWeight: 700 }}>Total</td>
            {PRODUCTS.map((p, i) => <td key={p.id} style={{ ...tdS, textAlign: "right", fontFamily: MONO, fontWeight: 700 }}>{fmtSigned(sum(grid.map((g) => g.vals[i])), dp)}</td>)}
            <td style={{ ...tdS, textAlign: "right", fontFamily: MONO, fontWeight: 700 }}>{fmtSigned(sum(grid.flatMap((g) => g.vals)), dp)}</td>
          </tr>
        </tbody>
      </table>
      <div style={{ fontSize: 11.5, color: C.slate, marginTop: 8 }}>Intensity scales with magnitude. {metric === "mkt" ? "Market P&L in gold — a markets story." : metric === "rev" ? "Revenue impact = net flows × product fee." : "Net flows in teal (in) / amber (out) — a flows story."}</div>
    </Card>
  );
}

/* ============================================================================
   MARKET IMPACT  (Component B — standalone; never shows/alters net flows)
============================================================================ */
function Market({ ctx }) {
  const { live, filters, byProduct, marketScenario, returnMatrix, setReturnMatrix, tilt, setTilt, A } = ctx;
  const sub = filterCells(live, filters);

  const prodMkt = PRODUCTS.map((p) => ({ p, v: sum(sub.filter((s) => s.productId === p.id).map((s) => sum(s.mkt))) }));
  const monthly = MONTHS.map((mo, m) => {
    const row = { name: mo };
    for (const p of PRODUCTS) row[p.short] = sum(sub.filter((s) => s.productId === p.id).map((s) => s.mkt[m]));
    return row;
  });
  const fyFlows = A.fyNet, fyMkt = A.fyMkt;
  const setRet = (pid, sc, val) => setReturnMatrix((prev) => ({ ...prev, [pid]: { ...prev[pid], [sc]: (parseFloat(val) || 0) / 100 } }));
  const setTiltV = (pid, rid, val) => setTilt((prev) => ({ ...prev, [pid]: { ...(prev[pid] || {}), [rid]: (parseFloat(val) || 0) / 100 } }));

  return (
    <div>
      <SectionHead eyebrow="Component B · Markets only" title="Market Impact"
        sub="The AUM effect of markets moving the firm's strategies, isolated per asset class. This tab never displays or alters net flows." />

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 16 }}>
        <Card>
          <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 4 }}>Annualized return matrix <span style={{ fontSize: 11, color: C.faint, fontWeight: 400 }}>(editable · % )</span></div>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead><tr><th style={{ ...thS, textAlign: "left" }}>Product</th>{["Bear", "Base", "Bull"].map((s) => <th key={s} style={{ ...thS, textAlign: "right" }}>{s}</th>)}</tr></thead>
            <tbody>
              {PRODUCTS.map((p) => (
                <tr key={p.id} style={{ background: marketScenario && false ? "" : "" }}>
                  <td style={{ ...tdS, fontWeight: 600 }}>{p.short}{p.id === "GL" && <span style={{ color: C.gold, fontSize: 10, marginLeft: 4 }}>yield</span>}</td>
                  {["Bear", "Base", "Bull"].map((s) => (
                    <td key={s} style={{ ...tdS, textAlign: "right" }}>
                      <input value={(returnMatrix[p.id][s] * 100).toFixed(1)} onChange={(e) => setRet(p.id, s, e.target.value)}
                        style={{ width: 52, textAlign: "right", fontFamily: MONO, fontSize: 12, border: `1px solid ${s === marketScenario ? C.gold : C.line}`, borderRadius: 5, padding: "3px 5px", background: s === marketScenario ? C.gold3 : C.white }} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          <div style={{ fontSize: 11.5, color: C.slate, marginTop: 8 }}>Global Liquidity is yield accrual, not market beta — note the deliberate inversion (risk-off → higher-for-longer → higher accrual). Active scenario: <b style={{ color: C.gold }}>{marketScenario}</b>.</div>
        </Card>

        <Card>
          <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 4 }}>Regional return tilt <span style={{ fontSize: 11, color: C.faint, fontWeight: 400 }}>(editable · %, default 0)</span></div>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead><tr><th style={{ ...thS, textAlign: "left" }}>Product</th>{REGIONS.map((r) => <th key={r.id} style={{ ...thS, textAlign: "right" }}>{r.name}</th>)}</tr></thead>
            <tbody>
              {PRODUCTS.map((p) => (
                <tr key={p.id}>
                  <td style={{ ...tdS, fontWeight: 600 }}>{p.short}</td>
                  {REGIONS.map((r) => (
                    <td key={r.id} style={{ ...tdS, textAlign: "right" }}>
                      <input value={(((tilt[p.id] || {})[r.id] || 0) * 100).toFixed(1)} onChange={(e) => setTiltV(p.id, r.id, e.target.value)}
                        style={{ width: 46, textAlign: "right", fontFamily: MONO, fontSize: 12, border: `1px solid ${C.line}`, borderRadius: 5, padding: "3px 4px" }} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          <div style={{ fontSize: 11.5, color: C.slate, marginTop: 8 }}>Additive to the scenario return — e.g. APAC +1.0 on Equities lifts APAC Equities market P&L only.</div>
        </Card>
      </div>

      <Card style={{ marginBottom: 16 }}>
        <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 10 }}>Market P&amp;L by product <span style={{ fontSize: 12, color: C.faint, fontWeight: 400 }}>— markets-only contribution to AUM ({marketScenario})</span></div>
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={prodMkt.map((x) => ({ name: x.p.short, v: x.v }))} margin={{ top: 8, right: 8, left: 6, bottom: 0 }}>
            <CartesianGrid vertical={false} stroke={C.line} />
            <XAxis dataKey="name" tick={{ fontSize: 11, fill: C.slate }} axisLine={{ stroke: C.line }} tickLine={false} />
            <YAxis tickFormatter={(v) => fmtMM(v)} tick={{ fontSize: 10, fill: C.faint, fontFamily: MONO }} axisLine={false} tickLine={false} width={58} />
            <Tooltip content={<ChartTip />} cursor={{ fill: "rgba(184,150,46,.06)" }} />
            <ReferenceLine y={0} stroke={C.slate} />
            <Bar dataKey="v" radius={[3, 3, 0, 0]} isAnimationActive={false}>
              {prodMkt.map((x, i) => <RCell key={i} fill={x.v >= 0 ? C.gold : C.amber} />)}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </Card>

      <div style={{ display: "grid", gridTemplateColumns: "1.3fr 1fr", gap: 16 }}>
        <Card>
          <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 10 }}>Market P&amp;L by product × month</div>
          <ResponsiveContainer width="100%" height={240}>
            <AreaChart data={monthly} margin={{ top: 8, right: 8, left: 6, bottom: 0 }}>
              <CartesianGrid vertical={false} stroke={C.line} />
              <XAxis dataKey="name" tick={{ fontSize: 10, fill: C.slate }} axisLine={{ stroke: C.line }} tickLine={false} />
              <YAxis tickFormatter={(v) => fmtMM(v)} tick={{ fontSize: 10, fill: C.faint, fontFamily: MONO }} axisLine={false} tickLine={false} width={56} />
              <Tooltip content={<ChartTip />} />
              {PRODUCTS.map((p) => <Area key={p.id} dataKey={p.short} stackId="1" stroke={PRODUCT_COLORS[p.id]} fill={PRODUCT_COLORS[p.id]} fillOpacity={0.55} isAnimationActive={false} />)}
            </AreaChart>
          </ResponsiveContainer>
        </Card>
        <Card>
          <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 6 }}>Did we grow the book, or did markets?</div>
          <div style={{ fontSize: 12, color: C.slate, marginBottom: 10 }}>FY AUM change split into two independent drivers for the current filter.</div>
          {byProduct.map(({ p, fyNet, fyMkt }) => {
            const tot = Math.abs(fyNet) + Math.abs(fyMkt) || 1;
            return (
              <div key={p.id} style={{ marginBottom: 9 }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, marginBottom: 3 }}>
                  <span style={{ fontWeight: 600 }}>{p.short}</span>
                  <span style={{ color: C.slate }}>flows <Num size={11} color={C.navy2}>{fmtSigned(fyNet)}</Num> · mkt <Num size={11} color={C.gold}>{fmtSigned(fyMkt)}</Num></span>
                </div>
                <MixBar segments={[{ label: "Flows", value: Math.abs(fyNet), color: C.navy2 }, { label: "Market", value: Math.abs(fyMkt), color: C.gold }]} />
              </div>
            );
          })}
        </Card>
      </div>
    </div>
  );
}

/* ============================================================================
   PIPELINE  (Component C — standalone; feeds flows as weighted events)
============================================================================ */
function Pipeline({ ctx }) {
  const { pipeline, setPipeline, stageConv, setStageConv, byProduct, A, filters } = ctx;
  const [view, setView] = useState("funnel");

  const passFilter = (o) =>
    (filters.vehicleId === "ALL" || o.vehicleId === filters.vehicleId) &&
    (filters.regionId === "ALL" || o.regionId === filters.regionId) &&
    (filters.channelId === "ALL" || o.channelId === filters.channelId);
  const opps = pipeline.filter(passFilter);
  const wtd = (o) => o.gross * (stageConv[o.stage]) * STAGES[o.stage].sign;

  const grossIn = sum(opps.filter((o) => STAGES[o.stage].kind === "in").map((o) => o.gross));
  const grossRisk = sum(opps.filter((o) => STAGES[o.stage].kind === "out").map((o) => o.gross));
  const netWtd = sum(opps.filter((o) => o.month >= ACTUAL_THRU).map(wtd));
  const wtdIn = sum(opps.filter((o) => STAGES[o.stage].kind === "in" && o.month >= ACTUAL_THRU).map(wtd));
  const wtdOut = sum(opps.filter((o) => STAGES[o.stage].kind === "out" && o.month >= ACTUAL_THRU).map(wtd));

  /* concentration flag vs FY absolute net flows */
  const periodAbsNet = Math.abs(A.fyNet) || 1;
  const flagged = opps.filter((o) => o.month >= ACTUAL_THRU && Math.abs(wtd(o)) > 0.25 * periodAbsNet);

  /* stage x product grid (weighted, future only) */
  const gridPU = PRODUCTS.map((p) => {
    const po = opps.filter((o) => o.productId === p.id && o.month >= ACTUAL_THRU);
    const stageVals = Object.keys(STAGES).map((st) => sum(po.filter((o) => o.stage === st).map(wtd)));
    const inSub = sum(po.filter((o) => STAGES[o.stage].kind === "in").map(wtd));
    const outSub = sum(po.filter((o) => STAGES[o.stage].kind === "out").map(wtd));
    return { p, stageVals, inSub, outSub, net: inSub + outSub };
  });

  const setOpp = (id, field, val) => setPipeline((prev) => prev.map((o) => o.id === id ? { ...o, [field]: field === "gross" || field === "month" ? Number(val) : val } : o));
  const addOpp = () => setPipeline((prev) => [...prev, { id: "PL" + (prev.length + 1 + "").padStart(2, "0") + "_" + Math.floor(Math.random() * 900 + 100), client: "New opportunity", productId: "EQ", channelId: "INST", vehicleId: "ISMA", regionId: "AMER", countryId: "US", month: 8, gross: 500, stage: "INT" }]);
  const removeOpp = (id) => setPipeline((prev) => prev.filter((o) => o.id !== id));

  return (
    <div>
      <SectionHead eyebrow="Component C · Both sides of the ledger" title="Pipeline"
        sub="The win funnel and the retention picture in one place — so a strong gross funnel can't hide heavy business at risk. Weighted net feeds the flows forecast; held constant across scenarios." />

      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 10, marginBottom: 16 }}>
        <StatCard label="Gross in funnel" value={fmtMM(grossIn)} color={C.navy} accent={C.navy} />
        <StatCard label="Gross at risk / lost" value={fmtMM(grossRisk)} color={C.amber} accent={C.amber} />
        <StatCard label="Weighted net pipeline" value={fmtSigned(netWtd)} color={netWtd >= 0 ? C.teal : C.amber} accent={C.gold} sub={`in ${fmtSigned(wtdIn)} · out ${fmtSigned(wtdOut)}`} />
        <StatCard label="Concentration flags" value={flagged.length} color={flagged.length ? C.amber : C.teal} accent={C.gold} sub=">25% of FY net flows" />
      </div>

      <div style={{ display: "flex", gap: 8, marginBottom: 14 }}>
        <Segmented options={[{ v: "funnel", l: "Funnel & coverage" }, { v: "retention", l: "Retention watch" }, { v: "ledger", l: "Opportunity ledger" }]} value={view} onChange={setView} />
      </div>

      {view === "funnel" && <>
        <Card style={{ marginBottom: 16 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
            <div style={{ fontSize: 15, fontWeight: 700 }}>Stage × product <span style={{ fontSize: 12, color: C.faint, fontWeight: 400 }}>— weighted $, future months</span></div>
            <div style={{ display: "flex", gap: 10, alignItems: "center", fontSize: 11, color: C.slate }}>
              {Object.entries(STAGES).map(([k, s]) => (
                <span key={k} style={{ display: "inline-flex", gap: 4, alignItems: "center" }}>{s.name.split(" ")[0]}
                  <input value={Math.round(stageConv[k] * 100)} onChange={(e) => setStageConv((p) => ({ ...p, [k]: clamp((parseFloat(e.target.value) || 0) / 100, 0, 1) }))}
                    style={{ width: 34, textAlign: "right", fontFamily: MONO, fontSize: 11, border: `1px solid ${C.line}`, borderRadius: 4, padding: "1px 3px" }} />%
                </span>
              ))}
            </div>
          </div>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead><tr><th style={{ ...thS, textAlign: "left" }}>Product</th>
              {Object.values(STAGES).map((s) => <th key={s.name} style={{ ...thS, textAlign: "right" }}>{s.name}</th>)}
              <th style={{ ...thS, textAlign: "right", color: C.teal }}>Inflow</th><th style={{ ...thS, textAlign: "right", color: C.amber }}>Outflow</th><th style={{ ...thS, textAlign: "right" }}>Net</th></tr></thead>
            <tbody>
              {gridPU.map(({ p, stageVals, inSub, outSub, net }) => (
                <tr key={p.id}>
                  <td style={{ ...tdS, fontWeight: 600 }}>{p.short}</td>
                  {stageVals.map((v, i) => <td key={i} style={{ ...tdS, textAlign: "right", fontFamily: MONO, color: v === 0 ? C.faint : v >= 0 ? C.teal : C.amber }}>{v === 0 ? "–" : fmtSigned(v)}</td>)}
                  <td style={{ ...tdS, textAlign: "right", fontFamily: MONO, fontWeight: 700, color: C.teal }}>{fmtSigned(inSub)}</td>
                  <td style={{ ...tdS, textAlign: "right", fontFamily: MONO, fontWeight: 700, color: C.amber }}>{fmtSigned(outSub)}</td>
                  <td style={{ ...tdS, textAlign: "right", fontFamily: MONO, fontWeight: 700, color: net >= 0 ? C.navy : C.amber }}>{fmtSigned(net)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
          <Card>
            <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 4 }}>Coverage to budget</div>
            <div style={{ fontSize: 12, color: C.slate, marginBottom: 10 }}>Are we covered to hit plan — net of business at risk?</div>
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead><tr>{["Product", "Gap to budget", "Net pipeline", "Status"].map((h, i) => <th key={h} style={{ ...thS, textAlign: i ? "right" : "left" }}>{h}</th>)}</tr></thead>
              <tbody>
                {byProduct.map(({ p, net, budgetNet, fyNet, fyBud, pipe }) => {
                  const fyPipe = sum(ctx.byProduct.find((x) => x.p.id === p.id).sub.flatMap((s) => s.pipe));
                  const exPipe = fyNet - fyPipe;
                  const gap = fyBud - exPipe;
                  const covered = fyNet >= fyBud;
                  return (
                    <tr key={p.id}>
                      <td style={{ ...tdS, fontWeight: 600 }}>{p.short}</td>
                      <td style={{ ...tdS, textAlign: "right", fontFamily: MONO, color: gap > 0 ? C.amber : C.teal }}>{fmtSigned(gap)}</td>
                      <td style={{ ...tdS, textAlign: "right", fontFamily: MONO, color: fyPipe >= 0 ? C.teal : C.amber }}>{fmtSigned(fyPipe)}</td>
                      <td style={{ ...tdS, textAlign: "right", fontWeight: 700, color: covered ? C.teal : C.amber }}>{covered ? "Covered" : "Short"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </Card>
          <Card>
            <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 10 }}>Weighted net by product</div>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={gridPU.map((g) => ({ name: g.p.short, In: g.inSub, Out: g.outSub }))} margin={{ top: 8, right: 8, left: 6, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke={C.line} />
                <XAxis dataKey="name" tick={{ fontSize: 10, fill: C.slate }} axisLine={{ stroke: C.line }} tickLine={false} />
                <YAxis tickFormatter={(v) => fmtMM(v)} tick={{ fontSize: 10, fill: C.faint, fontFamily: MONO }} axisLine={false} tickLine={false} width={56} />
                <Tooltip content={<ChartTip />} /><ReferenceLine y={0} stroke={C.slate} /><Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="In" stackId="a" fill={C.teal} isAnimationActive={false} />
                <Bar dataKey="Out" stackId="a" fill={C.amber} isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          </Card>
        </div>
      </>}

      {view === "retention" && (
        <Card>
          <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 4 }}>Retention watch</div>
          <div style={{ fontSize: 12, color: C.slate, marginBottom: 10 }}>Business at Risk + Lost–Not Withdrawn, ranked by weighted outflow — the defensive counterpart to the win funnel.</div>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead><tr>{["Client", "Product", "Region", "Stage", "Gross", "Weighted"].map((h, i) => <th key={h} style={{ ...thS, textAlign: i > 3 ? "right" : "left" }}>{h}</th>)}</tr></thead>
            <tbody>
              {opps.filter((o) => STAGES[o.stage].kind === "out").sort((a, b) => wtd(a) - wtd(b)).map((o) => (
                <tr key={o.id}>
                  <td style={tdS}>{o.client}</td><td style={tdS}>{PMAP[o.productId].short}</td>
                  <td style={tdS}>{REGIONS.find((r) => r.id === o.regionId).name}</td>
                  <td style={{ ...tdS, color: C.amber, fontWeight: 600 }}>{STAGES[o.stage].name}</td>
                  <td style={{ ...tdS, textAlign: "right", fontFamily: MONO }}>{fmtMM(o.gross)}</td>
                  <td style={{ ...tdS, textAlign: "right", fontFamily: MONO, color: C.amber, fontWeight: 700 }}>{fmtSigned(wtd(o))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      {view === "ledger" && (
        <Card>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
            <div style={{ fontSize: 15, fontWeight: 700 }}>Opportunity ledger <span style={{ fontSize: 12, color: C.faint, fontWeight: 400 }}>— editable</span></div>
            <button onClick={addOpp} style={{ fontSize: 12, fontWeight: 700, color: C.white, background: C.navy, border: "none", borderRadius: 7, padding: "7px 12px", cursor: "pointer" }}>+ Add opportunity</button>
          </div>
          <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 900 }}>
            <thead><tr>{["Client", "Product", "Region", "Chan", "Veh", "Stage", "Month", "Gross $mm", "Weighted", "", ""].map((h, i) => <th key={i} style={{ ...thS, textAlign: i >= 7 && i <= 8 ? "right" : "left" }}>{h}</th>)}</tr></thead>
            <tbody>
              {pipeline.map((o) => {
                const inAct = o.month < ACTUAL_THRU;
                return (
                  <tr key={o.id}>
                    <td style={tdS}><input value={o.client} onChange={(e) => setOpp(o.id, "client", e.target.value)} style={{ ...ledgerInput, width: 170 }} /></td>
                    <td style={tdS}><LedgerSel value={o.productId} onChange={(v) => setOpp(o.id, "productId", v)} opts={PRODUCTS.map((p) => [p.id, p.short])} /></td>
                    <td style={tdS}><LedgerSel value={o.regionId} onChange={(v) => setOpp(o.id, "regionId", v)} opts={REGIONS.map((r) => [r.id, r.name])} /></td>
                    <td style={tdS}><LedgerSel value={o.channelId} onChange={(v) => setOpp(o.id, "channelId", v)} opts={CHANNELS.map((c) => [c.id, c.name])} /></td>
                    <td style={tdS}><LedgerSel value={o.vehicleId} onChange={(v) => setOpp(o.id, "vehicleId", v)} opts={VEHICLES.map((v) => [v.id, v.id])} /></td>
                    <td style={tdS}><LedgerSel value={o.stage} onChange={(v) => setOpp(o.id, "stage", v)} opts={Object.entries(STAGES).map(([k, s]) => [k, s.name])} /></td>
                    <td style={tdS}><LedgerSel value={o.month} onChange={(v) => setOpp(o.id, "month", Number(v))} opts={MONTHS.map((m, i) => [i, m])} /></td>
                    <td style={{ ...tdS, textAlign: "right" }}><input value={o.gross} onChange={(e) => setOpp(o.id, "gross", e.target.value)} style={{ ...ledgerInput, width: 66, textAlign: "right", fontFamily: MONO }} /></td>
                    <td style={{ ...tdS, textAlign: "right", fontFamily: MONO, fontWeight: 700, color: wtd(o) >= 0 ? C.teal : C.amber }}>{fmtSigned(wtd(o))}</td>
                    <td style={tdS}>{inAct && <span style={{ fontSize: 9.5, fontWeight: 700, color: C.slate, background: C.panel2, padding: "2px 5px", borderRadius: 4 }}>IN ACTUALS</span>}</td>
                    <td style={tdS}><button onClick={() => removeOpp(o.id)} style={{ border: "none", background: "none", color: C.amber, cursor: "pointer", fontSize: 14, fontWeight: 700 }}>×</button></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          </div>
          <div style={{ fontSize: 11.5, color: C.slate, marginTop: 8 }}>Items in completed months are tagged “In actuals” — attribution only, never double-counted into the forecast.</div>
        </Card>
      )}
    </div>
  );
}
const ledgerInput = { fontFamily: SANS, fontSize: 12, border: `1px solid ${C.line}`, borderRadius: 5, padding: "3px 5px", color: C.ink };
function LedgerSel({ value, onChange, opts }) {
  return <select value={value} onChange={(e) => onChange(e.target.value)} style={{ fontFamily: SANS, fontSize: 11.5, border: `1px solid ${C.line}`, borderRadius: 5, padding: "3px 4px", background: C.white, cursor: "pointer" }}>
    {opts.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
  </select>;
}

/* ============================================================================
   KEEP vs. REPHASE  (Component A — Channel × Region, completed months)
============================================================================ */
function KeepRephase({ ctx }) {
  const { live, kr, keepRephase, setKeepRephase, isBudget } = ctx;
  if (isBudget) return <EmptyMode label="Keep / Rephase is hidden in Budget mode — switch to Reforecast or Flash." />;
  const toggle = (ch, r, m) => setKeepRephase((p) => ({ ...p, [`${ch}|${r}|${m}`]: !p[`${ch}|${r}|${m}`] }));
  const totalRephased = kr.totalRephased;

  return (
    <div>
      <SectionHead eyebrow="Component A · Timing" title="Keep vs. Rephase"
        sub="For each completed month, decide whether a variance vs budget is permanent (Keep — flows in full to FY) or timing only (Rephase — reversal straightlined across remaining forecast months, FY-neutral)." />

      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 10, marginBottom: 18 }}>
        <StatCard label="Total rephased variance" value={fmtSigned(totalRephased)} color={C.gold} accent={C.gold} sub="removed from FY as timing" />
        <StatCard label="Rephased month-cells" value={kr.chips.filter((c) => c.rephased).length} color={C.navy} accent={C.navy} sub="of 36 channel×region×month" />
        <StatCard label="Net FY impact of Keep/Rephase" value={fmtSigned(sum(Object.values(kr.adjByCR)))} color={C.ink} accent={C.gold} />
      </div>

      {CHANNELS.map((ch) => (
        <div key={ch.id} style={{ marginBottom: 14 }}>
          <div style={{ fontSize: 13, fontWeight: 700, color: C.navy, marginBottom: 8 }}>{ch.name}</div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 12 }}>
            {REGIONS.map((r) => {
              const crCells = live.filter((s) => s.channelId === ch.id && s.regionId === r.id);
              const fyNet = sum(crCells.map((s) => sum(s.net)));
              const adj = kr.adjByCR[`${ch.id}|${r.id}`] || 0;
              return (
                <Card key={r.id} pad={12}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
                    <span style={{ fontWeight: 700, fontSize: 13 }}>{r.name}</span>
                    <span style={{ fontSize: 11, color: C.slate }}>FY impact <Num size={12} color={fyNet + adj >= 0 ? C.teal : C.amber}>{fmtSigned(fyNet + adj)}</Num></span>
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 6, marginTop: 10 }}>
                    {[0,1,2,3,4,5].map((m) => {
                      const chip = kr.chips.find((c) => c.channelId === ch.id && c.regionId === r.id && c.month === m);
                      const reph = chip.rephased;
                      return (
                        <button key={m} onClick={() => toggle(ch.id, r.id, m)} style={{
                          textAlign: "left", cursor: "pointer", border: `1px solid ${reph ? C.gold : C.line}`,
                          background: reph ? C.gold3 : C.white, borderRadius: 7, padding: "6px 7px",
                        }}>
                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                            <span style={{ fontSize: 11, fontWeight: 700, color: C.ink }}>{MONTHS[m]}</span>
                            <span style={{ fontSize: 8.5, fontWeight: 800, letterSpacing: 0.4, color: reph ? C.gold : C.teal }}>{reph ? "REPHASE" : "KEEP"}</span>
                          </div>
                          <Num size={11} color={chip.variance >= 0 ? C.teal : C.amber}>{fmtSigned(chip.variance)}</Num>
                        </button>
                      );
                    })}
                  </div>
                </Card>
              );
            })}
          </div>
        </div>
      ))}
      <div style={{ fontSize: 12, color: C.slate, marginTop: 4 }}>Tap a month chip to toggle. Rephased variances (gold) are treated as timing and reversed across Jul–Dec proportional to forecast gross, netting FY impact to zero for that month.</div>
    </div>
  );
}
function EmptyMode({ label }) {
  return <div style={{ padding: 40, textAlign: "center", color: C.slate, fontSize: 14, background: C.white, border: `1px dashed ${C.line}`, borderRadius: 10 }}>{label}</div>;
}

/* ============================================================================
   SCENARIO BUILDER  (two independent levers: flows & market)
============================================================================ */
function Scenario({ ctx }) {
  const { A, scen, scenEnd, filters, marketScenario, setMarketScenario, flowSubMult, flowRedMult, setFlowSubMult, setFlowRedMult } = ctx;

  const comp = ["Bear", "Base", "Bull"].map((s) => {
    const sub = filterCells(scen[s], filters);
    const start = sum(sub.map((c) => c.startAUM));
    const flows = sum(sub.map((c) => sum(c.net)));
    const mkt = sum(sub.map((c) => sum(c.mkt)));
    return { s, start, flows, mkt, end: start + flows + mkt };
  });
  const swing = scenEnd.Bull - scenEnd.Bear;

  /* AUM trend stacked contributions (live) */
  let cf = 0, cm = 0;
  const trend = MONTHS.map((mo, m) => { cf += A.net[m]; cm += A.mkt[m]; return { name: mo, Base: A.startAUM, Flows: cf, Market: cm }; });

  const bridge = [
    { label: "Starting AUM", kind: "total", value: A.startAUM, color: C.navy },
    { label: "FY Net Flows", kind: "flow", value: A.fyNet, color: C.navy2 },
    { label: "FY Market", kind: "market", value: A.fyMkt, color: C.gold },
    { label: "Ending AUM", kind: "total", value: A.endingAUM, color: C.navy },
  ];

  return (
    <div>
      <SectionHead eyebrow="Two independent levers" title="Scenario Builder"
        sub="Flows and market are decoupled — stress one without the other (e.g. Base flows + Bear markets). Actuals and pipeline are never restated." />

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 16 }}>
        <Card>
          <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 10, color: C.navy }}>Lever A · Flow multipliers <span style={{ fontSize: 11, color: C.faint, fontWeight: 400 }}>(future months only)</span></div>
          <Slider label="Subscriptions" value={flowSubMult} onChange={setFlowSubMult} />
          <Slider label="Redemptions" value={flowRedMult} onChange={setFlowRedMult} />
          <div style={{ display: "flex", gap: 6, marginTop: 10 }}>
            {["Bear", "Base", "Bull"].map((s) => (
              <Chip key={s} active={false} color={C.navy} onClick={() => { setFlowSubMult(FLOW_PRESET[s].s); setFlowRedMult(FLOW_PRESET[s].r); }}>{s} preset</Chip>
            ))}
          </div>
        </Card>
        <Card>
          <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 10, color: C.gold }}>Lever B · Market return column</div>
          <Segmented options={["Bear", "Base", "Bull"]} value={marketScenario} onChange={setMarketScenario} color={C.gold} />
          <div style={{ fontSize: 12, color: C.slate, marginTop: 12 }}>Applies the selected return column to future months. Global Liquidity also carries a rate-environment flow linkage: <b>{marketScenario}</b> → GL flow multiplier ×{GL_RATE_FLOW_MULT[marketScenario].toFixed(2)} (risk-off → cash inflows).</div>
        </Card>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 16 }}>
        <Card>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 8 }}>
            <div style={{ fontSize: 15, fontWeight: 700 }}>Ending AUM — Bear / Base / Bull</div>
            <span style={{ fontSize: 12, color: C.slate }}>swing <Num color={C.navy}>{fmtSigned(swing)}</Num></span>
          </div>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={comp.map((c) => ({ name: c.s, Starting: c.start, Flows: c.flows, Market: c.mkt }))} margin={{ top: 8, right: 8, left: 6, bottom: 0 }}>
              <CartesianGrid vertical={false} stroke={C.line} />
              <XAxis dataKey="name" tick={{ fontSize: 12, fill: C.slate }} axisLine={{ stroke: C.line }} tickLine={false} />
              <YAxis tickFormatter={(v) => fmtMM(v)} tick={{ fontSize: 10, fill: C.faint, fontFamily: MONO }} axisLine={false} tickLine={false} width={60} />
              <Tooltip content={<ChartTip />} /><Legend wrapperStyle={{ fontSize: 11 }} />
              <Bar dataKey="Starting" stackId="a" fill={C.navy} isAnimationActive={false} />
              <Bar dataKey="Flows" stackId="a" fill={C.navy2} isAnimationActive={false} />
              <Bar dataKey="Market" stackId="a" fill={C.gold} radius={[3, 3, 0, 0]} isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
        </Card>
        <Card>
          <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 8 }}>FY AUM bridge <span style={{ fontSize: 12, color: C.faint, fontWeight: 400 }}>(live scenario)</span></div>
          <Waterfall steps={bridge} height={240} />
        </Card>
      </div>

      <Card>
        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
          <div style={{ fontSize: 15, fontWeight: 700 }}>AUM trend — flows and market as separate contributions</div>
          <BridgeLegend />
        </div>
        <ResponsiveContainer width="100%" height={260}>
          <AreaChart data={trend} margin={{ top: 8, right: 8, left: 6, bottom: 0 }}>
            <CartesianGrid vertical={false} stroke={C.line} />
            <XAxis dataKey="name" tick={{ fontSize: 11, fill: C.slate }} axisLine={{ stroke: C.line }} tickLine={false} />
            <YAxis tickFormatter={(v) => fmtMM(v)} tick={{ fontSize: 10, fill: C.faint, fontFamily: MONO }} axisLine={false} tickLine={false} width={62} domain={["auto", "auto"]} />
            <Tooltip content={<ChartTip />} />
            <Area dataKey="Base" stackId="1" stroke={C.navy} fill={C.navy} fillOpacity={0.9} name="Starting AUM" isAnimationActive={false} />
            <Area dataKey="Flows" stackId="1" stroke={C.navy2} fill={C.navy2} fillOpacity={0.8} name="Cumulative flows" isAnimationActive={false} />
            <Area dataKey="Market" stackId="1" stroke={C.gold} fill={C.gold} fillOpacity={0.8} name="Cumulative market" isAnimationActive={false} />
          </AreaChart>
        </ResponsiveContainer>
      </Card>
    </div>
  );
}
function Slider({ label, value, onChange }) {
  return (
    <div style={{ marginBottom: 12 }}>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12.5, marginBottom: 4 }}>
        <span style={{ color: C.slate, fontWeight: 600 }}>{label}</span>
        <Num size={13} color={C.navy}>×{value.toFixed(2)}</Num>
      </div>
      <input type="range" min={0.5} max={1.5} step={0.01} value={value} onChange={(e) => onChange(parseFloat(e.target.value))}
        style={{ width: "100%", accentColor: C.navy }} />
    </div>
  );
}

/* ============================================================================
   OC NARRATIVE  (auto-generated, defensible)
============================================================================ */
function Narrative({ ctx }) {
  const { A, byProduct, pipeline, stageConv, kr, fyRevenue, yoy, orgGrowthFY, scenEnd, filters, marketScenario, forecastBasis, planningMode } = ctx;
  const [copied, setCopied] = useState(false);

  const scopeName = [
    filters.regionId === "ALL" ? "all regions" : REGIONS.find((r) => r.id === filters.regionId).name,
    filters.channelId === "ALL" ? null : CHANNELS.find((c) => c.id === filters.channelId).name,
    filters.vehicleId === "ALL" ? null : VMAP[filters.vehicleId].name,
  ].filter(Boolean).join(" · ");

  const topProds = [...byProduct].filter((x) => Math.abs(x.fyNet) > 1).sort((a, b) => Math.abs(b.fyNet) - Math.abs(a.fyNet)).slice(0, 3);
  const wtd = (o) => o.gross * stageConv[o.stage] * STAGES[o.stage].sign;
  const opps = pipeline.filter((o) => o.month >= ACTUAL_THRU &&
    (filters.regionId === "ALL" || o.regionId === filters.regionId) &&
    (filters.channelId === "ALL" || o.channelId === filters.channelId));
  const largest = [...opps].sort((a, b) => Math.abs(b.gross * stageConv[b.stage]) - Math.abs(a.gross * stageConv[a.stage]))[0];
  const netPipe = sum(opps.map(wtd));
  const atRisk = sum(opps.filter((o) => STAGES[o.stage].kind === "out").map(wtd));
  const aumChange = A.endingAUM - A.startAUM;
  const flowShare = Math.abs(A.fyNet) / (Math.abs(A.fyNet) + Math.abs(A.fyMkt) || 1);

  const P = [];
  P.push(`FY2026 ${planningMode} — ${scopeName || "firmwide"}${planningMode !== "Budget" ? ` (${forecastBasis} basis, ${marketScenario} markets)` : ""}.`);
  P.push(`Net flows are forecast at ${fmtSigned(A.fyNet)} for the full year, ${A.fyNet >= 0 ? "a net-positive" : "a net-negative"} organic story representing ${fmtPct(orgGrowthFY)} organic growth on beginning AUM and ${fmtPct(yoy)} versus prior year. Flows-only — market performance is reported separately.`);
  P.push(`Of the ${fmtSigned(aumChange)} projected AUM change, ${fmtSigned(A.fyNet)} (${Math.round(flowShare * 100)}%) is flows and ${fmtSigned(A.fyMkt)} is markets — so this is ${flowShare >= 0.5 ? "primarily a flows story" : "primarily a markets story"}. Ending AUM lands at ${fmtMM(A.endingAUM)}.`);
  if (topProds.length) P.push(`Top drivers: ${topProds.map((x) => `${x.p.short} ${fmtSigned(x.fyNet)}`).join("; ")}.`);
  if (largest) P.push(`Largest pipeline opportunity is ${largest.client} (${PMAP[largest.productId].short}, ${STAGES[largest.stage].name}) at ${fmtMM(largest.gross)} gross / ${fmtSigned(wtd(largest))} weighted. Net weighted pipeline is ${fmtSigned(netPipe)}, against total business at risk / lost of ${fmtSigned(atRisk)} (weighted).`);
  if (Math.abs(kr.totalRephased) > 1) P.push(`Keep/Rephase: ${fmtSigned(kr.totalRephased)} of YTD variance is treated as timing and rephased across the forecast, FY-neutral.`);
  P.push(`Revenue impact of net flows is ${fmtSigned(fyRevenue, 1)} at current fee assumptions. The Bear-to-Bull ending-AUM range is ${fmtMM(scenEnd.Bear)} to ${fmtMM(scenEnd.Bull)}, a swing of ${fmtSigned(scenEnd.Bull - scenEnd.Bear)}.`);
  const text = P.join("\n\n");

  const copy = async () => { try { await navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch (e) {} };

  return (
    <div>
      <SectionHead eyebrow="Output · OC-ready" title="Auto-Narrative"
        sub="Regenerates from the live inputs every cycle. Update inputs, not logic."
        right={<button onClick={copy} style={{ fontSize: 12, fontWeight: 700, color: C.white, background: copied ? C.teal : C.navy, border: "none", borderRadius: 8, padding: "9px 16px", cursor: "pointer" }}>{copied ? "Copied ✓" : "Copy narrative"}</button>} />
      <Card pad={22}>
        {P.map((para, i) => <p key={i} style={{ fontSize: 14.5, lineHeight: 1.6, color: C.ink, margin: i === 0 ? "0 0 14px" : "0 0 14px" }}>{i === 0 ? <b>{para}</b> : para}</p>)}
      </Card>
    </div>
  );
}

/* ============================================================================
   ASSUMPTIONS PANEL
============================================================================ */
function Assumptions({ ctx }) {
  const { returnMatrix, stageConv, feeBps, setFeeBps, countryMix, setCountryMix } = ctx;
  return (
    <div>
      <SectionHead eyebrow="Output · Transparency" title="Assumptions"
        sub="Every seed and rate that drives the model, surfaced and editable. Nothing is hidden in code." />

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
        <Card>
          <div style={aH}>Annualized return matrix</div>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead><tr><th style={{ ...thS, textAlign: "left" }}>Product</th>{["Bear", "Base", "Bull"].map((s) => <th key={s} style={{ ...thS, textAlign: "right" }}>{s}</th>)}</tr></thead>
            <tbody>{PRODUCTS.map((p) => <tr key={p.id}><td style={{ ...tdS, fontWeight: 600 }}>{p.short}</td>{["Bear", "Base", "Bull"].map((s) => <td key={s} style={{ ...tdS, textAlign: "right", fontFamily: MONO }}>{fmtPct(returnMatrix[p.id][s])}</td>)}</tr>)}</tbody>
          </table>
          <div style={aNote}>Global Liquidity is yield accrual (policy-rate path), not market beta — inverted so risk-off implies higher accrual.</div>
        </Card>

        <Card>
          <div style={aH}>Stage conversion rates</div>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead><tr>{["Stage", "Direction", "Conversion"].map((h, i) => <th key={h} style={{ ...thS, textAlign: i === 2 ? "right" : "left" }}>{h}</th>)}</tr></thead>
            <tbody>{Object.entries(STAGES).map(([k, s]) => <tr key={k}><td style={tdS}>{s.name}</td><td style={{ ...tdS, color: s.kind === "in" ? C.teal : C.amber, fontWeight: 600 }}>{s.kind === "in" ? "Inflow +" : "Outflow −"}</td><td style={{ ...tdS, textAlign: "right", fontFamily: MONO }}>{Math.round(stageConv[k] * 100)}%</td></tr>)}</tbody>
          </table>
          <div style={aNote}>Weighted = gross × conversion, signed by direction. Awarded–Not Funded / Lost–Not Withdrawn are the near-certain timing bookends tied to Keep/Rephase.</div>
        </Card>

        <Card>
          <div style={aH}>Fee assumptions <span style={{ fontSize: 11, color: C.faint, fontWeight: 400 }}>(bps · editable)</span></div>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <tbody>{PRODUCTS.map((p) => <tr key={p.id}><td style={{ ...tdS, fontWeight: 600 }}>{p.short}</td><td style={{ ...tdS, textAlign: "right" }}>
              <input value={feeBps[p.id]} onChange={(e) => setFeeBps((prev) => ({ ...prev, [p.id]: parseFloat(e.target.value) || 0 }))} style={{ width: 54, textAlign: "right", fontFamily: MONO, fontSize: 12, border: `1px solid ${C.line}`, borderRadius: 5, padding: "3px 5px" }} /> bps
            </td></tr>)}</tbody>
          </table>
          <div style={aNote}>Revenue impact = FY net flows × fee bps. Global Liquidity carries the thinnest fee (13 bps) but the largest book.</div>
        </Card>

        <Card>
          <div style={aH}>Global Liquidity yield &amp; rate-flow linkage</div>
          <div style={{ fontSize: 13, color: C.slate, lineHeight: 1.6 }}>
            GL market row = assumed policy-rate accrual (Bear 4.5% / Base 4.0% / Bull 3.5%). A separate rate-environment assumption applies a <b>flow</b> multiplier to GL in the flows engine: held/rising rates (Bear) → cash inflows (×{GL_RATE_FLOW_MULT.Bear}); falling rates (Bull) → deployment out of MMFs (×{GL_RATE_FLOW_MULT.Bull}). This is the one deliberate market→flow link; all other flows are decoupled from markets.
          </div>
        </Card>

        <Card style={{ gridColumn: "1 / -1" }}>
          <div style={aH}>Country mixes <span style={{ fontSize: 11, color: C.faint, fontWeight: 400 }}>(allocation layer · editable · region views = region numbers × mix)</span></div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 18 }}>
            {REGIONS.map((r) => {
              const mixSum = sum(Object.values(countryMix[r.id]));
              return (
                <div key={r.id}>
                  <div style={{ fontSize: 12.5, fontWeight: 700, color: C.navy, marginBottom: 4 }}>{r.name} <span style={{ fontSize: 10.5, color: Math.abs(mixSum - 1) < 0.005 ? C.teal : C.amber, fontWeight: 600 }}>Σ {Math.round(mixSum * 100)}%</span></div>
                  {COUNTRIES[r.id].map((c) => (
                    <div key={c.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "2px 0" }}>
                      <span style={{ fontSize: 12, color: C.slate }}>{c.name}</span>
                      <span><input value={Math.round((countryMix[r.id][c.id] || 0) * 100)} onChange={(e) => setCountryMix((prev) => ({ ...prev, [r.id]: { ...prev[r.id], [c.id]: (parseFloat(e.target.value) || 0) / 100 } }))} style={{ width: 42, textAlign: "right", fontFamily: MONO, fontSize: 12, border: `1px solid ${C.line}`, borderRadius: 5, padding: "2px 4px" }} />%</span>
                    </div>
                  ))}
                </div>
              );
            })}
          </div>
        </Card>

        <Card style={{ gridColumn: "1 / -1" }}>
          <div style={aH}>Seed &amp; flows-vs-market logic</div>
          <div style={{ fontSize: 13, color: C.slate, lineHeight: 1.7 }}>
            Starting AUM ≈ $1.0tn (Global Liquidity 40%, FI 22%, Equities 20%, Multi-Asset 11%, Alternatives 7%); regions Americas 55% / EMEA 30% / APAC 15%, APAC seeded fastest-growing on flows.
            Jan–Jun actuals embed: institutional cash inflows to Global Liquidity in a held-rates environment; MF→ETF rotation in Equities & FI; EMEA Fixed Income redemption pressure in Q2; broad APAC strength; Alternatives ETF momentum. Actuals carry variance vs budget — that gap is what Keep/Rephase acts on.
            YTD market applies the Base return column to actuals so the current-state bridge shows a realistic markets contribution distinct from flows. Forecast months apply the selected scenario column. Flows and market are computed as two independent components and only reconciled in the labeled AUM bridge and trend — never blended into the flows number.
          </div>
        </Card>
      </div>
    </div>
  );
}
const aH = { fontSize: 14, fontWeight: 700, marginBottom: 10, color: C.ink };
const aNote = { fontSize: 11.5, color: C.slate, marginTop: 8, lineHeight: 1.5 };
