(() => {
  const screen = document.getElementById("screen");
  const tabbar = document.getElementById("tabbar");
  const clock = document.getElementById("clock");
  const fileInput = document.getElementById("file-input");

  const state = {
    route: "home",
    region: "全城",
    discoverPhoto: null,
    matching: false,
    matched: false,
    sourcePhoto: null,
    avatarReady: false,
    avatarProgress: 0,
    generatingAvatar: false,
    petName: "小宝",
    reelPhoto: null,
    reelProgress: 0,
    reelReady: false,
    reelPlaying: false,
    petMood: 86,
    petHunger: 72,
    petEnergy: 80,
    bubble: "",
    talking: false,
    fileTarget: null,
    dayStreak: 1
  };

  let reelRaf = 0;
  let reelImg = null;

  function nowClock() {
    const d = new Date();
    clock.textContent = `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  }
  nowClock();
  setInterval(nowClock, 30000);

  function toast(msg) {
    let el = document.querySelector(".toast");
    if (!el) {
      el = document.createElement("div");
      el.className = "toast";
      document.getElementById("app").appendChild(el);
    }
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toast._t);
    toast._t = setTimeout(() => el.classList.remove("show"), 1800);
  }

  function setRoute(route) {
    state.route = route;
    [...tabbar.querySelectorAll(".tab")].forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.route === route);
    });
    // show tabbar for main routes; discover is nested
    tabbar.style.display = ["home", "avatar", "reel", "companion"].includes(route) ? "grid" : "none";
    cancelAnimationFrame(reelRaf);
    state.reelPlaying = false;
    render();
    screen.scrollTop = 0;
  }

  function filteredSightings() {
    const list = DEMO.sightings.slice();
    if (state.region === "全城") return list;
    return list.filter((s) => s.region.includes(state.region.replace("区", "")));
  }

  function pickGreeting() {
    const list = DEMO.greetings;
    return list[Math.floor(Math.random() * list.length)];
  }

  function avatarSrc() {
    return state.avatarReady && state.sourcePhoto ? state.sourcePhoto : null;
  }

  function speak(text) {
    state.bubble = text;
    state.talking = true;
    render();
    clearTimeout(speak._t);
    speak._t = setTimeout(() => {
      state.talking = false;
      if (state.route === "companion") render();
    }, 1600);
  }

  function renderHome() {
    const hasAvatar = !!avatarSrc();
    return `
      <section class="hero-home">
        <img src="./assets/hero.jpg" alt="宠遇" />
        <div class="hero-copy">
          <h2 class="brand">宠遇</h2>
          <p>TA 不在身边，陪伴却可以留下<br />用一张照片，生成专属虚拟形象</p>
          <button class="btn btn-accent" data-action="go" data-route="${hasAvatar ? "companion" : "avatar"}">
            ${hasAvatar ? "去陪伴 TA" : "生成虚拟形象"}
          </button>
        </div>
      </section>
      <div class="home-body">
        <div class="feature-row">
          <button class="feature" data-action="go" data-route="avatar">
            <div class="feature-ico">◇</div>
            <div>
              <h3>生成宠物虚拟形象</h3>
              <p>上传照片，留下专属的 TA</p>
            </div>
            <span class="go">›</span>
          </button>
          <button class="feature" data-action="go" data-route="companion">
            <div class="feature-ico">♥</div>
            <div>
              <h3>每天逗 TA 玩</h3>
              <p>打招呼、摸摸、喂食，情绪陪伴</p>
            </div>
            <span class="go">›</span>
          </button>
          <button class="feature" data-action="go" data-route="reel">
            <div class="feature-ico">▷</div>
            <div>
              <h3>宠物照片生成视频</h3>
              <p>一张照片，生成会动的宠物短片</p>
            </div>
            <span class="go">›</span>
          </button>
          <button class="feature feature-soft" data-action="go" data-route="discover">
            <div class="feature-ico">◎</div>
            <div>
              <h3>发现相似流浪动物</h3>
              <p>附加能力：拍照匹配 + 地区</p>
            </div>
            <span class="go">›</span>
          </button>
        </div>
      </div>
    `;
  }

  function renderAvatar() {
    const preview = state.sourcePhoto
      ? `<img src="${state.sourcePhoto}" alt="宠物照片" />
         ${state.generatingAvatar ? `<div class="scan-overlay"><div class="scan-line"></div>正在生成虚拟形象…</div>` : ""}
         ${state.avatarReady && !state.generatingAvatar ? `<div class="ready-badge">虚拟形象已生成</div>` : ""}`
      : `<p class="big">📷</p><p class="hint">上传宠物照片<br />生成 TA 的虚拟形象</p>`;

    return `
      <div class="page-pad">
        <h2 class="page-title">形象</h2>
        <p class="page-sub">给宠物不在了的主人：用一张照片，生成可以每天陪伴你的虚拟形象。</p>
        <div class="upload-zone ${state.sourcePhoto ? "has-preview" : ""}" data-action="pick-avatar">
          ${preview}
        </div>
        ${state.generatingAvatar ? `
          <div class="progress-bar"><i style="width:${state.avatarProgress}%"></i></div>
          <p class="page-sub" style="margin-top:0">生成中 ${state.avatarProgress}%…</p>
        ` : ""}
        <label class="name-field">
          <span>宠物小名</span>
          <input type="text" id="pet-name-input" value="${state.petName}" maxlength="8" placeholder="例如：小宝" />
        </label>
        <div class="upload-actions">
          <button class="btn btn-ghost" data-action="sample-avatar">用示例照片</button>
          <button class="btn btn-primary" data-action="gen-avatar" ${!state.sourcePhoto || state.generatingAvatar ? "disabled" : ""}>
            ${state.avatarReady ? "重新生成" : "生成虚拟形象"}
          </button>
        </div>
        ${state.avatarReady ? `
          <button class="btn btn-accent btn-block" style="margin-top:10px" data-action="go" data-route="companion">
            去陪伴「${state.petName}」
          </button>
        ` : ""}
      </div>
    `;
  }

  function renderDiscover() {
    const preview = state.discoverPhoto
      ? `<img src="${state.discoverPhoto}" alt="上传照片" />
         ${state.matching ? `<div class="scan-overlay"><div class="scan-line"></div>正在识别相似个体…</div>` : ""}`
      : `<p class="big">📷</p><p class="hint">点击上传流浪动物照片<br />或使用示例照片演示</p>`;

    let results = "";
    if (state.matched) {
      const list = filteredSightings();
      results = list.length
        ? `<div class="match-list" style="margin-top:14px">
            ${list.map((s, i) => `
              <article class="match-card" style="animation-delay:${i * 0.06}s">
                <img src="${s.img}" alt="${s.name}" />
                <div>
                  <h4>${s.name} · ${s.species}</h4>
                  <div class="meta">${s.region}<br />距离 ${s.dist} · ${s.time}<br />${s.note}</div>
                  <span class="score">相似度 ${Math.round(s.score * 100)}%</span>
                </div>
              </article>
            `).join("")}
          </div>`
        : `<p class="empty-tip">该地区暂无更高相似结果，可切换「全城」再试</p>`;
    } else if (!state.matching) {
      results = `<p class="empty-tip">上传照片后，将按地区推荐相似流浪动物</p>`;
    }

    return `
      <div class="page-pad">
        <div class="page-head">
          <button class="back" data-action="go" data-route="home">←</button>
          <h2 class="page-title" style="margin:0">发现</h2>
        </div>
        <p class="page-sub">附加能力：上传照片，按地区推荐相似流浪动物。</p>
        <div class="chips">
          ${DEMO.regions.map((r) => `
            <button class="chip ${state.region === r ? "active" : ""}" data-action="region" data-region="${r}">${r}</button>
          `).join("")}
        </div>
        <div class="upload-zone ${state.discoverPhoto ? "has-preview" : ""}" data-action="pick-discover">
          ${preview}
        </div>
        <div class="upload-actions">
          <button class="btn btn-ghost" data-action="sample-discover">用示例照片</button>
          <button class="btn btn-primary" data-action="run-match" ${!state.discoverPhoto || state.matching ? "disabled" : ""}>
            ${state.matching ? "识别中…" : "开始识别"}
          </button>
        </div>
        ${results}
      </div>
    `;
  }

  function renderReel() {
    const has = !!state.reelPhoto;
    return `
      <div class="page-pad">
        <h2 class="page-title">成片</h2>
        <p class="page-sub">上传宠物照片，生成会呼吸、会动的短视频预览。</p>
        <div class="reel-stage">
          <canvas id="reel-canvas" width="720" height="960"></canvas>
          <div class="reel-badge">${state.reelReady ? (state.reelPlaying ? "播放中" : "预览就绪") : has ? "等待生成" : "等待上传"}</div>
        </div>
        ${state.reelProgress > 0 && state.reelProgress < 100 ? `
          <div class="progress-bar"><i style="width:${state.reelProgress}%"></i></div>
          <p class="page-sub" style="margin-top:0">生成中 ${state.reelProgress}%…</p>
        ` : ""}
        <div class="upload-actions">
          <button class="btn btn-ghost" data-action="pick-reel">上传照片</button>
          <button class="btn btn-ghost" data-action="sample-reel">${avatarSrc() ? "用虚拟形象" : "示例宠物"}</button>
        </div>
        <div class="upload-actions" style="margin-top:8px">
          <button class="btn btn-primary" data-action="gen-reel" ${!has || (state.reelProgress > 0 && state.reelProgress < 100) ? "disabled" : ""}>
            ${state.reelReady ? "重新生成" : "生成宠物视频"}
          </button>
          <button class="btn btn-accent" data-action="play-reel" ${!state.reelReady ? "disabled" : ""}>
            ${state.reelPlaying ? "播放中…" : "播放预览"}
          </button>
        </div>
      </div>
    `;
  }

  function renderCompanion() {
    const src = avatarSrc();
    const petFace = src
      ? `<div class="pet-avatar ${state.talking ? "talking" : ""}" data-action="pet-tap" title="摸摸我">
           <img src="${src}" alt="${state.petName}" />
           <span class="pet-glow"></span>
         </div>`
      : `<div class="pet-body ${state.talking ? "talking" : ""}" data-action="pet-tap" title="摸摸我">
           <div class="pet-ear l"></div>
           <div class="pet-ear r"></div>
           <div class="pet-eye l"></div>
           <div class="pet-eye r"></div>
           <div class="pet-nose"></div>
           <div class="pet-mouth"></div>
         </div>`;

    return `
      <div class="companion-sky">
        <div class="day-chip">已陪伴第 ${state.dayStreak} 天</div>
        ${state.bubble ? `<div class="bubble">${state.bubble}</div>` : ""}
        <div class="pet-stage ${src ? "with-photo" : ""}">
          ${petFace}
          <p class="pet-name-tag">${src ? state.petName : "先去生成形象"}</p>
        </div>
      </div>
      ${!src ? `
        <div class="page-pad">
          <button class="btn btn-primary btn-block" data-action="go" data-route="avatar">上传照片生成虚拟形象</button>
          <p class="page-sub" style="text-align:center;margin-top:10px">生成后，每天都可以来逗 TA 玩</p>
        </div>
      ` : `
        <div class="stats">
          <div class="stat"><b>${state.petMood}</b><span>心情</span></div>
          <div class="stat"><b>${state.petHunger}</b><span>饱食</span></div>
          <div class="stat"><b>${state.petEnergy}</b><span>精力</span></div>
        </div>
        <div class="action-row">
          <button class="btn btn-primary" data-action="greet">打招呼</button>
          <button class="btn btn-ghost" data-action="feed">喂食</button>
          <button class="btn btn-accent" data-action="play-pet">逗它玩</button>
        </div>
        <p class="page-sub" style="padding:0 16px 20px;text-align:center">点头像也可以互动 · 每天来陪陪「${state.petName}」</p>
      `}
    `;
  }

  function render() {
    const map = {
      home: renderHome,
      avatar: renderAvatar,
      discover: renderDiscover,
      reel: renderReel,
      companion: renderCompanion
    };
    screen.innerHTML = (map[state.route] || renderHome)();

    const nameInput = document.getElementById("pet-name-input");
    if (nameInput) {
      nameInput.addEventListener("change", () => {
        state.petName = nameInput.value.trim() || "小宝";
      });
      nameInput.addEventListener("blur", () => {
        state.petName = nameInput.value.trim() || "小宝";
      });
    }

    if (state.route === "reel") {
      requestAnimationFrame(() => {
        drawReelFrame(0);
        if (state.reelPlaying) playReel();
      });
    }
    if (state.route === "companion" && avatarSrc() && !state.bubble) {
      if (!render._greeted) {
        render._greeted = true;
        setTimeout(() => speak(pickGreeting()), 400);
      }
    }
  }

  function loadImage(src) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = src;
    });
  }

  async function ensureReelImg() {
    if (!state.reelPhoto) return null;
    if (reelImg && reelImg._src === state.reelPhoto) return reelImg;
    reelImg = await loadImage(state.reelPhoto);
    reelImg._src = state.reelPhoto;
    return reelImg;
  }

  async function drawReelFrame(t) {
    const canvas = document.getElementById("reel-canvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const w = canvas.width;
    const h = canvas.height;

    ctx.fillStyle = "#121a16";
    ctx.fillRect(0, 0, w, h);

    if (!state.reelPhoto) {
      ctx.fillStyle = "#6a7f72";
      ctx.font = "28px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("上传宠物照片开始", w / 2, h / 2);
      return;
    }

    const img = await ensureReelImg();
    if (!img) return;

    const breath = 1 + 0.018 * Math.sin(t * 0.0028);
    const sway = Math.sin(t * 0.0017) * 10;
    const zoom = state.reelReady ? 1.08 + 0.03 * Math.sin(t * 0.0009) : 1.05;

    const iw = img.width;
    const ih = img.height;
    const scale = Math.max(w / iw, h / ih) * zoom * breath;
    const dw = iw * scale;
    const dh = ih * scale;
    const dx = (w - dw) / 2 + sway;
    const dy = (h - dh) / 2 + Math.sin(t * 0.0021) * 6;

    ctx.drawImage(img, dx, dy, dw, dh);

    const g = ctx.createRadialGradient(w / 2, h / 2, w * 0.2, w / 2, h / 2, w * 0.75);
    g.addColorStop(0, "rgba(0,0,0,0)");
    g.addColorStop(1, "rgba(0,0,0,0.28)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    if (state.reelReady) {
      const blink = (Math.sin(t * 0.004) + 1) / 2;
      if (blink > 0.97) {
        ctx.fillStyle = "rgba(0,0,0,0.55)";
        ctx.fillRect(0, 0, w, h * 0.08);
        ctx.fillRect(0, h * 0.92, w, h * 0.08);
      }
    }
  }

  function playReel() {
    cancelAnimationFrame(reelRaf);
    state.reelPlaying = true;
    const start = performance.now();
    const tick = (now) => {
      if (state.route !== "reel" || !state.reelPlaying) return;
      drawReelFrame(now - start);
      reelRaf = requestAnimationFrame(tick);
    };
    reelRaf = requestAnimationFrame(tick);
    const badge = document.querySelector(".reel-badge");
    if (badge) badge.textContent = "播放中";
  }

  function runMatch() {
    if (!state.discoverPhoto || state.matching) return;
    state.matching = true;
    state.matched = false;
    render();
    setTimeout(() => {
      state.matching = false;
      state.matched = true;
      render();
      toast("找到相似结果");
    }, 1800);
  }

  function genAvatar() {
    if (!state.sourcePhoto || state.generatingAvatar) return;
    const nameInput = document.getElementById("pet-name-input");
    if (nameInput) state.petName = nameInput.value.trim() || "小宝";
    state.generatingAvatar = true;
    state.avatarReady = false;
    state.avatarProgress = 4;
    render._greeted = false;
    render();
    const timer = setInterval(() => {
      state.avatarProgress = Math.min(100, state.avatarProgress + 10 + Math.floor(Math.random() * 12));
      const bar = document.querySelector(".progress-bar > i");
      if (bar) bar.style.width = `${state.avatarProgress}%`;
      if (state.avatarProgress >= 100) {
        clearInterval(timer);
        state.generatingAvatar = false;
        state.avatarReady = true;
        state.avatarProgress = 100;
        state.reelPhoto = state.sourcePhoto;
        state.reelReady = false;
        state.reelProgress = 0;
        reelImg = null;
        render();
        toast(`「${state.petName}」的形象已生成`);
      }
    }, 200);
  }

  function genReel() {
    if (!state.reelPhoto) return;
    state.reelReady = false;
    state.reelPlaying = false;
    state.reelProgress = 2;
    render();
    const timer = setInterval(() => {
      state.reelProgress = Math.min(100, state.reelProgress + 8 + Math.floor(Math.random() * 10));
      const bar = document.querySelector(".progress-bar > i");
      if (bar) bar.style.width = `${state.reelProgress}%`;
      if (state.reelProgress >= 100) {
        clearInterval(timer);
        state.reelReady = true;
        state.reelProgress = 100;
        render();
        toast("成片已生成");
        playReel();
      }
    }, 220);
  }

  function readFile(file) {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.readAsDataURL(file);
    });
  }

  fileInput.addEventListener("change", async () => {
    const file = fileInput.files && fileInput.files[0];
    fileInput.value = "";
    if (!file) return;
    const data = await readFile(file);
    if (state.fileTarget === "discover") {
      state.discoverPhoto = data;
      state.matched = false;
      render();
    } else if (state.fileTarget === "reel") {
      state.reelPhoto = data;
      state.reelReady = false;
      state.reelProgress = 0;
      state.reelPlaying = false;
      reelImg = null;
      render();
    } else if (state.fileTarget === "avatar") {
      state.sourcePhoto = data;
      state.avatarReady = false;
      state.avatarProgress = 0;
      render._greeted = false;
      render();
    }
  });

  tabbar.addEventListener("click", (e) => {
    const btn = e.target.closest(".tab");
    if (!btn) return;
    setRoute(btn.dataset.route);
  });

  screen.addEventListener("click", (e) => {
    const el = e.target.closest("[data-action]");
    if (!el) return;
    const action = el.dataset.action;

    if (action === "go") return setRoute(el.dataset.route);
    if (action === "region") {
      state.region = el.dataset.region;
      render();
      return;
    }
    if (action === "pick-discover") {
      state.fileTarget = "discover";
      fileInput.click();
      return;
    }
    if (action === "sample-discover") {
      state.discoverPhoto = "./assets/cat1.jpg";
      state.matched = false;
      render();
      toast("已载入示例照片");
      return;
    }
    if (action === "run-match") return runMatch();
    if (action === "pick-avatar") {
      state.fileTarget = "avatar";
      fileInput.click();
      return;
    }
    if (action === "sample-avatar") {
      state.sourcePhoto = DEMO.defaultAvatar;
      state.avatarReady = false;
      state.avatarProgress = 0;
      state.petName = "豆豆";
      render._greeted = false;
      render();
      toast("已载入示例照片");
      return;
    }
    if (action === "gen-avatar") return genAvatar();
    if (action === "pick-reel") {
      state.fileTarget = "reel";
      fileInput.click();
      return;
    }
    if (action === "sample-reel") {
      state.reelPhoto = avatarSrc() || "./assets/dog2.jpg";
      state.reelReady = false;
      state.reelProgress = 0;
      state.reelPlaying = false;
      reelImg = null;
      render();
      toast(avatarSrc() ? "已使用虚拟形象" : "已载入示例宠物");
      return;
    }
    if (action === "gen-reel") return genReel();
    if (action === "play-reel") {
      if (!state.reelReady) return;
      playReel();
      toast("正在播放预览");
      return;
    }
    if (action === "greet") {
      speak(pickGreeting());
      state.petMood = Math.min(100, state.petMood + 3);
      return;
    }
    if (action === "feed") {
      state.petHunger = Math.min(100, state.petHunger + 12);
      state.petMood = Math.min(100, state.petMood + 4);
      speak("好吃！谢谢主人～");
      toast("喂食 +12");
      return;
    }
    if (action === "play-pet") {
      state.petEnergy = Math.max(20, state.petEnergy - 8);
      state.petMood = Math.min(100, state.petMood + 8);
      state.dayStreak = Math.min(99, state.dayStreak);
      speak("好好玩！再来一次！");
      toast("逗它玩");
      return;
    }
    if (action === "pet-tap") {
      if (!avatarSrc()) {
        setRoute("avatar");
        return;
      }
      state.petMood = Math.min(100, state.petMood + 2);
      speak("嘿嘿，好舒服～");
    }
  });

  setRoute("home");
})();
