/* ============================================================
 * data.js — 連續水洗能耗計算工具：查表資料 / 雙語字典
 * 這個檔案只放「資料」，不放邏輯。修改物理常數預設值、熱源熱值/排碳係數、
 * 雙語字串時改這裡；改計算邏輯或畫面互動去改 app.js。
 * 載入順序要排在 app.js 之前（app.js 會直接使用這裡定義的常數）。
 * ============================================================ */

/* ============================================================
   翻譯字典
   ============================================================ */
const TRANSLATIONS = {
  zh: {
    appTitle: "連續水洗機能耗計算器",
    tabSettings: "自定義",
    tabProcess: "水洗流程",
    tabResults: "計算結果",
    tabMethods: "計算方式",
    customSettingsTitle: "自定義參數設置",
    customSettingsSub: "物理常數與機台設定，一般不需調整；有特殊現場條件才需要修改",
    heatSourceLabel: "熱源選擇",
    heavyOil: "重油",
    coal: "煤炭",
    naturalGas: "天然氣",
    carbonFactorLabel: "燃料碳排放因子 (kg CO₂/kg)",
    fuelHeatValueLabel: "燃料熱值 (kJ/kg)",
    electricityCarbonFactorLabel: "電力碳排放因子 (kg CO₂/kWh)",
    steamLatentHeatLabel: "蒸汽潛熱 (kJ/kg)",
    boilerEfficiencyLabel: "鍋爐效率 (%)",
    preheatingTimeLabel: "熱機時間 (分鐘)",
    baseLoadPowerLabel: "基本負載功率 (kW)",
    singleDrumPowerLabel: "單鼓洗滌室增量功率 (kW)",
    doubleDrumPowerLabel: "雙鼓洗滌室增量功率 (kW)",
    stackedWashPowerLabel: "噴淋停留箱增量功率 (kW)",
    heatRecoveryEfficiencyLabel: "熱回收效率 (%，預設 0)",
    insulationFactorLabel: "設備保溫係數 (0-1)",
    resetDefaultsBtn: "重設為預設值",
    processSettingsTitle: "水洗流程設置",
    loadSetLabel: "載入流程組",
    saveSetLabel: "儲存流程組",
    addProcessBtn: "＋ 新增水洗流程",
    clearBtn: "清除",
    selectSetOpt: "-- 選擇已儲存的流程組 --",
    setNamePh: "輸入流程組名稱",
    deleteBtn: "刪除",
    saveBtn: "儲存",
    processNameDefault: "流程",
    fabricSpeedLabel: "進布速度 (m/min)",
    fabricWeightLabel: "布重 (g/m)",
    fabricLengthLabel: "布匹總長度 (m)",
    coldWaterTempLabel: "進水溫度 (°C)",
    unitsTitle: "處理單元",
    addUnitBtn: "＋ 新增單元",
    firstUnitLabel: "第一處理單元（固定）",
    unitLabel: "處理單元",
    finalColdUnitLabel: "最終單元（固定）",
    unitTypeLabel: "單元類型",
    singleDrum: "單鼓洗滌室",
    doubleDrum: "雙鼓洗滌室",
    stackedWash: "噴淋停留箱",
    moveUpBtn: "上移",
    moveDownBtn: "下移",
    copyBtn: "複製",
    copySuffix: " 複製",
    flowTitle: "水洗順序",
    flowNote: "布 → 前進　｜　回流水 ← 由後往前",
    dupUnitBtn: "複製此單元",
    flowDirIn: "布進入",
    flowDirRecycle: "← 回流水方向",
    flowDirOut: "布出去",
    flowShortSingle: "單鼓",
    flowShortDouble: "雙鼓",
    flowShortSpray: "噴淋箱",
    flowShortFinal: "最終",
    fixedTag: "固定",
    sprayWord: "噴淋",
    avgWord: "平均",
    sectionWater: "水量",
    sectionTemp: "溫度",
    sameTempBtn: "全部同溫",
    sameTempHint: "全部噴淋設為與噴淋 1 相同溫度",
    sprayShort: "噴淋{i}",
    waterRatioLabel: "新水量 (L/kg)",
    totalNote: "單元總水量（新水＋回流水）：{t} L/kg",
    freshShort: "新水",
    totalShort: "總",
    recycleRatioLabel: "送回前一單元的水量比例 (%)",
    recycledWaterTempLabel: "收到的回流水溫 (°C，留空＝自動)",
    autoTempPh: "自動：{t}°C",
    targetTempLabel: "目標溫度 (°C)",
    finalTargetTempLabel: "目標溫度 (°C，留空＝不加熱)",
    finalNoHeatPh: "不加熱",
    sprayCountLabel: "噴淋數量",
    processTimeLabel: "停留時間 (分鐘，建議 3–10)",
    sprayTempLabel: "噴淋 {i} 溫度 (°C)",
    resultsTitle: "計算結果",
    warnNote: "⚠ 以下為估算值，供比較不同流程使用，尚未用實機蒸汽量或水量校正；回流水路與噴淋加熱為簡化假設，實際用量請以現場量測為準。",
    aiBtn: "拍照匯入新流程",
    aiBtnHere: "拍照匯入此流程",
    aiTargetTag: "目標：{name}（取代單元）",
    aiSubReplace: "會取代這個流程的所有單元；車速有讀到才更新，流程名稱、布重、布長、進水溫度不變。",
    aiGoReplace: "取代此流程的單元",
    aiConfirmReplace: "確定取代「{name}」的所有單元嗎？",
    aiFootReplace: "只取代這個流程的單元，其他流程不受影響。AI 讀圖可能有誤，請對照機台畫面。",
    aiTitle: "拍照 AI 匯入",
    aiSub: "機台畫面照片都可以。AI 讀不清楚的地方會標「?」，帶入前請先確認。",
    aiStep1: "複製指令，到 AI 拍照",
    aiStep1Desc: "打開你常用的 AI（Gemini、ChatGPT、Claude、Copilot 都可以）→ 附上照片 → 貼上指令送出",
    aiCopyBtn: "複製 AI 指令",
    aiCopied: "已複製",
    aiCopyFail: "無法自動複製，請在下方框內手動全選複製",
    aiStep2: "貼上 AI 回覆的代碼",
    aiStep2Desc: "整段貼上，前後多了文字也沒關係",
    aiPastePh: "在這裡貼上 CWH1{...}",
    aiStep3: "確認讀到的內容",
    aiSecProc: "流程",
    aiSecUnits: "單元（由布進入端起）",
    aiName: "流程名稱",
    aiSpeed: "車速",
    aiOk: "✓",
    aiAsk: "? 確認",
    aiNone: "沒讀到",
    aiInclude: "帶入",
    aiPadding: "投藥壓吸區",
    aiSkipped: "已略過",
    aiWater: "新水",
    aiTarget: "目標",
    aiNoHeat: "不加熱",
    aiSpray: "噴淋",
    aiDwell: "停留",
    aiMin: "分",
    aiCancel: "取消",
    aiImport: "帶入水洗流程",
    aiFoot: "帶入後新增一個水洗流程，不動現有流程。AI 讀圖可能有誤，請對照機台畫面。",
    aiErrNoCode: "找不到代碼。請確認貼上的是 AI 回覆的 CWH1{...} 整段。",
    aiErrParse: "代碼格式讀不懂，可能被截斷或有多餘符號。請請 AI 重新輸出一次。",
    aiErrNoUnit: "代碼裡沒有任何單元。",
    aiWarnFinal: "最後一個單元不是鼓，已補一個末端鼓（新水 0）。",
    aiWarnNote: "AI 備註：",
    aiPromptText: `你是針織連續水洗機操作畫面或流程表的讀圖助手。請讀我附上的照片，只輸出一行代碼，不要任何說明、不要 markdown 程式碼框。

格式：CWH1{JSON}

JSON 欄位：
- name：畫面標題或流程名稱。讀不到填 ""。
- speed：車速 m/min，數字。機台停止顯示 0 或讀不到，填 null。
- units：由布進入端到出口端依序列出每個單元。每個單元：
  - type："singleDrum"（單鼓）、"doubleDrum"（雙鼓，兩個圓鼓連在一起）、"stackedWash"（噴淋停留箱，長條箱體、下方有多個噴淋泵）、"final"（出口端最後一個鼓，只放一個，一定是最後一項）、"padding"（投藥壓吸區，鼓旁邊標有 % 的墊車）。
  - freshWater：該單元的新水量 L/kg（讀進水口旁的數字，沒有進水填 0）。padding 不需要。
  - targetTemp：鼓與 final 才有。取該位置的設定溫度；畫面同時有設定值與實測值時取設定值。設定值為 0 或讀不到，填 null（代表不加熱）。
  - processTime：噴淋停留箱才有，停留分鐘。
  - sprayTemps：噴淋停留箱才有，由布進入端到出口端，每個噴淋的設定溫度（不要用實測值）。
  - note：padding 才有，寫明依據，例如 "旁有 60%"。
- uncertain：你沒把握的欄位路徑陣列，例如 ["units[2].freshWater","units[1].targetTemp"]。編號從 0 起算，padding 也算一項。進水口對應哪個單元看不清楚、溫度對應哪個鼓看不清楚、數字模糊，都要列進來。
- notes：給人看的備註，一句話（例如「最左側為絲光區，未列入」）。

規則：
1. 不要猜。看不到就填 null 並列入 uncertain，不要編數字。
2. 每個進水口的 L/kg 要分配給它管線落下的那個單元；同一單元有兩個進水口就相加，並把該 freshWater 列入 uncertain。
3. 鼓旁邊標有 % 的墊車是投藥壓吸區，不是水洗單元，type 填 "padding"，不要當成鼓；它附近進水口要分給鼓還是墊車看不清楚時，列入 uncertain。
4. 絲光區（含 Be 欄位、大滾輪單元）不要列入 units，在 notes 說明。
5. 不要輸出回流比；畫面上通常沒有。
6. 照片若出現客戶名稱，不要輸出。`,
    calcBtn: "計算 / 更新結果",
    waterCompareTitle: "每公斤布水消耗 (L/kg)",
    energyCompareTitle: "能耗和碳排放比較圖 (每公斤布料)",
    totalConsumptionCol: "總消耗量",
    perKgCol: "每公斤消耗量",
    waterResultLabel: "總用水量",
    thermalResultLabel: "熱能消耗",
    electricityResultLabel: "電力消耗",
    steamResultLabel: "蒸汽消耗",
    fuelResultLabel: "燃料消耗",
    electricityCarbonLabel: "電力碳排放",
    fuelCarbonLabel: "燃料碳排放",
    carbonResultLabel: "總碳排放",
    timeResultLabel: "總處理時間",
    processParametersSummary: "流程參數概述",
    unitCol: "單元",
    tempCol: "溫度",
    waterRatioCol: "用水比",
    recycleRatioCol: "回流比",
    freshWaterCol: "新水用量",
    noProcessesMsg: "還沒有流程資料，請先到「水洗流程」新增流程。",
    methodsTitle: "計算方式說明",
    m_preheatTitle: "熱機階段",
    m_preheatLines: [
      "1. 電力消耗 = 設備總功率 × 熱機時間",
      "2. 熱機時設備本身升溫所需的熱能不計入；本工具只估算水洗用水的加熱能耗"
    ],
    m_chainTitle: "水洗流程階段（從最後一個單元開始，逐步向前計算）",
    m_chainLines: [
      "1. 新鮮進水量 = 填入的新水量 (L/kg) × 布重 × 布匹長度（照機台畫面，各進水點分別填；沒有進水點填 0）",
      "2. 回流水量 = 後一單元送回來的水量（後一單元總水量 × 送回前一單元的水量比例 (%)）；最後一個單元沒有回流水來源",
      "3. 單元總水量 = 新鮮進水量 + 回流水量（由最後一個單元往前逐一計算）",
      "4. 新鮮水以「進水溫度」進入（全機統一；預設為冷水，廠內有熱水系統時可調高）",
      "5. 回流水溫預設取後一單元的出水溫度：單鼓／雙鼓為目標溫度，噴淋停留箱為各噴淋溫度平均；也可手動覆蓋",
      "6. 混合水溫 = (新鮮進水量 × 進水溫度 + 回流水量 × 回流水溫) ÷ 總水量",
      "7. 加熱能耗 = 總水量 × 比熱容 × (目標溫度 − 混合水溫) ÷ 3600；混合水溫已高於目標溫度時為 0",
      "8. 噴淋停留箱：總水量平均分給各噴淋，各自加熱到該噴淋的溫度；另計停留時間"
    ],
    m_heatingTitle: "最終單元",
    m_heatingLines: [
      "1. 沒有後一單元的回流水，水全部是新鮮水",
      "2. 可設定目標溫度；留空代表不加熱（水溫等於進水溫度）"
    ],
    m_timeTitle: "總能耗計算",
    m_timeLines: [
      "1. 總電力消耗 = 熱機電力消耗 + 水洗流程電力消耗",
      "2. 總熱能消耗 = 水洗流程加熱能耗 × (1 − 熱回收效率) ÷ 保溫係數",
      "3. 蒸汽消耗 = 總熱能消耗 ÷ (蒸汽潛熱 × 鍋爐效率)",
      "4. 燃料消耗 = 總熱能消耗 ÷ (燃料熱值 × 鍋爐效率)",
      "5. 電力碳排放 = 總電力消耗 × 電力碳排放因子",
      "6. 燃料碳排放 = 燃料消耗 × 燃料碳排放因子",
      "7. 總碳排放 = 電力碳排放 + 燃料碳排放",
      "8. 總處理時間 = 熱機時間 + 布匹總長度 ÷ 進布速度 + 各噴淋停留箱停留時間"
    ],
    m_assumeTitle: "假設與限制",
    m_assumeLines: [
      "1. 本工具是估算與比較用，數值未經實機校正，不代表機台實際耗量",
      "2. 各單元的水在單元內以蒸汽加熱到目標溫度；單位換算與公式見上方說明",
      "3. 不計入布料與帶出液的升溫、散熱與蒸發損失（僅以保溫係數概略反映）",
      "4. 噴淋停留箱內採平行算法（水平均分給各噴淋）；實機若為逐格串聯逆流，加熱量會比此估算高",
      "5. 熱回收為全機統一的百分比，預設 0；有熱交換器實測數據時再調整",
      "6. 單元名稱、預設數字與輸入方式（各進水點填新水 L/kg）參考連續水洗機的操作畫面；實際機型的水路、停留時間範圍與單元構造可能不同",
      "7. 單元之間的水路（回流方向與比例）是依逆流洗滌原理的簡化假設，未經實機水路確認；機台畫面的設定溫度與實際溫度可能有差，工具假設設定溫度可達成",
      "8. 鼓式單元不另計停留時間（布以車速通過）；噴淋停留箱依填入的停留時間計算，實機範例約 3–10 分鐘",
      "9. 加藥與浸潤、壓吸化學品不計入"
    ],
    m_totalTitle: "常數與轉換因子",
    m_totalLines: [
      "水的比熱容：4.186 kJ/(kg·°C)",
      "重油熱值：40194 kJ/kg ｜ 煤炭熱值：29307 kJ/kg ｜ 天然氣熱值：38931 kJ/kg",
      "能源熱值為低位熱值 (LHV, Lower Heating Value)，即淨熱值，不包括水蒸氣冷凝所釋放的熱量",
      "重油碳排放因子：3.15 kg CO₂/kg ｜ 煤炭：2.86 kg CO₂/kg ｜ 天然氣：2.03 kg CO₂/kg"
    ]
  },
  en: {
    appTitle: "Continuous Washing Machine Energy Calculator",
    tabSettings: "Settings",
    tabProcess: "Wash Lines",
    tabResults: "Results",
    tabMethods: "Methods",
    customSettingsTitle: "Custom Parameters",
    customSettingsSub: "Physical constants & machine settings — usually no need to adjust unless site conditions differ",
    heatSourceLabel: "Heat Source:",
    heavyOil: "Heavy Oil",
    coal: "Coal",
    naturalGas: "Natural Gas",
    carbonFactorLabel: "Fuel Carbon Factor (kg CO₂/kg):",
    fuelHeatValueLabel: "Fuel Heat Value (kJ/kg):",
    electricityCarbonFactorLabel: "Electricity Carbon Factor (kg CO₂/kWh):",
    steamLatentHeatLabel: "Steam Latent Heat (kJ/kg):",
    boilerEfficiencyLabel: "Boiler Efficiency (%):",
    preheatingTimeLabel: "Preheating Time (min):",
    baseLoadPowerLabel: "Base Load Power (kW):",
    singleDrumPowerLabel: "Single Drum Power (kW):",
    doubleDrumPowerLabel: "Double Drum Power (kW):",
    stackedWashPowerLabel: "Spray Dwelling Box Power (kW):",
    heatRecoveryEfficiencyLabel: "Heat Recovery Efficiency (%, default 0):",
    insulationFactorLabel: "Insulation Factor (0-1):",
    resetDefaultsBtn: "Reset to Defaults",
    processSettingsTitle: "Washing Process Settings",
    loadSetLabel: "Load Saved",
    saveSetLabel: "Save Process",
    addProcessBtn: "+ Add Process",
    clearBtn: "Clear",
    selectSetOpt: "-- Select a saved process --",
    setNamePh: "Enter process name",
    deleteBtn: "Delete",
    saveBtn: "Save",
    processNameDefault: "Process",
    fabricSpeedLabel: "Fabric Speed (m/min):",
    fabricWeightLabel: "Fabric Weight (g/m):",
    fabricLengthLabel: "Fabric Length (m):",
    coldWaterTempLabel: "Inlet Water Temp (°C):",
    unitsTitle: "Units",
    addUnitBtn: "+ Add Unit",
    firstUnitLabel: "First Unit (Fixed)",
    unitLabel: "Unit",
    finalColdUnitLabel: "Final Unit (Fixed)",
    unitTypeLabel: "Unit Type:",
    singleDrum: "Single Drum",
    doubleDrum: "Double Drum",
    stackedWash: "Spray Dwelling Box",
    moveUpBtn: "Move up",
    moveDownBtn: "Move down",
    copyBtn: "Copy",
    copySuffix: " (copy)",
    flowTitle: "Wash sequence",
    flowNote: "Fabric → forward  |  Recycled water ← backward",
    dupUnitBtn: "Duplicate unit",
    flowDirIn: "Fabric in",
    flowDirRecycle: "← Recycled water",
    flowDirOut: "Fabric out",
    flowShortSingle: "Single",
    flowShortDouble: "Double",
    flowShortSpray: "Spray box",
    flowShortFinal: "Final",
    fixedTag: "fixed",
    sprayWord: "sprays",
    avgWord: "avg ",
    sectionWater: "Water",
    sectionTemp: "Temperature",
    sameTempBtn: "Same temp",
    sameTempHint: "Set all sprays to the Spray 1 temperature",
    sprayShort: "Spray {i}",
    waterRatioLabel: "Fresh Water (L/kg):",
    totalNote: "Unit total water (fresh + recycled): {t} L/kg",
    freshShort: "Fresh",
    totalShort: "Total",
    recycleRatioLabel: "Share Sent Back to Previous Unit (%):",
    recycledWaterTempLabel: "Received Recycled Water Temp (°C, blank = auto):",
    autoTempPh: "Auto: {t}°C",
    targetTempLabel: "Target Temp (°C):",
    finalTargetTempLabel: "Target Temp (°C, blank = no heating):",
    finalNoHeatPh: "No heating",
    sprayCountLabel: "Spray Count:",
    processTimeLabel: "Dwell Time (min, typical 3–10):",
    sprayTempLabel: "Spray {i} Temp (°C):",
    resultsTitle: "Results",
    warnNote: "⚠ Figures below are estimates for comparing processes. They have not been calibrated against measured steam or water use; recycle paths and spray heating are simplified, so rely on on-site measurements for actual consumption.",
    aiBtn: "New from photo",
    aiBtnHere: "Import photo here",
    aiTargetTag: "Target: {name} (replace units)",
    aiSubReplace: "Replaces all units of this line. Line speed is updated only if it was read; name, fabric weight, length and inlet temperature stay as they are.",
    aiGoReplace: "Replace units of this line",
    aiConfirmReplace: "Replace all units of \"{name}\"?",
    aiFootReplace: "Only this line's units are replaced; other lines are untouched. AI may misread; please check against the machine screen.",
    aiTitle: "Photo AI Import",
    aiSub: "Any photo of the machine screen works. Anything the AI cannot read clearly is marked \"?\"; please check before importing.",
    aiStep1: "Copy the prompt, then photograph in your AI",
    aiStep1Desc: "Open the AI you normally use (Gemini, ChatGPT, Claude, Copilot all work) → attach the photo → paste the prompt and send",
    aiCopyBtn: "Copy AI prompt",
    aiCopied: "Copied",
    aiCopyFail: "Could not copy automatically. Select all in the box below and copy manually.",
    aiStep2: "Paste the code the AI replies with",
    aiStep2Desc: "Paste the whole reply; extra text around it is fine",
    aiPastePh: "Paste CWH1{...} here",
    aiStep3: "Check what was read",
    aiSecProc: "Line",
    aiSecUnits: "Units (from fabric entry)",
    aiName: "Line name",
    aiSpeed: "Speed",
    aiOk: "✓",
    aiAsk: "? Check",
    aiNone: "Not read",
    aiInclude: "Import",
    aiPadding: "Dosing / squeeze zone",
    aiSkipped: "Skipped",
    aiWater: "Fresh",
    aiTarget: "Target",
    aiNoHeat: "No heating",
    aiSpray: "Sprays",
    aiDwell: "Dwell",
    aiMin: "min",
    aiCancel: "Cancel",
    aiImport: "Import wash line",
    aiFoot: "This adds one new wash line and leaves existing lines untouched. AI may misread; please check against the machine screen.",
    aiErrNoCode: "No code found. Make sure you pasted the whole CWH1{...} reply from the AI.",
    aiErrParse: "Could not read the code; it may be cut off or have stray characters. Ask the AI to output it again.",
    aiErrNoUnit: "The code contains no units.",
    aiWarnFinal: "The last unit is not a drum, so a final drum (fresh water 0) was added.",
    aiWarnNote: "AI note: ",
    aiPromptText: `You read operation screens or process sheets of knit continuous washing ranges. Read the photo I attach and output exactly one line of code, with no explanation and no markdown code fence.

Format: CWH1{JSON}

JSON fields:
- name: screen title or process name. "" if unreadable.
- speed: line speed in m/min, as a number. null if it shows 0 (machine stopped) or is unreadable.
- units: every unit in order from fabric entry to exit. Each unit:
  - type: "singleDrum", "doubleDrum" (two drums joined), "stackedWash" (spray dwelling box: long box with several spray pumps underneath), "final" (the last drum at the exit; only one, always the last item), "padding" (chemical dosing and squeeze pad, a pad unit with a % shown next to it).
  - freshWater: fresh water of that unit in L/kg (the number beside its inlet; 0 if no inlet). Not needed for padding.
  - targetTemp: drums and final only. Use the set temperature at that position; if both set and measured values are shown, use the set value. If the set value is 0 or unreadable, null (means no heating).
  - processTime: spray dwelling box only, dwell time in minutes.
  - sprayTemps: spray dwelling box only, from fabric entry to exit, the set temperature of each spray (not the measured value).
  - note: padding only, the reason, e.g. "60% next to it".
- uncertain: array of field paths you are not sure about, e.g. ["units[2].freshWater","units[1].targetTemp"]. Count from 0, padding counts as an item. List anything where the inlet-to-unit assignment, the temperature-to-drum assignment, or a blurry number is unclear.
- notes: one short human-readable remark (e.g. "mercerizing zone at the far left not included").

Rules:
1. Do not guess. If you cannot see it, use null and add it to uncertain. Never invent numbers.
2. Assign the L/kg of each inlet to the unit its pipe drops onto. If one unit has two inlets, add them and put that freshWater in uncertain.
3. A pad unit with a % next to the drum is a dosing and squeeze zone, not a washing unit: use type "padding", not a drum. If it is unclear whether a nearby inlet goes to the drum or the pad, put it in uncertain.
4. Do not put the mercerizing zone (Be field, large roller unit) in units; mention it in notes.
5. Do not output recycle ratios; they are usually not shown.
6. If the photo shows a customer name, do not output it.`,
    calcBtn: "Calculate",
    waterCompareTitle: "Water Consumption (L/kg)",
    energyCompareTitle: "Energy & Carbon (per kg fabric)",
    totalConsumptionCol: "Total",
    perKgCol: "Per kg Fabric",
    waterResultLabel: "Total Water",
    thermalResultLabel: "Thermal Energy",
    electricityResultLabel: "Electricity",
    steamResultLabel: "Steam",
    fuelResultLabel: "Fuel",
    electricityCarbonLabel: "Electricity Carbon",
    fuelCarbonLabel: "Fuel Carbon",
    carbonResultLabel: "Total Carbon",
    timeResultLabel: "Total Time",
    processParametersSummary: "Process Summary",
    unitCol: "Unit",
    tempCol: "Temp",
    waterRatioCol: "Water Ratio",
    recycleRatioCol: "Recycle Ratio",
    freshWaterCol: "Fresh Water",
    noProcessesMsg: "No valid results. Check input data.",
    methodsTitle: "Calculation Methods",
    m_preheatTitle: "Preheating Stage",
    m_preheatLines: [
      "1. Electricity = Total Equipment Power × Preheating Time",
      "2. Heat needed to warm up the equipment itself is not counted; this tool only estimates heating of the wash water"
    ],
    m_chainTitle: "Washing Process Stage (calculated backward from the last unit)",
    m_chainLines: [
      "1. Fresh Water = entered Fresh Water (L/kg) × Fabric Weight × Fabric Length (enter each inlet point as on the machine screen; 0 if the unit has no inlet)",
      "2. Recycled Water = Water sent back by the next unit (Total Water of next unit × Share Sent Back (%)); the last unit has no source of recycled water",
      "3. Unit Total Water = Fresh Water + Recycled Water (calculated backward from the last unit)",
      "4. Fresh water enters at the Inlet Water Temp (one value for the whole line; default = cold water, raise it if the plant supplies hot water)",
      "5. Recycled Water Temp defaults to the outlet temperature of the next unit: target temp for drum units, average spray temp for a spray dwelling box; it can be overridden manually",
      "6. Mixed Water Temp = (Fresh Water × Inlet Temp + Recycled Water × Recycled Temp) ÷ Total Water",
      "7. Heating Energy = Total Water × Heat Capacity × (Target Temp − Mixed Temp) ÷ 3600; zero if the mixed temperature is already above target",
      "8. Spray Dwelling Box: total water is split evenly over the sprays, each heated to its own spray temperature; dwell time is added separately"
    ],
    m_heatingTitle: "Final Unit",
    m_heatingLines: [
      "1. No recycled water comes in from a next unit; all water is fresh",
      "2. A target temperature can be set; blank means no heating (water stays at the inlet temperature)"
    ],
    m_timeTitle: "Total Energy Calculation",
    m_timeLines: [
      "1. Total Electricity = Preheating Electricity + Process Electricity",
      "2. Total Thermal Energy = Process Heating Energy × (1 − Heat Recovery Efficiency) ÷ Insulation Factor",
      "3. Steam = Total Thermal Energy ÷ (Steam Latent Heat × Boiler Efficiency)",
      "4. Fuel = Total Thermal Energy ÷ (Fuel Heat Value × Boiler Efficiency)",
      "5. Electricity Carbon = Total Electricity × Electricity Carbon Factor",
      "6. Fuel Carbon = Fuel × Fuel Carbon Factor",
      "7. Total Carbon = Electricity Carbon + Fuel Carbon",
      "8. Total Time = Preheating Time + Fabric Length ÷ Fabric Speed + dwell time of each spray dwelling box"
    ],
    m_assumeTitle: "Assumptions & Limits",
    m_assumeLines: [
      "1. This is an estimation and comparison tool; values are not calibrated against a real machine",
      "2. Water in each unit is heated by steam to the unit's target temperature; formulas are listed above",
      "3. Heating of fabric and carried-over liquor, heat loss and evaporation are not counted (only roughly reflected by the insulation factor)",
      "4. Inside a spray dwelling box the tool uses a parallel method (water split evenly over sprays); if the real machine passes water through the sprays in series, the heating demand will be higher",
      "5. Heat recovery is one percentage for the whole line, default 0; adjust it once heat-exchanger data are available",
      "6. Unit names, default numbers and the input method (fresh water in L/kg per inlet point) follow the operating screen of a continuous washing range; actual machines may differ in water paths, dwell-time range and unit construction",
      "7. The water paths between units (direction and share of recycled water) are a simplification based on counter-current washing, not confirmed against the real piping; set and actual temperatures on the machine screen can differ, the tool assumes the set temperature is reached",
      "8. Drum units have no separate dwell time (the fabric passes at line speed); a spray dwelling box uses the dwell time you enter, about 3-10 min in real-machine examples",
      "9. Chemical dosing and padding are not included"
    ],
    m_totalTitle: "Constants & Conversion Factors",
    m_totalLines: [
      "Water Heat Capacity: 4.186 kJ/(kg·°C)",
      "Heavy Oil Heat Value: 40194 kJ/kg ｜ Coal: 29307 kJ/kg ｜ Natural Gas: 38931 kJ/kg",
      "Heating values are Lower Heating Value (LHV), excluding condensation heat of water vapor",
      "Heavy Oil Carbon Factor: 3.15 kg CO₂/kg ｜ Coal: 2.86 kg CO₂/kg ｜ Natural Gas: 2.03 kg CO₂/kg"
    ]
  }
};

/* ---- 物理常數預設值 ---- */
const DEFAULT_SETTINGS = {
  heatSource: "heavyOil",
  carbonFactor: 3.15,
  fuelHeatValue: 40194,
  electricityCarbonFactor: 0.5,
  steamLatentHeat: 2257,
  boilerEfficiency: 80,
  preheatingTime: 30,
  baseLoadPower: 15,
  singleDrumPower: 3,
  doubleDrumPower: 5,
  stackedWashPower: 7,
  heatRecoveryEfficiency: 0,
  insulationFactor: 0.95
};

/* ---- 熱源熱值 / 排碳係數預設組合 ---- */
const HEAT_SOURCE_PRESETS = {
  heavyOil: { fuelHeatValue: 40194, carbonFactor: 3.15 },
  coal: { fuelHeatValue: 29307, carbonFactor: 2.86 },
  naturalGas: { fuelHeatValue: 38931, carbonFactor: 2.03 }
};
