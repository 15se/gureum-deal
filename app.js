(() => {
  const PAGE_SIZE = 12;
  const state = {
    deals: [],
    cat: "all",
    q: "",
    sort: "latest",
    page: 1
  };

  const els = {
    updatedAt: document.getElementById("updatedAt"),
    spotlightCard: document.getElementById("spotlightCard"),
    curatedShelves: document.getElementById("curatedShelves"),
    livingShelf: document.getElementById("livingShelf"),
    foodShelf: document.getElementById("foodShelf"),
    allGrid: document.getElementById("allGrid"),
    pagination: document.getElementById("pagination"),
    allTitle: document.getElementById("allTitle"),
    allCount: document.getElementById("allCount"),
    emptyState: document.getElementById("emptyState"),
    searchInput: document.getElementById("searchInput"),
    clearSearch: document.getElementById("clearSearch"),
    sortSelect: document.getElementById("sortSelect"),
    resetBtn: document.getElementById("resetBtn"),
    viewToggle: document.getElementById("viewToggle")
  };

  function applyViewMode(mode) {
    document.body.classList.remove("force-mobile", "force-pc");
    if (mode === "mobile") {
      document.body.classList.add("force-mobile");
      if (els.viewToggle) els.viewToggle.textContent = "💻 PC 버전";
    } else if (mode === "pc") {
      document.body.classList.add("force-pc");
      if (els.viewToggle) els.viewToggle.textContent = "📱 모바일";
    } else {
      if (els.viewToggle) els.viewToggle.textContent = window.innerWidth >= 768 ? "📱 모바일" : "💻 PC 버전";
    }
  }

  let viewMode = sessionStorage.getItem("gureum_view") || "auto";
  applyViewMode(viewMode);
  if (els.viewToggle) {
    els.viewToggle.addEventListener("click", () => {
      const currentlyWide = document.body.classList.contains("force-pc") || (!document.body.classList.contains("force-mobile") && window.innerWidth >= 768);
      viewMode = currentlyWide ? "mobile" : "pc";
      sessionStorage.setItem("gureum_view", viewMode);
      applyViewMode(viewMode);
    });
  }

  function won(n) {
    return typeof n === "number" ? n.toLocaleString("ko-KR") + "원" : null;
  }

  function renderSpotlight(list) {
    const latestOf = cat => [...list]
      .filter(d => d.category === cat)
      .sort((a, b) => b.num - a.num)[0];
    // 왼쪽: 구름꿀템(food) 최신 1개 / 오른쪽: 구름살림(living) 최신 1개
    const picks = [
      { deal: latestOf("food"), slot: "food" },
      { deal: latestOf("living"), slot: "living" }
    ].filter(p => p.deal);
    if (!picks.length) return;
    els.spotlightCard.innerHTML = picks.map(({ deal, slot }) => `
      <a class="spotlight" data-spot="${slot}" href="${deal.url}" target="_blank" rel="noopener noreferrer">
        <div class="spotlight-top">
          <span class="spot-label">🎁 방금 쇼츠에 올라온 신상</span>
          <span class="spot-num">#${deal.num}</span>
        </div>
        <div class="spotlight-body">
          <img src="${deal.image}" alt="${deal.title}">
          <div class="spotlight-info">
            <span class="spotlight-tag">${deal.category === "living" ? "구름살림" : "구름꿀템"}${deal.store ? ` · ${deal.store}` : ""}</span>
            <h3>${deal.title}</h3>
            <div class="spotlight-price">
              ${deal.discount ? `<span class="d">${deal.discount}%</span>` : ""}
              <span class="p">${deal.price ? won(deal.price) : "특가 보기 ↗"}</span>
            </div>
          </div>
        </div>
      </a>
    `).join("");
  }

  function shelfCardHTML(d) {
    return `
      <a class="shelf-card" href="${d.url}" target="_blank" rel="noopener noreferrer">
        <div class="sc-img">
          <img src="${d.image}" alt="${d.title}" loading="lazy">
          <span class="sc-num">#${d.num}</span>
          ${d.discount ? `<span class="sc-disc">-${d.discount}%</span>` : ""}
        </div>
        <div class="sc-body">
          <h3 class="sc-title">${d.title}</h3>
          <div class="sc-price ${d.price ? "" : "check"}">${d.price ? won(d.price) : "토스 앱 확인 ↗"}</div>
          <div class="sc-sub">${d.rating ? `★ ${d.rating.toFixed(1)}` : (d.unit_note || "")}${d.reviews ? ` · 리뷰 ${d.reviews.toLocaleString("ko-KR")}` : ""}</div>
        </div>
      </a>
    `;
  }

  function rowHTML(d) {
    const chLabel = d.category === "living" ? "구름살림" : "구름꿀템";
    const extraBadges = (d.badges || [])
      .filter(b => /최저가|선착순|1위/.test(b))
      .slice(0, 2)
      .map(b => `<span class="mini-tag ${/최저가|1위/.test(b) ? "red" : "gold"}">${b}</span>`)
      .join("");

    return `
      <a class="list-row" href="${d.url}" target="_blank" rel="noopener noreferrer">
        <img class="lr-img" src="${d.image}" alt="${d.title}" loading="lazy">
        <div class="lr-body">
          <div class="lr-badges">
            <span class="mini-tag num">#${d.num}</span>
            <span class="mini-tag">${chLabel}</span>
            ${d.store ? `<span class="mini-tag">${d.store}</span>` : ""}
            ${extraBadges}
          </div>
          <div class="lr-title">${d.title}</div>
          <div class="lr-meta">
            ${d.price ? `<strong>${d.discount ? `${d.discount}% ` : ""}${won(d.price)}</strong>` : `<strong>토스 앱에서 확인</strong>`}
            ${d.original_price ? `<span class="orig">${won(d.original_price)}</span>` : ""}
            <span class="note">${d.unit_note || ""}</span>
          </div>
        </div>
        <span class="lr-go">보기 ↗</span>
      </a>
    `;
  }

  function filtered() {
    const q = state.q.trim().toLowerCase();
    const numMatch = q.match(/^#?(\d+)\s*번?$/);
    let list = state.deals.filter(d => {
      if (state.cat === "food" && d.category !== "food") return false;
      if (state.cat === "living" && d.category !== "living") return false;
      if (state.cat === "lowest" && !(d.sections || []).includes("lowest")) return false;
      if (state.cat === "flash" && !(d.sections || []).includes("flash")) return false;
      if (q) {
        if (numMatch) {
          if (Number(d.num) !== Number(numMatch[1])) return false;
        } else {
          const hay = `${d.num} ${d.title} ${(d.badges || []).join(" ")} ${d.unit_note || ""}`.toLowerCase();
          if (!hay.includes(q.replace(/^#/, ""))) return false;
        }
      }
      return true;
    });

    if (state.sort === "latest") list.sort((a, b) => b.num - a.num);
    else if (state.sort === "discount") list.sort((a, b) => (b.discount || 0) - (a.discount || 0) || b.num - a.num);
    else if (state.sort === "price") list.sort((a, b) => (a.price || 9999999) - (b.price || 9999999) || b.num - a.num);
    else if (state.sort === "reviews") list.sort((a, b) => (b.reviews || 0) - (a.reviews || 0) || b.num - a.num);
    return list;
  }

  function setCat(cat) {
    state.cat = cat;
    state.page = 1;
    document.querySelectorAll(".shelf-tab").forEach(b => b.classList.toggle("active", b.dataset.cat === cat));
    render();
  }

  function renderPagination(totalPages) {
    if (!els.pagination) return;
    if (totalPages <= 1) {
      els.pagination.hidden = true;
      els.pagination.innerHTML = "";
      return;
    }
    els.pagination.hidden = false;
    const parts = [];
    parts.push(`<button type="button" class="page-nav" data-page="prev" aria-label="이전 페이지" ${state.page <= 1 ? "disabled" : ""}>‹</button>`);
    for (let p = 1; p <= totalPages; p++) {
      const isCurrent = p === state.page;
      parts.push(`<button type="button" class="${isCurrent ? "active" : ""}" data-page="${p}"${isCurrent ? ' aria-current="page"' : ""}>${p}</button>`);
    }
    parts.push(`<button type="button" class="page-nav" data-page="next" aria-label="다음 페이지" ${state.page >= totalPages ? "disabled" : ""}>›</button>`);
    els.pagination.innerHTML = parts.join("");
  }

  function render() {
    const isDefault = state.cat === "all" && !state.q.trim() && state.sort === "latest";
    els.curatedShelves.hidden = !isDefault;
    els.clearSearch.hidden = !state.q.trim();

    if (isDefault) {
      const living = state.deals.filter(d => d.category === "living").sort((a, b) => b.num - a.num).slice(0, 4);
      const food = state.deals.filter(d => d.category === "food").sort((a, b) => b.num - a.num).slice(0, 4);
      els.livingShelf.innerHTML = living.map(shelfCardHTML).join("");
      els.foodShelf.innerHTML = food.map(shelfCardHTML).join("");
    }

    const list = filtered();
    const total = list.length;
    const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
    state.page = Math.min(totalPages, Math.max(1, state.page));
    els.allTitle.textContent = isDefault ? "🎁 창고 전체 목록" : "🔎 찾은 상품";
    els.allCount.textContent = `총 ${total}개`;
    const pageList = list.slice((state.page - 1) * PAGE_SIZE, state.page * PAGE_SIZE);
    els.allGrid.innerHTML = pageList.map(rowHTML).join("");
    els.emptyState.hidden = total > 0;
    renderPagination(totalPages);
  }

  function keepAnchor(fn) {
    const before = els.allTitle.getBoundingClientRect().top;
    fn();
    const after = els.allTitle.getBoundingClientRect().top;
    if (Math.abs(after - before) > 1) {
      window.scrollBy(0, after - before);
    }
  }

  document.querySelectorAll(".shelf-tab").forEach(btn => {
    btn.addEventListener("click", () => keepAnchor(() => setCat(btn.dataset.cat)));
  });

  document.querySelectorAll("[data-jump-cat]").forEach(btn => {
    btn.addEventListener("click", () => {
      setCat(btn.dataset.jumpCat);
      els.allTitle.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  });

  document.querySelectorAll("[data-q]").forEach(btn => {
    btn.addEventListener("click", () => {
      state.q = btn.dataset.q;
      state.page = 1;
      els.searchInput.value = btn.dataset.q;
      render();
      els.allTitle.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  });

  els.searchInput.addEventListener("input", e => {
    state.q = e.target.value;
    state.page = 1;
    render();
  });

  els.clearSearch.addEventListener("click", () => {
    state.q = "";
    state.page = 1;
    els.searchInput.value = "";
    render();
  });

  els.sortSelect.addEventListener("change", e => {
    keepAnchor(() => {
      state.sort = e.target.value;
      state.page = 1;
      render();
    });
  });

  if (els.pagination) {
    els.pagination.addEventListener("click", e => {
      const btn = e.target.closest("button[data-page]");
      if (!btn || btn.disabled) return;
      const list = filtered();
      const totalPages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
      let p = state.page;
      if (btn.dataset.page === "prev") p = state.page - 1;
      else if (btn.dataset.page === "next") p = state.page + 1;
      else p = Number(btn.dataset.page);
      p = Math.min(totalPages, Math.max(1, p));
      state.page = p;
      render();
      els.allTitle.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }

  els.resetBtn.addEventListener("click", () => {
    state.q = "";
    state.sort = "latest";
    state.page = 1;
    els.searchInput.value = "";
    els.sortSelect.value = "latest";
    setCat("all");
  });

  fetch("data/deals.json?v=" + Date.now(), { cache: "no-store" })
    .then(r => r.json())
    .then(data => {
      state.deals = data.deals || [];
      if (data.updated_at) els.updatedAt.textContent = data.updated_at.split(" ")[0];
      renderSpotlight(state.deals);
      render();
    })
    .catch(() => {
      els.allCount.textContent = "상품 목록을 불러오지 못했어요.";
    });
})();
