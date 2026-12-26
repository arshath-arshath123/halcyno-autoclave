"use strict";

(() => {
  function drawPipe(ctx, x1, y1, x2, y2, thickness) {
    ctx.lineCap = "round";
    ctx.strokeStyle = "#463327";
    ctx.lineWidth = thickness + 4;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    ctx.strokeStyle = "#8f6649";
    ctx.lineWidth = thickness;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    ctx.strokeStyle = "rgba(240, 202, 168, 0.28)";
    ctx.lineWidth = Math.max(2, thickness * 0.22);
    ctx.beginPath();
    ctx.moveTo(x1, y1 - thickness * 0.2);
    ctx.lineTo(x2, y2 - thickness * 0.2);
    ctx.stroke();
  }

  function drawPressureGauge(ctx, x, y, radius, pressure, time) {
    ctx.fillStyle = "#e1e9ef";
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "#36424d";
    ctx.lineWidth = 3;
    ctx.stroke();

    // Danger arc
    ctx.strokeStyle = "#d14b3a";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(x, y, radius - 4, -0.3, 0.65);
    ctx.stroke();

    // Needle
    const baseAngle = -2.2 + pressure * 2.7;
    const jitter = Math.sin(time * 6 + x) * 0.04;
    const angle = baseAngle + jitter;
    ctx.strokeStyle = "#c4382b";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(angle) * (radius - 4), y + Math.sin(angle) * (radius - 4));
    ctx.stroke();

    ctx.fillStyle = "#2b353e";
    ctx.beginPath();
    ctx.arc(x, y, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawValveNode(ctx, node, time) {
    const { x, y, open, pressure, wheelAngle, highlighted } = node;

    // Proximity highlight ring
    if (highlighted) {
      ctx.strokeStyle = "rgba(108, 229, 245, 0.75)";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(x, y - 2, 24 + Math.sin(time * 6) * 2, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Pedestal
    ctx.fillStyle = "#2c3742";
    ctx.fillRect(x - 16, y + 8, 32, 34);
    ctx.strokeStyle = "#1c242b";
    ctx.lineWidth = 2;
    ctx.strokeRect(x - 16, y + 8, 32, 34);

    // Valve body
    ctx.fillStyle = open ? "#3d5a66" : "#52616e";
    ctx.beginPath();
    ctx.roundRect(x - 20, y - 14, 40, 26, 6);
    ctx.fill();
    ctx.strokeStyle = open ? "#5ce0d8" : "#222b33";
    ctx.stroke();

    // Valve handle wheel
    ctx.save();
    ctx.translate(x, y - 2);
    ctx.rotate(wheelAngle);

    ctx.strokeStyle = open ? "#f27449" : "#8f3b2e";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, 15, 0, Math.PI * 2);
    ctx.stroke();

    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-15, 0);
    ctx.lineTo(15, 0);
    ctx.moveTo(0, -15);
    ctx.lineTo(0, 15);
    ctx.stroke();
    ctx.restore();

    // Active / Inactive status pill
    ctx.fillStyle = open ? "rgba(79, 209, 139, 0.22)" : "rgba(180, 72, 62, 0.22)";
    ctx.beginPath();
    ctx.roundRect(x - 24, y + 46, 48, 16, 4);
    ctx.fill();

    ctx.fillStyle = open ? "#6ee7a8" : "#e2857b";
    ctx.font = "600 9px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(open ? "OPEN" : "CLOSED", x, y + 54);

    if (highlighted) {
      ctx.fillStyle = "#d8f6fa";
      ctx.font = "600 10px system-ui, -apple-system, sans-serif";
      ctx.fillText("[E] / Click", x, y - 54);
    }

    // Node pressure indicator
    drawPressureGauge(ctx, x, y - 34, 11, pressure, time);
  }

  function drawTrayCompartment(ctx, tray, progress) {
    const { x, y, w, h, loaded, label } = tray;

    ctx.fillStyle = "#2a343d";
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 6);
    ctx.fill();

    ctx.strokeStyle = loaded ? "#5ce0d8" : "#536473";
    ctx.lineWidth = 2;
    ctx.stroke();

    // Recessed tray door
    ctx.fillStyle = loaded ? "#37444f" : "#1b232a";
    ctx.fillRect(x + 6, y + 6, w - 12, h - 12);

    // Sterilization progress bar
    if (loaded) {
      ctx.fillStyle = "#18222a";
      ctx.fillRect(x + 10, y + h - 13, w - 20, 5);
      ctx.fillStyle = progress >= 1 ? "#6ee7a8" : "#5ce0d8";
      ctx.fillRect(x + 10, y + h - 13, (w - 20) * Math.min(1, progress), 5);
    }

    // Latch bar
    ctx.fillStyle = "#8e9ba6";
    ctx.fillRect(x + w * 0.5 - 12, y + h * 0.5 - 4, 24, 4);

    // Status LED
    ctx.fillStyle = progress >= 1 ? "#6ee7a8" : loaded ? "#5ce0d8" : "#f0a848";
    ctx.beginPath();
    ctx.arc(x + 13, y + 13, 3.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#cfe0ec";
    ctx.font = "600 9px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
    ctx.textAlign = "right";
    ctx.textBaseline = "top";
    const statusText = !loaded ? "LOAD [E]" : progress >= 1 ? "STERILE" : `${Math.round(progress * 100)}%`;
    ctx.fillText(`${label} ${statusText}`, x + w - 8, y + 8);
  }

  window.HalcyonAutoclave = {
    create() {
      return {
        cx: 640,
        cy: 390,
        pressure: 0.58,
        valves: [
          { id: "left", x: 465, y: 405, open: true, pressure: 0.62, wheelAngle: 0, highlighted: false },
          { id: "right", x: 815, y: 405, open: false, pressure: 0.44, wheelAngle: 0.35, highlighted: false },
        ],
        trays: [
          { id: "trayA", x: 594, y: 432, w: 92, h: 36, loaded: false, label: "TRAY-A" },
        ],
      };
    },

    configureForLevel(machine, level) {
      if (level >= 2) {
        machine.trays = [
          { id: "trayA", x: 538, y: 432, w: 92, h: 36, loaded: false, label: "TRAY-A" },
          { id: "trayB", x: 650, y: 432, w: 92, h: 36, loaded: false, label: "TRAY-B" },
        ];
      } else {
        machine.trays = [
          { id: "trayA", x: 594, y: 432, w: 92, h: 36, loaded: false, label: "TRAY-A" },
        ];
      }
    },

    update(machine, dt) {
      // Subtle pressure oscillation for ambient life
      const target = machine.valves[0].open || machine.valves[1].open ? 0.62 : 0.35;
      machine.pressure += (target - machine.pressure) * Math.min(1, dt * 1.5);

      for (const valve of machine.valves) {
        if (valve.open) {
          valve.wheelAngle += dt * 1.6;
        }
        const targetNodePressure = valve.open ? 0.72 : 0.3;
        valve.pressure += (targetNodePressure - valve.pressure) * Math.min(1, dt * 2.2);
      }
    },

    render(ctx, machine, time, traySterilization) {
      const vib =
        machine.pressure > 0.78 ? Math.sin(time * 48) * 1.8 : 0;
      const cx = machine.cx + vib;
      const cy = machine.cy + (machine.pressure > 0.78 ? Math.cos(time * 42) * 1.0 : 0);

      // Connecting steam pipes between valve nodes and central chamber
      drawPipe(ctx, machine.valves[0].x, machine.valves[0].y, cx - 86, cy + 15, 13);
      drawPipe(ctx, machine.valves[1].x, machine.valves[1].y, cx + 86, cy + 15, 13);

      // Vertical exhaust pipe from top of chamber
      drawPipe(ctx, cx, cy - 68, cx, cy - 115, 12);

      // Central pressure chamber legs
      ctx.fillStyle = "#252f38";
      ctx.fillRect(cx - 72, cy + 44, 18, 28);
      ctx.fillRect(cx + 54, cy + 44, 18, 28);

      // Central pressure chamber vessel
      const vesselGrad = ctx.createLinearGradient(cx - 95, cy - 68, cx - 95, cy + 52);
      vesselGrad.addColorStop(0, "#768796");
      vesselGrad.addColorStop(0.32, "#556470");
      vesselGrad.addColorStop(1, "#2a333c");
      ctx.fillStyle = vesselGrad;
      ctx.beginPath();
      ctx.roundRect(cx - 95, cy - 68, 190, 118, 22);
      ctx.fill();

      ctx.strokeStyle = "#1e262e";
      ctx.lineWidth = 3;
      ctx.stroke();

      // Circular bolted hatch
      ctx.fillStyle = "#36414b";
      ctx.beginPath();
      ctx.arc(cx, cy - 12, 36, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#91a2b0";
      ctx.lineWidth = 3;
      ctx.stroke();

      // Eddy thermal viewport glow
      const pulse = 0.65 + Math.sin(time * 2.5) * 0.2;
      ctx.fillStyle = `rgba(92, 224, 216, ${pulse})`;
      ctx.beginPath();
      ctx.arc(cx, cy - 12, 12, 0, Math.PI * 2);
      ctx.fill();

      // Main central pressure indicator
      drawPressureGauge(ctx, cx + 62, cy - 42, 15, machine.pressure, time);

      // Two flanking steam valve nodes
      for (const valve of machine.valves) {
        drawValveNode(ctx, valve, time);
      }

      // Sealed tray compartments
      for (const tray of machine.trays) {
        const progress = traySterilization ? traySterilization[tray.id] || 0 : 0;
        drawTrayCompartment(ctx, tray, progress);
      }
    },
  };
})();
