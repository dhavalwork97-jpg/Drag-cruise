/**
 * Authentic Need for Speed: Underground 2 Canvas Drag HUD
 */

export function calculateRpmAngle(rpm) {
  const clamped = Math.max(0, Math.min(9000, rpm));
  const ratio = clamped / 9000;
  // Sweep from -135 deg to +135 deg
  const startDeg = -135;
  const sweepDeg = 270;
  const deg = startDeg + ratio * sweepDeg;
  return deg * Math.PI / 180;
}

export function getShiftAlertColor(rating) {
  switch (rating) {
    case 'PERFECT': return '#00ff88';
    case 'GOOD': return '#aaff00';
    case 'EARLY': return '#00d0ff';
    case 'LATE': return '#ff4444';
    case 'BLOWN': return '#ff0033';
    case 'TOTALED': return '#ff0000';
    default: return '#ffffff';
  }
}

export function createDragHud(canvas) {
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  let smoothedRpm = 1000;

  return {
    resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = 280;
      const height = 280;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.style.width = width + 'px';
      canvas.style.height = height + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    },

    render(state) {
      const {
        rpm = 1000,
        speed = 0,
        gear = 1,
        nos = 100,
        shiftAlert = null,
        alertTimer = 0,
        countdown = '',
        isGo = false,
        isTotaled = false,
        isBlown = false,
        distanceLeft = 1000
      } = state;

      const width = 280;
      const height = 280;
      const cx = 140;
      const cy = 140;
      const radius = 105;

      // Needle smoothing
      smoothedRpm += (rpm - smoothedRpm) * 0.35;

      ctx.clearRect(0, 0, width, height);

      // --- 1. Outer Gauge Bezel & Background ---
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, radius + 15, 0, Math.PI * 2);
      const bgGrad = ctx.createRadialGradient(cx, cy, radius * 0.4, cx, cy, radius + 15);
      bgGrad.addColorStop(0, '#10141d');
      bgGrad.addColorStop(0.85, '#090c12');
      bgGrad.addColorStop(1, '#222938');
      ctx.fillStyle = bgGrad;
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#384458';
      ctx.stroke();

      // Outer brushed ring
      ctx.beginPath();
      ctx.arc(cx, cy, radius + 8, 0, Math.PI * 2);
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#1e2533';
      ctx.stroke();
      ctx.restore();

      // --- 2. Color Arc Zones ---
      const startAngle = calculateRpmAngle(0) + Math.PI / 2;
      const arcMidAngle = calculateRpmAngle(6000) + Math.PI / 2;
      const sweetStart = calculateRpmAngle(7100) + Math.PI / 2;
      const sweetEnd = calculateRpmAngle(7700) + Math.PI / 2;
      const redlineStart = calculateRpmAngle(8000) + Math.PI / 2;
      const endAngle = calculateRpmAngle(9000) + Math.PI / 2;

      // Normal Band (0 - 6,000 RPM)
      ctx.beginPath();
      ctx.arc(cx, cy, radius - 6, startAngle, arcMidAngle);
      ctx.lineWidth = 6;
      ctx.strokeStyle = '#2b7fff';
      ctx.stroke();

      // Warning Band (6,000 - 7,100 RPM)
      ctx.beginPath();
      ctx.arc(cx, cy, radius - 6, arcMidAngle, sweetStart);
      ctx.lineWidth = 6;
      ctx.strokeStyle = '#f5c518';
      ctx.stroke();

      // NFSU2 Sweet Spot (7,100 - 7,700 RPM) -> Glowing Bright Neon Green!
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, radius - 5, sweetStart, sweetEnd);
      ctx.lineWidth = 9;
      ctx.strokeStyle = '#00ff88';
      ctx.shadowColor = '#00ff88';
      ctx.shadowBlur = 12;
      ctx.stroke();
      ctx.restore();

      // Redline Band (8,000 - 9,000 RPM) -> Pulsing Red
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, radius - 6, redlineStart, endAngle);
      ctx.lineWidth = 8;
      ctx.strokeStyle = '#ff2233';
      ctx.shadowColor = '#ff2233';
      ctx.shadowBlur = rpm >= 7950 ? 15 : 4;
      ctx.stroke();
      ctx.restore();

      // --- 3. Tick Marks & Digits (0 to 9) ---
      for (let i = 0; i <= 9; i++) {
        const val = i * 1000;
        const angle = calculateRpmAngle(val) + Math.PI / 2;
        const cos = Math.cos(angle);
        const sin = Math.sin(angle);

        const r1 = radius - 12;
        const r2 = radius - (i % 2 === 0 ? 24 : 18);
        const tx1 = cx + cos * r1;
        const ty1 = cy + sin * r1;
        const tx2 = cx + cos * r2;
        const ty2 = cy + sin * r2;

        ctx.beginPath();
        ctx.moveTo(tx1, ty1);
        ctx.lineTo(tx2, ty2);
        ctx.lineWidth = i >= 8 ? 3 : 2;
        ctx.strokeStyle = i >= 8 ? '#ff3344' : i === 7 ? '#00ff88' : '#8fa2bc';
        ctx.stroke();

        // Number labels
        if (i % 1 === 0) {
          const numR = radius - 36;
          const nx = cx + cos * numR;
          const ny = cy + sin * numR + 4;
          ctx.font = '700 13px system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillStyle = i >= 8 ? '#ff3344' : i === 7 ? '#00ff88' : '#b0c3d9';
          ctx.fillText(String(i), nx, ny);
        }
      }

      // "RPM x1000" label
      ctx.font = '600 10px system-ui, sans-serif';
      ctx.fillStyle = '#61748d';
      ctx.textAlign = 'center';
      ctx.fillText('RPM x1000', cx, cy - 42);

      // --- 4. Central Hub & Needle ---
      const needleAngle = calculateRpmAngle(smoothedRpm) + Math.PI / 2;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(needleAngle);

      // Needle shadow
      ctx.beginPath();
      ctx.moveTo(-4, 0);
      ctx.lineTo(0, -radius + 12);
      ctx.lineTo(4, 0);
      ctx.closePath();
      ctx.fillStyle = '#ff3322';
      ctx.shadowColor = '#ff2211';
      ctx.shadowBlur = 10;
      ctx.fill();

      // Needle glowing tip line
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -radius + 8);
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#ffffff';
      ctx.stroke();
      ctx.restore();

      // Center Hub Ring
      ctx.beginPath();
      ctx.arc(cx, cy, 32, 0, Math.PI * 2);
      ctx.fillStyle = '#11151e';
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#2b3648';
      ctx.stroke();

      // --- 5. Center Gear Display ---
      ctx.font = '800 32px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = isBlown ? '#ff0033' : '#ffffff';
      ctx.shadowColor = '#00f0ff';
      ctx.shadowBlur = 8;
      const gearText = isBlown ? 'X' : String(gear);
      ctx.fillText(gearText, cx, cy + 10);
      ctx.shadowBlur = 0;

      ctx.font = '700 10px system-ui, sans-serif';
      ctx.fillStyle = '#7a8eab';
      ctx.fillText('GEAR', cx, cy + 24);

      // --- 6. Recessed Digital Speedometer Pod (clear of needle & ticks) ---
      const speedKmh = Math.round(speed * 3.6);
      const podW = 108, podH = 44, podX = cx - podW / 2, podY = cy + 62;
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(podX, podY, podW, podH, 10);
      ctx.fillStyle = 'rgba(7, 11, 20, 0.96)';
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = 'rgba(0, 240, 255, 0.48)';
      ctx.stroke();

      ctx.font = '800 18px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffffff';
      ctx.fillText(speedKmh + ' KM/H', cx, podY + 22);

      ctx.font = '700 10px system-ui, sans-serif';
      ctx.fillStyle = '#7bdfff';
      ctx.fillText(Math.max(0, Math.ceil(distanceLeft)) + 'm LEFT', cx, podY + 37);
      ctx.restore();

      // --- 7. Segmented NOS Bottle Gauge (Left Side) ---
      const nosX = 18;
      const nosY = 62;
      const nosW = 15;
      const nosH = 128;

      ctx.save();
      ctx.beginPath();
      ctx.roundRect(nosX, nosY, nosW, nosH, 5);
      ctx.fillStyle = 'rgba(10, 15, 25, 0.92)';
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = '#384c66';
      ctx.stroke();

      const nosFillRatio = Math.max(0, Math.min(1.0, nos / 100));
      const fillH = Math.max(0, (nosH - 4) * nosFillRatio);
      if (fillH > 0) {
        const nosGrad = ctx.createLinearGradient(0, nosY + nosH, 0, nosY);
        nosGrad.addColorStop(0, '#0077ff');
        nosGrad.addColorStop(1, '#00f6ff');
        ctx.fillStyle = nosGrad;
        ctx.shadowColor = '#00f0ff';
        ctx.shadowBlur = 10;
        ctx.fillRect(nosX + 2.5, nosY + nosH - 2 - fillH, nosW - 5, fillH);
        ctx.shadowBlur = 0;
        // subtle segment dividers
        ctx.fillStyle = 'rgba(7, 11, 20, 0.55)';
        for (let s = 1; s < 8; s++) {
          const sy = nosY + (nosH / 8) * s;
          ctx.fillRect(nosX + 2, sy, nosW - 4, 1.5);
        }
      }

      ctx.font = '800 10px system-ui, sans-serif';
      ctx.fillStyle = '#00e5ff';
      ctx.textAlign = 'center';
      ctx.fillText('NOS', nosX + nosW / 2, nosY - 8);
      ctx.restore();

      // --- 8. Shift Rating & Race Alerts ---
      if (shiftAlert && alertTimer > 0) {
        ctx.save();
        const alertY = cy - 65;
        const col = getShiftAlertColor(shiftAlert);
        ctx.font = '900 18px system-ui, sans-serif';
        ctx.fillStyle = col;
        ctx.shadowColor = col;
        ctx.shadowBlur = 14;
        ctx.textAlign = 'center';

        let text = shiftAlert;
        if (shiftAlert === 'PERFECT') text = 'PERFECT SHIFT!';
        else if (shiftAlert === 'GOOD') text = 'GOOD SHIFT';
        else if (shiftAlert === 'EARLY') text = 'EARLY SHIFT';
        else if (shiftAlert === 'LATE') text = 'LATE SHIFT!';
        else if (shiftAlert === 'BLOWN') text = 'BLOWN ENGINE!';
        else if (shiftAlert === 'TOTALED') text = 'TOTALED!';

        ctx.fillText(text, cx, alertY);
        ctx.restore();
      }
    }
  };
}
