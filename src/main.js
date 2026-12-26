"use strict";

(() => {
  const LOGICAL_WIDTH = 1280;
  const LOGICAL_HEIGHT = 720;
  const MAX_DT = 0.05;

  const canvas = document.getElementById("game-canvas");
  if (!(canvas instanceof HTMLCanvasElement)) {
    throw new Error("Missing #game-canvas element.");
  }

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Failed to acquire 2D rendering context.");
  }

  const state = {
    elapsed: 0,
    frameCount: 0,
    lastTimestamp: 0,
    fps: 0,
    dpr: 1,
    env: window.HalcyonEnvironment.create(),
    autoclave: window.HalcyonAutoclave.create(),
    player: window.HalcyonPlayer.create(),
    game: window.HalcyonGameState.create(),
  };

  function resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    state.dpr = dpr;

    canvas.width = Math.round(LOGICAL_WIDTH * dpr);
    canvas.height = Math.round(LOGICAL_HEIGHT * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function getNearestValve(player, machine, maxDist) {
    let best = null;
    let bestDist = maxDist;
    for (const valve of machine.valves) {
      const dx = player.x - valve.x;
      const dy = player.y - valve.y;
      const dist = Math.hypot(dx, dy);
      if (dist <= bestDist) {
        best = valve;
        bestDist = dist;
      }
    }
    return best;
  }

  function toggleValve(valve) {
    if (!valve) {
      return;
    }
    window.HalcyonGameState.setValveState(
      state.game,
      state.autoclave,
      valve.id,
      !valve.open
    );
    window.HalcyonGameState.onValveActivated(state.game, state.autoclave, valve.id);
    state.player.state = "interacting";
    state.player.actionTimer = 0.28;
  }

  window.addEventListener("keydown", (e) => {
    if (e.repeat) {
      return;
    }
    if (e.code === "KeyE" || e.code === "Space") {
      const nearest = getNearestValve(state.player, state.autoclave, 85);
      if (nearest) {
        toggleValve(nearest);
      }
    }
  });

  canvas.addEventListener("click", (e) => {
    const rect = canvas.getBoundingClientRect();
    const lx = ((e.clientX - rect.left) / rect.width) * LOGICAL_WIDTH;
    const ly = ((e.clientY - rect.top) / rect.height) * LOGICAL_HEIGHT;

    for (const valve of state.autoclave.valves) {
      if (Math.hypot(lx - valve.x, ly - valve.y) <= 32) {
        toggleValve(valve);
        break;
      }
    }
  });

  function update(dt) {
    state.elapsed += dt;
    state.frameCount += 1;
    if (dt > 0) {
      state.fps = Math.round(1 / dt);
    }
    window.HalcyonEnvironment.update(state.env, dt);
    window.HalcyonAutoclave.update(state.autoclave, dt);
    window.HalcyonPlayer.update(state.player, dt);

    const nearest = getNearestValve(state.player, state.autoclave, 85);
    for (const valve of state.autoclave.valves) {
      valve.highlighted = valve === nearest;
    }

    window.HalcyonGameState.update(state.game, state.player, state.autoclave, dt);
  }

  function render() {
    window.HalcyonEnvironment.render(
      ctx,
      state.env,
      LOGICAL_WIDTH,
      LOGICAL_HEIGHT,
      state.elapsed
    );
    window.HalcyonAutoclave.render(ctx, state.autoclave, state.elapsed);
    window.HalcyonPlayer.render(ctx, state.player);

    // Subtle HUD title & status in top-left
    ctx.fillStyle = "rgba(15, 24, 32, 0.55)";
    ctx.beginPath();
    ctx.roundRect(18, 16, 470, 44, 6);
    ctx.fill();

    ctx.fillStyle = "#e6eef6";
    ctx.font = "600 15px system-ui, -apple-system, sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText("G1734: HALCYON AUTOCLAVE", 30, 32);

    ctx.fillStyle = "#94b4c4";
    ctx.font = "12px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
    const pressurePct = Math.round(state.game.pressureLevel * 100);
    const timeStr = Math.ceil(state.game.timer);
    ctx.fillText(
      `Status: ${state.game.gameStatus} | P: ${pressurePct}% | Cycle: ${state.game.cycleStep}/2 | Time: ${timeStr}s | Score: ${state.game.score}`,
      30,
      48
    );

    if (state.game.cycleFeedback.timer > 0) {
      ctx.fillStyle = "rgba(15, 24, 32, 0.72)";
      ctx.beginPath();
      ctx.roundRect(LOGICAL_WIDTH / 2 - 220, 18, 440, 32, 6);
      ctx.fill();

      ctx.fillStyle = state.game.cycleFeedback.color;
      ctx.font = "600 13px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(state.game.cycleFeedback.text, LOGICAL_WIDTH / 2, 34);
    }
  }

  function gameLoop(timestamp) {
    if (state.lastTimestamp === 0) {
      state.lastTimestamp = timestamp;
    }

    const rawDt = (timestamp - state.lastTimestamp) / 1000;
    const dt = Math.min(Math.max(rawDt, 0), MAX_DT);
    state.lastTimestamp = timestamp;

    update(dt);
    render();

    window.requestAnimationFrame(gameLoop);
  }

  window.addEventListener("resize", resizeCanvas);
  resizeCanvas();
  window.requestAnimationFrame(gameLoop);
})();
