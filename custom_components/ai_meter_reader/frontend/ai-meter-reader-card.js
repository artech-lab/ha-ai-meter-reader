/*
 * AI Meter Reader Card for Home Assistant
 * https://github.com/artech-lab/ha-ai-meter-reader
 *
 * Dashboard card bundled with the AI Meter Reader integration, which serves
 * and loads it automatically (no dashboard resource needed). It only displays
 * what the integration computes: the accepted reading as a meter counter, the
 * consumption of today and yesterday, the hourly consumption of the last
 * 24 hours, the frame the AI read and the result of the last reading.
 * Every entity is discovered from the device of the configured reading sensor.
 * The wheels of the counter can be turned to correct the reading: the card
 * then calls the ai_meter_reader.set_reading action, it computes nothing.
 *
 * One dependency-free file, no build step. Localized: English and Italian.
 *
 * Copyright (C) 2026 The ha-ai-meter-reader contributors
 *
 * This program is free software: you can redistribute it and/or modify it
 * under the terms of the GNU General Public License as published by the Free
 * Software Foundation, either version 3 of the License, or (at your option)
 * any later version. This program is distributed in the hope that it will be
 * useful, but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the GNU General
 * Public License for more details: <https://www.gnu.org/licenses/>.
 *
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

// The integration appends its manifest version to the URL of this module.
const CARD_VERSION = new URL(import.meta.url).searchParams.get("v") || "dev";
const CARD_TAG = "ai-meter-reader-card";
const EDITOR_TAG = "ai-meter-reader-card-editor";
const INTEGRATION = "ai_meter_reader";

const STRINGS = {
  en: {
    card_name: "AI Meter Reader",
    card_description:
      "Water, gas or energy meter read by AI: counter, daily consumption, hourly chart, last frame and reading result.",
    default_title: "Meter",
    r_accepted: "Accepted",
    r_unconfirmed: "Waiting for confirmation",
    r_decrease: "Rejected: lower than the reading",
    r_implausible: "Rejected: implausible jump",
    r_unreadable: "Not readable",
    r_wrong_digits: "Rejected: too many digits",
    r_error: "Error",
    r_corrected: "Set by hand",
    never: "never read",
    just_now: "just now",
    min_ago: "{n} min ago",
    h_ago: "{n} h ago",
    d_ago: "{n} d ago",
    read: "read {v}",
    reading_now: "reading now…",
    problem: "Problem",
    paused: "Paused",
    today: "Today",
    yesterday: "Yesterday",
    last_24h: "Last 24 h",
    per_hour: "per hour",
    peak: "peak {v}",
    no_data: "no data yet",
    frame: "Last frame",
    digits_read: "read {v}",
    to_confirm: "to confirm: {v}",
    confidence: "Confidence",
    read_now: "Read the meter now",
    reading: "Reading…",
    auto_on: "Automatic reading: on",
    auto_off: "Automatic reading: off",
    no_entity: "Select the reading sensor of an AI Meter Reader device.",
    edit_title: "Turn the wheels to correct the reading",
    edit_hint: "Turn the wheels to the reading of the meter",
    edit_lower: "Lower than the current reading",
    cancel: "Cancel",
    set_value: "Set {v}",
    set_failed: "Not set: {e}",
    // editor
    e_entity: "Reading sensor",
    e_name: "Title",
    e_show_counter: "Show counter",
    e_show_consumption: "Show consumption",
    e_show_chart: "Show hourly chart",
    e_show_frame: "Show last frame",
    e_show_result: "Show last result",
    e_show_buttons: "Show buttons"
  },
  it: {
    card_name: "AI Meter Reader",
    card_description:
      "Contatore di acqua, gas o energia letto dall'AI: totalizzatore, consumo giornaliero, grafico orario, ultimo fotogramma ed esito.",
    default_title: "Contatore",
    r_accepted: "Accettata",
    r_unconfirmed: "In attesa di conferma",
    r_decrease: "Scartata: inferiore alla lettura",
    r_implausible: "Scartata: salto non plausibile",
    r_unreadable: "Non leggibile",
    r_wrong_digits: "Scartata: troppe cifre",
    r_error: "Errore",
    r_corrected: "Impostata a mano",
    never: "mai letto",
    just_now: "ora",
    min_ago: "{n} min fa",
    h_ago: "{n} h fa",
    d_ago: "{n} g fa",
    read: "letto {v}",
    reading_now: "lettura in corso…",
    problem: "Problema",
    paused: "In pausa",
    today: "Oggi",
    yesterday: "Ieri",
    last_24h: "Ultime 24 h",
    per_hour: "all'ora",
    peak: "picco {v}",
    no_data: "ancora nessun dato",
    frame: "Ultimo fotogramma",
    digits_read: "letto {v}",
    to_confirm: "da confermare: {v}",
    confidence: "Affidabilità",
    read_now: "Leggi subito il contatore",
    reading: "Lettura in corso…",
    auto_on: "Lettura automatica: attiva",
    auto_off: "Lettura automatica: disattivata",
    no_entity: "Seleziona il sensore di lettura di un dispositivo AI Meter Reader.",
    edit_title: "Gira le rotelle per correggere la lettura",
    edit_hint: "Gira le rotelle fino alla lettura del contatore",
    edit_lower: "Inferiore alla lettura attuale",
    cancel: "Annulla",
    set_value: "Imposta {v}",
    set_failed: "Non impostata: {e}",
    e_entity: "Sensore di lettura",
    e_name: "Titolo",
    e_show_counter: "Mostra totalizzatore",
    e_show_consumption: "Mostra consumi",
    e_show_chart: "Mostra grafico orario",
    e_show_frame: "Mostra ultimo fotogramma",
    e_show_result: "Mostra ultimo esito",
    e_show_buttons: "Mostra pulsanti"
  }
};

function langOf(hass) {
  const l = (hass && ((hass.locale && hass.locale.language) || hass.language)) ||
    (typeof navigator !== "undefined" ? navigator.language : "en");
  return String(l || "en").toLowerCase().split("-")[0];
}

function t(hass, key, vars) {
  const table = STRINGS[langOf(hass)] || STRINGS.en;
  let s = table[key] != null ? table[key] : (STRINGS.en[key] != null ? STRINGS.en[key] : key);
  if (vars) for (const k of Object.keys(vars)) s = s.replace("{" + k + "}", vars[k]);
  return s;
}

/* Maps the integration's translation keys to the card's internal roles. */
const SIBLINGS = {
  last_result: "result",
  confidence: "confidence",
  last_read: "last",
  value_read: "value_read",
  problem: "problem",
  reading_in_progress: "busy",
  read_now: "button",
  last_frame: "frame",
  automatic_reading: "auto",
  max_increase: "max_increase"
};

const TYPES = {
  water: { icon: "mdi:water", color: "var(--blue-color, #2196f3)" },
  gas: { icon: "mdi:fire", color: "var(--orange-color, #ff9800)" },
  energy: { icon: "mdi:flash", color: "var(--amber-color, #ffc107)" }
};
const RESULTS = {
  accepted: { icon: "mdi:check-circle", color: "var(--success-color, #4caf50)" },
  unconfirmed: { icon: "mdi:timer-sand", color: "var(--warning-color, #ff9800)" },
  decrease: { icon: "mdi:arrow-down-bold-circle", color: "var(--warning-color, #ff9800)" },
  implausible: { icon: "mdi:alert-octagon", color: "var(--error-color, #f44336)" },
  unreadable: { icon: "mdi:eye-off", color: "var(--warning-color, #ff9800)" },
  wrong_digits: { icon: "mdi:numeric-positive-1", color: "var(--warning-color, #ff9800)" },
  error: { icon: "mdi:alert-circle", color: "var(--error-color, #f44336)" },
  corrected: { icon: "mdi:pencil-circle", color: "var(--info-color, #2196f3)" }
};
const DASH = "–";
const MID = "·";
const UNAVAILABLE = ["unavailable", "unknown"];
const HOUR = 36e5;
const DRAG_STEP = 14; // pixels of vertical drag per digit
// Markup is only ever built with the html`` tag: every interpolated value is escaped unless it is
// itself the result of html`` (or of raw(), kept for the static stylesheet). Text that comes from
// Home Assistant (units, states, names) is set with textContent wherever the markup is fixed.
// tests/test_consistency.py checks that every innerHTML assignment goes through html``.
class Html {
  constructor(s) { this.s = s; }
  toString() { return this.s; }
}
const ESC = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
const part = (v) => v instanceof Html ? v.s : Array.isArray(v) ? v.map(part).join("") :
  String(v).replace(/[&<>"']/g, (ch) => ESC[ch]);
const html = (strings, ...vals) => new Html(strings.reduce((out, s, i) => out + s + (i < vals.length ? part(vals[i]) : ""), ""));
const raw = (s) => new Html(String(s));
const CHEVRON = (d) => html`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
const UP = CHEVRON("M7.41,15.41L12,10.83L16.59,15.41L18,14L12,8L6,14L7.41,15.41Z");
const DOWN = CHEVRON("M7.41,8.58L12,13.17L16.59,8.58L18,10L12,16L6,10L7.41,8.58Z");

function findReadingEntity(hass) {
  const reg = (hass && hass.entities) || {};
  for (const id of Object.keys(reg)) {
    const e = reg[id];
    if (e && e.platform === INTEGRATION && e.translation_key === "reading") return id;
  }
  return null;
}

function discoverSiblings(hass, readingEntity) {
  const out = {};
  const reg = (hass && hass.entities) || {};
  const me = reg[readingEntity];
  if (!me || !me.device_id) return out;
  for (const id of Object.keys(reg)) {
    const e = reg[id];
    if (!e || e.device_id !== me.device_id || e.platform !== INTEGRATION) continue;
    const role = SIBLINGS[e.translation_key];
    if (role) out[role] = id;
  }
  return out;
}

async function ensureHaForm() {
  if (customElements.get("ha-form")) return;
  try {
    const helpers = await window.loadCardHelpers();
    const card = await helpers.createCardElement({ type: "entities", entities: [] });
    if (card && card.constructor && card.constructor.getConfigElement) await card.constructor.getConfigElement();
  } catch (e) {
    /* ha-form will be loaded by the edit dialog */
  }
}

/* Value of a step series at time ts: the last point at or before it. */
function valueAt(pts, ts) {
  let v = null;
  for (const p of pts) {
    if (p[0] > ts) break;
    v = p[1];
  }
  return v === null && pts.length ? pts[0][1] : v;
}

function consumption(pts, from, to) {
  if (!pts.length || pts[pts.length - 1][0] < from) return null;
  const a = valueAt(pts, from), b = valueAt(pts, to);
  return a === null || b === null ? null : Math.max(0, b - a);
}

const DEFAULTS = {
  show_counter: true,
  show_consumption: true,
  show_chart: true,
  show_frame: true,
  show_result: true,
  show_buttons: true
};

const STYLE = `
:host{display:block}
ha-card{padding:12px 16px 14px;box-sizing:border-box;height:100%}
.head{display:flex;align-items:center;gap:12px;cursor:pointer}
.iconwrap{width:40px;height:40px;min-width:40px;border-radius:50%;display:flex;align-items:center;justify-content:center}
.iconwrap ha-icon{--mdc-icon-size:22px}
.iconwrap.pulse{animation:mrpulse 1.6s ease-in-out infinite}
@keyframes mrpulse{0%,100%{box-shadow:0 0 0 0 color-mix(in srgb,var(--mr-color,#2196f3) 35%,transparent)}50%{box-shadow:0 0 0 8px transparent}}
.titles{flex:1;min-width:0}
.name{font-size:14px;font-weight:500;color:var(--primary-text-color);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sub{font-size:12px;color:var(--secondary-text-color);margin-top:1px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sub b{font-weight:500}
.chips{display:flex;gap:6px}
.chip{font-size:11px;font-weight:500;padding:3px 8px;border-radius:10px;white-space:nowrap}
.chip.bad{background:color-mix(in srgb,var(--error-color,#f44336) 15%,transparent);color:var(--error-color,#f44336)}
.chip.idle{background:var(--secondary-background-color);color:var(--secondary-text-color)}
.counter{margin-top:14px;display:flex;align-items:center;justify-content:center;gap:10px;cursor:pointer}
.counter.editing{cursor:default}
.wheels{--wh:42px;display:flex;gap:5px;padding:6px;border-radius:12px;background:#1b1e23;border:1px solid rgba(255,255,255,.06);box-shadow:inset 0 1px 4px rgba(0,0,0,.6),0 1px 2px rgba(0,0,0,.25)}
.wcol{display:flex;flex-direction:column;align-items:center;gap:3px}
.wheel{position:relative;width:30px;height:var(--wh);border-radius:7px;overflow:hidden;outline:none;font:700 24px/1 "Roboto Mono","SF Mono",Menlo,Consolas,monospace;color:#f5f5f5;background:linear-gradient(#30353d,#454b55 48%,#30353d);box-shadow:inset 0 1px 0 rgba(255,255,255,.07)}
.wheel::after{content:"";position:absolute;inset:0;pointer-events:none;background:linear-gradient(rgba(0,0,0,.38),transparent 28%,transparent 72%,rgba(0,0,0,.38))}
.wheel.dec{color:#fff;background:linear-gradient(#8e1b1b,#c62828 48%,#8e1b1b)}
.wheel.empty .strip{visibility:hidden}
.strip{display:flex;flex-direction:column;transition:transform .25s cubic-bezier(.25,.8,.35,1);will-change:transform}
.strip span{height:var(--wh);min-height:var(--wh);display:flex;align-items:center;justify-content:center}
.arr{display:none;border:none;background:none;padding:0;width:30px;height:16px;cursor:pointer;color:rgba(255,255,255,.55);border-radius:4px}
.arr svg{width:18px;height:18px;fill:currentColor;display:block;margin:-1px auto 0}
.arr:hover{color:#fff;background:rgba(255,255,255,.08)}
.editing .arr{display:block}
.editing .wheel{cursor:ns-resize;touch-action:none}
.editing .wheel:hover,.editing .wheel:focus-visible,.editing .wheel.drag{box-shadow:0 0 0 2px var(--mr-color,#2196f3)}
.unit{font-size:16px;font-weight:500;color:var(--mr-color,var(--secondary-text-color))}
.pencil{--mdc-icon-size:16px;color:var(--secondary-text-color);opacity:.55}
.counter:hover .pencil{opacity:1}
.editing .pencil{display:none!important}
.editbar{margin-top:10px;display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.ehint{flex:1;min-width:140px;font-size:12px;color:var(--secondary-text-color)}
.ehint.lower{color:var(--warning-color,#ff9800)}
.tbtn{border:none;cursor:pointer;font-family:inherit;font-size:13px;font-weight:500;line-height:1;padding:8px 14px;border-radius:18px;color:var(--primary-text-color);background:color-mix(in srgb,var(--primary-text-color) 8%,transparent)}
.tbtn:hover{background:color-mix(in srgb,var(--primary-text-color) 14%,transparent)}
.tbtn.ok{color:#fff;background:var(--mr-color,var(--primary-color))}
.tbtn.ok:hover{filter:brightness(1.1)}
.tbtn[disabled]{opacity:.4;cursor:default;pointer-events:none}
.stats{margin-top:14px;display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
.stat{padding:10px 12px 11px;border-radius:16px;min-width:0;background:color-mix(in srgb,var(--primary-text-color) 5%,transparent);border:1px solid color-mix(in srgb,var(--primary-text-color) 4%,transparent)}
.slabel{display:flex;align-items:center;gap:5px;font-size:13px;font-weight:500;color:var(--mr-color,var(--secondary-text-color));white-space:nowrap;overflow:hidden}
.slabel ha-icon{--mdc-icon-size:17px;flex:none}
.slabel span{overflow:hidden;text-overflow:ellipsis}
.sval{font-size:22px;font-weight:700;line-height:1.15;color:var(--primary-text-color);margin-top:6px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-variant-numeric:tabular-nums}
.sval small{font-size:14px;font-weight:500;color:var(--mr-color,var(--secondary-text-color));margin-left:4px}
@media (prefers-reduced-motion:reduce){.strip{transition:none}}
.chart{margin-top:12px;cursor:pointer}
.chartcap{display:flex;justify-content:space-between;font-size:11px;color:var(--secondary-text-color);margin-bottom:4px}
.plot{display:grid;grid-template-columns:auto 1fr;column-gap:6px;padding-top:6px}
.yax{position:relative;height:54px;min-width:14px}
.yax span,.xax span{position:absolute;font-size:10px;line-height:1;color:var(--secondary-text-color);white-space:nowrap;font-variant-numeric:tabular-nums}
.yax span{right:0;transform:translateY(-50%)}
.yax i{display:block;visibility:hidden;height:0;font-size:10px;font-style:normal;white-space:nowrap;font-variant-numeric:tabular-nums}
.bars{height:54px}
.bars svg{width:100%;height:100%;display:block;overflow:visible}
.xax{position:relative;grid-column:2;height:14px;margin-top:4px}
.xax span{top:0;transform:translateX(-50%)}
.frame{position:relative;margin-top:12px;cursor:pointer}
.frame img{display:block;width:100%;max-height:150px;object-fit:cover;border-radius:12px;background:var(--secondary-background-color)}
.frame.expand img{max-height:none;object-fit:contain}
.cap{position:absolute;left:8px;bottom:8px;font-size:11px;font-weight:500;padding:3px 8px;border-radius:10px;color:#fff;background:rgba(0,0,0,.55)}
.result{margin-top:12px;display:flex;align-items:center;gap:8px;font-size:13px;cursor:pointer;color:var(--primary-text-color)}
.result ha-icon{--mdc-icon-size:18px}
.result .rtxt{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.result .rsub{color:var(--secondary-text-color);font-size:12px}
.foot{margin-top:12px;display:flex;align-items:center;gap:6px}
.conf{display:flex;align-items:center;gap:8px;cursor:pointer;flex:1;min-width:0}
.conflabel{font-size:12px;color:var(--secondary-text-color)}
.dots{display:flex;gap:3px}
.dot{width:7px;height:7px;border-radius:50%;background:var(--divider-color)}
.dot.on{background:var(--primary-color)}
.confval{font-size:12px;color:var(--secondary-text-color);font-variant-numeric:tabular-nums}
.rbtn{border:none;background:none;cursor:pointer;padding:6px;border-radius:50%;color:var(--secondary-text-color);display:flex}
.rbtn:hover{background:var(--secondary-background-color)}
.rbtn ha-icon{--mdc-icon-size:18px;display:block;width:18px;height:18px;line-height:0}
.rbtn.spin ha-icon{animation:mrrot 1s linear infinite;transform-origin:50% 50%}
.rbtn.on{color:var(--primary-color);background:color-mix(in srgb,var(--primary-color) 14%,transparent)}
.rbtn[disabled]{opacity:.4;cursor:default;pointer-events:none}
@keyframes mrrot{to{transform:rotate(360deg)}}
.warn{font-size:12px;color:var(--error-color,#f44336);margin-top:8px}
[hidden]{display:none!important}
`;

class AiMeterReaderCard extends HTMLElement {
  static getStubConfig(hass) {
    return { entity: findReadingEntity(hass) || "" };
  }

  static async getConfigElement() {
    await ensureHaForm();
    return document.createElement(EDITOR_TAG);
  }

  setConfig(config) {
    if (!config) throw new Error("Invalid configuration");
    this._cfg = Object.assign({}, DEFAULTS, config, { entity: config.entity || "" });
    this._built = false;
    this._lastSig = null;
    this._hist = null;
    this._histAt = 0;
    if (this._hass) {
      this._build();
      this._refresh();
    }
  }

  set hass(hass) {
    this._hass = hass;
    if (!this._cfg) return;
    if (!this._built) this._build();
    this._refresh();
  }

  getCardSize() {
    return this._cfg && this._cfg.show_frame ? 8 : 5;
  }

  getGridOptions() {
    return { columns: 12, rows: "auto", min_columns: 6 };
  }

  _t(key, vars) {
    return t(this._hass, key, vars);
  }

  _ents() {
    return this._cfg.entity ? discoverSiblings(this._hass, this._cfg.entity) : {};
  }

  _more(id) {
    if (id) this.dispatchEvent(new CustomEvent("hass-more-info", { detail: { entityId: id }, bubbles: true, composed: true }));
  }

  _st(id) {
    return (this._hass && id && this._hass.states[id]) || null;
  }

  _num(id) {
    const s = this._st(id);
    const v = s ? parseFloat(s.state) : NaN;
    return isNaN(v) ? null : v;
  }

  _fmt(v, decimals) {
    if (v === null || v === undefined || !isFinite(v)) return DASH;
    const locale = (this._hass && this._hass.locale && this._hass.locale.language) || langOf(this._hass);
    try {
      return new Intl.NumberFormat(locale, { minimumFractionDigits: decimals, maximumFractionDigits: decimals }).format(v);
    } catch (e) {
      return v.toFixed(decimals);
    }
  }

  /* Consumption figures: fewer decimals as the number grows (412 L, 12.3 m³, 0.412 m³). */
  _fmtUse(v, decimals) {
    if (v === null || v === undefined) return DASH;
    return this._fmt(v, v >= 100 ? 0 : v >= 10 ? Math.min(decimals, 1) : Math.min(decimals, 3));
  }

  _rel(ts) {
    if (!ts || UNAVAILABLE.includes(ts)) return this._t("never");
    const e = (Date.now() - new Date(ts).getTime()) / 1e3;
    if (!isFinite(e)) return this._t("never");
    if (e < 60) return this._t("just_now");
    if (e < 3600) return this._t("min_ago", { n: Math.floor(e / 60) });
    if (e < 86400) return this._t("h_ago", { n: Math.floor(e / 3600) });
    return this._t("d_ago", { n: Math.floor(e / 86400) });
  }

  _build() {
    if (!this.shadowRoot) this.attachShadow({ mode: "open" });
    const dots = Array.from({ length: 10 }, () => html`<div class="dot"></div>`);
    const stat = (key, icon) => html`<div class="stat">
      <div class="slabel"><ha-icon icon="${icon}"></ha-icon><span id="l_${key}"></span></div>
      <div class="sval"><span id="v_${key}">${DASH}</span><small id="u_${key}"></small></div></div>`;
    const xlabels = Array.from({ length: 4 }, () => html`<span hidden></span>`);
    this.shadowRoot.innerHTML = html`<style>${raw(STYLE)}</style>
      <ha-card>
        <div class="head" id="head">
          <div class="iconwrap" id="iconwrap"><ha-icon id="icon" icon="mdi:counter"></ha-icon></div>
          <div class="titles"><div class="name" id="name"></div><div class="sub" id="sub"><b id="subv"></b><span id="subsep"></span><span id="subt"></span></div></div>
          <div class="chips"><div class="chip idle" id="paused" hidden></div><div class="chip bad" id="problem" hidden></div></div>
        </div>
        <div class="counter" id="counter" hidden>
          <div class="wheels" id="wheels"></div><span class="unit" id="unit"></span>
          <ha-icon class="pencil" icon="mdi:pencil"></ha-icon>
        </div>
        <div class="editbar" id="editbar" hidden>
          <span class="ehint" id="ehint"></span>
          <button class="tbtn" id="ecancel"></button>
          <button class="tbtn ok" id="eok"></button>
        </div>
        <div class="stats" id="stats" hidden>
          ${stat("today", "mdi:calendar-today")}
          ${stat("yesterday", "mdi:calendar-arrow-left")}
          ${stat("24h", "mdi:history")}
        </div>
        <div class="chart" id="chart" hidden>
          <div class="chartcap"><span id="chartl"></span><span id="chartr"></span></div>
          <div class="plot"><div class="yax" id="yax"><i id="ytop"></i><span id="y0" style="top:0%"></span><span id="y50" style="top:50%"></span><span id="y100" style="top:100%"></span></div><div class="bars" id="bars"></div><div class="xax" id="xax">${xlabels}</div></div>
        </div>
        <div class="frame" id="frame" hidden><img id="img" alt="" /><div class="cap" id="cap"></div></div>
        <div class="result" id="result" hidden>
          <ha-icon id="ricon" icon="mdi:check-circle"></ha-icon>
          <span class="rtxt"><span id="rtext"></span> <span class="rsub" id="rsub"></span></span>
        </div>
        <div class="foot" id="foot">
          <div class="conf" id="conf" hidden>
            <span class="conflabel" id="conflabel"></span><div class="dots">${dots}</div>
            <span class="confval" id="confval"></span>
          </div>
          <button class="rbtn" id="autobtn" hidden><ha-icon id="autoicon" icon="mdi:timer-outline"></ha-icon></button>
          <button class="rbtn" id="readbtn" hidden><ha-icon id="readicon" icon="mdi:camera-iris"></ha-icon></button>
        </div>
        <div class="warn" id="warn" hidden></div>
      </ha-card>`;
    const r = this.shadowRoot;
    const on = (id, fn) => r.getElementById(id).addEventListener("click", fn);
    on("head", () => this._more(this._cfg.entity));
    on("counter", () => this._startEdit());
    on("ecancel", () => this._stopEdit());
    on("eok", () => this._commitEdit());
    this._bindWheels(r.getElementById("wheels"));
    on("stats", () => this._more(this._cfg.entity));
    on("chart", () => this._more(this._cfg.entity));
    on("result", () => this._more(this._ents().result));
    on("conf", () => this._more(this._ents().confidence));
    const fr = r.getElementById("frame");
    fr.addEventListener("click", () => fr.classList.toggle("expand"));
    r.getElementById("img").addEventListener("error", () => {
      fr.hidden = true;
    });
    on("readbtn", (e) => {
      e.stopPropagation();
      const b = this._ents().button;
      if (this._hass && b) this._hass.callService("button", "press", { entity_id: b });
    });
    on("autobtn", (e) => {
      e.stopPropagation();
      const s = this._ents().auto;
      if (this._hass && s) this._hass.callService("switch", "toggle", { entity_id: s });
    });
    r.getElementById("l_today").textContent = this._t("today");
    r.getElementById("l_yesterday").textContent = this._t("yesterday");
    r.getElementById("l_24h").textContent = this._t("last_24h");
    r.getElementById("chartl").textContent = this._t("per_hour") + " " + MID + " " + this._t("last_24h").toLowerCase();
    r.getElementById("conflabel").textContent = this._t("confidence");
    r.getElementById("counter").title = this._t("edit_title");
    r.getElementById("ecancel").textContent = this._t("cancel");
    this._editing = false;
    this._wKey = null;
    this._shown = null;
    this._shownValue = undefined;
    this._built = true;
  }

  /* History of the reading since the start of yesterday (local time), cached for 5 minutes. */
  _loadHistory() {
    const id = this._cfg.entity, now = Date.now();
    if (this._histFor === id && now - this._histAt < 3e5) return;
    this._histFor = id;
    this._histAt = now;
    const day = new Date();
    day.setHours(0, 0, 0, 0);
    const start = Math.min(day.getTime() - 24 * HOUR, now - 25 * HOUR);
    const t0 = new Date(start).toISOString(), t1 = new Date(now).toISOString();
    this._hass
      .callApi("GET", `history/period/${t0}?filter_entity_id=${id}&end_time=${encodeURIComponent(t1)}&minimal_response&no_attributes`)
      .then((res) => {
        this._hist = ((res && res[0]) || [])
          .map((s) => [+new Date(s.last_changed || s.last_updated), parseFloat(s.state)])
          .filter((p) => isFinite(p[0]) && isFinite(p[1]))
          .sort((a, b) => a[0] - b[0]);
        this._lastSig = null;
        this._refresh();
      })
      .catch(() => {
        this._histAt = 0;
      });
  }

  _updateUsage(value, decimals, unit, color) {
    const c = this._cfg, r = this.shadowRoot;
    const stats = r.getElementById("stats"), chart = r.getElementById("chart");
    stats.hidden = !c.show_consumption;
    chart.hidden = !c.show_chart;
    if (!c.show_consumption && !c.show_chart) return;
    this._loadHistory();
    const now = Date.now();
    const pts = (this._hist || []).slice();
    if (value !== null) pts.push([now, value]);
    const day = new Date();
    day.setHours(0, 0, 0, 0);
    const midnight = day.getTime();
    const show = (id, v) => {
      r.getElementById("v_" + id).textContent = v === null ? DASH : this._fmtUse(v, decimals);
      r.getElementById("u_" + id).textContent = v === null ? "" : unit;
    };
    show("today", consumption(pts, midnight, now));
    show("yesterday", consumption(pts, midnight - 24 * HOUR, midnight));
    show("24h", consumption(pts, now - 24 * HOUR, now));

    const bars = [];
    const end = Math.ceil(now / HOUR) * HOUR;
    for (let i = 24; i >= 1; i--) {
      const a = end - i * HOUR, b = Math.min(a + HOUR, now);
      bars.push({ at: a, v: pts.length && pts[0][0] <= b ? consumption(pts, a, b) : null });
    }
    const max = Math.max(0, ...bars.map((x) => x.v || 0));
    // Round top of the y axis (1, 2, 4, 6, 8 x 10^n) so that its half is round too.
    const mag = max > 0 ? Math.pow(10, Math.floor(Math.log10(max))) : 1;
    const top = max > 0 ? [1, 2, 4, 6, 8, 10].find((m) => m * mag >= max * (1 - 1e-9)) * mag : 0;
    const tickDec = top > 0 ? Math.max(0, Math.ceil(-Math.log10(top / 2) - 1e-9)) : 0;
    r.getElementById("chartr").textContent = max > 0 ? this._t("peak", { v: this._fmtUse(max, decimals) + " " + unit }) :
      (pts.length < 2 ? this._t("no_data") : "");
    const w = 100 / 24;
    const rects = bars.map((x, i) => {
      const h = top > 0 && x.v ? Math.max(1.5, (x.v / top) * 54) : 0;
      const hour = new Date(x.at).toLocaleTimeString(langOf(this._hass), { hour: "2-digit", minute: "2-digit" });
      const tip = `${hour} ${MID} ${x.v === null ? DASH : this._fmtUse(x.v, decimals) + " " + unit}`;
      return html`<rect x="${(i * w + w * 0.15).toFixed(2)}" y="${(54 - Math.max(h, 1)).toFixed(2)}" width="${(w * 0.7).toFixed(2)}" height="${Math.max(h, 1).toFixed(2)}" rx="1" fill="${h ? color : "var(--divider-color)"}"><title>${tip}</title></rect>`;
    });
    const grid = top > 0 ? [0, 27, 54].map((y) =>
      html`<line x1="0" x2="100" y1="${y}" y2="${y}" stroke="var(--divider-color)" stroke-dasharray="${y === 54 ? "none" : "3 3"}" vector-effect="non-scaling-stroke"/>`) : [];
    r.getElementById("bars").innerHTML = html`<svg viewBox="0 0 100 54" preserveAspectRatio="none">${grid}${rects}</svg>`;
    // The hidden <i> gives the axis the width of its longest label (the top one, with the unit).
    for (const [v, y] of [[top, 0], [top / 2, 50], [0, 100]]) {
      r.getElementById("y" + y).textContent = top > 0 ? this._fmt(v, v ? tickDec : 0) + (y ? "" : " " + unit) : "";
    }
    r.getElementById("ytop").textContent = r.getElementById("y0").textContent;
    // Hour labels at the hour boundaries that are multiples of 6 (00, 06, 12, 18): at most 4.
    const labels = [];
    bars.forEach((x, i) => {
      if (new Date(x.at).getHours() % 6 || i === 0) return;
      // "6 PM" where the locale uses a 12-hour clock, "18:00" otherwise.
      const d = new Date(x.at), lang = langOf(this._hass);
      const short = d.toLocaleTimeString(lang, { hour: "numeric" });
      const hour = /^\d+$/.test(short) ? d.toLocaleTimeString(lang, { hour: "2-digit", minute: "2-digit" }) : short;
      labels.push([(i * w).toFixed(2), hour]);
    });
    r.getElementById("xax").querySelectorAll("span").forEach((el, k) => {
      el.hidden = !labels[k];
      el.textContent = labels[k] ? labels[k][1] : "";
      el.style.left = labels[k] ? labels[k][0] + "%" : "";
    });
  }

  _updateCounter(value, a, unit) {
    const r = this.shadowRoot, wrap = r.getElementById("counter");
    wrap.hidden = !this._cfg.show_counter;
    if (wrap.hidden) {
      if (this._editing) this._stopEdit();
      return;
    }
    r.getElementById("unit").textContent = unit;
    this._value = value;
    this._unit = unit;
    if (this._editing) {
      this._updateEditBar();
      return;
    }
    const decimals = a.decimal_places || 0;
    const text = value === null ? "" : Math.round(value * Math.pow(10, decimals)).toString();
    const width = Math.max(a.digits || 0, text.length || 6, decimals + 1);
    if (this._wKey !== width + "/" + decimals) {
      this._wKey = width + "/" + decimals;
      this._decimals = decimals;
      const strip = html`<span class="strip">${[..."0123456789".repeat(2)].map((d) => html`<span>${d}</span>`)}</span>`;
      const box = r.getElementById("wheels");
      box.innerHTML = html`${Array.from({ length: width }, (_, i) => html`<div class="wcol">
        <button class="arr" data-i="${i}" data-dir="1" tabindex="-1">${UP}</button>
        <span class="wheel${i >= width - decimals ? " dec" : ""}" data-i="${i}">${strip}</span>
        <button class="arr" data-i="${i}" data-dir="-1" tabindex="-1">${DOWN}</button></div>`)}`;
      this._wheels = [...box.querySelectorAll(".wheel")];
      this._shownValue = undefined;
    }
    const digits = value === null ? null : [...text.padStart(width, "0")].map(Number);
    const prev = this._shownValue;
    // The wheels roll forward when the reading grows, backward after a correction.
    const dir = value === null || prev === null || prev === undefined ? 0 : Math.sign(value - prev);
    this._wheels.forEach((w, i) => {
      w.classList.toggle("empty", !digits);
      if (digits) this._roll(w, digits[i], dir);
    });
    this._shown = digits;
    this._shownValue = value;
  }

  /* Turns one wheel to a digit: dir > 0 rolls forward (9 -> 0), dir < 0 backward, 0 jumps. */
  _roll(w, to, dir) {
    const s = w.firstElementChild, from = w._d;
    const place = (idx, animate) => {
      s.style.transition = animate ? "" : "none";
      s.style.transform = `translateY(calc(var(--wh) * ${-idx}))`;
      if (!animate) void s.offsetHeight;
    };
    if (w._snap) {
      clearTimeout(w._snap);
      w._snap = null;
      place(from, false);
    }
    if (from === undefined || !dir || from === to) place(to, false);
    else if (dir > 0 && to < from) {
      // The strip holds the digits twice: roll on to the second 0-9, then jump back.
      place(to + 10, true);
      w._snap = setTimeout(() => {
        w._snap = null;
        place(to, false);
      }, 300);
    } else if (dir < 0 && to > from) {
      place(from + 10, false);
      place(to, true);
    } else place(to, true);
    w._d = to;
  }

  /* Editing: arrows, mouse wheel, vertical drag and keyboard turn one wheel at a time. */
  _bindWheels(box) {
    const idx = (el) => (el && el.dataset.i !== undefined ? +el.dataset.i : -1);
    box.addEventListener("click", (e) => {
      const b = e.target.closest(".arr");
      if (!this._editing || !b) return;
      e.stopPropagation();
      this._step(idx(b), +b.dataset.dir);
      this._wheels[idx(b)].focus();
    });
    box.addEventListener("wheel", (e) => {
      const col = e.target.closest(".wcol");
      if (!this._editing || !col || !e.deltaY) return;
      e.preventDefault();
      this._step(idx(col.querySelector(".wheel")), e.deltaY > 0 ? -1 : 1);
    }, { passive: false });
    box.addEventListener("pointerdown", (e) => {
      const w = e.target.closest(".wheel");
      if (!this._editing || !w) return;
      e.preventDefault();
      w.focus();
      w.setPointerCapture(e.pointerId);
      w.classList.add("drag");
      let last = e.clientY, acc = 0;
      const move = (ev) => {
        acc += last - ev.clientY;
        last = ev.clientY;
        while (Math.abs(acc) >= DRAG_STEP) {
          const d = Math.sign(acc);
          this._step(idx(w), d);
          acc -= d * DRAG_STEP;
        }
      };
      const up = () => {
        w.classList.remove("drag");
        w.removeEventListener("pointermove", move);
        w.removeEventListener("pointerup", up);
        w.removeEventListener("pointercancel", up);
      };
      w.addEventListener("pointermove", move);
      w.addEventListener("pointerup", up);
      w.addEventListener("pointercancel", up);
    });
    box.addEventListener("keydown", (e) => {
      const i = idx(e.target.closest(".wheel"));
      if (!this._editing || i < 0) return;
      const focus = (j) => this._wheels[Math.max(0, Math.min(this._wheels.length - 1, j))].focus();
      if (e.key === "ArrowUp") this._step(i, 1);
      else if (e.key === "ArrowDown") this._step(i, -1);
      else if (e.key === "ArrowLeft") focus(i - 1);
      else if (e.key === "ArrowRight") focus(i + 1);
      else if (/^\d$/.test(e.key)) {
        const d = +e.key;
        this._roll(this._wheels[i], d, Math.sign(d - this._draft[i]));
        this._draft[i] = d;
        this._updateEditBar();
        focus(i + 1);
      } else if (e.key === "Enter") this._commitEdit();
      else if (e.key === "Escape") this._stopEdit();
      else return;
      e.preventDefault();
    });
  }

  _step(i, dir) {
    if (i < 0 || !this._draft) return;
    const d = (this._draft[i] + dir + 10) % 10;
    this._draft[i] = d;
    this._roll(this._wheels[i], d, dir);
    this._updateEditBar();
  }

  _draftValue() {
    return parseInt(this._draft.join(""), 10) / Math.pow(10, this._decimals);
  }

  _startEdit() {
    if (this._editing || !this._wheels || !this._hass) return;
    this._editing = true;
    this._sending = false;
    this._error = null;
    this._draft = this._shown ? this._shown.slice() : this._wheels.map(() => 0);
    this._wheels.forEach((w, i) => {
      w.tabIndex = 0;
      w.classList.remove("empty");
      this._roll(w, this._draft[i], 0);
    });
    const r = this.shadowRoot;
    r.getElementById("counter").classList.add("editing");
    r.getElementById("editbar").hidden = false;
    this._updateEditBar();
    this._wheels[Math.max(0, this._wheels.length - this._decimals - 1)].focus();
  }

  _stopEdit() {
    if (!this._editing) return;
    this._editing = false;
    this._draft = null;
    const r = this.shadowRoot, shown = this._shown;
    r.getElementById("counter").classList.remove("editing");
    r.getElementById("editbar").hidden = true;
    this._wheels.forEach((w, i) => {
      w.removeAttribute("tabindex");
      w.classList.toggle("empty", !shown);
      if (shown) this._roll(w, shown[i], 0);
    });
    this._lastSig = null;
    this._refresh();
  }

  _updateEditBar() {
    if (!this._editing) return;
    const r = this.shadowRoot, v = this._draftValue();
    const lower = this._value !== null && v < this._value;
    const hint = r.getElementById("ehint");
    hint.textContent = this._error ? this._t("set_failed", { e: this._error }) : this._t(lower ? "edit_lower" : "edit_hint");
    hint.classList.toggle("lower", lower || !!this._error);
    const ok = r.getElementById("eok");
    ok.textContent = this._t("set_value", { v: `${this._fmt(v, this._decimals)} ${this._unit || ""}`.trim() });
    ok.toggleAttribute("disabled", v === this._value || this._sending);
  }

  async _commitEdit() {
    if (!this._editing || this._sending) return;
    const v = this._draftValue();
    if (v === this._value) return;
    this._sending = true;
    this._error = null;
    this._updateEditBar();
    try {
      await this._hass.callService(INTEGRATION, "set_reading", { value: v }, { entity_id: this._cfg.entity });
      this._sending = false;
      this._stopEdit();
    } catch (err) {
      this._sending = false;
      this._error = (err && err.message) || String(err);
      this._updateEditBar();
    }
  }

  _refresh() {
    if (!this._built || !this._hass) return;
    const c = this._cfg, r = this.shadowRoot;
    const warn = r.getElementById("warn");
    const st = this._st(c.entity);
    if (!st) {
      warn.hidden = false;
      warn.textContent = this._t("no_entity");
      return;
    }
    warn.hidden = true;
    const e = this._ents();
    const a = st.attributes || {};
    const type = TYPES[a.meter_type] || TYPES.water;
    const unit = a.unit_of_measurement || "";
    const value = UNAVAILABLE.includes(st.state) ? null : this._num(c.entity);
    const resultState = (this._st(e.result) || {}).state;
    const result = RESULTS[resultState] ? resultState : null;
    const busy = (this._st(e.busy) || {}).state === "on";
    const problem = (this._st(e.problem) || {}).state === "on";
    const auto = this._st(e.auto);
    const last = (this._st(e.last) || {}).state;
    const conf = this._num(e.confidence);
    const frame = this._st(e.frame);
    const ra = (this._st(e.result) || {}).attributes || {};
    const sig = [st.state, a.pending_value, resultState, busy, problem, auto && auto.state, last, conf,
      frame && frame.state, frame && frame.attributes.entity_picture, ra.digits_read, langOf(this._hass), c.name,
      Math.floor(Date.now() / 6e4), this._hist && this._hist.length].join("|");
    if (sig === this._lastSig) return;
    this._lastSig = sig;

    const device = this._hass.devices && this._hass.entities && this._hass.entities[c.entity] &&
      this._hass.devices[this._hass.entities[c.entity].device_id];
    r.getElementById("name").textContent = c.name || (device && (device.name_by_user || device.name)) || this._t("default_title");
    const iw = r.getElementById("iconwrap");
    iw.style.background = `color-mix(in srgb, ${type.color} 18%, transparent)`;
    r.querySelector("ha-card").style.setProperty("--mr-color", type.color);
    iw.classList.toggle("pulse", busy);
    const ic = r.getElementById("icon");
    ic.setAttribute("icon", type.icon);
    ic.style.color = type.color;

    r.getElementById("subv").textContent = value === null ? "" : `${this._fmt(value, a.decimal_places || 0)} ${unit}`.trim();
    r.getElementById("subsep").textContent = value === null ? "" : ` ${MID} `;
    r.getElementById("subt").textContent = busy ? this._t("reading_now") : this._t("read", { v: this._rel(last) });
    const pc = r.getElementById("problem");
    pc.hidden = !problem;
    pc.textContent = this._t("problem");
    const pa = r.getElementById("paused");
    pa.hidden = !(auto && auto.state === "off");
    pa.textContent = this._t("paused");

    this._updateCounter(value, a, unit);
    this._updateUsage(value, a.decimal_places || 0, unit, type.color);

    const fr = r.getElementById("frame"), img = r.getElementById("img");
    const pic = frame && frame.attributes.entity_picture;
    fr.hidden = !(c.show_frame && pic && !UNAVAILABLE.includes(frame.state));
    if (!fr.hidden && img.getAttribute("src") !== pic) img.src = pic;
    const capParts = [this._t("frame")];
    if (frame && !UNAVAILABLE.includes(frame.state)) capParts.push(this._rel(frame.state));
    if (ra.digits_read) capParts.push(this._t("digits_read", { v: ra.digits_read }));
    r.getElementById("cap").textContent = capParts.join(" " + MID + " ");

    const rr = r.getElementById("result");
    rr.hidden = !(c.show_result && result);
    if (result) {
      const R = RESULTS[result];
      const ri = r.getElementById("ricon");
      ri.setAttribute("icon", R.icon);
      ri.style.color = R.color;
      r.getElementById("rtext").textContent = this._t("r_" + result);
      let sub = "";
      if (a.pending_value !== null && a.pending_value !== undefined) {
        sub = this._t("to_confirm", { v: this._fmt(a.pending_value, a.decimal_places || 0) + " " + unit });
      } else if (result !== "accepted" && result !== "corrected" && ra.digits_read) {
        sub = this._t("digits_read", { v: ra.digits_read });
      }
      r.getElementById("rsub").textContent = sub;
    }

    r.getElementById("conf").hidden = !(c.show_result && e.confidence);
    const c10 = conf === null ? null : Math.max(0, Math.min(10, Math.round(conf)));
    r.getElementById("confval").textContent = c10 === null ? DASH : c10 + "/10";
    r.querySelectorAll(".dot").forEach((d, i) => d.classList.toggle("on", c10 !== null && i < c10));

    const ab = r.getElementById("autobtn");
    ab.hidden = !(c.show_buttons && auto);
    if (auto) {
      const isOn = auto.state === "on";
      ab.classList.toggle("on", isOn);
      ab.title = this._t(isOn ? "auto_on" : "auto_off");
      r.getElementById("autoicon").setAttribute("icon", isOn ? "mdi:timer-outline" : "mdi:timer-off-outline");
    }
    const rb = r.getElementById("readbtn"), btn = this._st(e.button);
    rb.hidden = !(c.show_buttons && btn);
    if (btn) {
      rb.toggleAttribute("disabled", btn.state === "unavailable" || busy);
      rb.classList.toggle("spin", busy);
      r.getElementById("readicon").setAttribute("icon", busy ? "mdi:loading" : "mdi:camera-iris");
      rb.title = this._t(busy ? "reading" : "read_now");
    }
  }
}

class AiMeterReaderCardEditor extends HTMLElement {
  setConfig(config) {
    this._config = Object.assign({}, config);
    this._render();
  }

  set hass(hass) {
    this._hass = hass;
    if (this._form) this._form.hass = hass;
    else this._render();
  }

  connectedCallback() {
    this._render();
  }

  _schema() {
    const flag = (name) => ({ name, selector: { boolean: {} } });
    return [
      { name: "entity", required: true, selector: { entity: { integration: INTEGRATION, domain: "sensor" } } },
      { name: "name", selector: { text: {} } },
      {
        type: "grid",
        name: "",
        schema: ["show_counter", "show_consumption", "show_chart", "show_frame", "show_result", "show_buttons"].map(flag)
      }
    ];
  }

  async _render() {
    if (!this._config || !this._hass) return;
    await ensureHaForm();
    if (!this._form) {
      this._form = document.createElement("ha-form");
      this._form.addEventListener("value-changed", (ev) => {
        this._config = Object.assign({}, this._config, ev.detail.value);
        this.dispatchEvent(new CustomEvent("config-changed", { detail: { config: this._config }, bubbles: true, composed: true }));
      });
      this.appendChild(this._form);
    }
    this._form.hass = this._hass;
    this._form.data = Object.assign({}, DEFAULTS, this._config);
    this._form.schema = this._schema();
    this._form.computeLabel = (s) => t(this._hass, "e_" + s.name);
  }
}

if (!customElements.get(EDITOR_TAG)) customElements.define(EDITOR_TAG, AiMeterReaderCardEditor);
if (!customElements.get(CARD_TAG)) {
  customElements.define(CARD_TAG, AiMeterReaderCard);
  window.customCards = window.customCards || [];
  window.customCards.push({
    type: CARD_TAG,
    name: t(null, "card_name"),
    description: t(null, "card_description"),
    preview: true,
    documentationURL: "https://github.com/artech-lab/ha-ai-meter-reader"
  });
  console.info(`%c AI-METER-READER-CARD %c ${CARD_VERSION} `, "color:#fff;background:#0277bd;font-weight:700", "color:#0277bd;background:#fff");
}
