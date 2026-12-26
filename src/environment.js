"use strict";

(() => {
  function createSteamParticles(count) {
    const particles = [];
    const vents = [
      { x: 215, y: 268 },
      { x: 955, y: 235 },
      { x: 1095, y: 392 },
    ];

    for (let i = 0; i < count; i += 1) {
      const vent = vents[i % vents.length];
      particles.push({
        baseX: vent.x,
        baseY: vent.y,
        x: vent.x + (Math.random() - 0.5) * 14,
        y: vent.y - Math.random() * 90,
        vx: (Math.random() - 0.35) * 14,
        vy: -(18 + Math.random() * 22),
        radius: 6 + Math.random() * 14,
        alpha: 0.08 + Math.random() * 0.16,
        life: Math.random(),
        speed: 0.18 + Math.random() * 0.18,
      });
    }
    return particles;
  }

  function updateSteam(particles, dt) {
    for (const p of particles) {
      p.life += dt * p.speed;
      if (p.life >= 1) {
        p.life = 0;
        p.x = p.baseX + (Math.random() - 0.5) * 10;
        p.y = p.baseY;
      } else {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }
    }
  }

  function drawSkyAndMist(ctx, width, height, time) {
    const skyGrad = ctx.createLinearGradient(0, 0, 0, height * 0.65);
    skyGrad.addColorStop(0, "#0f1c26");
    skyGrad.addColorStop(0.55, "#1b313f");
    skyGrad.addColorStop(1, "#2a4956");
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, width, height);

    // Distant cove opening glow
    const sunGlow = ctx.createRadialGradient(width * 0.52, height * 0.24, 20, width * 0.52, height * 0.28, 360);
    sunGlow.addColorStop(0, "rgba(154, 205, 214, 0.24)");
    sunGlow.addColorStop(0.5, "rgba(86, 136, 150, 0.10)");
    sunGlow.addColorStop(1, "rgba(15, 28, 38, 0)");
    ctx.fillStyle = sunGlow;
    ctx.fillRect(0, 0, width, height * 0.65);

    // Subtle drifting sea mist bands
    ctx.fillStyle = "rgba(176, 214, 222, 0.05)";
    for (let i = 0; i < 3; i += 1) {
      const offset = Math.sin(time * 0.25 + i * 2.1) * 28;
      ctx.beginPath();
      ctx.ellipse(width * (0.35 + i * 0.16) + offset, 215 + i * 22, 220, 22, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawCoastalWalls(ctx, width, height) {
    // Distant rock ridge
    ctx.fillStyle = "#1a242c";
    ctx.beginPath();
    ctx.moveTo(0, 310);
    ctx.lineTo(140, 235);
    ctx.lineTo(290, 265);
    ctx.lineTo(440, 205);
    ctx.lineTo(590, 255);
    ctx.lineTo(745, 220);
    ctx.lineTo(910, 260);
    ctx.lineTo(1110, 195);
    ctx.lineTo(width, 240);
    ctx.lineTo(width, height);
    ctx.lineTo(0, height);
    ctx.closePath();
    ctx.fill();

    // Left coastal cliff wall
    const leftCliffGrad = ctx.createLinearGradient(0, 80, 320, height);
    leftCliffGrad.addColorStop(0, "#252f38");
    leftCliffGrad.addColorStop(1, "#141b21");
    ctx.fillStyle = leftCliffGrad;
    ctx.beginPath();
    ctx.moveTo(0, 65);
    ctx.lineTo(155, 95);
    ctx.lineTo(210, 185);
    ctx.lineTo(185, 295);
    ctx.lineTo(245, 395);
    ctx.lineTo(215, 515);
    ctx.lineTo(270, 610);
    ctx.lineTo(240, height);
    ctx.lineTo(0, height);
    ctx.closePath();
    ctx.fill();

    // Right coastal cliff wall
    const rightCliffGrad = ctx.createLinearGradient(width, 60, width - 340, height);
    rightCliffGrad.addColorStop(0, "#27323b");
    rightCliffGrad.addColorStop(1, "#13191f");
    ctx.fillStyle = rightCliffGrad;
    ctx.beginPath();
    ctx.moveTo(width, 55);
    ctx.lineTo(1110, 85);
    ctx.lineTo(1040, 175);
    ctx.lineTo(1075, 290);
    ctx.lineTo(1015, 385);
    ctx.lineTo(1045, 505);
    ctx.lineTo(985, 605);
    ctx.lineTo(1015, height);
    ctx.lineTo(width, height);
    ctx.closePath();
    ctx.fill();

    // Wet stone highlights on cliff edges
    ctx.strokeStyle = "rgba(130, 175, 190, 0.18)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(155, 95);
    ctx.lineTo(210, 185);
    ctx.lineTo(185, 295);
    ctx.lineTo(245, 395);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(1110, 85);
    ctx.lineTo(1040, 175);
    ctx.lineTo(1075, 290);
    ctx.lineTo(1015, 385);
    ctx.stroke();
  }

  function drawTidepools(ctx, width, height, time) {
    // Main shallow tidepool basin
    const waterGrad = ctx.createLinearGradient(0, 500, 0, height);
    waterGrad.addColorStop(0, "#1d4e5a");
    waterGrad.addColorStop(0.45, "#153b46");
    waterGrad.addColorStop(1, "#0c222a");
    ctx.fillStyle = waterGrad;
    ctx.fillRect(180, 515, width - 360, height - 515);

    // Submerged stone shelf silhouettes
    ctx.fillStyle = "rgba(14, 30, 38, 0.55)";
    ctx.beginPath();
    ctx.ellipse(420, 625, 145, 34, -0.05, 0, Math.PI * 2);
    ctx.ellipse(810, 640, 165, 38, 0.04, 0, Math.PI * 2);
    ctx.fill();

    // Animated water surface ripples & caustics
    ctx.strokeStyle = "rgba(132, 212, 224, 0.22)";
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 8; i += 1) {
      const y = 532 + i * 22;
      const shift = Math.sin(time * 1.1 + i * 0.9) * 18;
      ctx.beginPath();
      ctx.moveTo(250 + shift, y);
      ctx.bezierCurveTo(
        430 + shift,
        y - 4,
        620 - shift,
        y + 4,
        980 + shift * 0.5,
        y
      );
      ctx.stroke();
    }

    // Shoreline foam highlight
    ctx.fillStyle = "rgba(195, 236, 240, 0.22)";
    ctx.fillRect(210, 514, width - 420, 3);
  }

  function drawStonePlatform(ctx, x, y, w, h, hasPool) {
    // Base stone block
    const grad = ctx.createLinearGradient(x, y, x, y + h);
    grad.addColorStop(0, "#3b4954");
    grad.addColorStop(0.28, "#2c3740");
    grad.addColorStop(1, "#1b232a");
    ctx.fillStyle = grad;

    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 8);
    ctx.fill();

    // Wet top rim
    ctx.fillStyle = "rgba(148, 198, 210, 0.24)";
    ctx.fillRect(x + 6, y + 1, w - 12, 3);

    // Optional shallow puddle on platform
    if (hasPool) {
      ctx.fillStyle = "rgba(42, 118, 134, 0.45)";
      ctx.beginPath();
      ctx.ellipse(x + w * 0.52, y + 6, w * 0.28, 3.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawWetStonePlatforms(ctx) {
    // Left stepped platforms
    drawStonePlatform(ctx, 185, 435, 210, 32, true);
    drawStonePlatform(ctx, 250, 500, 175, 28, false);

    // Center-low tidepool stepping stone
    drawStonePlatform(ctx, 515, 508, 195, 26, true);

    // Right industrial dock / stone platform
    drawStonePlatform(ctx, 790, 445, 265, 36, true);
    drawStonePlatform(ctx, 735, 502, 145, 26, false);
  }

  function drawPipeSegment(ctx, x1, y1, x2, y2, thickness) {
    ctx.lineCap = "round";
    ctx.strokeStyle = "#4d382b";
    ctx.lineWidth = thickness + 4;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    ctx.strokeStyle = "#8a6246";
    ctx.lineWidth = thickness;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    // Specular pipe highlight
    ctx.strokeStyle = "rgba(235, 196, 160, 0.28)";
    ctx.lineWidth = Math.max(2, thickness * 0.24);
    ctx.beginPath();
    ctx.moveTo(x1, y1 - thickness * 0.22);
    ctx.lineTo(x2, y2 - thickness * 0.22);
    ctx.stroke();
  }

  function drawSteamPipesAndAutoclave(ctx, time) {
    // Overhead & wall-mounted steam pipes
    drawPipeSegment(ctx, 60, 270, 225, 270, 14);
    drawPipeSegment(ctx, 225, 270, 225, 435, 14);

    drawPipeSegment(ctx, 945, 235, 1180, 235, 14);
    drawPipeSegment(ctx, 945, 235, 945, 355, 14);

    // Valve wheel on left pipe
    ctx.strokeStyle = "#b84b39";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(155, 270, 12, 0, Math.PI * 2);
    ctx.stroke();

    // Halcyon Autoclave main chamber on right platform
    const ax = 875;
    const ay = 335;
    const aw = 148;
    const ah = 110;

    // Support legs
    ctx.fillStyle = "#2b353f";
    ctx.fillRect(ax + 16, ay + ah - 4, 16, 18);
    ctx.fillRect(ax + aw - 32, ay + ah - 4, 16, 18);

    // Main pressure vessel body
    const vesselGrad = ctx.createLinearGradient(ax, ay, ax, ay + ah);
    vesselGrad.addColorStop(0, "#6c7b88");
    vesselGrad.addColorStop(0.35, "#4f5d68");
    vesselGrad.addColorStop(1, "#2a333b");
    ctx.fillStyle = vesselGrad;
    ctx.beginPath();
    ctx.roundRect(ax, ay, aw, ah, 18);
    ctx.fill();

    ctx.strokeStyle = "#202830";
    ctx.lineWidth = 3;
    ctx.stroke();

    // Circular bolted hatch
    const hx = ax + 68;
    const hy = ay + 56;
    ctx.fillStyle = "#36414a";
    ctx.beginPath();
    ctx.arc(hx, hy, 32, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#8a9aa6";
    ctx.lineWidth = 3;
    ctx.stroke();

    // Warm internal indicator glow
    const pulse = 0.65 + Math.sin(time * 2.4) * 0.2;
    ctx.fillStyle = `rgba(255, 168, 76, ${pulse})`;
    ctx.beginPath();
    ctx.arc(hx, hy, 9, 0, Math.PI * 2);
    ctx.fill();

    // Exhaust manifold pipe on right side of autoclave
    drawPipeSegment(ctx, ax + aw - 8, ay + 56, 1095, ay + 56, 12);

    // Pressure gauge on top of autoclave
    const gx = ax + 114;
    const gy = ay - 16;
    ctx.fillStyle = "#dce5ec";
    ctx.beginPath();
    ctx.arc(gx, gy, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#3e4a54";
    ctx.lineWidth = 3;
    ctx.stroke();

    // Animated gauge needle
    const angle = -0.6 + Math.sin(time * 3.1) * 0.28;
    ctx.strokeStyle = "#c94032";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(gx, gy);
    ctx.lineTo(gx + Math.cos(angle) * 9, gy + Math.sin(angle) * 9);
    ctx.stroke();
  }

  function drawSteam(ctx, particles) {
    for (const p of particles) {
      const fade = (1 - p.life) * p.alpha;
      const r = p.radius * (0.7 + p.life * 0.9);
      ctx.fillStyle = `rgba(218, 234, 240, ${fade.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  window.HalcyonEnvironment = {
    create() {
      return {
        steam: createSteamParticles(24),
      };
    },

    update(env, dt) {
      updateSteam(env.steam, dt);
    },

    render(ctx, env, width, height, time) {
      drawSkyAndMist(ctx, width, height, time);
      drawCoastalWalls(ctx, width, height);
      drawTidepools(ctx, width, height, time);
      drawWetStonePlatforms(ctx);
      drawSteamPipesAndAutoclave(ctx, time);
      drawSteam(ctx, env.steam);
    },
  };
})();
