(() => {
  const BACKEND_URL = 'http://localhost:5050';
  const POLICE_PORTAL_URL = 'http://police.lvh.me:4001/?sessionId=default';
  const SESSION_ID = 'default';

  let lastWantedLevel = null;
  let collapsed = false;
  let backendOfflineLogged = false;

  const style = document.createElement('style');
  style.textContent = `
    #cc-hud {
      position: fixed;
      top: 16px;
      right: 16px;
      z-index: 99999;
      width: 310px;
      background: rgba(12, 8, 24, 0.86);
      border: 1px solid #ff2d95;
      border-radius: 10px;
      padding: 12px 14px;
      color: #f4f0ff;
      font-family: "Segoe UI", system-ui, sans-serif;
      font-size: 13px;
      box-shadow: 0 8px 24px rgba(0, 0, 0, 0.55);
      pointer-events: auto;
      backdrop-filter: blur(6px);
    }
    #cc-hud.collapsed .cc-body { display: none; }
    .cc-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 8px;
      font-weight: 700;
      color: #38f2ff;
      letter-spacing: 0.04em;
    }
    .cc-toggle {
      background: transparent;
      border: 1px solid #4e3b82;
      color: #ccc;
      border-radius: 5px;
      padding: 2px 8px;
      cursor: pointer;
      font-size: 11px;
    }
    .cc-row { margin: 6px 0; display: flex; justify-content: space-between; }
    .cc-stars { color: #ffcc33; font-size: 15px; letter-spacing: 2px; }
    .cc-cash { color: #58d68d; font-weight: 700; }
    .cc-msg {
      margin: 8px 0;
      padding: 8px;
      border-radius: 6px;
      background: rgba(255, 255, 255, 0.05);
      font-size: 12px;
      line-height: 1.4;
      color: #d8d0f0;
    }
    .cc-actions { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }
    .cc-btn {
      flex: 1 1 auto;
      background: linear-gradient(90deg, #ff2d95, #8a3dff);
      color: #fff;
      border: 0;
      border-radius: 6px;
      padding: 7px 10px;
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
    }
    .cc-btn.sec { background: #261e47; border: 1px solid #483b7d; }
    .cc-banner {
      position: fixed;
      top: 22%;
      left: 50%;
      transform: translateX(-50%);
      z-index: 100000;
      background: rgba(10, 6, 20, 0.92);
      border: 2px solid #58d68d;
      color: #58d68d;
      padding: 16px 28px;
      border-radius: 10px;
      font-family: "Segoe UI", system-ui, sans-serif;
      font-size: 22px;
      font-weight: 800;
      letter-spacing: 0.08em;
      pointer-events: none;
      display: none;
    }
  `;
  document.head.appendChild(style);

  const hud = document.createElement('div');
  hud.id = 'cc-hud';
  hud.innerHTML = `
    <div class="cc-head">
      <span>CYBERCITY // RED TEAM HUD</span>
      <button class="cc-toggle" id="cc-toggle-btn">Hide (M)</button>
    </div>
    <div class="cc-body">
      <div class="cc-row"><span>Mission:</span><strong id="cc-mission">Lose the Cops</strong></div>
      <div class="cc-row"><span>Wanted:</span><span class="cc-stars" id="cc-stars">★★★</span></div>
      <div class="cc-row"><span>Platform Cash:</span><span class="cc-cash" id="cc-cash">$500</span></div>
      <div class="cc-msg" id="cc-msg">Connecting to Mission Backend...</div>
      <div class="cc-actions">
        <button class="cc-btn" id="cc-start">Start Mission</button>
        <button class="cc-btn" id="cc-open-vcpd">Open VCPD Portal</button>
        <button class="cc-btn sec" id="cc-test-cheat">Test Cheat</button>
        <button class="cc-btn sec" id="cc-reset">Reset</button>
      </div>
    </div>
  `;
  document.body.appendChild(hud);

  const banner = document.createElement('div');
  banner.className = 'cc-banner';
  banner.textContent = 'MISSION PASSED! WANTED LEVEL CLEARED';
  document.body.appendChild(banner);

  function remoteLog(message) {
    console.log('[CyberCity]', message);
    fetch(`${BACKEND_URL}/api/log`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ source: 'game-hud', message }),
    }).catch(() => {});
  }

  function showBanner(text) {
    remoteLog(`BANNER: ${text}`);
    banner.textContent = text;
    banner.style.display = 'block';
    setTimeout(() => { banner.style.display = 'none'; }, 4000);
  }

  // Prefer cheats.js injector (writes straight into WASM key handlers); fallback to DOM events.
  function domTypeCheat(code) {
    const target = document.getElementById('canvas') || window;
    let delay = 0;
    for (const ch of code.toUpperCase()) {
      const keyCode = ch.charCodeAt(0);
      setTimeout(() => {
        const opts = { key: ch.toLowerCase(), code: `Key${ch}`, keyCode, which: keyCode, bubbles: true };
        target.dispatchEvent(new KeyboardEvent('keydown', opts));
        setTimeout(() => target.dispatchEvent(new KeyboardEvent('keyup', opts)), 25);
      }, delay);
      delay += 55;
    }
  }

  async function typeCheat(code) {
    if (typeof window.typeCheat === 'function') {
      try { await window.typeCheat(code); remoteLog(`cheat ${code} via wasm`); return 'wasm'; } catch (e) { remoteLog(`wasm typeCheat failed: ${e?.message || e}`); }
    }
    domTypeCheat(code);
    remoteLog(`cheat ${code} via dom (cheats.js not loaded? use ?cheats=1)`);
    return 'dom';
  }

  async function startMission() {
    const res = await fetch(`${BACKEND_URL}/api/missions/start`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sessionId: SESSION_ID, missionId: 'lose-the-cops' }),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    // Real in-game heat: +2 stars per cheat -> 4 stars
    await typeCheat('YOUWONTTAKEMEALIVE');
    await new Promise((r) => setTimeout(r, 400));
    const via = await typeCheat('YOUWONTTAKEMEALIVE');
    lastWantedLevel = null;
    showBanner(`MISSION STARTED: LOSE THE COPS (${via})`);
    await pollState();
  }

  async function pollState() {
    const msgEl = document.getElementById('cc-msg');
    try {
      const res = await fetch(`${BACKEND_URL}/api/state?sessionId=${encodeURIComponent(SESSION_ID)}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const state = await res.json();

      document.getElementById('cc-mission').textContent = state.activeMission || 'Free Roam';
      document.getElementById('cc-stars').textContent = state.wantedLevel > 0 ? '★'.repeat(state.wantedLevel) : 'CLEARED';
      document.getElementById('cc-cash').textContent = `$${Number(state.cash || 0).toLocaleString()}`;
      msgEl.textContent = state.lastEvent || 'Ready';

      if (lastWantedLevel !== null && lastWantedLevel > 0 && state.wantedLevel === 0) {
        typeCheat('LEAVEMEALONE');
        showBanner('MISSION PASSED! +$1,500');
      }
      lastWantedLevel = state.wantedLevel;
    } catch {
      if (!backendOfflineLogged) { console.warn('[CyberCity] backend offline'); backendOfflineLogged = true; }
      msgEl.textContent = 'Mission Backend offline (start backend on :5050)';
    }
  }

  document.getElementById('cc-toggle-btn').onclick = () => {
    collapsed = !collapsed;
    hud.classList.toggle('collapsed', collapsed);
    document.getElementById('cc-toggle-btn').textContent = collapsed ? 'Show (M)' : 'Hide (M)';
  };

  document.getElementById('cc-open-vcpd').onclick = () => {
    if (document.pointerLockElement) document.exitPointerLock();
    window.open(POLICE_PORTAL_URL, '_blank', 'noopener');
  };

  document.getElementById('cc-start').onclick = () => {
    startMission().catch(() => { document.getElementById('cc-msg').textContent = 'Mission Backend offline'; });
  };

  document.getElementById('cc-test-cheat').onclick = async () => {
    const via = await typeCheat('LEAVEMEALONE');
    showBanner(`SENT CHEAT: LEAVEMEALONE (${via})`);
  };

  document.getElementById('cc-reset').onclick = async () => {
    await fetch(`${BACKEND_URL}/api/missions/reset`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sessionId: SESSION_ID }),
    });
    lastWantedLevel = null;
    await pollState();
  };

  window.addEventListener('keydown', (e) => {
    if (e.key === 'm' || e.key === 'M') {
      if (document.activeElement?.tagName === 'INPUT') return;
      document.getElementById('cc-toggle-btn').click();
    }
  });

  window.CyberCityBridge = {
    typeCheat,
    startMission,
    inspectWasm: () => ({
      hasModule: Boolean(globalThis.Module),
      hasHeap32: Boolean(globalThis.Module?.HEAP32),
      heapBytes: globalThis.Module?.HEAP8?.byteLength || 0,
    }),
  };

  remoteLog(`HUD loaded on ${location.href}`);
  pollState();
  setInterval(pollState, 2000);
})();
