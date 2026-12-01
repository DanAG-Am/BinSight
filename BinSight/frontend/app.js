// ── Config ───────────────────────────────────────────────────────────────────
const API_BASE = "http://localhost:8000"; // update to deployed URL when live

// ── CO₂ savings per item classified correctly (kg, estimated averages) ───────
const CO2_SAVINGS = {
  Recycle:   0.5,
  Compost:   0.3,
  Hazardous: 0.1,
  Landfill:  0,
  Donate:    0.2,
};
const AVG_ITEM_KG = 0.3; // average item weight estimate for diverted-kg stat
const POINTS_PER_ITEM = 10;

// ── DOM refs ─────────────────────────────────────────────────────────────────
const dropZone        = document.getElementById("dropZone");
const fileInput       = document.getElementById("fileInput");
const preview         = document.getElementById("preview");
const classifyBtn     = document.getElementById("classifyBtn");
const resultCard      = document.getElementById("resultCard");
const categoryBadge   = document.getElementById("categoryBadge");
const itemName        = document.getElementById("itemName");
const confidenceBar   = document.getElementById("confidenceBar");
const confidenceLbl   = document.getElementById("confidenceLabel");
const reasonEl        = document.getElementById("reason");
const tipsEl          = document.getElementById("tips");
const mapSection      = document.getElementById("mapSection");
const loader          = document.getElementById("loader");
const logSection      = document.getElementById("logSection");
const logList         = document.getElementById("logList");
const clearLogBtn     = document.getElementById("clearLogBtn");
const citySelect      = document.getElementById("citySelect");
const statTotal       = document.getElementById("statTotal");
const statToday       = document.getElementById("statToday");
const statRecycled    = document.getElementById("statRecycled");
const thumbsUp        = document.getElementById("thumbsUp");
const thumbsDown      = document.getElementById("thumbsDown");
const feedbackThanks  = document.getElementById("feedbackThanks");
const correctionRow   = document.getElementById("correctionRow");
const correctionSel   = document.getElementById("correctionSelect");
const submitCorr      = document.getElementById("submitCorrection");
const toast           = document.getElementById("toast");
const streakCount     = document.getElementById("streakCount");
const impactCO2       = document.getElementById("impactCO2");
const impactKg        = document.getElementById("impactKg");
const impactPoints    = document.getElementById("impactPoints");
// Mode tabs
const modeTabs        = document.querySelectorAll(".mode-tab");
const photoModeEl     = document.getElementById("photoMode");
const barcodeModeEl   = document.getElementById("barcodeMode");
const bulkModeEl      = document.getElementById("bulkMode");
// Barcode
const barcodeInput    = document.getElementById("barcodeInput");
const barcodeBtn      = document.getElementById("barcodeBtn");
const barcodeResult   = document.getElementById("barcodeResult");
// Bulk
const bulkDropZone    = document.getElementById("bulkDropZone");
const bulkFileInput   = document.getElementById("bulkFileInput");
const bulkPreview     = document.getElementById("bulkPreview");
const bulkClassifyBtn = document.getElementById("bulkClassifyBtn");
const bulkResults     = document.getElementById("bulkResults");

// ── State ────────────────────────────────────────────────────────────────────
let selectedFile     = null;
let bulkSelectedFile = null;
let leafletMap       = null;
let lastResult       = null;

// ── Storage helpers ──────────────────────────────────────────────────────────
function getStore(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; }
  catch { return fallback; }
}
function setStore(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

// ── Stats ────────────────────────────────────────────────────────────────────
function todayKey() {
  return new Date().toISOString().slice(0, 10); // "2025-07-30"
}

function loadStats() {
  const stats = getStore("binsight_stats", { total: 0, recycled: 0, days: {}, points: 0, co2: 0, kg: 0 });
  statTotal.textContent    = stats.total;
  statToday.textContent    = stats.days[todayKey()] || 0;
  statRecycled.textContent = stats.recycled;
  impactPoints.textContent = stats.points || 0;
  impactCO2.textContent    = (stats.co2 || 0).toFixed(2);
  impactKg.textContent     = (stats.kg  || 0).toFixed(2);
  updateStreak(stats);
}

function recordClassification(category) {
  const stats = getStore("binsight_stats", { total: 0, recycled: 0, days: {}, points: 0, co2: 0, kg: 0 });
  const key   = todayKey();

  stats.total += 1;
  stats.days[key] = (stats.days[key] || 0) + 1;
  if (category === "Recycle") stats.recycled += 1;
  stats.points = (stats.points || 0) + POINTS_PER_ITEM;
  stats.co2    = (stats.co2    || 0) + (CO2_SAVINGS[category] || 0);
  stats.kg     = (stats.kg     || 0) + AVG_ITEM_KG;

  setStore("binsight_stats", stats);
  loadStats();
  checkStreak(stats);
}

// ── Streak ───────────────────────────────────────────────────────────────────
function updateStreak(stats) {
  let streak = 0;
  const today = new Date();
  for (let i = 0; i < 365; i++) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const k = d.toISOString().slice(0, 10);
    if (stats.days[k]) { streak++; } else { break; }
  }
  streakCount.textContent = streak;
}

function checkStreak(stats) {
  let streak = 0;
  const today = new Date();
  for (let i = 0; i < 365; i++) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const k = d.toISOString().slice(0, 10);
    if (stats.days[k]) { streak++; } else { break; }
  }
  if (streak > 1) showToast(`🔥 ${streak}-day streak! Keep it up!`);
  else if (stats.total === 1) showToast("🎉 First item sorted! Welcome to BinSight!");
  else if (stats.total % 10 === 0) showToast(`🏆 ${stats.total} items sorted! You're a waste hero.`);
}

// ── Toast ────────────────────────────────────────────────────────────────────
function showToast(msg) {
  toast.textContent = msg;
  toast.classList.remove("hidden");
  setTimeout(() => toast.classList.add("hidden"), 3500);
}

// ── Waste Log ────────────────────────────────────────────────────────────────
function loadLog() {
  const log = getStore("binsight_log", []);
  logList.innerHTML = "";
  if (log.length === 0) {
    logSection.classList.add("hidden");
    return;
  }
  logSection.classList.remove("hidden");
  log.slice().reverse().forEach((entry) => {
    const li = document.createElement("li");
    li.className = "log-item";
    li.innerHTML = `
      <span class="log-badge badge-${entry.category}">${entry.category}</span>
      <span class="log-item-name">${entry.item}</span>
      <span class="log-date">${entry.date}</span>
    `;
    logList.appendChild(li);
  });
}

function addToLog(result) {
  const log = getStore("binsight_log", []);
  log.push({
    item:     result.item,
    category: result.category,
    date:     new Date().toLocaleString(),
  });
  // Keep last 50
  if (log.length > 50) log.shift();
  setStore("binsight_log", log);
  loadLog();
}

clearLogBtn.addEventListener("click", () => {
  setStore("binsight_log", []);
  loadLog();
});

// ── Mode tabs ─────────────────────────────────────────────────────────────────
modeTabs.forEach((tab) => {
  tab.addEventListener("click", () => {
    modeTabs.forEach((t) => t.classList.remove("active"));
    tab.classList.add("active");
    const mode = tab.dataset.mode;
    photoModeEl.classList.toggle("hidden",   mode !== "photo");
    barcodeModeEl.classList.toggle("hidden", mode !== "barcode");
    bulkModeEl.classList.toggle("hidden",    mode !== "bulk");
    resultCard.classList.add("hidden");
    mapSection.classList.add("hidden");
    bulkResults.classList.add("hidden");
    barcodeResult.classList.add("hidden");
  });
});

// ── Photo mode ────────────────────────────────────────────────────────────────
dropZone.addEventListener("click", () => fileInput.click());
dropZone.addEventListener("dragover", (e) => { e.preventDefault(); dropZone.classList.add("over"); });
dropZone.addEventListener("dragleave", () => dropZone.classList.remove("over"));
dropZone.addEventListener("drop", (e) => {
  e.preventDefault();
  dropZone.classList.remove("over");
  if (e.dataTransfer.files[0]) loadFile(e.dataTransfer.files[0]);
});
fileInput.addEventListener("change", () => { if (fileInput.files[0]) loadFile(fileInput.files[0]); });

function loadFile(file) {
  selectedFile = file;
  preview.src = URL.createObjectURL(file);
  preview.classList.remove("hidden");
  classifyBtn.classList.remove("hidden");
  resultCard.classList.add("hidden");
  mapSection.classList.add("hidden");
}

classifyBtn.addEventListener("click", async () => {
  if (!selectedFile) return;
  setLoading(true);
  resultCard.classList.add("hidden");
  mapSection.classList.add("hidden");
  try {
    const formData = new FormData();
    formData.append("file", selectedFile);
    const res  = await fetch(`${API_BASE}/classify`, { method: "POST", body: formData });
    if (!res.ok) { const e = await res.json(); throw new Error(e.detail || "Server error"); }
    let data = await res.json();
    data = applyCityRules(data, citySelect.value);
    lastResult = data;
    renderResult(data);
    addToLog(data);
    recordClassification(data.category);
  } catch (err) {
    alert(`Classification failed: ${err.message}`);
  } finally {
    setLoading(false);
  }
});

// ── Result card ───────────────────────────────────────────────────────────────
function renderResult(data) {
  categoryBadge.textContent = data.category;
  categoryBadge.className   = `category-badge badge-${data.category}`;
  itemName.textContent      = data.item;
  confidenceBar.style.width = `${data.confidence}%`;
  confidenceLbl.textContent = `${data.confidence}% confidence`;
  reasonEl.textContent      = data.reason;
  tipsEl.textContent        = `💡 ${data.tips}`;

  // City note
  let cityNoteEl = document.getElementById("cityNote");
  if (!cityNoteEl) {
    cityNoteEl = document.createElement("p");
    cityNoteEl.id        = "cityNote";
    cityNoteEl.className = "city-note";
    tipsEl.after(cityNoteEl);
  }
  cityNoteEl.textContent = data.cityNote || "";
  cityNoteEl.classList.toggle("hidden", !data.cityNote);

  // Reset feedback
  feedbackThanks.classList.add("hidden");
  correctionRow.classList.add("hidden");
  correctionSel.value = "";

  resultCard.classList.remove("hidden");

  if (data.category === "Recycle" || data.category === "Hazardous") {
    mapSection.classList.remove("hidden");
    loadMap(data.category);
  }
}

// ── Feedback ──────────────────────────────────────────────────────────────────
thumbsUp.addEventListener("click", () => {
  feedbackThanks.textContent = "Thanks! ✅ Marked as correct.";
  feedbackThanks.classList.remove("hidden");
  correctionRow.classList.add("hidden");
});

thumbsDown.addEventListener("click", () => {
  correctionRow.classList.remove("hidden");
  feedbackThanks.classList.add("hidden");
});

submitCorr.addEventListener("click", () => {
  const corrected = correctionSel.value;
  if (!corrected) return;
  const feedbackLog = getStore("binsight_feedback", []);
  feedbackLog.push({
    item:      lastResult?.item || "unknown",
    predicted: lastResult?.category || "unknown",
    corrected,
    date:      new Date().toISOString(),
  });
  setStore("binsight_feedback", feedbackLog);
  feedbackThanks.textContent = `Thanks! Logged correction: ${lastResult?.category} → ${corrected}`;
  feedbackThanks.classList.remove("hidden");
  correctionRow.classList.add("hidden");
});

// ── Barcode mode ──────────────────────────────────────────────────────────────
barcodeBtn.addEventListener("click", lookupBarcode);
barcodeInput.addEventListener("keydown", (e) => { if (e.key === "Enter") lookupBarcode(); });

async function lookupBarcode() {
  const code = barcodeInput.value.trim();
  if (!code) return;

  barcodeResult.classList.add("hidden");
  barcodeResult.innerHTML = "<p>Looking up…</p>";
  barcodeResult.classList.remove("hidden");

  try {
    const res  = await fetch(`https://world.openfoodfacts.org/api/v2/product/${code}.json`);
    const data = await res.json();

    if (data.status !== 1) throw new Error("Product not found in Open Food Facts database.");

    const product   = data.product;
    const name      = product.product_name || "Unknown product";
    const packaging = product.packaging    || "packaging not listed";
    const image     = product.image_url;

    barcodeResult.innerHTML = `
      ${image ? `<img src="${image}" class="barcode-img" alt="${name}" />` : ""}
      <div class="barcode-info">
        <strong>${name}</strong>
        <p>Packaging: <em>${packaging}</em></p>
        <p class="muted">Use Photo mode to classify individual packaging pieces,
          or check your city's rules for: <strong>${packaging}</strong>.</p>
      </div>
    `;

    // Log it
    const city   = CITY_RULES[citySelect.value] || CITY_RULES.default;
    const notes  = city.notes.length ? city.notes.join(" ") : "";
    if (notes) {
      barcodeResult.innerHTML += `<p class="city-note">📍 ${city.name}: ${notes}</p>`;
    }

  } catch (err) {
    barcodeResult.innerHTML = `<p class="error">⚠️ ${err.message}</p>`;
  }
}

// ── Bulk bin mode ─────────────────────────────────────────────────────────────
bulkDropZone.addEventListener("click", () => bulkFileInput.click());
bulkDropZone.addEventListener("dragover", (e) => { e.preventDefault(); bulkDropZone.classList.add("over"); });
bulkDropZone.addEventListener("dragleave", () => bulkDropZone.classList.remove("over"));
bulkDropZone.addEventListener("drop", (e) => {
  e.preventDefault();
  bulkDropZone.classList.remove("over");
  if (e.dataTransfer.files[0]) loadBulkFile(e.dataTransfer.files[0]);
});
bulkFileInput.addEventListener("change", () => { if (bulkFileInput.files[0]) loadBulkFile(bulkFileInput.files[0]); });

function loadBulkFile(file) {
  bulkSelectedFile = file;
  bulkPreview.src = URL.createObjectURL(file);
  bulkPreview.classList.remove("hidden");
  bulkClassifyBtn.classList.remove("hidden");
  bulkResults.classList.add("hidden");
}

bulkClassifyBtn.addEventListener("click", async () => {
  if (!bulkSelectedFile) return;
  setLoading(true);
  bulkResults.classList.add("hidden");
  try {
    const formData = new FormData();
    formData.append("file", bulkSelectedFile);
    const res  = await fetch(`${API_BASE}/classify/bulk`, { method: "POST", body: formData });
    if (!res.ok) { const e = await res.json(); throw new Error(e.detail || "Server error"); }
    const data = await res.json();
    renderBulkResults(data);
    data.items.forEach((item) => recordClassification(item.category));
  } catch (err) {
    alert(`Bulk classification failed: ${err.message}`);
  } finally {
    setLoading(false);
  }
});

function renderBulkResults(data) {
  const contaminants = data.items.filter((i) => i.contaminant);
  const clean        = data.items.filter((i) => !i.contaminant);

  let html = `<div class="bulk-summary ${contaminants.length ? "has-contaminants" : "clean"}">`;
  html += contaminants.length
    ? `⚠️ <strong>${contaminants.length} contaminant${contaminants.length > 1 ? "s" : ""} found!</strong>`
    : "✅ <strong>Bin looks clean!</strong>";
  html += `<p>${data.summary}</p></div>`;

  html += `<div class="bulk-items">`;
  data.items.forEach((item) => {
    const cls = item.contaminant ? "bulk-item contaminant" : "bulk-item";
    html += `
      <div class="${cls}">
        <span class="log-badge badge-${item.category}">${item.category}</span>
        <span class="bulk-item-name">${item.item}${item.contaminant ? " ⚠️" : ""}</span>
        <span class="bulk-confidence">${item.confidence}%</span>
        <p class="bulk-reason">${item.reason}</p>
      </div>
    `;
    addToLog(item);
  });
  html += `</div>`;

  bulkResults.innerHTML = html;
  bulkResults.classList.remove("hidden");
}

// ── Map ───────────────────────────────────────────────────────────────────────
function loadMap(category) {
  if (!navigator.geolocation) { mapSection.classList.add("hidden"); return; }
  navigator.geolocation.getCurrentPosition(
    (pos) => initMap(pos.coords.latitude, pos.coords.longitude, category),
    ()    => initMap(40.7128, -74.006, category)
  );
}

function initMap(lat, lon, category) {
  if (leafletMap) { leafletMap.remove(); leafletMap = null; }
  leafletMap = L.map("map").setView([lat, lon], 13);
  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution: "© OpenStreetMap contributors",
  }).addTo(leafletMap);
  L.marker([lat, lon]).addTo(leafletMap).bindPopup("📍 You are here").openPopup();

  const amenityTag = category === "Hazardous"
    ? '["amenity"="recycling"]["recycling:hazardous"="yes"]'
    : '["amenity"="recycling"]';

  const query = `
    [out:json][timeout:15];
    (
      node${amenityTag}(around:5000,${lat},${lon});
      way${amenityTag}(around:5000,${lat},${lon});
    );
    out center 20;
  `;

  fetch("https://overpass-api.de/api/interpreter", { method: "POST", body: query })
    .then((r) => r.json())
    .then((d) => {
      d.elements.forEach((el) => {
        const eLat = el.lat ?? el.center?.lat;
        const eLon = el.lon ?? el.center?.lon;
        if (!eLat || !eLon) return;
        L.circleMarker([eLat, eLon], {
          radius: 8,
          color:       category === "Hazardous" ? "#ef4444" : "#52b788",
          fillColor:   category === "Hazardous" ? "#fca5a5" : "#d8f3dc",
          fillOpacity: 0.9, weight: 2,
        }).addTo(leafletMap).bindPopup(`♻️ ${el.tags?.name || "Recycling point"}`);
      });
    })
    .catch(() => {});
}

// ── Helpers ───────────────────────────────────────────────────────────────────
function setLoading(on) {
  loader.classList.toggle("hidden", !on);
  if (classifyBtn)     classifyBtn.disabled     = on;
  if (bulkClassifyBtn) bulkClassifyBtn.disabled  = on;
  if (barcodeBtn)      barcodeBtn.disabled       = on;
}

// ── Init ──────────────────────────────────────────────────────────────────────
loadStats();
loadLog();
