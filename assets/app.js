(() => {
  const data = window.REPORT_DATA;
  const pages = data.pages;
  const storageKey = data.project.localStorageKey;
  let current = 0;
  let filter = "all";
  let tagFilter = "all";
  const els = {
    toc: document.getElementById("toc"),
    tagSelect: document.getElementById("tagSelect"),
    sectionLabel: document.getElementById("sectionLabel"),
    pageTitle: document.getElementById("pageTitle"),
    pageCounter: document.getElementById("pageCounter"),
    slideImage: document.getElementById("slideImage"),
    slideStage: document.getElementById("slideStage"),
    takeaway: document.getElementById("takeaway"),
    speakerNote: document.getElementById("speakerNote"),
    evidenceLevel: document.getElementById("evidenceLevel"),
    decisionRelevance: document.getElementById("decisionRelevance"),
    tags: document.getElementById("tags"),
    likelyQuestion: document.getElementById("likelyQuestion"),
    suggestedAnswer: document.getElementById("suggestedAnswer"),
    readerNote: document.getElementById("readerNote"),
    saveState: document.getElementById("saveState")
  };

  function visiblePages() {
    return pages.filter(p => {
      const filterOk = filter === "all" || (filter === "decision" && p.decisionRelevance === "High") || (filter === "risk" && p.riskFlag) || (filter === "appendix" && p.appendix);
      const tagOk = tagFilter === "all" || p.tags.includes(tagFilter);
      return filterOk && tagOk;
    });
  }
  function grouped(list) {
    return list.reduce((acc, p) => {
      (acc[p.section] ||= []).push(p);
      return acc;
    }, {});
  }
  function buildTagSelect() {
    const tags = [...new Set(pages.flatMap(p => p.tags))].sort();
    els.tagSelect.innerHTML = '<option value="all">全部</option>' + tags.map(t => '<option value="' + t + '">' + t + '</option>').join("");
  }
  function renderToc() {
    const groups = grouped(visiblePages());
    els.toc.innerHTML = Object.entries(groups).map(([section, items]) => '<div class="toc-section"><h3>' + section + '</h3>' + items.map(p => '<button type="button" class="toc-page ' + (p.page === pages[current].page ? "active" : "") + '" data-page="' + p.page + '"><span>' + String(p.page).padStart(2, "0") + '</span><span>' + (p.navTitle || p.title) + '</span></button>').join("") + '</div>').join("");
  }
  function loadNotes() {
    try { return JSON.parse(localStorage.getItem(storageKey) || "{}"); } catch { return {}; }
  }
  function saveNotes(notes) {
    localStorage.setItem(storageKey, JSON.stringify(notes));
  }
  function pageIndexFromHash() {
    const pageNumber = Number(window.location.hash.replace("#", ""));
    const index = pages.findIndex(p => p.page === pageNumber);
    return index >= 0 ? index : 0;
  }
  function syncHash(pageNumber) {
    const nextHash = "#" + pageNumber;
    if (window.location.hash !== nextHash) history.replaceState(null, "", nextHash);
  }
  function showPage(index) {
    current = Math.max(0, Math.min(index, pages.length - 1));
    const p = pages[current];
    syncHash(p.page);
    els.sectionLabel.textContent = p.section;
    els.pageTitle.textContent = p.navTitle || p.title;
    els.pageCounter.textContent = String(p.page).padStart(2, "0") + " / " + String(pages.length).padStart(2, "0");
    els.slideImage.src = p.image;
    els.slideImage.alt = p.title;
    els.takeaway.textContent = p.takeaway;
    els.speakerNote.textContent = p.speakerNoteText;
    els.evidenceLevel.textContent = p.evidenceLevel;
    els.decisionRelevance.textContent = p.decisionRelevance;
    els.tags.innerHTML = p.tags.map(t => '<span>' + t + '</span>').join("");
    els.likelyQuestion.textContent = p.likelyQuestion || "";
    els.suggestedAnswer.textContent = p.suggestedAnswer || "";
    const notes = loadNotes();
    els.readerNote.value = notes[p.id] || "";
    els.readerNote.placeholder = p.notesPlaceholder;
    els.saveState.textContent = notes[p.id] ? "已載入暫存筆記" : "尚未輸入";
    renderToc();
  }
  function go(delta) {
    const list = visiblePages();
    const pos = list.findIndex(p => p.page === pages[current].page);
    const next = list[Math.max(0, Math.min((pos < 0 ? 0 : pos) + delta, list.length - 1))];
    if (next) showPage(pages.findIndex(p => p.id === next.id));
  }
  document.getElementById("prevBtn").addEventListener("click", () => go(-1));
  document.getElementById("nextBtn").addEventListener("click", () => go(1));
  document.getElementById("zoomBtn").addEventListener("click", () => els.slideStage.classList.toggle("zoomed"));
  document.getElementById("fullscreenBtn").addEventListener("click", () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else els.slideStage.requestFullscreen?.();
  });
  document.getElementById("toggleSidebar").addEventListener("click", () => document.getElementById("sidebar").classList.toggle("collapsed"));
  document.getElementById("toggleInspector").addEventListener("click", () => document.getElementById("inspector").classList.toggle("collapsed"));
  document.querySelectorAll("[data-filter]").forEach(btn => btn.addEventListener("click", () => {
    filter = btn.dataset.filter;
    document.querySelectorAll("[data-filter]").forEach(b => b.classList.toggle("active", b === btn));
    const list = visiblePages();
    if (list.length) showPage(pages.findIndex(p => p.id === list[0].id));
    else renderToc();
  }));
  els.tagSelect.addEventListener("change", () => {
    tagFilter = els.tagSelect.value;
    const list = visiblePages();
    if (list.length) showPage(pages.findIndex(p => p.id === list[0].id));
    else renderToc();
  });
  els.toc.addEventListener("click", (event) => {
    const btn = event.target.closest("[data-page]");
    if (!btn) return;
    showPage(pages.findIndex(p => p.page === Number(btn.dataset.page)));
  });
  els.readerNote.addEventListener("input", () => {
    els.saveState.textContent = "待自動暫存";
  });
  setInterval(() => {
    const p = pages[current];
    const notes = loadNotes();
    notes[p.id] = els.readerNote.value;
    saveNotes(notes);
    els.saveState.textContent = "已自動暫存 " + new Date().toLocaleTimeString();
  }, 10000);
  document.getElementById("exportNotes").addEventListener("click", () => {
    const notes = loadNotes();
    const text = pages.map(p => "第 " + String(p.page).padStart(3, "0") + " 頁 - " + p.title + "\n一句話重點: " + p.takeaway + "\n我的備註: " + (notes[p.id] || "")).join("\n\n---\n\n");
    const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "reader-notes.txt";
    a.click();
    URL.revokeObjectURL(url);
  });
  window.addEventListener("keydown", (event) => {
    if (event.key === "ArrowLeft") go(-1);
    if (event.key === "ArrowRight") go(1);
  });
  window.addEventListener("hashchange", () => showPage(pageIndexFromHash()));
  buildTagSelect();
  showPage(pageIndexFromHash());
})();