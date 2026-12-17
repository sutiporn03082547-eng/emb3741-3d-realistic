import * as THREE from 'three';

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return { c, ctx: c.getContext('2d') };
}

function toTex(c, srgb = true) {
  const tex = new THREE.CanvasTexture(c);
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

/**
 * BAILIDA / Machan EMB3741 Header Fascia Texture
 */
export function makeCartHeaderTexture() {
  const { c, ctx } = makeCanvas(1024, 128);
  // Subtle medical powder-coat off-white gradient
  const grad = ctx.createLinearGradient(0, 0, 0, 128);
  grad.addColorStop(0, '#f8fafc');
  grad.addColorStop(0.5, '#eef2f6');
  grad.addColorStop(1, '#e2e8f0');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 128);

  // Subtle top & bottom metallic hairline
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(0, 0, 1024, 3);
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(0, 125, 1024, 3);

  // BAILIDA logo left
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(36, 36, 20, 20);
  ctx.fillStyle = '#0ea5e9';
  ctx.fillRect(42, 42, 8, 8);
  ctx.fillStyle = '#0f172a';
  ctx.font = '700 32px "IBM Plex Sans Thai", sans-serif';
  ctx.fillText('BAILIDA', 68, 58);

  ctx.fillStyle = '#475569';
  ctx.font = '600 16px "JetBrains Mono", monospace';
  ctx.fillText('MEDICAL CART · EMB3741-35B', 68, 84);

  // Center brushed badge
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(580, 32, 130, 52, 8);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#0f172a';
  ctx.font = '700 18px "IBM Plex Sans Thai", sans-serif';
  ctx.fillText('รถเข็นยา 35 ช่อง', 592, 64);

  // Model serial plate
  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.roundRect(725, 32, 155, 52, 8);
  ctx.fill();
  ctx.fillStyle = '#38bdf8';
  ctx.font = '700 18px "JetBrains Mono", monospace';
  ctx.fillText('EMB-3741', 746, 64);

  // Key lock label right
  ctx.fillStyle = '#64748b';
  ctx.font = '600 13px "IBM Plex Sans Thai", sans-serif';
  ctx.fillText('MASTER LOCK', 895, 106);

  return toTex(c);
}

/**
 * Individual Drawer Front Label Pocket Texture (Bins 1..35)
 */
export function makeDrawerLabelTexture(num, isHighlighted = false) {
  const { c, ctx } = makeCanvas(256, 160);
  // Molded matte medical ABS white/light-grey
  const grad = ctx.createLinearGradient(0, 0, 0, 160);
  grad.addColorStop(0, isHighlighted ? '#eef2ff' : '#f8fafc');
  grad.addColorStop(1, isHighlighted ? '#dbeafe' : '#e6ebf2');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 160);

  // Subtle recessed border frame
  ctx.strokeStyle = isHighlighted ? '#6d4aff' : '#cbd5e1';
  ctx.lineWidth = isHighlighted ? 6 : 4;
  ctx.strokeRect(4, 4, 248, 152);

  // Recessed clear acrylic label holder
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(22, 18, 212, 74, 8);
  ctx.fill();
  ctx.stroke();

  // Blue medical top stripe inside label
  ctx.fillStyle = isHighlighted ? '#6d4aff' : '#0284c7';
  ctx.beginPath();
  ctx.roundRect(22, 18, 212, 18, [8, 8, 0, 0]);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.font = '700 11px "JetBrains Mono", monospace';
  ctx.fillText(`UNIT DOSE · BIN ${String(num).padStart(2, '0')}`, 34, 31);

  // Big clear bin number
  ctx.fillStyle = '#0f172a';
  ctx.font = '700 36px "JetBrains Mono", monospace';
  ctx.fillText(String(num), 36, 76);

  // Mini barcode stripes on right of label
  ctx.fillStyle = '#334155';
  const bars = [3, 1, 2, 4, 1, 2, 1, 3, 2, 1, 3, 2, 1, 2];
  let bx = 136;
  for (let i = 0; i < bars.length; i++) {
    if (i % 2 === 0) ctx.fillRect(bx, 46, bars[i] * 2, 34);
    bx += bars[i] * 2 + 2;
  }

  // Ergonomic recessed handle shadow slot at bottom
  const hGrad = ctx.createLinearGradient(0, 108, 0, 140);
  hGrad.addColorStop(0, '#94a3b8');
  hGrad.addColorStop(0.35, '#cbd5e1');
  hGrad.addColorStop(1, '#f1f5f9');
  ctx.fillStyle = hGrad;
  ctx.beginPath();
  ctx.roundRect(44, 108, 168, 30, 12);
  ctx.fill();

  return toTex(c);
}

/**
 * ASUS VT169HE 15.6" Touchscreen Hospital Medication Dispensing UI
 */
export function makeMonitorScreenTexture(activeBin = 18) {
  const { c, ctx } = makeCanvas(1024, 640);
  // Dark-slate clinical dashboard background
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 1024, 640);

  // Top Status Bar
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(0, 0, 1024, 64);
  ctx.fillStyle = '#38bdf8';
  ctx.font = '700 22px "IBM Plex Sans Thai", sans-serif';
  ctx.fillText('AIO 15.6" PANEL PC · EMB3741', 28, 40);

  // Status badges
  ctx.fillStyle = '#10b981';
  ctx.beginPath();
  ctx.roundRect(535, 16, 220, 32, 16);
  ctx.fill();
  ctx.fillStyle = '#042f2e';
  ctx.font = '700 14.5px "JetBrains Mono", monospace';
  ctx.fillText('RS-485 BUILT-IN: 5/5', 552, 37);

  ctx.fillStyle = '#6d4aff';
  ctx.beginPath();
  ctx.roundRect(770, 16, 224, 32, 16);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.fillText('EcoFlow 94% · 286Wh', 790, 37);

  // Left: 7x5 Drawer Grid Status
  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.roundRect(24, 84, 630, 532, 14);
  ctx.fill();

  ctx.fillStyle = '#e2e8f0';
  ctx.font = '700 18px "IBM Plex Sans Thai", sans-serif';
  ctx.fillText('สถานะลิ้นชักจ่ายยา 35 ช่อง (Modbus RTU Relay B1–B5)', 44, 118);

  for (let r = 0; r < 7; r++) {
    for (let col = 0; col < 5; col++) {
      const n = r * 5 + col + 1;
      const x = 44 + col * 118;
      const y = 138 + r * 66;
      const isAct = n === activeBin;
      ctx.fillStyle = isAct ? '#6d4aff' : '#0f172a';
      ctx.strokeStyle = isAct ? '#38bdf8' : '#334155';
      ctx.lineWidth = isAct ? 3 : 1.5;
      ctx.beginPath();
      ctx.roundRect(x, y, 108, 54, 8);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = isAct ? '#ffffff' : '#cbd5e1';
      ctx.font = '700 18px "JetBrains Mono", monospace';
      ctx.fillText(`#${String(n).padStart(2, '0')}`, x + 12, y + 32);

      // Green closed / Cyan open dot
      ctx.fillStyle = isAct ? '#22d3ee' : '#10b981';
      ctx.beginPath();
      ctx.arc(x + 88, y + 26, 6, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Right: Active Patient / Bin Card
  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.roundRect(674, 84, 326, 532, 14);
  ctx.fill();

  ctx.fillStyle = '#38bdf8';
  ctx.font = '700 16px "IBM Plex Sans Thai", sans-serif';
  ctx.fillText('ช่องที่กำลังใช้งาน', 698, 120);

  ctx.fillStyle = '#ffffff';
  ctx.font = '700 52px "JetBrains Mono", monospace';
  ctx.fillText(`BIN ${String(activeBin).padStart(2, '0')}`, 698, 182);

  ctx.fillStyle = '#94a3b8';
  ctx.font = '600 16px "IBM Plex Sans Thai", sans-serif';
  const bB = Math.floor((activeBin - 1) / 7) + 1;
  const bCh = ((activeBin - 1) % 7) + 1;
  ctx.fillText(`Board B${bB} (ID ${bB}) · CH${bCh} / DI${bCh}`, 698, 218);
  ctx.fillText('กลอน XG-07A/C · Flash-On 0.5s', 698, 246);

  // Unlock Button
  ctx.fillStyle = '#10b981';
  ctx.beginPath();
  ctx.roundRect(698, 286, 278, 58, 12);
  ctx.fill();
  ctx.fillStyle = '#022c22';
  ctx.font = '700 22px "IBM Plex Sans Thai", sans-serif';
  ctx.fillText('ปลดล็อกช่องนี้ (12V)', 738, 323);

  // Power telemetry box
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.roundRect(698, 370, 278, 220, 12);
  ctx.fill();
  ctx.fillStyle = '#cbd5e1';
  ctx.font = '700 15px "IBM Plex Sans Thai", sans-serif';
  ctx.fillText('ระบบไฟฟ้า EcoFlow 12V', 718, 402);
  ctx.fillStyle = '#38bdf8';
  ctx.font = '700 24px "JetBrains Mono", monospace';
  ctx.fillText('12.4 V · 1.4 A', 718, 444);
  ctx.fillStyle = '#10b981';
  ctx.font = '600 15px "JetBrains Mono", monospace';
  ctx.fillText('AC OUTPUT: 220V 38W', 718, 484);
  ctx.fillText('LOCK QUEUE: 1 / 4 MAX', 718, 516);
  ctx.fillStyle = '#f59e0b';

  return toTex(c);
}

/**
 * EcoFlow RIVER 3 Plus Front OLED Screen Texture
 */
export function makeEcoFlowScreenTexture() {
  const { c, ctx } = makeCanvas(512, 256);
  ctx.fillStyle = '#090b10';
  ctx.fillRect(0, 0, 512, 256);

  // Subtle glass bezel
  ctx.strokeStyle = '#242936';
  ctx.lineWidth = 6;
  ctx.strokeRect(4, 4, 504, 248);

  // Circular battery gauge
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.arc(130, 128, 72, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = '#10b981';
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.arc(130, 128, 72, -Math.PI / 2, Math.PI * 1.38);
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.font = '700 48px "JetBrains Mono", monospace';
  ctx.fillText('94%', 86, 144);

  // Right stats
  ctx.fillStyle = '#38bdf8';
  ctx.font = '700 20px "JetBrains Mono", monospace';
  ctx.fillText('RIVER 3 Plus', 240, 54);

  ctx.fillStyle = '#94a3b8';
  ctx.font = '600 18px "JetBrains Mono", monospace';
  ctx.fillText('OUTPUT', 240, 96);
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 42px "JetBrains Mono", monospace';
  ctx.fillText('42W', 240, 144);

  ctx.fillStyle = '#10b981';
  ctx.font = '700 18px "JetBrains Mono", monospace';
  ctx.fillText('AC 220V ON · 50Hz', 240, 188);
  ctx.fillStyle = '#f59e0b';
  ctx.fillText('DC 12.6V · 286Wh', 240, 220);

  return toTex(c);
}

/**
 * Waveshare Modbus RTU Relay (D) Silkscreen Faceplate Texture
 */
export function makeRelayFaceplateTexture(idNum) {
  const { c, ctx } = makeCanvas(512, 280);
  // Matte dark charcoal industrial ABS
  ctx.fillStyle = '#161920';
  ctx.fillRect(0, 0, 512, 280);

  // Top & bottom recessed channel label strips
  ctx.fillStyle = '#222733';
  ctx.fillRect(16, 14, 480, 34);
  ctx.fillRect(16, 232, 480, 34);

  // Terminal labels top (DI1..DI8 + RS485)
  ctx.fillStyle = '#cbd5e1';
  ctx.font = '700 13px "JetBrains Mono", monospace';
  ctx.fillText('V+  V-  A+  B-  GND   DI1  DI2  DI3  DI4  DI5  DI6  DI7  DI8', 24, 36);

  // Terminal labels bottom (CH1..CH8 NO/COM/NC)
  ctx.fillText('CH1    CH2    CH3    CH4    CH5    CH6    CH7    CH8', 30, 254);

  // Center Waveshare branding
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 28px "JetBrains Mono", monospace';
  ctx.fillText('WAVESHARE', 36, 108);

  ctx.fillStyle = '#38bdf8';
  ctx.font = '700 20px "JetBrains Mono", monospace';
  ctx.fillText('Modbus RTU Relay (D)', 36, 138);

  ctx.fillStyle = '#94a3b8';
  ctx.font = '600 15px "JetBrains Mono", monospace';
  ctx.fillText('7~36V DC · 8-CH RELAY + 8-CH DI · ISOLATED', 36, 166);

  // ID badge on right
  ctx.fillStyle = '#6d4aff';
  ctx.beginPath();
  ctx.roundRect(365, 76, 118, 56, 10);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 28px "JetBrains Mono", monospace';
  ctx.fillText(`ID: ${idNum}`, 386, 114);

  // LED label row
  ctx.fillStyle = '#64748b';
  ctx.font = '700 11px "JetBrains Mono", monospace';
  ctx.fillText('PWR   TXD   RXD     1   2   3   4   5   6   7   8', 42, 212);

  return toTex(c);
}

/**
 * Perforated Industrial Metal Texture (for 12V 10A DIN PSU)
 */
export function makePerforatedMetalTexture() {
  const { c, ctx } = makeCanvas(256, 256);
  ctx.fillStyle = '#b9c2ce';
  ctx.fillRect(0, 0, 256, 256);

  // Brushed vertical streaks
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  for (let x = 0; x < 256; x += 4) {
    ctx.fillRect(x, 0, 1, 256);
  }

  // Hexagonal ventilation holes
  ctx.fillStyle = '#1e2430';
  for (let y = 18; y < 240; y += 16) {
    const offset = ((y / 16) % 2) * 8;
    for (let x = 18 + offset; x < 240; x += 16) {
      ctx.beginPath();
      ctx.arc(x, y, 4.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Label stripe
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(16, 108, 224, 42);
  ctx.fillStyle = '#38bdf8';
  ctx.font = '700 17px "JetBrains Mono", monospace';
  ctx.fillText('DELTA 12V 10A', 52, 136);

  return toTex(c);
}

/**
 * E-Stop Red Mushroom Cap Texture with Reset Arrows
 */
export function makeEStopTexture() {
  const { c, ctx } = makeCanvas(256, 256);
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(128, 128, 68, 0.3, 1.8);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(128, 128, 68, Math.PI + 0.3, Math.PI + 1.8);
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.font = '700 28px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('STOP', 128, 138);

  return toTex(c);
}

/**
 * Studio Floor Subtle Grid & Radial Shadow Texture
 */
export function makeStudioFloorTexture() {
  const { c, ctx } = makeCanvas(1024, 1024);
  ctx.clearRect(0, 0, 1024, 1024);

  // Soft radial studio disc
  const g = ctx.createRadialGradient(512, 512, 60, 512, 512, 500);
  g.addColorStop(0, 'rgba(255, 255, 255, 0.28)');
  g.addColorStop(0.55, 'rgba(180, 195, 220, 0.12)');
  g.addColorStop(1, 'rgba(180, 195, 220, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1024, 1024);

  // Subtle architectural engineering grid lines
  ctx.strokeStyle = 'rgba(120, 138, 170, 0.16)';
  ctx.lineWidth = 1;
  for (let i = 64; i < 1024; i += 64) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 1024);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(1024, i);
    ctx.stroke();
  }

  return toTex(c);
}
