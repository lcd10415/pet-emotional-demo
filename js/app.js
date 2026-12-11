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
    reelPhoto: null,
    reelProgress: 0,
    reelReady: false,
    reelPlaying: false,
    petMood: 86,
    petHunger: 72,
    petEnergy: 80,
    bubble: "",
    talking: false,
    fileTarget: null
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
    return `
      <section class="hero-home">
        <img src="./assets/hero.jpg" alt="宠遇" />
        <div class="hero-copy">
          <h2 class="brand">宠遇</h2>
          <p>发现身边的流浪小生命<br />用虚拟陪伴，留下一份温度</p>
          <button class="btn btn-accent" data-action="go" data-route="discover">开始发现</button>
        </div>
      </section>
      <div class="home-body">
        <div class="feature-row">
          <button class="feature" data-action="go" data-route="discover">
            <div class="feature-ico">◎</div>
            <div>
              <h3>发现相似流浪动物</h3>
              <p>拍照上传，按地区推荐相似个体</p>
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
          <button class="feature" data-action="go" data-route="companion">
            <div class="feature-ico">♥</div>
            <div>
              <h3>虚拟宠物陪伴</h3>
              <p>打招呼、摸摸、喂食，给情绪价值</p>
            </div>
            <span class="go">›</span>
          </button>
        </div>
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
        <h2 class="page-title">发现</h2>
        <p class="page-sub">上传照片，系统自动识别相似流浪动物，并结合地区给出推荐。</p>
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
        <p class="page-sub">上传宠物照片，生成会呼吸、会眨眼的短视频预览。</p>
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
          <button class="btn btn-ghost" data-action="sample-reel">示例宠物</button>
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
    return `
      <div class="companion-sky">
        ${state.bubble ? `<div class="bubble">${state.bubble}</div>` : ""}
        <div class="pet-stage">
          <div class="pet-body ${state.talking ? "talking" : ""}" data-action="pet-tap" title="摸摸我">
            <div class="pet-ear l"></div>
            <div class="pet-ear r"></div>
            <div class="pet-eye l"></div>
            <div class="pet-eye r"></div>
            <div class="pet-nose"></div>
            <div class="pet-mouth"></div>
          </div>
        </div>
      </div>
      <div class="stats">
        <div class="stat"><b>${state.petMood}</b><span>心情</span></div>
        <div class="stat"><b>${state.petHunger}</b><span>饱食</span></div>
        <div class="stat"><b>${state.petEnergy}</b><span>精力</span></div>
      </div>
      <div class="action-row">
        <button class="btn btn-primary" data-action="greet">打招呼</button>
        <button class="btn btn-ghost" data-action="feed">喂食</button>
        <button class="btn btn-accent" data-action="play-pet">玩耍</button>
      </div>
      <p class="page-sub" style="padding:0 16px 20px;text-align:center">点宠物身体也可以互动～ 提供情感陪伴与问候</p>
    `;
  }

  function render() {
    const map = {
      home: renderHome,
      discover: renderDiscover,
      reel: renderReel,
      companion: renderCompanion
    };
    screen.innerHTML = (map[state.route] || renderHome)();
    if (state.route === "reel") {
      requestAnimationFrame(() => {
        drawReelFrame(0);
        if (state.reelPlaying) playReel();
      });
    }
    if (state.route === "companion" && !state.bubble) {
      // first enter greeting once per session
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

    // soft vignette
    const g = ctx.createRadialGradient(w / 2, h / 2, w * 0.2, w / 2, h / 2, w * 0.75);
    g.addColorStop(0, "rgba(0,0,0,0)");
    g.addColorStop(1, "rgba(0,0,0,0.28)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    // blink shutter occasionally when ready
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
      const sub = document.querySelector(".page-sub");
      if (sub && state.reelProgress < 100) sub.textContent = `生成中 ${state.reelProgress}%…`;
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
    if (action === "pick-reel") {
      state.fileTarget = "reel";
      fileInput.click();
      return;
    }
    if (action === "sample-reel") {
      state.reelPhoto = "./assets/dog2.jpg";
      state.reelReady = false;
      state.reelProgress = 0;
      state.reelPlaying = false;
      reelImg = null;
      render();
      toast("已载入示例宠物");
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
      speak("好好玩！再来一次！");
      toast("玩耍中");
      return;
    }
    if (action === "pet-tap") {
      state.petMood = Math.min(100, state.petMood + 2);
      speak("嘿嘿，好舒服～");
    }
  });

  setRoute("home");
})();
