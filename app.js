/* ============================================================
 * app.js — 連續水洗能耗計算工具：邏輯（計算 / 畫面互動 / 存讀檔 / PWA 註冊）
 * 這個檔案依賴 data.js 先載入（用到 TRANSLATIONS、DEFAULT_SETTINGS、
 * HEAT_SOURCE_PRESETS 等常數）。
 * ============================================================ */


/* Consolidated JS */


document.querySelectorAll(".tab-btn").forEach(btn=>{
  btn.addEventListener("click", ()=>{
    document.querySelectorAll(".tab-btn").forEach(b=>b.classList.remove("active"));
    document.querySelectorAll(".panel").forEach(p=>p.classList.remove("active"));
    btn.classList.add("active");
    document.getElementById("panel-"+btn.dataset.tab).classList.add("active");
  });
});






const state = { lang:"zh" };
function T(key){ return TRANSLATIONS[state.lang][key] || key; }

// 「計算方式」分頁：把 data.js 裡 m_xxxTitle/m_xxxLines 這幾組陣列渲染成條列式說明，
// 換語言時 applyLanguage() 會呼叫這個重新渲染一次
function methodGroupHTML(titleKey, linesKey){
  const lines = TRANSLATIONS[state.lang][linesKey] || [];
  return `
    <div class="grp-title">${T(titleKey)}</div>
    <ol class="method-list">${lines.map(line => `<li>${String(line).replace(/^\s*\d+[.、]\s*/, "")}</li>`).join("")}</ol>
  `;
}
function renderMethodsPanel(){
  const el = document.getElementById("methodsOutput");
  if(!el) return;
  el.innerHTML =
    methodGroupHTML("m_preheatTitle", "m_preheatLines") +
    methodGroupHTML("m_chainTitle", "m_chainLines") +
    methodGroupHTML("m_heatingTitle", "m_heatingLines") +
    methodGroupHTML("m_timeTitle", "m_timeLines") +
    methodGroupHTML("m_assumeTitle", "m_assumeLines") +
    methodGroupHTML("m_totalTitle", "m_totalLines");
}

function setLanguage(lang){
  state.lang = lang;
  document.getElementById("langBtnZh").classList.toggle("active", lang==="zh");
  document.getElementById("langBtnEn").classList.toggle("active", lang==="en");
  applyLanguage();
}
function applyLanguage(){
  document.querySelectorAll("[data-i18n]").forEach(el=>{
    el.textContent = T(el.getAttribute("data-i18n"));
  });
  document.querySelectorAll("[data-i18n-placeholder]").forEach(el=>{
    el.placeholder = T(el.getAttribute("data-i18n-placeholder"));
  });
  document.querySelectorAll("[data-i18n-title]").forEach(el=>{
    el.title = T(el.getAttribute("data-i18n-title"));
    el.setAttribute("aria-label", T(el.getAttribute("data-i18n-title")));
  });

  if (loadedSetName) {
    document.getElementById("setNameInput").placeholder = state.lang === "en"
      ? `Loaded: ${loadedSetName} (blank = overwrite)`
      : `目前載入：${loadedSetName}（留空即覆蓋）`;
  }

  updateSetList();

  processes.forEach((p, i) => {
    if (/^(流程|Line|Process) \d+$/.test(p.name)) {
      p.name = (state.lang === "en" ? "Line " : "流程 ") + (i + 1);
    }
  });

  renderProcessList();
  renderMethodsPanel();
  if(typeof aiOnLangChange === "function") aiOnLangChange();

  const outputEl = document.getElementById("resultsOutput");
  if (outputEl && outputEl.children.length > 0) {
    runCalculation();
  }
}



function getSettings(){
  return {
    heatSource: document.getElementById("s_heatSource").value,
    carbonFactor: Number(document.getElementById("s_carbonFactor").value) || 0,
    fuelHeatValue: Number(document.getElementById("s_fuelHeatValue").value) || 0,
    electricityCarbonFactor: Number(document.getElementById("s_electricityCarbonFactor").value) || 0,
    steamLatentHeat: Number(document.getElementById("s_steamLatentHeat").value) || 0,
    boilerEfficiency: Number(document.getElementById("s_boilerEfficiency").value) || 0,
    preheatingTime: Number(document.getElementById("s_preheatingTime").value) || 0,
    baseLoadPower: Number(document.getElementById("s_baseLoadPower").value) || 0,
    singleDrumPower: Number(document.getElementById("s_singleDrumPower").value) || 0,
    doubleDrumPower: Number(document.getElementById("s_doubleDrumPower").value) || 0,
    stackedWashPower: Number(document.getElementById("s_stackedWashPower").value) || 0,
    heatRecoveryEfficiency: Number(document.getElementById("s_heatRecoveryEfficiency").value) || 0,
    insulationFactor: Number(document.getElementById("s_insulationFactor").value) || 0
  };
}
function applySettingsToForm(s){
  document.getElementById("s_heatSource").value = s.heatSource;
  document.getElementById("s_carbonFactor").value = s.carbonFactor;
  document.getElementById("s_fuelHeatValue").value = s.fuelHeatValue;
  document.getElementById("s_electricityCarbonFactor").value = s.electricityCarbonFactor;
  document.getElementById("s_steamLatentHeat").value = s.steamLatentHeat;
  document.getElementById("s_boilerEfficiency").value = s.boilerEfficiency;
  document.getElementById("s_preheatingTime").value = s.preheatingTime;
  document.getElementById("s_baseLoadPower").value = s.baseLoadPower;
  document.getElementById("s_singleDrumPower").value = s.singleDrumPower;
  document.getElementById("s_doubleDrumPower").value = s.doubleDrumPower;
  document.getElementById("s_stackedWashPower").value = s.stackedWashPower;
  document.getElementById("s_heatRecoveryEfficiency").value = s.heatRecoveryEfficiency;
  document.getElementById("s_insulationFactor").value = s.insulationFactor;
}
function updateHeatSourceParams(){
  const key = document.getElementById("s_heatSource").value;
  const preset = HEAT_SOURCE_PRESETS[key];
  if(!preset) return;
  document.getElementById("s_fuelHeatValue").value = preset.fuelHeatValue;
  document.getElementById("s_carbonFactor").value = preset.carbonFactor;
}
applySettingsToForm(DEFAULT_SETTINGS);
document.getElementById("resetSettingsBtn").addEventListener("click", ()=>{
  applySettingsToForm(DEFAULT_SETTINGS);
});



/* ============================================================
   水洗流程／單元 資料模型
   ------------------------------------------------------------
   進水溫度：流程物件裡仍沿用舊欄位名稱 coldWaterTemp（舊存檔才讀得到），
   畫面上的名稱是「進水溫度」。舊存檔裡的 hotWaterTemp 已不使用。
   回流水溫：recycledWaterTemp 為 null 代表「自動」（取後一單元的出水溫度），
   填數字代表手動覆蓋（舊存檔的數字也會被當成手動值，結果與舊版一致）。
   最終單元：targetTemp 為 null 代表不加熱（水溫＝進水溫度）。
   ============================================================ */
let processes = [];
let processIdCounter = 0;

function defaultFirstUnit(){
  return { type:"doubleDrum", totalWater:0, recycledWaterTemp:null, targetTemp:null };
}
function defaultMiddleUnit(){
  return { type:"doubleDrum", totalWater:5, recycleRatio:0, recycledWaterTemp:null, targetTemp:null };
}
// 噴淋停留箱：temps 為各噴淋設定溫度（由布進入端到出口端）
function defaultStackedUnit(temps, minutes, water){
  return {
    type:"stackedWash", totalWater:water, recycleRatio:0, recycledWaterTemp:null,
    sprayCount:temps.length, processTime:minutes, sprayTemps:temps.slice()
  };
}
function defaultFinalUnit(){
  return { totalWater:2, recycleRatio:0, targetTemp:null };
}

function createProcess(){
  processIdCounter++;
  return {
    id: processIdCounter,
    name: T("processNameDefault") + " " + (processes.length + 1),
    fabricSpeed: 40, fabricWeight: 500, fabricLength: 1000,
    coldWaterTemp: 30,
    schema: 3, // 3 = 輸入「單元用水量（總）」，新水 ＝ 用水量 − 回流水（1 = 舊版總水量、2 = 新水輸入，載入時自動換算）
    // 預設範例＝連續水洗機「cpb washing」實機畫面：雙鼓、雙鼓、3 個噴淋停留箱（3/7/7 分）、末端鼓；用水量合計 22 L/kg
    units: [ defaultFirstUnit(), defaultMiddleUnit(),
      defaultStackedUnit([50,50,50,50], 3, 5),
      defaultStackedUnit([95,90,80,70,70,60], 7, 5),
      defaultStackedUnit([60,60,60,50,50,50], 7, 5),
      defaultFinalUnit() ]
  };
}
function addProcess(){
  processes.push(createProcess());
  renderProcessList();
}
function deleteProcess(id){
  processes = processes.filter(p => p.id !== id);
  renderProcessList();
}
function findProcess(id){
  return processes.find(p => p.id === id);
}
function unitRole(p, idx){
  if(idx === 0) return "first";
  if(idx === p.units.length - 1) return "final";
  return "middle";
}

/* ---- 進水溫度／回流水溫（自動）----
   單元 idx 的「出水溫度」＝它送回前一單元的水的溫度：
   滲濾噴淋洗滌箱取各噴淋溫度平均（與下方「平均分給各噴淋」的算法一致）；
   單鼓／雙鼓取目標溫度；最終單元沒設目標溫度時＝進水溫度。 */
function inletTempOf(p){
  const t = Number(p.coldWaterTemp);
  return isFinite(t) ? t : 0;
}
function hasNumber(v){
  return v !== null && v !== undefined && v !== "" && isFinite(Number(v));
}
function unitOutTemp(p, idx){
  const u = p.units[idx];
  const isFinal = idx === p.units.length - 1;
  if(!isFinal && u.type === "stackedWash" && u.sprayTemps && u.sprayTemps.length){
    const sum = u.sprayTemps.reduce((a, b) => a + (Number(b) || 0), 0);
    return sum / u.sprayTemps.length;
  }
  if(hasNumber(u.targetTemp)) return Number(u.targetTemp);
  return inletTempOf(p);
}
function autoRecycledTemp(p, idx){
  return (idx + 1 < p.units.length) ? unitOutTemp(p, idx + 1) : inletTempOf(p);
}
function effectiveRecycledTemp(p, idx){
  const u = p.units[idx];
  return hasNumber(u.recycledWaterTemp) ? Number(u.recycledWaterTemp) : autoRecycledTemp(p, idx);
}
function autoTempText(p, idx){
  const t = Math.round(autoRecycledTemp(p, idx) * 10) / 10;
  return T("autoTempPh").replace("{t}", t);
}

/* ============================================================
   流程卡片 渲染
   ------------------------------------------------------------
   每個單元是可收合的卡片（收合時只顯示一行摘要）；
   展開狀態只存在畫面（uiOpen），不會寫進存檔。
   ============================================================ */
const uiCollapsed = new Set(); // 已收合的流程卡片 id（只存在畫面）
const uiOpen = {}; // 流程 id → 目前展開的單元編號（Set）
function openSet(p){
  if(!uiOpen[p.id]) uiOpen[p.id] = new Set([0]);
  return uiOpen[p.id];
}
function shiftOpen(p, fromIdx, delta){
  const next = new Set();
  openSet(p).forEach(k => next.add(k >= fromIdx ? k + delta : k));
  uiOpen[p.id] = next;
}

function renderProcessList(){
  const list = document.getElementById("processList");
  list.innerHTML = processes.map(p => renderProcessCardHTML(p)).join("");
  processes.forEach(p => wireProcessCard(p));
}

function renderProcessCardHTML(p){
  return `
    <div class="process-card" data-id="${p.id}">
      <div class="process-card-header${uiCollapsed.has(p.id) ? "" : " open"}" data-toggle-id="${p.id}">
        <span class="process-card-chevron${uiCollapsed.has(p.id) ? "" : " open"}">▾</span>
        <input type="text" class="process-name-input" data-id="${p.id}" value="${escapeHtmlE(p.name)}">
        <button type="button" class="process-card-copy" data-copy-id="${p.id}">${COPY_SVG}<span>${T("copyBtn")}</span></button>
        <button type="button" class="process-card-delete" data-del-id="${p.id}">✕</button>
      </div>
      <div class="process-card-body" data-body-id="${p.id}" style="display:${uiCollapsed.has(p.id) ? "none" : "block"};">
        <div class="basic-grid">
          <div class="field">
            <label data-i18n="fabricSpeedLabel">${T("fabricSpeedLabel")}</label>
            <input type="number" class="p-input" data-id="${p.id}" data-field="fabricSpeed" value="${p.fabricSpeed}" min="0">
          </div>
          <div class="field">
            <label data-i18n="fabricWeightLabel">${T("fabricWeightLabel")}</label>
            <input type="number" class="p-input" data-id="${p.id}" data-field="fabricWeight" value="${p.fabricWeight}" min="0" step="1">
          </div>
          <div class="field">
            <label data-i18n="fabricLengthLabel">${T("fabricLengthLabel")}</label>
            <input type="number" class="p-input" data-id="${p.id}" data-field="fabricLength" value="${p.fabricLength}" min="0">
          </div>
          <div class="field">
            <label data-i18n="coldWaterTempLabel">${T("coldWaterTempLabel")}</label>
            <input type="number" class="p-input" data-id="${p.id}" data-field="coldWaterTemp" value="${p.coldWaterTemp}">
          </div>
        </div>

        <div class="grp-title flow-title"><span>${T("flowTitle")}</span><em>${T("flowNote")}</em></div>
        <div class="flow-strip" data-flow-id="${p.id}">${flowHTML(p)}</div>

        <div class="grp-title grp-row"><span>${T("unitsTitle")}</span><button type="button" class="ai-pill sm" data-aiimp-id="${p.id}">${AI_CAM_SVG}<span>${T("aiBtnHere")}</span></button></div>
        <div class="units-rows" data-unitsrows-id="${p.id}">
          ${renderUnitsRowsHTML(p)}
        </div>
        <button type="button" class="add-unit-btn" data-addunit-id="${p.id}" data-i18n="addUnitBtn">${T("addUnitBtn")}</button>
      </div>
    </div>
  `;
}

const AI_CAM_SVG = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>`;
const COPY_SVG = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 012-2h9"/></svg>`;
const MOVE_UP_SVG = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 15l6-6 6 6"/></svg>`;
const MOVE_DOWN_SVG = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>`;

function fmtT(v){ return Math.round(v * 10) / 10; }

function unitShortName(p, idx){
  if(idx === p.units.length - 1) return T("flowShortFinal");
  const t = p.units[idx].type;
  return t === "stackedWash" ? T("flowShortSpray") : (t === "doubleDrum" ? T("flowShortDouble") : T("flowShortSingle"));
}
function flowHTML(p){
  return p.units.map((u, i) => {
    const on = openSet(p).has(i) ? " on" : "";
    return `<button type="button" class="flow-chip${on}" data-fidx="${i}"><span class="fc-n">${i+1}</span><b>${unitShortName(p, i)}</b><em>${fmtT(unitOutTemp(p, i))}°C</em></button>` +
      (i < p.units.length - 1 ? `<span class="flow-arr"></span>` : "");
  }).join("");
}

// 每個單元的水量（L/kg）：用水量（總）是使用者設定的；回流水 ＝ 後一單元用水量 × 後一單元的回流比（最多到本單元用水量）；新水 ＝ 用水量 − 回流水
function unitWaterSplit(p){
  const n = p.units.length;
  const total = [], recycled = [], fresh = [];
  for(let i = 0; i < n; i++){
    const t = Math.max(0, Number(p.units[i].totalWater) || 0);
    let rec = 0;
    if(i < n - 1){
      const nu = p.units[i + 1];
      const nt = Math.max(0, Number(nu.totalWater) || 0);
      rec = Math.min(t, nt * (Number(nu.recycleRatio) || 0) / 100);
    }
    total.push(t); recycled.push(rec); fresh.push(t - rec);
  }
  return { total, recycled, fresh };
}
function unitTotalsPerKg(p){ return unitWaterSplit(p).total; }
function totalNoteText(p, idx){
  const s = unitWaterSplit(p);
  const r2 = x => Math.round(x * 100) / 100;
  return T("totalNote").replace("{f}", r2(s.fresh[idx])).replace("{r}", r2(s.recycled[idx]));
}

// 收合時顯示的一行摘要
function unitSummary(p, idx){
  const u = p.units[idx];
  const isFinal = idx === p.units.length - 1;
  const sp = unitWaterSplit(p);
  const tot = Math.round(sp.total[idx] * 100) / 100;
  const fr = Math.round(sp.fresh[idx] * 100) / 100;
  const w = `${T("totalShort")} ${tot}／${T("freshShort")} ${fr} L/kg`;
  const minTxt = state.lang === "en" ? " min" : " 分";
  if(!isFinal && u.type === "stackedWash"){
    const n = (u.sprayTemps || []).length;
    return `${n} ${T("sprayWord")} ${T("avgWord")}${fmtT(unitOutTemp(p, idx))}°C｜${w}｜${Number(u.processTime) || 0}${minTxt}`;
  }
  if(isFinal || !hasNumber(u.targetTemp)){
    const tt = hasNumber(u.targetTemp) ? Number(u.targetTemp) + "°C" : `${T("finalNoHeatPh")} ${fmtT(inletTempOf(p))}°C`;
    return `${tt}｜${w}`;
  }
  return `${Number(u.targetTemp)}°C｜${w}`;
}

function renderUnitsRowsHTML(p){
  return p.units.map((u, idx) => renderUnitRowHTML(p, idx, u, unitRole(p, idx))).join("");
}

function unitTitleText(p, idx, role){
  if(role === "final") return T("finalColdUnitLabel");
  return getUnitTypeName(p.units[idx].type);
}

function renderUnitRowHTML(p, idx, u, role){
  const pid = p.id;
  const isFirst = role === "first", isFinal = role === "final", isMid = role === "middle";
  const canUp = isMid && idx > 1;
  const canDown = isMid && idx < p.units.length - 2;
  const open = openSet(p).has(idx);

  let html = `<div class="unit-card${open ? " open" : ""}${isFinal ? " is-final" : ""}" data-ucard="${idx}">
    <div class="unit-head" data-utoggle="${idx}">
      <span class="unit-num">${idx+1}</span>
      <div class="unit-title"><b>${unitTitleText(p, idx, role)}${(isFirst || isFinal) ? `<em class="fixed-tag">${T("fixedTag")}</em>` : ""}</b><span class="unit-sum" data-usum="${idx}">${unitSummary(p, idx)}</span></div>
      ${isMid ? `<button type="button" class="icon-btn" data-moveidx="${idx}" data-dir="-1" title="${T("moveUpBtn")}" aria-label="${T("moveUpBtn")}" ${canUp ? "" : "disabled"}>${MOVE_UP_SVG}</button>
      <button type="button" class="icon-btn" data-moveidx="${idx}" data-dir="1" title="${T("moveDownBtn")}" aria-label="${T("moveDownBtn")}" ${canDown ? "" : "disabled"}>${MOVE_DOWN_SVG}</button>
      <button type="button" class="icon-btn del" data-deluidx="${idx}">✕</button>` : ""}
      <span class="unit-chev">▾</span>
    </div>
    <div class="unit-body">`;

  {
    // 末端單元只能是鼓（單鼓／雙鼓，沒設定＝單鼓）；其他單元可選三種
    const curType = isFinal ? (u.type === "doubleDrum" ? "doubleDrum" : "singleDrum") : u.type;
    html += `<div class="field" style="margin:10px 0 0;">
      <label>${T("unitTypeLabel")}</label>
      <select class="u-input" data-pid="${pid}" data-uidx="${idx}" data-field="type">
        <option value="singleDrum" ${curType==="singleDrum"?"selected":""}>${T("singleDrum")}</option>
        <option value="doubleDrum" ${curType==="doubleDrum"?"selected":""}>${T("doubleDrum")}</option>
        ${isFinal ? "" : `<option value="stackedWash" ${curType==="stackedWash"?"selected":""}>${T("stackedWash")}</option>`}
      </select>
    </div>`;
  }

  html += `<div class="sec-title">${T("sectionWater")}</div><div class="unit-grid">
    <div><label>${T("waterRatioLabel")}</label><input type="number" class="u-input" data-pid="${pid}" data-uidx="${idx}" data-field="totalWater" value="${u.totalWater}" step="0.1" min="0"></div>`;
  if(!isFirst){
    html += `<div><label title="${T("recycleRatioHint")}">${T("recycleRatioLabel")}</label><input type="number" class="u-input" data-pid="${pid}" data-uidx="${idx}" data-field="recycleRatio" value="${u.recycleRatio}" min="0" max="80"></div>`;
  }
  html += `</div><div class="total-note" data-utotal="${idx}">${totalNoteText(p, idx)}</div><div class="sec-title">${T("sectionTemp")}</div>`;

  const recvInput = isFinal ? "" : (() => {
    const manual = hasNumber(u.recycledWaterTemp) ? u.recycledWaterTemp : "";
    return `<div><label title="${T("recycledWaterTempHint")}">${T("recycledWaterTempLabel")}</label><input type="number" class="u-input" data-pid="${pid}" data-uidx="${idx}" data-field="recycledWaterTemp" value="${manual}" placeholder="${autoTempText(p, idx)}"></div>`;
  })();
  if(!isFinal && u.type === "stackedWash"){
    html += `<div class="unit-grid three">${recvInput}
        <div><label>${T("sprayCountLabel")}</label><input type="number" class="u-input" data-pid="${pid}" data-uidx="${idx}" data-field="sprayCount" value="${u.sprayCount}" min="1"></div>
        <div><label>${T("processTimeLabel")}</label><input type="number" class="u-input" data-pid="${pid}" data-uidx="${idx}" data-field="processTime" value="${u.processTime}" step="0.1" min="0"></div>
      </div>
      <div class="spray-row"><span class="spray-cap">${T("sprayTempsCap")}</span><button type="button" class="mini-btn" data-sametemp="${idx}" title="${T("sameTempHint")}">${T("sameTempBtn")}</button></div>
      <div class="spray-grid">
        ${u.sprayTemps.map((t,si)=>`<div><span>${T("sprayShort").replace("{i}", si+1)}</span><input type="number" class="u-input" data-pid="${pid}" data-uidx="${idx}" data-field="sprayTemp" data-sprayidx="${si}" value="${t}"></div>`).join("")}
      </div>`;
  } else {
    // 鼓式單元與末端單元：目標溫度留空＝不加熱（欄位內顯示「不加熱」）
    const manual = hasNumber(u.targetTemp) ? u.targetTemp : "";
    html += `<div class="unit-grid">${recvInput}<div><label>${T("finalTargetTempLabel")}</label>
      <input type="number" class="u-input" data-pid="${pid}" data-uidx="${idx}" data-field="targetTemp" value="${manual}" placeholder="${T("finalNoHeatPh")}"></div></div>`;
  }

  if(isMid){
    html += `<div class="unit-actions"><button type="button" class="mini-btn" data-dupidx="${idx}">${T("dupUnitBtn")}</button></div>`;
  }
  html += `</div></div>`;
  return html;
}

function unitsRoot(p){
  return document.querySelector(`.units-rows[data-unitsrows-id="${p.id}"]`);
}

function wireProcessCard(p){
  const header = document.querySelector(`.process-card-header[data-toggle-id="${p.id}"]`);
  header.addEventListener("click", (e)=>{
    if(e.target.tagName === "INPUT" || e.target.tagName === "BUTTON" || e.target.closest("button")) return;
    const body = document.querySelector(`.process-card-body[data-body-id="${p.id}"]`);
    const open = body.style.display !== "none";
    if(open) uiCollapsed.add(p.id); else uiCollapsed.delete(p.id);
    body.style.display = open ? "none" : "block";
    header.classList.toggle("open", !open);
    header.querySelector(".process-card-chevron").classList.toggle("open", !open);
  });
  const aiHere = document.querySelector(`[data-aiimp-id="${p.id}"]`);
  if(aiHere) aiHere.addEventListener("click", (e)=>{ e.stopPropagation(); aiOpen(p.id); });
  document.querySelector(`.process-name-input[data-id="${p.id}"]`).addEventListener("input", (e)=>{
    p.name = e.target.value;
  });
  document.querySelector(`.process-card-delete[data-del-id="${p.id}"]`).addEventListener("click", ()=>{
    deleteProcess(p.id);
  });
  document.querySelector(`.process-card-copy[data-copy-id="${p.id}"]`).addEventListener("click", ()=>{
    copyProcess(p.id);
  });
  document.querySelectorAll(`.p-input[data-id="${p.id}"]`).forEach(el=>{
    el.addEventListener("input", ()=>{
      p[el.dataset.field] = Number(el.value) || 0;
      refreshUnitUI(p);
    });
  });
  document.querySelector(`.add-unit-btn[data-addunit-id="${p.id}"]`).addEventListener("click", ()=>{
    const at = p.units.length - 1;
    shiftOpen(p, at, 1);
    p.units.splice(at, 0, defaultMiddleUnit());
    openSet(p).add(at);
    rerenderUnits(p, at);
  });
  // 水洗順序條：點方塊 → 展開並捲到該單元（用事件代理，方塊重畫後仍有效）
  document.querySelector(`.flow-strip[data-flow-id="${p.id}"]`).addEventListener("click", (e)=>{
    const chip = e.target.closest(".flow-chip");
    if(!chip) return;
    const i = Number(chip.dataset.fidx);
    openSet(p).add(i);
    rerenderUnits(p, i, true);
  });
  wireUnitsRows(p);
}

// 改任何數字後，同步更新收合摘要、順序條、「自動：xx°C」提示（不重畫整個表單，輸入不會中斷）
function refreshUnitUI(p){
  const root = unitsRoot(p);
  if(!root) return;
  p.units.forEach((u, i) => {
    const el = root.querySelector(`[data-usum="${i}"]`);
    if(el) el.textContent = unitSummary(p, i);
    const tn = root.querySelector(`[data-utotal="${i}"]`);
    if(tn) tn.textContent = totalNoteText(p, i);
  });
  const fl = document.querySelector(`.flow-strip[data-flow-id="${p.id}"]`);
  if(fl) fl.innerHTML = flowHTML(p);
  refreshAutoPlaceholders(p);
}
function refreshAutoPlaceholders(p){
  const root = unitsRoot(p);
  if(!root) return;
  root.querySelectorAll('.u-input[data-field="recycledWaterTemp"]').forEach(el=>{
    el.placeholder = autoTempText(p, Number(el.dataset.uidx));
  });
}

function wireUnitsRows(p){
  const root = unitsRoot(p);
  root.querySelectorAll(".u-input").forEach(el=>{
    const evt = el.tagName === "SELECT" ? "change" : "input";
    el.addEventListener(evt, ()=>{
      const uidx = Number(el.dataset.uidx);
      const field = el.dataset.field;
      const u = p.units[uidx];
      if(field === "sprayTemp"){
        u.sprayTemps[Number(el.dataset.sprayidx)] = Number(el.value) || 0;
        refreshUnitUI(p);
        return;
      }
      if(field === "type"){
        u.type = el.value;
        if(uidx === p.units.length - 1){ rerenderUnits(p); return; } // 末端單元只換單鼓／雙鼓，不動溫度
        if(u.type === "stackedWash" && (!u.sprayTemps || u.sprayTemps.length === 0)){
          u.sprayCount = u.sprayCount || 6;
          u.sprayTemps = Array(u.sprayCount).fill(u.targetTemp || 80);
        }
        if(u.type === "stackedWash" && u.processTime == null){
          u.processTime = 5;
        }
        if(u.type !== "stackedWash" && u.targetTemp == null){
          u.targetTemp = 80;
        }
        rerenderUnits(p);
        return;
      }
      if(field === "sprayCount"){
        const n = Math.max(1, Math.round(Number(el.value)) || 1);
        const old = u.sprayTemps || [];
        const fallback = old[0] != null ? old[0] : 80;
        u.sprayCount = n;
        u.sprayTemps = Array.from({length:n}, (_, i)=> old[i] != null ? old[i] : fallback);
        rerenderUnits(p);
        return;
      }
      // 留空＝自動（回流水溫）／不加熱（最終單元目標溫度）
      if(field === "recycledWaterTemp" || field === "targetTemp"){
        u[field] = (el.value === "") ? null : (Number(el.value) || 0);
      } else {
        u[field] = Number(el.value) || 0;
      }
      refreshUnitUI(p);
    });
  });

  // 點單元標題：展開／收合
  root.querySelectorAll(".unit-head").forEach(head=>{
    head.addEventListener("click", (e)=>{
      if(e.target.closest("button")) return;
      const i = Number(head.dataset.utoggle);
      const o = openSet(p);
      const card = head.closest(".unit-card");
      if(o.has(i)){ o.delete(i); card.classList.remove("open"); }
      else { o.add(i); card.classList.add("open"); }
      const fl = document.querySelector(`.flow-strip[data-flow-id="${p.id}"]`);
      if(fl) fl.innerHTML = flowHTML(p);
    });
  });

  root.querySelectorAll(".icon-btn.del").forEach(btn=>{
    btn.addEventListener("click", ()=>{
      const idx = Number(btn.dataset.deluidx);
      const o = openSet(p);
      o.delete(idx);
      shiftOpen(p, idx + 1, -1);
      p.units.splice(idx, 1);
      rerenderUnits(p);
    });
  });

  // 中間單元上移／下移：移動後自動捲到新位置並閃一下底色
  root.querySelectorAll(".icon-btn[data-moveidx]").forEach(btn=>{
    btn.addEventListener("click", ()=>{
      const idx = Number(btn.dataset.moveidx);
      const to = idx + Number(btn.dataset.dir);
      if(to < 1 || to > p.units.length - 2) return;
      const o = openSet(p);
      const a = o.has(idx), b = o.has(to);
      o.delete(idx); o.delete(to);
      if(a) o.add(to);
      if(b) o.add(idx);
      o.add(to);
      const tmp = p.units[idx];
      p.units[idx] = p.units[to];
      p.units[to] = tmp;
      rerenderUnits(p, to, true);
    });
  });

  // 複製此單元：在它後面生出一份，並展開、捲到新單元
  root.querySelectorAll(".mini-btn[data-dupidx]").forEach(btn=>{
    btn.addEventListener("click", ()=>{
      const idx = Number(btn.dataset.dupidx);
      const copy = JSON.parse(JSON.stringify(p.units[idx]));
      shiftOpen(p, idx + 1, 1);
      p.units.splice(idx + 1, 0, copy);
      openSet(p).add(idx + 1);
      rerenderUnits(p, idx + 1, true);
    });
  });

  // 全部噴淋同溫：以第 1 個噴淋的溫度為準
  root.querySelectorAll(".mini-btn[data-sametemp]").forEach(btn=>{
    btn.addEventListener("click", ()=>{
      const u = p.units[Number(btn.dataset.sametemp)];
      if(!u.sprayTemps || !u.sprayTemps.length) return;
      const t = u.sprayTemps[0];
      u.sprayTemps = u.sprayTemps.map(() => t);
      rerenderUnits(p);
    });
  });
}

function rerenderUnits(p, focusIdx, scroll){
  const root = unitsRoot(p);
  root.innerHTML = renderUnitsRowsHTML(p);
  wireUnitsRows(p);
  const fl = document.querySelector(`.flow-strip[data-flow-id="${p.id}"]`);
  if(fl) fl.innerHTML = flowHTML(p);
  if(focusIdx != null){
    const card = root.querySelector(`.unit-card[data-ucard="${focusIdx}"]`);
    if(card){
      card.classList.add("flash");
      if(scroll && card.scrollIntoView) card.scrollIntoView({ block:"center", behavior:"smooth" });
    }
  }
}

function copyProcess(id){
  const src = findProcess(id);
  if(!src) return;
  const c = JSON.parse(JSON.stringify(src));
  processIdCounter++;
  c.id = processIdCounter;
  c.name = src.name + T("copySuffix");
  processes.splice(processes.indexOf(src) + 1, 0, c);
  uiCollapsed.add(src.id); // 原流程自動收合，畫面只看新的這份
  renderProcessList();
  const card = document.querySelector(`.process-card[data-id="${c.id}"]`);
  const input = document.querySelector(`.process-name-input[data-id="${c.id}"]`);
  if(card && card.scrollIntoView) card.scrollIntoView({ block:"start", behavior:"smooth" });
  if(input){ input.focus(); input.select(); }
}

document.getElementById("addProcessBtn").addEventListener("click", addProcess);
document.getElementById("clearProcessBtn").addEventListener("click", ()=>{
  const msg = state.lang==="en" ? "Clear all wash lines and start fresh? This cannot be undone." : "確定要清空所有水洗流程、重新開始嗎？此動作無法復原。";
  if(!confirm(msg)) return;
  processes = [];
  processIdCounter = 0;
  addProcess();
  document.getElementById("resultsOutput").innerHTML = "";
});
addProcess(); // 預設先給一個流程
renderMethodsPanel(); // 「計算方式」分頁的內容也要在一開始就渲染，不是只有切換語言時才畫

function escapeHtmlE(str){
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}



/* ============================================================
   儲存/載入/分享：邏輯比照浸染試染工具與染色能耗工具
   ============================================================ */
const SAVED_SETS_KEY = "contWash_savedSets";
let loadedSetName = "";

function getSavedSets(){
  try{
    return JSON.parse(localStorage.getItem(SAVED_SETS_KEY) || "{}");
  }catch(err){
    console.error("Failed to read saved sets:", err);
    alert(state.lang==="en"
      ? "Unable to read saved sets. This browser/mode may be restricting local storage."
      : "無法讀取已儲存的流程組。此瀏覽器/模式可能限制了本機儲存功能。");
    return null;
  }
}
function setSavedSets(sets){
  try{
    localStorage.setItem(SAVED_SETS_KEY, JSON.stringify(sets));
    return true;
  }catch(err){
    console.error("Failed to save sets:", err);
    alert(state.lang==="en"
      ? "Save failed. Storage may be restricted or full."
      : "儲存失敗：此瀏覽器/模式可能限制了本機儲存功能，或儲存空間已滿。");
    return false;
  }
}

function collectAllData(){
  return { processes: processes, settings: getSettings() };
}
// 舊存檔換算成目前的「用水量（總）」輸入（schema 3）：
//  schema 1（v7 以前）：waterRatio 本來就是單元總水量；
//  schema 2（v8–v24）：freshWater 是新水，總水量 ＝ 新水 ＋ 後一單元送回的回流水（由後往前算）。
// 換算後各單元的總水量與新水都和舊版一致，結果不變。
function migrateToFreshInput(p){
  if(p.schema === 3) return;
  if(p.schema === 2){
    let incoming = 0;
    for(let i = p.units.length - 1; i >= 0; i--){
      const u = p.units[i];
      const total = (Number(u.freshWater) || 0) + incoming;
      u.totalWater = Math.round(total * 1000) / 1000;
      delete u.freshWater;
      const ratio = (i === 0) ? 0 : (Number(u.recycleRatio) || 0) / 100;
      incoming = total * ratio;
    }
  } else {
    p.units.forEach(u => {
      u.totalWater = Number(u.waterRatio) || 0;
      delete u.waterRatio;
    });
  }
  p.schema = 3;
}

function applyAllData(data){
  processes = data.processes || [];
  if(processes.length === 0) processes.push(createProcess());
  // 載入舊存檔：補齊沒有的欄位、讓流程編號不跟之後新增的流程重複
  let maxId = 0;
  processes.forEach((p, i) => {
    if(!p.id) p.id = i + 1;
    if(p.id > maxId) maxId = p.id;
    if(!hasNumber(p.coldWaterTemp)) p.coldWaterTemp = 30;
    migrateToFreshInput(p);
  });
  processIdCounter = maxId;
  applySettingsToForm(data.settings || DEFAULT_SETTINGS);
  renderProcessList();
  document.getElementById("resultsOutput").innerHTML = "";
}

function saveProcessSet(){
  const typedName = document.getElementById("setNameInput").value.trim();
  const setName = typedName || loadedSetName;
  if(!setName){
    alert(state.lang==="en" ? "Please enter a name." : "請輸入流程組名稱。");
    return;
  }
  const existing = getSavedSets();
  if(existing === null) return;
  if(existing[setName]){
    const msg = state.lang==="en" ? `A set named "${setName}" already exists. Overwrite it?` : `已存在同名流程組「${setName}」，是否要覆蓋？`;
    if(!confirm(msg)) return;
  }
  existing[setName] = collectAllData();
  if(!setSavedSets(existing)) return;
  updateSetList();
  document.getElementById("savedSetsSel").value = setName;
  loadedSetName = setName;
  const input = document.getElementById("setNameInput");
  input.value = "";
  input.placeholder = state.lang==="en" ? `Loaded: ${setName} (blank = overwrite)` : `目前載入：${setName}（留空即覆蓋）`;
  alert(state.lang==="en" ? "Saved!" : "儲存成功！");
}

function loadProcessSet(){
  const sel = document.getElementById("savedSetsSel");
  const name = sel.value;
  if(!name) return;
  const sets = getSavedSets();
  if(sets === null) return;
  const data = sets[name];
  if(!data){
    alert(state.lang==="en" ? "Set not found." : "找不到流程組。");
    return;
  }
  applyAllData(data);
  loadedSetName = name;
  const input = document.getElementById("setNameInput");
  input.value = "";
  input.placeholder = state.lang==="en" ? `Loaded: ${name} (blank = overwrite)` : `目前載入：${name}（留空即覆蓋）`;
  alert(state.lang==="en" ? "Loaded!" : "載入成功！");
}

function deleteProcessSet(){
  const sel = document.getElementById("savedSetsSel");
  const name = sel.value;
  if(!name){
    alert(state.lang==="en" ? "Please select one to delete." : "請選擇要刪除的流程組。");
    return;
  }
  const msg = state.lang==="en" ? `Delete "${name}"?` : `確定要刪除「${name}」嗎？`;
  if(!confirm(msg)) return;
  const sets = getSavedSets();
  if(sets === null) return;
  delete sets[name];
  if(!setSavedSets(sets)) return;
  updateSetList();
  alert(state.lang==="en" ? "Deleted." : "刪除成功！");
}

function updateSetList(){
  const sets = getSavedSets();
  const sel = document.getElementById("savedSetsSel");
  const current = sel.value;
  sel.innerHTML = `<option value="">${T("selectSetOpt")}</option>`;
  if(sets){
    Object.keys(sets).sort().forEach(name=>{
      const opt = document.createElement("option");
      opt.value = name; opt.textContent = name;
      sel.appendChild(opt);
    });
  }
  sel.value = current;
}
updateSetList();

async function shareToolUrl(){
  const url = window.location.href;
  const btn = document.getElementById("shareBtn");
  const original = btn.innerHTML;
  try{
    if(navigator.clipboard && navigator.clipboard.writeText){
      await navigator.clipboard.writeText(url);
    }else{
      const ta = document.createElement("textarea");
      ta.value = url; ta.style.position="fixed"; ta.style.opacity="0";
      document.body.appendChild(ta); ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
    }
    btn.textContent = state.lang==="en" ? "Copied!" : "已複製！";
    setTimeout(()=>{ btn.innerHTML = original; }, 2000);
  }catch(err){
    console.error("Copy failed:", err);
    alert(state.lang==="en" ? "Copy failed — please copy the URL from the address bar manually." : "複製失敗，請手動複製網址列的網址。");
  }
}



/* ============================================================
   計算引擎
   ------------------------------------------------------------
   新鮮水以「進水溫度」進入各單元，與後一單元送回來的回流水混合，
   再在單元內加熱到目標溫度（不再把全部新鮮水先預熱到熱水溫度）。
   ============================================================ */
function heatingEnergy(waterMass, inletTemp, outletTemp){
  return Math.max(0, (waterMass * 4.186 * (outletTemp - inletTemp)) / 3600);
}

function calcTotalPower(units, settings){
  let total = settings.baseLoadPower;
  units.forEach((u, idx) => {
    const isFinal = idx === units.length - 1;
    const type = isFinal ? (u.type === "doubleDrum" ? "doubleDrum" : "singleDrum") : u.type;
    if(type === "doubleDrum") total += settings.doubleDrumPower;
    else if(type === "stackedWash") total += settings.stackedWashPower;
    else total += settings.singleDrumPower;
  });
  return total;
}

function calcUnitWaterRequirement(p, idx, role, totalFabricWeight, incomingRecycledWater, isLast, inletTemp){
  const unit = p.units[idx];
  const totalRatio = Math.max(0, Number(unit.totalWater) || 0);
  const recycleRatio = (role === "first") ? 0 : (unit.recycleRatio || 0) / 100;
  const targetTemp = hasNumber(unit.targetTemp) ? Number(unit.targetTemp) : inletTemp;
  const recycledWaterTemp = isLast ? inletTemp : effectiveRecycledTemp(p, idx);

  // 總水量是使用者設定的；其中回流水 ＝ 後一單元送回來的水（最多到本單元總水量），其餘補新水（最後一個單元沒有回流水來源）
  const totalWater = totalFabricWeight * totalRatio;
  const recycledWater = isLast ? 0 : Math.min(totalWater, incomingRecycledWater);
  const freshWater = totalWater - recycledWater;

  const type = isLast ? "finalUnit" : unit.type;
  const data = {
    unit, role, type, totalWater, recycledWater, freshWater, targetTemp, recycledWaterTemp,
    providedRecycledWater: totalWater * recycleRatio
  };
  if(type === "stackedWash"){
    data.sprayTemps = (unit.sprayTemps || []).slice();
  }
  return data;
}

function calcUnitHeatingEnergy(d, inletTemp){
  if(!(d.totalWater > 0)) return 0;
  const mixedTemp = (d.freshWater * inletTemp + d.recycledWater * d.recycledWaterTemp) / d.totalWater;
  if(d.type === "stackedWash"){
    const n = d.sprayTemps.length || 1;
    const waterPerSpray = d.totalWater / n;
    let total = 0;
    d.sprayTemps.forEach(t => { total += heatingEnergy(waterPerSpray, mixedTemp, t); });
    return total;
  }
  return heatingEnergy(d.totalWater, mixedTemp, d.targetTemp);
}

function calcProcessEnergy(p, settings){
  const totalFabricWeight = (p.fabricWeight / 1000) * p.fabricLength; // kg
  const inletTemp = inletTempOf(p);

  const unitsRev = p.units.slice().reverse();
  let unitsData = [];
  let totalWaterConsumption = 0;
  let totalHeatingEnergy = 0;
  let additionalProcessTime = 0;
  let availableRecycledWater = 0;

  unitsRev.forEach((unit, i) => {
    const isLast = i === 0;
    const idxInOriginal = p.units.length - 1 - i;
    const role = unitRole(p, idxInOriginal);
    const d = calcUnitWaterRequirement(p, idxInOriginal, role, totalFabricWeight, availableRecycledWater, isLast, inletTemp);
    unitsData.unshift(d);
    totalWaterConsumption += d.freshWater;
    availableRecycledWater = d.providedRecycledWater;
  });

  unitsData.forEach(d => {
    totalHeatingEnergy += calcUnitHeatingEnergy(d, inletTemp);
    if(d.type === "stackedWash") additionalProcessTime += (d.unit.processTime || 0);
  });

  const baseProcessTime = p.fabricLength / p.fabricSpeed;
  const totalWashingTime = baseProcessTime + additionalProcessTime;
  const totalProcessTime = settings.preheatingTime + totalWashingTime;

  const totalEquipmentPower = calcTotalPower(p.units, settings);
  const preheatingElectricityConsumption = totalEquipmentPower * (settings.preheatingTime / 60);
  const washingElectricityConsumption = totalEquipmentPower * (totalWashingTime / 60);
  const totalElectricityConsumption = preheatingElectricityConsumption + washingElectricityConsumption;

  const totalThermalEnergy = totalHeatingEnergy * (1 - settings.heatRecoveryEfficiency / 100) / settings.insulationFactor;

  const boilerEfficiency = settings.boilerEfficiency / 100;
  const steamConsumption = (totalThermalEnergy * 3600) / (settings.steamLatentHeat * boilerEfficiency);
  const fuelConsumption = (totalThermalEnergy * 3600) / (settings.fuelHeatValue * boilerEfficiency);

  const electricityCarbonEmissions = totalElectricityConsumption * settings.electricityCarbonFactor;
  const fuelCarbonEmissions = fuelConsumption * settings.carbonFactor;
  const totalCarbonEmissions = electricityCarbonEmissions + fuelCarbonEmissions;

  return {
    name: p.name,
    fabricWeight: totalFabricWeight, fabricSpeed: p.fabricSpeed, fabricLength: p.fabricLength,
    inletTemp,
    waterConsumption: totalWaterConsumption,
    totalElectricityConsumption,
    thermalEnergy: totalThermalEnergy,
    steamConsumption, fuelConsumption,
    electricityCarbonEmissions, fuelCarbonEmissions, carbonEmissions: totalCarbonEmissions,
    totalProcessTime,
    unitsData
  };
}



/* ============================================================
   計算結果 渲染 + 比較長條圖（純手繪 SVG，離線可用，不依賴任何外部函式庫）
   ============================================================ */
const CHART_COLORS = ["rgba(135, 95, 40, 0.82)", "rgba(40, 105, 140, 0.82)", "rgba(35, 115, 85, 0.82)", "rgba(155, 85, 45, 0.82)", "rgba(105, 70, 150, 0.82)", "rgba(55, 110, 125, 0.82)"];

function numFmt(val, digits){
  if(!isFinite(val)) return "–";
  return val.toLocaleString(undefined, { minimumFractionDigits:digits, maximumFractionDigits:digits });
}

function runCalculation(){
  const settings = getSettings();
  const results = processes.map(p => calcProcessEnergy(p, settings));
  renderResultsOutput(results);
}
document.getElementById("calcBtn").addEventListener("click", runCalculation);

function getUnitTypeName(type){
  switch(type){
    case "singleDrum": return T("singleDrum");
    case "doubleDrum": return T("doubleDrum");
    case "stackedWash": return T("stackedWash");
    case "finalUnit": return T("finalColdUnitLabel");
    default: return type;
  }
}

function renderUnitsSummaryTable(r){
  const rows = r.unitsData.map((d, idx) => {
    const isFirst = idx === 0;
    const recycleDisplay = isFirst ? "–" : ((d.providedRecycledWater / d.totalWater) * 100).toFixed(0) + "%";
    const tempDisplay = d.type === "stackedWash" ? d.sprayTemps.map(t=>t+"°C").join(" / ") : (d.targetTemp != null ? d.targetTemp + "°C" : "–");
    return `<tr>
      <td data-label="${T('unitCol')}">${idx+1}. ${getUnitTypeName(d.type)}</td>
      <td data-label="${T('tempCol')}">${tempDisplay}</td>
      <td data-label="${T('waterRatioCol')}">${numFmt(d.totalWater / r.fabricWeight, 2)}</td>
      <td data-label="${T('recycleRatioCol')}">${recycleDisplay}</td>
      <td data-label="${T('freshWaterCol')}">${numFmt(d.freshWater / r.fabricWeight, 2)}</td>
    </tr>`;
  }).join("");
  return `<table class="units-table">
    <thead><tr><th>${T('unitCol')}</th><th>${T('tempCol')}</th><th>${T('waterRatioCol')}</th><th>${T('recycleRatioCol')}</th><th>${T('freshWaterCol')}</th></tr></thead>
    <tbody>${rows}</tbody>
  </table>`;
}

// 第二個單元起，回流比全部是 0（或沒填）＝使用者還沒設定回流，結果的加熱量可能偏高
function noRecycleSet(p){
  if(!p || !p.units) return false;
  return !p.units.some((u, i) => i > 0 && (Number(u.recycleRatio) || 0) > 0);
}
// 結果卡片上方的提醒：列出「沒有計入」的項目（回流、熱回收），讓人知道加熱量是偏高的估算
function notCountedNote(p){
  const items = [];
  if(noRecycleSet(p)) items.push(T("ncRecycle"));
  if((Number(getSettings().heatRecoveryEfficiency) || 0) <= 0) items.push(T("ncHeatRec"));
  if(!items.length) return "";
  return `<p class="warn-note" style="margin:0 0 12px;">${T("ncNote").replace("{items}", items.join(state.lang === "en" ? ", " : "、"))}</p>`;
}
// 與第一個流程比較（每公斤布料）：回傳小字百分比；綠＝較低、紅＝較高
// 結果卡片的進布條件列：標籤去掉「(單位)」與結尾冒號，避免和後面的數值單位重複
function condLabel(key){
  return T(key).replace(/\s*[(（][^)）]*[)）]\s*:?\s*$/, "").replace(/:\s*$/, "");
}
function resDelta(cur, base){
  if(!isFinite(cur) || !isFinite(base) || base === 0) return "";
  const pct = (cur / base - 1) * 100;
  if(Math.abs(pct) < 0.05) return `<br><span class="rd-delta zero">±0%</span>`;
  const s = (pct > 0 ? "+" : "−") + Math.abs(pct).toFixed(1) + "%";
  return `<br><span class="rd-delta ${pct > 0 ? "up" : "down"}">${s}</span>`;
}
function renderCompareTable(results){
  const en = state.lang === "en";
  const rows = [
    [en?"Water (L/kg)":"用水 (L/kg)", r=>r.waterConsumption/r.fabricWeight, 2],
    [en?"Thermal (kWh/kg)":"熱能 (kWh/kg)", r=>r.thermalEnergy/r.fabricWeight, 3],
    [en?"Electricity (kWh/kg)":"電力 (kWh/kg)", r=>r.totalElectricityConsumption/r.fabricWeight, 3],
    [en?"Steam (kg/kg)":"蒸汽 (kg/kg)", r=>r.steamConsumption/r.fabricWeight, 3],
    [en?"Total carbon (kg/kg)":"總碳排 (kg/kg)", r=>r.carbonEmissions/r.fabricWeight, 3],
    [en?"Time (min)":"時間 (分鐘)", r=>r.totalProcessTime, 1]
  ];
  const two = results.length === 2;
  const head = results.map((r,i)=>`<th><span class="cmp-dot" style="background:${CHART_COLORS[i % CHART_COLORS.length]}"></span>${escapeHtmlE(r.name)}</th>`).join("") + (two ? `<th>${en?"Diff":"差異"}</th>` : "");
  const body = rows.map(([label, f, dg])=>{
    const base = f(results[0]);
    const cells = results.map((r,i)=>`<td>${numFmt(f(r),dg)}${(!two && i>0) ? resDelta(f(r), base) : ""}</td>`).join("");
    const diff = two ? `<td class="cmp-diff">${resDelta(f(results[1]), base).replace("<br>","") || "—"}</td>` : "";
    return `<tr><th scope="row">${label}</th>${cells}${diff}</tr>`;
  }).join("");
  return `<div class="card"><h2>${en?"Side-by-side":"並排對照"}</h2><div class="cmp-scroll"><table class="cmp-table"><thead><tr><th></th>${head}</tr></thead><tbody>${body}</tbody></table></div><p class="res-dnote">${T("cmpNote").replace("{name}", escapeHtmlE(results[0].name))}</p></div>`;
}
function renderResultsOutput(results){
  const container = document.getElementById("resultsOutput");
  if(results.length === 0){
    container.innerHTML = `<div class="card"><p class="sub" style="margin:0;">${T("noProcessesMsg")}</p></div>`;
    return;
  }

  const compareHtml = results.length >= 2 ? renderCompareTable(results) + `
    <div class="compare-grid">
      <div class="card">
        <h2>${T("waterCompareTitle")}</h2>
        <div id="waterBarWrap"></div>
      </div>
      <div class="card">
        <h2>${T("energyCompareTitle")}</h2>
        <div id="energyBarWrap"></div>
      </div>
    </div>
  ` : "";

  container.innerHTML = compareHtml + `<div class="results-grid">${results.map((r,i)=>`
    <div class="card result-card" style="border-top:4px solid ${CHART_COLORS[i % CHART_COLORS.length]};">
      <h2>${escapeHtmlE(r.name)}</h2>
      <p class="res-cond">${condLabel("fabricSpeedLabel")} ${r.fabricSpeed} m/min ｜ ${condLabel("fabricWeightLabel")} ${(r.fabricWeight*1000/r.fabricLength).toFixed(0)} g/m ｜ ${condLabel("fabricLengthLabel")} ${r.fabricLength} m ｜ ${condLabel("coldWaterTempLabel")} ${r.inletTemp}°C</p>
      ${notCountedNote(processes[i])}
      <table class="result-data-table">
        <thead>
          <tr><th></th><th>${T("totalConsumptionCol")}</th><th>${T("perKgCol")}</th></tr>
        </thead>
        <tbody>
          <tr><td>${T("waterResultLabel")}</td><td><span class="rdv">${numFmt(r.waterConsumption,1)}</span><span class="rdu"> L</span></td><td><span class="rdv">${numFmt(r.waterConsumption/r.fabricWeight,2)}</span><span class="rdu"> L/kg</span>${i>0?resDelta(r.waterConsumption/r.fabricWeight, results[0].waterConsumption/results[0].fabricWeight):""}</td></tr>
          <tr><td>${T("thermalResultLabel")}</td><td><span class="rdv">${numFmt(r.thermalEnergy,2)}</span><span class="rdu"> kWh</span></td><td><span class="rdv">${numFmt(r.thermalEnergy/r.fabricWeight,3)}</span><span class="rdu"> kWh/kg</span>${i>0?resDelta(r.thermalEnergy/r.fabricWeight, results[0].thermalEnergy/results[0].fabricWeight):""}</td></tr>
          <tr><td>${T("electricityResultLabel")}</td><td><span class="rdv">${numFmt(r.totalElectricityConsumption,2)}</span><span class="rdu"> kWh</span></td><td><span class="rdv">${numFmt(r.totalElectricityConsumption/r.fabricWeight,3)}</span><span class="rdu"> kWh/kg</span>${i>0?resDelta(r.totalElectricityConsumption/r.fabricWeight, results[0].totalElectricityConsumption/results[0].fabricWeight):""}</td></tr>
          <tr><td>${T("steamResultLabel")}</td><td><span class="rdv">${numFmt(r.steamConsumption,1)}</span><span class="rdu"> kg</span></td><td><span class="rdv">${numFmt(r.steamConsumption/r.fabricWeight,3)}</span><span class="rdu"> kg/kg</span>${i>0?resDelta(r.steamConsumption/r.fabricWeight, results[0].steamConsumption/results[0].fabricWeight):""}</td></tr>
          <tr><td>${T("fuelResultLabel")}</td><td><span class="rdv">${numFmt(r.fuelConsumption,2)}</span><span class="rdu"> kg</span></td><td><span class="rdv">${numFmt(r.fuelConsumption/r.fabricWeight,3)}</span><span class="rdu"> kg/kg</span>${i>0?resDelta(r.fuelConsumption/r.fabricWeight, results[0].fuelConsumption/results[0].fabricWeight):""}</td></tr>
          <tr><td>${T("electricityCarbonLabel")}</td><td><span class="rdv">${numFmt(r.electricityCarbonEmissions,2)}</span><span class="rdu"> kg</span></td><td><span class="rdv">${numFmt(r.electricityCarbonEmissions/r.fabricWeight,3)}</span><span class="rdu"> kg/kg</span>${i>0?resDelta(r.electricityCarbonEmissions/r.fabricWeight, results[0].electricityCarbonEmissions/results[0].fabricWeight):""}</td></tr>
          <tr><td>${T("fuelCarbonLabel")}</td><td><span class="rdv">${numFmt(r.fuelCarbonEmissions,2)}</span><span class="rdu"> kg</span></td><td><span class="rdv">${numFmt(r.fuelCarbonEmissions/r.fabricWeight,3)}</span><span class="rdu"> kg/kg</span>${i>0?resDelta(r.fuelCarbonEmissions/r.fabricWeight, results[0].fuelCarbonEmissions/results[0].fabricWeight):""}</td></tr>
          <tr><td>${T("carbonResultLabel")}</td><td><span class="rdv">${numFmt(r.carbonEmissions,2)}</span><span class="rdu"> kg</span></td><td><span class="rdv">${numFmt(r.carbonEmissions/r.fabricWeight,3)}</span><span class="rdu"> kg/kg</span>${i>0?resDelta(r.carbonEmissions/r.fabricWeight, results[0].carbonEmissions/results[0].fabricWeight):""}</td></tr>
          <tr><td>${T("timeResultLabel")}</td><td colspan="2"><span class="rdv">${numFmt(r.totalProcessTime,1)}</span><span class="rdu"> ${state.lang==="en"?"min":"分鐘"}</span>${i>0?resDelta(r.totalProcessTime, results[0].totalProcessTime):""}</td></tr>
        </tbody>
      </table>
      ${i>0?`<p class="res-dnote">${T("deltaNote").replace("{name}", escapeHtmlE(results[0].name))}</p>`:""}
      <details class="res-det"><summary>${T("unitDetailsTitle")}（${(processes[i].units || []).length}）</summary><div class="process-summary">${renderUnitsSummaryTable(r)}</div></details>
    </div>
  `).join("")}</div>`;

  if(results.length >= 2){
    document.getElementById("waterBarWrap").innerHTML = renderGroupedBarSVG(
      [{ label: state.lang==="en" ? "Water (L/kg)" : "用水量 (L/kg)", values: results.map(r=>r.waterConsumption/r.fabricWeight) }],
      results.map(r=>r.name)
    );
    document.getElementById("energyBarWrap").innerHTML = renderGroupedBarSVG(
      [
        { label: state.lang==="en" ? "Thermal (kWh/kg)" : "熱能 (kWh/kg)", values: results.map(r=>r.thermalEnergy/r.fabricWeight) },
        { label: state.lang==="en" ? "Electricity (kWh/kg)" : "電力 (kWh/kg)", values: results.map(r=>r.totalElectricityConsumption/r.fabricWeight) },
        { label: state.lang==="en" ? "CO₂ (kg/kg)" : "CO₂ (kg/kg)", values: results.map(r=>r.carbonEmissions/r.fabricWeight) }
      ],
      results.map(r=>r.name)
    );
  }
}

// 分組長條圖：每個「類別」底下並排各流程的長條，方便互相比較
function renderGroupedBarSVG(categories, processNames){
  const svgW = 340;
  const svgH = 225;
  const padL = 44;
  const padR = 16;
  const padT = 26;
  const padB = 44; // Increased bottom padding for 2-line category labels
  const legendH = 22;

  const plotW = svgW - padL - padR; // 280
  const plotH = svgH - padT - padB - legendH; // 133

  const allVals = categories.flatMap(c => c.values);
  let maxVal = Math.max(...allVals, 0.001) * 1.22;
  if(!isFinite(maxVal) || maxVal === 0) maxVal = 1.0;

  const yOf = (v) => padT + plotH - (v / maxVal) * plotH;

  const numCats = categories.length;
  const numProcs = Math.max(1, processNames.length);

  let barW, barGap, groupW;
  if(numCats === 1){
    barW = Math.min(36, Math.max(20, Math.floor(110 / numProcs)));
    barGap = 8;
    groupW = numProcs * barW + (numProcs - 1) * barGap;
  } else {
    const catW = plotW / numCats;
    barW = Math.min(22, Math.max(10, Math.floor((catW - 16) / numProcs)));
    barGap = 4;
    groupW = numProcs * barW + (numProcs - 1) * barGap;
  }

  let svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${svgW} ${svgH}" style="display:block;width:100%;height:auto;font-family:inherit;">`;

  // Grid lines & Y axis ticks
  for(let i = 0; i <= 4; i++){
    const v = maxVal * i / 4;
    const y = yOf(v);
    svg += `<line x1="${padL}" y1="${y.toFixed(1)}" x2="${(padL+plotW).toFixed(1)}" y2="${y.toFixed(1)}" stroke="#E3E1DC" stroke-width="1" stroke-dasharray="3,3"/>`;
    const vStr = v < 10 ? numFmt(v, 1) : numFmt(v, 0);
    svg += `<text x="${padL-6}" y="${(y+3.5).toFixed(1)}" font-size="9.5" font-weight="500" font-family="var(--font-num)" fill="#6B6862" text-anchor="end">${vStr}</text>`;
  }

  // Base X Axis Line
  svg += `<line x1="${padL}" y1="${(padT+plotH).toFixed(1)}" x2="${(padL+plotW).toFixed(1)}" y2="${(padT+plotH).toFixed(1)}" stroke="#C9C6BF" stroke-width="1"/>`;

  // Bars & Category Labels
  categories.forEach((cat, ci) => {
    let groupCenterX;
    if(numCats === 1){
      groupCenterX = padL + plotW / 2;
    } else {
      const catW = plotW / numCats;
      groupCenterX = padL + ci * catW + catW / 2;
    }
    const groupStartX = groupCenterX - groupW / 2;

    cat.values.forEach((v, pi) => {
      const color = CHART_COLORS[pi % CHART_COLORS.length];
      const x = groupStartX + pi * (barW + barGap);
      const y = yOf(v);
      const h = Math.max(1.0, padT + plotH - y);

      // Semi-transparent bar with rounded top
      svg += `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${h.toFixed(1)}" fill="${color}" rx="3" ry="3"/>`;

      // Value label on top of bar
      const vText = v < 10 ? numFmt(v, 2) : numFmt(v, 1);
      svg += `<text x="${(x + barW / 2).toFixed(1)}" y="${(y - 4).toFixed(1)}" font-size="9" font-weight="700" font-family="var(--font-num)" fill="${color}" text-anchor="middle">${vText}</text>`;
    });

    // Category Label - split into title & unit to prevent X-axis text overlap
    const rawLabel = cat.label || "";
    const match = rawLabel.trim().match(/^(.*?)\s*(\([^)]+\))$/);
    const startY = padT + plotH + 15;
    if (match) {
      const title = match[1];
      const unit = match[2];
      svg += `<text x="${groupCenterX.toFixed(1)}" y="${startY.toFixed(1)}" font-size="9.5" font-weight="700" fill="#1C1B19" text-anchor="middle">${escapeHtmlE(title)}</text>`;
      svg += `<text x="${groupCenterX.toFixed(1)}" y="${(startY + 12).toFixed(1)}" font-size="8.5" font-weight="500" fill="#6B6862" text-anchor="middle">${escapeHtmlE(unit)}</text>`;
    } else {
      svg += `<text x="${groupCenterX.toFixed(1)}" y="${(startY + 4).toFixed(1)}" font-size="10" font-weight="700" fill="#1C1B19" text-anchor="middle">${escapeHtmlE(rawLabel)}</text>`;
    }
  });

  // Legend at Bottom
  const legendY = padT + plotH + padB + 2;
  let legendX = padL;
  processNames.forEach((name, pi) => {
    const color = CHART_COLORS[pi % CHART_COLORS.length];
    svg += `<circle cx="${(legendX + 5).toFixed(1)}" cy="${(legendY + 4).toFixed(1)}" r="4" fill="${color}"/>`;
    svg += `<text x="${(legendX + 13).toFixed(1)}" y="${(legendY + 7).toFixed(1)}" font-size="10" font-weight="600" fill="#6B6862">${escapeHtmlE(name)}</text>`;
    legendX += 13 + name.length * 7.5 + 14;
  });

  svg += `</svg>`;
  return svg;
}




  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("./sw.js").catch(err => {
        console.error("Service Worker 註冊失敗:", err);
      });
    });
  }


/* ============================================================
   拍照 AI 匯入（不串 API）
   ------------------------------------------------------------
   流程：複製固定 AI 指令 → 使用者拿機台畫面照片問任一 AI → 把 AI 回的
   CWH1{...} 代碼貼回來 → 預覽確認 → 新增一個水洗流程（不動現有流程）。
   規格見專案 claude/連續水洗/AI匯入_規格.md
   ============================================================ */
let aiTargetId = null; // null＝新增流程；數字＝取代該流程的單元
let aiParsed = null; // { name, speed, items:[{kind:"unit"|"padding", ...}], notes, warn }

function aiStr(k){ return T(k); }
function aiNum(v){ return (typeof v === "number" && isFinite(v)) ? v : (typeof v === "string" && v.trim() !== "" && isFinite(Number(v)) ? Number(v) : null); }

// 容錯取出 JSON：找 CWH1，去掉 ``` 與全形引號，以括號深度（略過字串內容）取出第一個完整 {...}
function aiExtractJson(text){
  let t = String(text || "").replace(/```[a-zA-Z]*/g, "").replace(/[\u201C\u201D\u201E\u201F\uFF02]/g, '"').replace(/[\u2018\u2019]/g, "'");
  let from = t.indexOf("CWH1");
  from = t.indexOf("{", from >= 0 ? from : 0);
  if(from < 0) return null;
  let depth = 0, inStr = false, esc = false;
  for(let i = from; i < t.length; i++){
    const c = t[i];
    if(inStr){
      if(esc) esc = false; else if(c === "\\") esc = true; else if(c === '"') inStr = false;
    } else if(c === '"') inStr = true;
    else if(c === "{") depth++;
    else if(c === "}"){ depth--; if(depth === 0) return t.slice(from, i + 1); }
  }
  return null;
}

function aiParse(text){
  if(!String(text || "").trim()) return { empty:true };
  const raw = aiExtractJson(text);
  if(!raw) return { err:"aiErrNoCode" };
  let obj = null;
  try{ obj = JSON.parse(raw); }
  catch(e){
    try{ obj = JSON.parse(raw.replace(/,\s*([}\]])/g, "$1")); }catch(e2){ return { err:"aiErrParse" }; }
  }
  if(!obj || typeof obj !== "object" || !Array.isArray(obj.units)) return { err:"aiErrParse" };
  const unc = new Set((Array.isArray(obj.uncertain) ? obj.uncertain : []).map(x => String(x).replace(/\s+/g, "")));
  const flagU = i => { for(const k of unc){ if(k.indexOf("units[" + i + "]") === 0) return true; } return false; };
  const flagF = (i, f) => unc.has("units[" + i + "]." + f);
  const items = [];
  obj.units.forEach((u, i) => {
    if(!u || typeof u !== "object") return;
    const ty = String(u.type || "");
    if(ty === "padding"){
      items.push({ kind:"padding", note:String(u.note || ""), include:false, ask:flagU(i) });
      return;
    }
    if(["singleDrum","doubleDrum","stackedWash","final"].indexOf(ty) < 0) return;
    const it = { kind:"unit", type:ty, drums:(aiNum(u.drums) === 2 ? 2 : 1), include:true, ask:flagU(i), askWater:flagF(i, "freshWater"), askTemp:flagF(i, "targetTemp") || flagF(i, "sprayTemps"), missing:false };
    const fw = aiNum(u.freshWater);
    if(fw === null){ it.freshWater = 0; it.missing = true; it.ask = true; it.askWater = true; } else it.freshWater = Math.max(0, fw);
    if(ty === "stackedWash"){
      let temps = Array.isArray(u.sprayTemps) ? u.sprayTemps.map(aiNum).filter(x => x !== null) : [];
      if(!temps.length){ temps = [50,50,50,50]; it.missing = true; it.ask = true; it.askTemp = true; }
      let pt = aiNum(u.processTime);
      if(pt === null){ pt = 5; it.missing = true; it.ask = true; }
      it.sprayTemps = temps; it.processTime = Math.max(0, pt);
    } else {
      const tt = aiNum(u.targetTemp);
      it.targetTemp = (tt === null || tt <= 0) ? null : tt;
    }
    items.push(it);
  });
  if(!items.some(x => x.kind === "unit")) return { err:"aiErrNoUnit" };
  const sp = aiNum(obj.speed);
  return { name:String(obj.name || "").trim(), speed:(sp !== null && sp > 0) ? sp : null, items:items, notes:String(obj.notes || "").trim() };
}

// 把預覽裡勾選「帶入」的單元，轉成工具的水洗流程
function aiBuildProcess(parsed){
  const warns = [];
  let list = [];
  parsed.items.forEach(it => {
    if(!it.include) return;
    if(it.kind === "padding"){ list.push({ type:"doubleDrum", freshWater:0, targetTemp:null }); return; }
    list.push(it);
  });
  if(!list.length) return null;
  // 最後一個單元必須是末端鼓；不是鼓就補一個
  const last = list[list.length - 1];
  let finalSrc;
  if(last.type === "stackedWash"){
    finalSrc = { freshWater:0, targetTemp:null };
    warns.push(aiStr("aiWarnFinal"));
  } else {
    finalSrc = last; list = list.slice(0, -1);
  }
  if(!list.length){ // 只有一個末端鼓時，補一個第一單元（流程至少要有第一單元與末端單元）
    list.push({ type:"doubleDrum", freshWater:0, targetTemp:null });
    warns.push(aiStr("aiWarnFirst"));
  }
  const units = list.map((u, i) => {
    const ty = (u.type === "final") ? "singleDrum" : u.type;
    if(ty === "stackedWash"){
      const x = defaultStackedUnit(u.sprayTemps.slice(), u.processTime, u.freshWater);
      x.recycleRatio = 0; // 回流比畫面上讀不到，匯入一律 0，使用者自行填
      if(i === 0) delete x.recycleRatio;
      return x;
    }
    const x = { type:ty, totalWater:u.freshWater, recycleRatio:0, recycledWaterTemp:null, targetTemp:hasNumber(u.targetTemp) ? Number(u.targetTemp) : null };
    if(i === 0) delete x.recycleRatio;
    return x;
  });
  const finalType = (finalSrc.type === "doubleDrum" || (finalSrc.type === "final" && finalSrc.drums === 2)) ? "doubleDrum" : "singleDrum";
  units.push({ type:finalType, totalWater:finalSrc.freshWater || 0, recycleRatio:0, targetTemp:hasNumber(finalSrc.targetTemp) ? Number(finalSrc.targetTemp) : null });
  processIdCounter++;
  const p = {
    id: processIdCounter,
    name: parsed.name || (T("processNameDefault") + " " + (processes.length + 1)),
    fabricSpeed: parsed.speed !== null ? parsed.speed : 40, fabricWeight: 500, fabricLength: 1000,
    coldWaterTemp: 30, schema: 3, units: units
  };
  // 第一單元沒有回流比欄位；補上不影響計算，但保持與預設範例一致
  return { process:p, warns:warns };
}

function aiUnitTitle(it, n){
  if(it.kind === "padding") return aiStr("aiPadding");
  if(it.type === "final") return T("finalColdUnitLabel") + (it.drums === 2 ? " · " + getUnitTypeName("doubleDrum") : "");
  return getUnitTypeName(it.type);
}

function aiRenderPreview(){
  const box = document.getElementById("aiPreview");
  const step3 = document.getElementById("aiStep3");
  const go = document.getElementById("aiGo");
  if(!aiParsed || !aiParsed.items){ step3.style.display = "none"; box.innerHTML = ""; go.disabled = true; return; }
  step3.style.display = "";
  const P = aiParsed;
  const esc = escapeHtmlE;
  let h = `<div class="ai-sec">${aiStr("aiSecProc")}</div>
    ${aiTargetId === null ? `<div class="ai-row"><span class="k">${aiStr("aiName")}</span><span class="v">${P.name ? esc(P.name) : "—"}</span>${P.name ? `<span class="ai-ok">✓</span>` : `<span class="ai-no">${aiStr("aiNone")}</span>`}</div>` : ""}
    <div class="ai-row"><span class="k">${aiStr("aiSpeed")}</span><span class="v">${P.speed !== null ? P.speed + " m/min" : "—"}</span>${P.speed !== null ? `<span class="ai-ok">✓</span>` : `<span class="ai-no">${aiStr("aiNone")}</span>`}</div>
    <div class="ai-sec">${aiStr("aiSecUnits")}</div>`;
  let n = 0;
  P.items.forEach((it, i) => {
    const tg = `<label class="ai-tg">${aiStr("aiInclude")}<input type="checkbox" data-aiinc="${i}" ${it.include ? "checked" : ""}><span class="ai-sw"></span></label>`;
    if(it.kind === "padding"){
      h += `<div class="ai-unit skip${it.include ? "" : ""}"><div class="ai-unit-h"><span class="ai-unit-n">–</span>${aiStr("aiPadding")}${tg}</div>
        <div class="ai-unit-d">${it.include ? "" : aiStr("aiSkipped") + "　"}${it.note ? "（" + esc(it.note) + "）" : ""}</div></div>`;
      if(it.include) n++;
      return;
    }
    if(it.include) n++;
    const mark = it.ask ? `<span class="ai-q">${aiStr("aiAsk")}</span>` : `<span class="ai-ok">✓</span>`;
    const water = `${aiStr("aiWater")} ${it.askWater ? `<span class="ai-u">${it.freshWater}</span>` : it.freshWater} L/kg`;
    let d;
    if(it.type === "stackedWash"){
      d = `${aiStr("aiSpray")} ${it.askTemp ? `<span class="ai-u">${it.sprayTemps.join("/")}</span>` : it.sprayTemps.join("/")}°C｜${aiStr("aiDwell")} ${it.processTime} ${aiStr("aiMin")}｜${water}`;
    } else {
      d = `${water}｜${aiStr("aiTarget")} ${it.targetTemp !== null ? (it.askTemp ? `<span class="ai-u">${it.targetTemp}</span>` : it.targetTemp) + "°C" : aiStr("aiNoHeat")}`;
    }
    h += `<div class="ai-unit${it.include ? "" : " off"}"><div class="ai-unit-h"><span class="ai-unit-n">${it.include ? n : "–"}</span>${aiUnitTitle(it)}　${mark}${tg}</div><div class="ai-unit-d">${d}</div></div>`;
  });
  h += `<div class="ai-warn">${aiStr("aiRecycleNote")}</div>`;
  if(P.notes) h += `<div class="ai-warn">${aiStr("aiWarnNote")}${esc(P.notes)}</div>`;
  const built = aiBuildProcess(P);
  if(built && built.warns.length) h += `<div class="ai-warn">${built.warns.map(esc).join("<br>")}</div>`;
  box.innerHTML = h;
  go.disabled = !built;
}

function aiRefreshFromText(){
  const r = aiParse(document.getElementById("aiPaste").value);
  const msg = document.getElementById("aiMsg");
  if(r.empty){ aiParsed = null; msg.innerHTML = ""; }
  else if(r.err){ aiParsed = null; msg.innerHTML = `<div class="ai-err">${aiStr(r.err)}</div>`; }
  else { aiParsed = r; msg.innerHTML = ""; }
  aiRenderPreview();
}

function aiOnLangChange(){
  aiFillStatic();
  const sheet = document.getElementById("aiSheet");
  if(sheet && sheet.classList.contains("show")){
    const r = aiParsed;
    if(r) aiRenderPreview();
    else { const m = document.getElementById("aiMsg"); if(m.firstChild) aiRefreshFromText(); }
  }
}
function aiFillStatic(){
  document.querySelectorAll("#aiSheet [data-i18n]").forEach(el => { el.textContent = T(el.getAttribute("data-i18n")); });
  document.querySelectorAll("#aiSheet [data-i18n-placeholder]").forEach(el => { el.placeholder = T(el.getAttribute("data-i18n-placeholder")); });
  if(typeof aiApplyTarget === "function" && document.getElementById("aiTargetTag")) aiApplyTarget();
}

function aiTargetProc(){ return aiTargetId === null ? null : findProcess(aiTargetId); }
function aiApplyTarget(){
  const tp = aiTargetProc();
  if(aiTargetId !== null && !tp) aiTargetId = null;
  const t = aiTargetProc();
  const tag = document.getElementById("aiTargetTag");
  tag.style.display = t ? "" : "none";
  tag.textContent = t ? T("aiTargetTag").replace("{name}", t.name || "") : "";
  document.getElementById("aiSub").textContent = t ? T("aiSubReplace") : T("aiSub");
  document.getElementById("aiGo").textContent = t ? T("aiGoReplace") : T("aiImport");
  document.getElementById("aiFoot").textContent = t ? T("aiFootReplace") : T("aiFoot");
}
function aiOpen(targetId){
  aiTargetId = (typeof targetId === "number") ? targetId : null;
  aiFillStatic();
  aiApplyTarget();
  document.getElementById("aiPaste").value = "";
  document.getElementById("aiCopyNote").textContent = "";
  document.getElementById("aiCopyFallback").style.display = "none";
  aiParsed = null; aiRefreshFromText();
  document.getElementById("aiDim").classList.add("show");
  document.getElementById("aiSheet").classList.add("show");
}
function aiClose(){
  document.getElementById("aiDim").classList.remove("show");
  document.getElementById("aiSheet").classList.remove("show");
}
function aiCopyPrompt(){
  const text = T("aiPromptText");
  const note = document.getElementById("aiCopyNote");
  const fb = document.getElementById("aiCopyFallback");
  const showFail = () => { note.textContent = aiStr("aiCopyFail"); note.style.color = "var(--danger)"; fb.value = text; fb.style.display = "block"; fb.focus(); fb.select(); };
  const ok = () => { note.textContent = aiStr("aiCopied"); note.style.color = ""; fb.style.display = "none"; };
  if(navigator.clipboard && navigator.clipboard.writeText){
    navigator.clipboard.writeText(text).then(ok, () => {
      fb.value = text; fb.style.display = "block"; fb.select();
      let done = false; try{ done = document.execCommand("copy"); }catch(e){}
      done ? ok() : showFail();
    });
  } else {
    fb.value = text; fb.style.display = "block"; fb.select();
    let done = false; try{ done = document.execCommand("copy"); }catch(e){}
    done ? ok() : showFail();
  }
}
function aiDoImport(){
  if(!aiParsed) return;
  const built = aiBuildProcess(aiParsed);
  if(!built) return;
  const tp = aiTargetProc();
  if(tp){
    if(!confirm(T("aiConfirmReplace").replace("{name}", tp.name || ""))) return;
    tp.units = built.process.units;
    if(aiParsed.speed !== null) tp.fabricSpeed = aiParsed.speed;
    uiOpen[tp.id] = new Set([0]);
    renderProcessList();
    aiClose();
    const c0 = document.querySelector(`.process-card[data-id="${tp.id}"]`);
    if(c0 && c0.scrollIntoView) c0.scrollIntoView({ block:"start", behavior:"smooth" });
    return;
  }
  processes.push(built.process);
  renderProcessList();
  aiClose();
  const card = document.querySelector(`.process-card[data-id="${built.process.id}"]`);
  if(card && card.scrollIntoView) card.scrollIntoView({ block:"start", behavior:"smooth" });
}

document.getElementById("aiCancel").addEventListener("click", aiClose);
document.getElementById("aiDim").addEventListener("click", aiClose);
document.getElementById("aiCopyBtn").addEventListener("click", aiCopyPrompt);
document.getElementById("aiGo").addEventListener("click", aiDoImport);
document.getElementById("aiPaste").addEventListener("input", aiRefreshFromText);
document.getElementById("aiPreview").addEventListener("change", e => {
  const el = e.target;
  if(el && el.getAttribute && el.getAttribute("data-aiinc") !== null && aiParsed){
    aiParsed.items[Number(el.getAttribute("data-aiinc"))].include = el.checked;
    aiRenderPreview();
  }
});
aiFillStatic();
