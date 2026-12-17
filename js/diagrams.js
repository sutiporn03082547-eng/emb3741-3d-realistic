export function renderPhotoWiringTab(container) {
  container.innerHTML = `
    <div class="hw-gallery">
      <div class="hw-card">
        <div class="hw-card-img"><span class="hw-badge">RS-485 ในตัว</span><img src="img/monitor.jpg" alt="คอม AIO 15.6 นิ้ว"></div>
        <h4>คอม AIO 15.6" (เสา BAILIDA SXP)</h4>
        <p>iDEETECH I156-PIF · Intel N100 / RAM 8GB / SSD 128GB · ฿34,133 (The Best Plus) · RS-485 ×2 ในตัว</p>
      </div>
      <div class="hw-card">
        <div class="hw-card-img"><span class="hw-badge">LiFePO4 3,000 รอบ</span><img src="img/ecoflow.jpg" alt="EcoFlow RIVER 3 Plus"></div>
        <h4>EcoFlow RIVER 3 Plus</h4>
        <p>286Wh · ชาร์จ 60 นาที · UPS &lt;10ms · 4.7 kg · ฿10,990 (Advice)</p>
      </div>
      <div class="hw-card">
        <div class="hw-card-img"><span class="hw-badge">DIN 3 แถวช่องล่าง</span><img src="img/relay.jpg" alt="Waveshare Modbus RTU Relay D"></div>
        <h4>Waveshare Relay (D) ×5</h4>
        <p>฿1,985×5 = ฿9,925 · Standby ~2W · วางราง DIN 3 แถว คั่น Wire Duct 25×25 ×2</p>
      </div>
      <div class="hw-card">
        <div class="hw-card-img"><span class="hw-badge">4 สาย</span><img src="img/lock.jpg" alt="กลอนเหล็ก XG-07A/C"></div>
        <h4>กลอนเหล็ก XG-07A/C 12V ×35 ตัว</h4>
        <p>฿6,475 (฿185×35 เอส. สมาร์ทเทค) · ไฟ แดง/ดำ + เซนเซอร์ ขาว/น้ำเงิน · 1 กลอน ล็อก 1 ลิ้นชัก</p>
      </div>
    </div>

    <div class="legend">
      <span><i class="sw" style="background:#94a3b8"></i>AC 220V (ลอดรูยางกันบาดคล้องขอหลังรถ)</span>
      <span><i class="sw" style="background:#ef4444"></i>+12V (Delta EADP-120GRA → WP-665A2)</span>
      <span><i class="sw" style="background:#1e293b"></i>GND (บัสใน WP-665A2)</span>
      <span><i class="sw" style="background:#8b3dff"></i>RS-485 ตรงจาก AIO → B1–B5</span>
      <span><i class="sw" style="background:#2563eb"></i>USB สแกนเนอร์ Honeywell 1470g → AIO</span>
      <span><i class="sw" style="background:#10b981"></i>เซนเซอร์กลอน (ขาว → DI, น้ำเงิน → DGND)</span>
    </div>

    <div class="diag">
      <svg viewBox="0 0 1240 810" role="img" aria-label="ผังเดินสายไฟรถเข็นยา แบบล่าสุด">
        <defs>
          <filter id="cardShadow" x="-6%" y="-6%" width="112%" height="116%">
            <feDropShadow dx="0" dy="4" stdDeviation="6" flood-color="#0f172a" flood-opacity="0.09"/>
          </filter>
          <linearGradient id="bgGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#f8fafc"/>
            <stop offset="100%" stop-color="#f1f5f9"/>
          </linearGradient>
        </defs>
        <rect width="1240" height="810" fill="url(#bgGrad)"/>

        <rect x="18" y="14" width="465" height="28" rx="8" fill="#1e293b"/>
        <text x="32" y="33" font-size="13.5" font-weight="700" fill="#fff">ภาคชาร์จ AC (รูยางกันบาด + ขอแขวน) + คอม AIO 15.6" (เสา SXP)</text>

        <rect x="18" y="452" width="520" height="28" rx="8" fill="#dc2626"/>
        <text x="32" y="471" font-size="13.5" font-weight="700" fill="#fff">ภาค 12V: Delta EADP-120GRA → WP-665A2 (12CH+GND+LED) → พัดลม Sunon</text>

        <!-- AC & Signal Paths -->
        <path d="M88 168 V238" fill="none" stroke="#94a3b8" stroke-width="5"/>
        <text x="96" y="208" font-size="12" fill="#475569" font-weight="600">สาย AC ของ EcoFlow</text>
        <path d="M156 296 H204" fill="none" stroke="#94a3b8" stroke-width="5"/>
        <text x="158" y="287" font-size="11.5" fill="#475569" font-weight="600">ลอดรูยาง</text>

        <!-- EcoFlow AC1 -> AIO 15.6" -->
        <path d="M416 218 H520 V110 H700" fill="none" stroke="#94a3b8" stroke-width="5" stroke-linejoin="round"/>
        <text x="454" y="100" font-size="12" fill="#475569" font-weight="700">AC 1 → เลี้ยงคอม AIO 15.6" (รางขวาขึ้นเสา SXP)</text>

        <!-- EcoFlow AC2 -> Delta EADP-120GRA -->
        <path d="M310 416 V505" fill="none" stroke="#94a3b8" stroke-width="5"/>
        <text x="318" y="465" font-size="12" fill="#475569" font-weight="700">AC 2 → Delta EADP-120GRA (วางหลัง EcoFlow)</text>

        <!-- Scanner USB -> AIO -->
        <path d="M956 110 H1026" fill="none" stroke="#2563eb" stroke-width="4"/>
        <text x="964" y="100" font-size="12" fill="#2563eb" font-weight="700">USB ตรง</text>

        <!-- AIO Built-in RS-485 -> Waveshare Relay (D) x5 directly -->
        <path d="M828 198 V338" fill="none" stroke="#8b3dff" stroke-width="4.5"/>
        <text x="838" y="274" font-size="12.5" fill="#7c3aed" font-weight="700">RS-485 ในตัว AIO → บอร์ด B1–B5 (ราง DIN 3 แถวช่องล่าง)</text>

        <!-- 12V Red Direct: Delta EADP-120GRA -> WP-665A2 (No red main switch!) -->
        <path d="M406 560 H616" fill="none" stroke="#ef4444" stroke-width="4.5"/>
        <text x="448" y="548" font-size="12" fill="#dc2626" font-weight="700">+12V 10A ตรงเข้า WP-665A2 (ตัดสวิตช์แดงออก)</text>

        <!-- WP-665A2 -> Relay V+ (F1-F5 2A) -->
        <path d="M812 522 H870 V416 H900" fill="none" stroke="#ef4444" stroke-width="4" stroke-linejoin="round"/>
        <text x="735" y="476" font-size="12" fill="#dc2626" font-weight="700">F1–F5 (2A) เลี้ยงบอร์ด</text>
        <!-- WP-665A2 -> Relay COM (F6-F10 5A) -->
        <path d="M812 590 H994 V488" fill="none" stroke="#ef4444" stroke-width="4" stroke-linejoin="round"/>
        <text x="876" y="608" font-size="12" fill="#dc2626" font-weight="700">F6–F10 (5A) COM</text>
        <!-- WP-665A2 F11 -> Sunon 80mm Fan -->
        <path d="M714 646 V684" fill="none" stroke="#ef4444" stroke-width="3.5"/>
        <text x="722" y="670" font-size="11.5" fill="#dc2626" font-weight="700">F11 (1A) + บัส GND → Sunon 80mm</text>

        <!-- Relay NO -> Lock Red -->
        <path d="M1104 432 H1152 V502" fill="none" stroke="#ef4444" stroke-width="4" stroke-linejoin="round"/>
        <text x="1086" y="420" font-size="12" fill="#dc2626" font-weight="700">NO → สายแดงกลอน</text>

        <!-- Sensor Green Dashed -->
        <path d="M1104 464 H1124 V570 H1072" fill="none" stroke="#10b981" stroke-width="3.5" stroke-dasharray="7 5" stroke-linejoin="round"/>
        <text x="1008" y="544" font-size="12" fill="#059669" font-weight="700">ขาว → DI</text>

        <!-- GND Return -->
        <path d="M295 620 V726 H616" fill="none" stroke="#1e293b" stroke-width="4" stroke-linejoin="round"/>
        <text x="348" y="716" font-size="12" fill="#1e293b" font-weight="700">GND −V หลักจาก Delta → บัส GND ในตัว WP-665A2</text>
        <path d="M1186 644 V726 H812" fill="none" stroke="#1e293b" stroke-width="4" stroke-linejoin="round"/>
        <text x="920" y="716" font-size="12" fill="#1e293b" font-weight="700">สายดำกลอน (GND รวมประจำชั้น) + บอร์ด → บัส GND WP-665A2</text>

        <!-- CARDS -->
        <g filter="url(#cardShadow)" transform="translate(24,58)">
          <rect width="130" height="110" rx="14" fill="#fff" stroke="#cbd5e1" stroke-width="1.5"/>
          <circle cx="65" cy="44" r="24" fill="#f1f5f9" stroke="#94a3b8" stroke-width="2"/>
          <rect x="53" y="34" width="6" height="14" rx="2" fill="#334155"/>
          <rect x="71" y="34" width="6" height="14" rx="2" fill="#334155"/>
          <circle cx="65" cy="54" r="3.5" fill="#334155"/>
          <text x="65" y="88" text-anchor="middle" font-size="13" font-weight="700" fill="#0f172a">ปลั๊กผนัง 220V</text>
          <text x="65" y="103" text-anchor="middle" font-size="11" fill="#64748b">ชาร์จ 60 นาทีเต็ม</text>
        </g>

        <!-- Rubber Cable Grommet + Rear Hook (Replaces C14!) -->
        <g filter="url(#cardShadow)" transform="translate(24,238)">
          <rect width="132" height="114" rx="14" fill="#fff" stroke="#10b981" stroke-width="2"/>
          <circle cx="66" cy="42" r="22" fill="#1e293b"/>
          <circle cx="66" cy="42" r="10" fill="#f8fafc"/>
          <text x="66" y="84" text-anchor="middle" font-size="12.5" font-weight="700" fill="#0f172a">รูยางกันบาด</text>
          <text x="66" y="100" text-anchor="middle" font-size="10.5" fill="#64748b">+ ขอแขวนสายหลังรถ</text>
        </g>

        <!-- EcoFlow RIVER 3 Plus -->
        <g filter="url(#cardShadow)" transform="translate(204,174)">
          <rect width="212" height="242" rx="16" fill="#fff" stroke="#6d4aff" stroke-width="2.5"/>
          <image href="img/ecoflow.jpg" x="12" y="16" width="188" height="156" preserveAspectRatio="xMidYMid meet"/>
          <rect x="136" y="8" width="68" height="20" rx="10" fill="#6d4aff"/>
          <text x="170" y="22" text-anchor="middle" font-size="11" font-weight="700" fill="#fff">รูปจริง</text>
          <text x="106" y="200" text-anchor="middle" font-size="14" font-weight="700" fill="#0f172a">EcoFlow RIVER 3 Plus</text>
          <text x="106" y="218" text-anchor="middle" font-size="11" fill="#64748b">286Wh LiFePO4 · UPS &lt;10ms</text>
          <text x="106" y="233" text-anchor="middle" font-size="10.5" fill="#6d4aff" font-weight="600">฿10,990 (4.7 kg)</text>
        </g>

        <!-- Industrial AIO 15.6" -->
        <g filter="url(#cardShadow)" transform="translate(700,30)">
          <rect width="256" height="168" rx="16" fill="#fff" stroke="#6d4aff" stroke-width="2.5"/>
          <image href="img/monitor.jpg" x="28" y="14" width="200" height="100" preserveAspectRatio="xMidYMid meet"/>
          <rect x="132" y="8" width="116" height="20" rx="10" fill="#10b981"/>
          <text x="190" y="22" text-anchor="middle" font-size="10.5" font-weight="700" fill="#fff">RS-485 ในตัว</text>
          <text x="128" y="135" text-anchor="middle" font-size="13.5" font-weight="700" fill="#0f172a">คอม AIO 15.6" (เสา BAILIDA SXP)</text>
          <text x="128" y="153" text-anchor="middle" font-size="10.5" fill="#64748b">I156-PIF N100 8GB · ฿34,133</text>
        </g>

        <!-- Honeywell Voyager XP 1470g -->
        <g filter="url(#cardShadow)" transform="translate(1026,44)">
          <rect width="190" height="128" rx="14" fill="#fff" stroke="#cbd5e1" stroke-width="1.5"/>
          <text x="95" y="50" text-anchor="middle" font-size="28">🔫</text>
          <text x="95" y="80" text-anchor="middle" font-size="12.5" font-weight="700" fill="#0f172a">Honeywell XP 1470g</text>
          <text x="95" y="98" text-anchor="middle" font-size="10.5" fill="#64748b">+ ขาตั้ง · ต่อ USB เข้า AIO</text>
          <text x="95" y="114" text-anchor="middle" font-size="10.5" fill="#2563eb" font-weight="600">฿3,490 (Advice)</text>
        </g>

        <!-- Waveshare Relay (D) x5 -->
        <g filter="url(#cardShadow)" transform="translate(900,338)">
          <rect width="204" height="150" rx="16" fill="#fff" stroke="#6d4aff" stroke-width="2.5"/>
          <image href="img/relay.jpg" x="12" y="12" width="180" height="90" preserveAspectRatio="xMidYMid meet"/>
          <rect x="94" y="7" width="102" height="19" rx="9" fill="#6d4aff"/>
          <text x="145" y="20" text-anchor="middle" font-size="10" font-weight="700" fill="#fff">DIN 3 แถวช่องล่าง</text>
          <text x="102" y="118" text-anchor="middle" font-size="13.5" font-weight="700" fill="#0f172a">Waveshare Relay (D) ×5</text>
          <text x="102" y="136" text-anchor="middle" font-size="11" fill="#64748b">฿9,925 · Standby ~2W</text>
        </g>

        <!-- XG-07C Lock -->
        <g filter="url(#cardShadow)" transform="translate(1072,502)">
          <rect width="152" height="142" rx="16" fill="#fff" stroke="#6d4aff" stroke-width="2.5"/>
          <image href="img/lock.jpg" x="12" y="10" width="128" height="84" preserveAspectRatio="xMidYMid meet"/>
          <rect x="92" y="6" width="52" height="18" rx="9" fill="#6d4aff"/>
          <text x="118" y="19" text-anchor="middle" font-size="10" font-weight="700" fill="#fff">4 สาย</text>
          <text x="76" y="112" text-anchor="middle" font-size="13.5" font-weight="700" fill="#0f172a">XG-07A/C ×35</text>
          <text x="76" y="129" text-anchor="middle" font-size="10.5" fill="#64748b">฿6,475 (เอส. สมาร์ทเทค)</text>
        </g>

        <!-- Delta EADP-120GRA -->
        <g filter="url(#cardShadow)" transform="translate(204,505)">
          <rect width="202" height="115" rx="14" fill="#fff" stroke="#6d4aff" stroke-width="2"/>
          <rect x="52" y="16" width="98" height="44" rx="6" fill="#1e293b"/>
          <circle cx="136" cy="26" r="3.5" fill="#22c55e"/>
          <text x="101" y="80" text-anchor="middle" font-size="13" font-weight="700" fill="#0f172a">Delta EADP-120GRA</text>
          <text x="101" y="98" text-anchor="middle" font-size="10.5" fill="#64748b">12V 10A · ฿1,200 · หลัง EcoFlow</text>
        </g>

        <!-- WP-665A2 12CH Fuse Box + GND + LED -->
        <g filter="url(#cardShadow)" transform="translate(616,488)">
          <rect width="196" height="158" rx="14" fill="#fff" stroke="#6d4aff" stroke-width="2"/>
          <rect x="20" y="16" width="156" height="72" rx="8" fill="#1e293b"/>
          ${[0, 1, 2, 3, 4, 5].map((i) => `
            <rect x="${30 + i * 23}" y="24" width="14" height="22" rx="3" fill="${i < 5 ? '#eab308' : '#22d3ee'}"/>
            <rect x="${30 + i * 23}" y="54" width="14" height="22" rx="3" fill="${i < 5 ? '#3b82f6' : '#64748b'}"/>
          `).join('')}
          <rect x="26" y="92" width="144" height="10" rx="3" fill="#d6a847"/>
          <text x="98" y="122" text-anchor="middle" font-size="13" font-weight="700" fill="#0f172a">WP-665A2 (12CH+GND+LED)</text>
          <text x="98" y="140" text-anchor="middle" font-size="10.5" fill="#64748b">SPE บ้านหม้อ ฿700 · 12–32VDC 100A</text>
        </g>

        <!-- Sunon 80mm Fan -->
        <g filter="url(#cardShadow)" transform="translate(616,684)">
          <rect width="196" height="72" rx="14" fill="#fff" stroke="#cbd5e1" stroke-width="1.5"/>
          <circle cx="38" cy="36" r="22" fill="#1e293b"/>
          <circle cx="38" cy="36" r="7" fill="#94a3b8"/>
          <text x="122" y="32" text-anchor="middle" font-size="13" font-weight="700" fill="#0f172a">Sunon 80×80×25 mm</text>
          <text x="122" y="50" text-anchor="middle" font-size="10.5" fill="#64748b">2 Ball Bearing · ฿188 · ฟิวส์ F11</text>
        </g>

        <rect x="24" y="772" width="1192" height="26" rx="6" fill="#ecfdf5" stroke="#a7f3d0"/>
        <text x="38" y="789" font-size="12" font-weight="600" fill="#065f46">
          แบบล่าสุด (SolidWorks v8): ตัด C14 + สวิตช์แดงออก · WP-665A2 มีบัส GND+LED ในตัว · RS-485 เรียง ID1→ID5 · กลอน 1–7 = B1 … 29–35 = B5
        </text>
      </svg>
    </div>
  `;
}

export function renderDetailTab(container, mode = 'adp', onModeChange) {
  const isAdp = mode === 'adp';

  const bomRows = [
    ['คอม AIO 15.6" (RS-485 ในตัว)', 'iDEETECH I156-PIF (Intel N100, RAM 8GB, SSD 128GB, IP65, Win 11 Pro)', '1', '฿34,133', 'The Best Plus · ติดเสาจอ BAILIDA SXP ด้วย VESA 100×100'],
    ['สแกนเนอร์บาร์โค้ด + ขาตั้ง', 'Honeywell Voyager XP 1470g', '1', '฿3,490', 'Advice · มุมขวาบนท็อปรถ ต่อ USB เข้า AIO ตรง'],
    ['แหล่งไฟหลัก (Power Station)', 'EcoFlow RIVER 3 Plus', '1', '฿10,990', 'Advice (A0179874) · 286Wh LiFePO4 · ชาร์จ 60 นาที · UPS <10ms · ประกัน 5 ปี'],
    ['อะแดปเตอร์ 12V 10A', 'Delta EADP-120GRA (155×40×70 mm)', '1', '฿1,200', 'Beelieve · วางหลัง EcoFlow เว้นช่องลม ~50 mm (สำรอง Mean Well EDR-120-12 ~฿950)'],
    ['บอร์ดรีเลย์ + DI', 'Waveshare Modbus RTU Relay (D)', '5', '฿9,925 (฿1,985×5)', 'Arduitronics · Standby ~2W · ราง DIN 3 แถว + Wire Duct 25×25 ×2'],
    ['กล่องฟิวส์ 12 ช่อง + GND + LED', 'WP-665A2 (12–32VDC 100A)', '1', '฿700', 'SPE บ้านหม้อ (ราคาปกติ) · มีบัส GND ในตัว + LED แจ้งขาด'],
    ['พัดลมระบายความร้อนตู้ล่าง', 'Sunon 80×80×25 mm 12V (2 Ball Bearing)', '1', '฿188', 'ES Components · ไฟจาก F11 (1A) + บัส GND ติดฝาหลังช่องล่าง'],
    ['กลอนเหล็ก 12V 4 สาย', 'XG-07A/C สีดำ 12V 4 สาย', '35', '฿6,475 (฿185×35)', 'บจก. เอส. สมาร์ทเทค · 1 กลอนต่อ 1 ลิ้นชัก · แดง/ดำ (ไฟ) + ขาว/น้ำเงิน (เซนเซอร์)'],
    ['ราง DIN / Wire Duct / ปลั๊ก 12-Pin ×7 / สายไฟ', 'อุปกรณ์ติดตั้ง', '1 ชุด', '฿1,500', 'SPE บ้านหม้อ'],
    ['ฝาหลังช่องล่าง', 'รูยางกันบาด (Cable Grommet) + ขอแขวนสาย', '1 ชุด', '—', 'ตัดเต้ารับ C14 และสวิตช์หลักแดงออก ลอดสาย AC EcoFlow คล้องขอหลังรถ'],
    ['<span style="color:#6d4aff">รวมอุปกรณ์ระบบใหม่</span>', '', '', '<b>฿68,601</b>', 'ระบบเดิม ฿64,585 (ต่าง +฿4,016, +6.2%)'],
    ['<span style="color:#6d4aff">รวมทั้งคัน (+ โครงรถ BAILIDA ~฿55,000)</span>', '', '', '<b>~฿123,601</b>', 'ราคาปกติรวม VAT 7% (ไม่ใช้ราคาโปร)'],
  ];

  const wireRows = [
    ['W1', 'ปลั๊กผนัง 220V', 'EcoFlow ช่อง AC IN (ลอดรูยางกันบาด)', 'สายไฟ AC ของ EcoFlow', '3×0.75 mm²', 'คล้องขอแขวนด้านหลังเมื่อไม่ได้ชาร์จ'],
    ['W2', 'EcoFlow AC1', 'คอม AIO 15.6" (Power IN)', 'สายไฟของ AIO', '3×0.75 mm²', 'เดินรางขวาขึ้นเสา BAILIDA SXP'],
    ['W3', 'Honeywell XP 1470g', 'คอม AIO 15.6" (USB)', 'สาย USB สแกนเนอร์', '—', 'ร้อยเข้าเสา SXP ต่อตรงกับ AIO'],
    isAdp
      ? ['W4', 'EcoFlow AC2', 'Delta EADP-120GRA (AC IN)', 'สายปลั๊ก AC', '3×0.75 mm²', 'วางหลัง EcoFlow ช่องล่างขวา']
      : ['W4', 'EcoFlow ช่องรถ 12.6V', 'ปลั๊กจุดบุหรี่ (มีฟิวส์ในตัว)', 'แดง(+)/ดำ(−)', '1.5 mm²', 'แบบ 1 ช่องจุดบุหรี่'],
    ['W5', isAdp ? 'Delta EADP-120GRA +12V' : 'ปลั๊กจุดบุหรี่ (+)', 'WP-665A2 ขั้ว IN +', 'แดง', '1.5–2.5 mm²', 'ตัดสวิตช์หลักแดงออก ต่อตรงเข้ากล่องฟิวส์'],
    ['W6', isAdp ? 'Delta EADP-120GRA −V' : 'ปลั๊กจุดบุหรี่ (−)', 'WP-665A2 บัส GND ในตัว', 'ดำ', '1.5–2.5 mm²', 'ไม่ต้องแยกเทอร์มินัล GND'],
    ['W7', 'WP-665A2 ช่อง F1–F5 (2A)', 'Waveshare B1–B5 ขั้ว V+', 'แดง', '0.5 mm²', 'ผ่าน Wire Duct 25×25 ×2 ในช่องล่างซ้าย'],
    ['W8', 'WP-665A2 ช่อง F6–F10 (5A)', 'Waveshare B1–B5 ขั้ว COM (พ่วง CH1–7)', 'แดง', '0.75 mm²', 'แยกฟิวส์ 5A ต่อบอร์ด'],
    ['W9', 'WP-665A2 ช่อง F11 (1A) + GND', 'พัดลม Sunon 80×80×25 mm 12V', 'แดง / ดำ', '0.5 mm²', 'ติดช่องเจาะฝาหลังช่องล่าง'],
    ['W10', 'Waveshare B1–B5 ขั้ว NO CH1–7', 'กลอน XG-07A/C ×35 สายแดง (+)', 'แดง', '0.5 mm²', 'ผ่านปลั๊ก 12-Pin ของแต่ละชั้น (ขา 1–5)'],
    ['W11', 'กลอน XG-07A/C สายดำ (−)', 'WP-665A2 บัส GND ในตัว', 'ดำ', '16 AWG (GND รวมประจำชั้น)', 'รวบ 5 เส้น/ชั้น เข้าปลั๊ก 12-Pin ขา 6'],
    ['W12', 'กลอน สายขาว (SW1) / สายน้ำเงิน (SW2)', 'Waveshare ขั้ว DI1–7 / DGND รวม', 'ขาว / น้ำเงิน', '0.3–0.5 mm²', 'Passive Dry Contact (COM ของ DI ไม่ต่อ) · ปลั๊ก 12-Pin ขา 7–11 / 12'],
    ['W13', 'AIO 15.6" พอร์ต RS-485 ในตัว', 'B1 → B2 → B3 → B4 → B5 (A+/B−/GND)', 'คู่ตีเกลียวมีชีลด์', 'AWG22–24', 'ลงเสา SXP → รางซ้าย → ราง DIN 3 แถว · R120Ω ปลายสาย'],
  ];

  container.innerHTML = `
    <p class="sub" style="margin:0 0 10px">สเปกและผังสายไฟ <b>แบบล่าสุด (17 ธ.ค. 2569)</b>: ลิ้นชักแยก 5 ใบ/ชั้น (ID1–5) กลอนล็อกใบของตัวเอง · กล่องฟิวส์ WP-665A2 (GND+LED ในตัว) · พัดลม Sunon 80mm · Delta EADP-120GRA หลัง EcoFlow · บอร์ด 5 ตัวบนราง DIN 3 แถว · RS-485 ID1→ID5</p>
    <div class="mode-bar">
      <button class="mode-btn" data-mode="cig" aria-pressed="${!isAdp}">แบบ 1: ช่องจุดบุหรี่ (สำรอง)</button>
      <button class="mode-btn" data-mode="adp" aria-pressed="${isAdp}">แบบ 2: Delta EADP-120GRA 12V 10A (แบบที่ใช้)</button>
    </div>

    <h2 class="dh">1. รายการอุปกรณ์และราคา (BOM v7 · ราคาปกติรวม VAT 7%)</h2>
    <div class="tw">
      <table class="wt">
        <thead>
          <tr><th>รายการ</th><th>รุ่น / สเปก</th><th>จำนวน</th><th>ราคาอ้างอิง</th><th>ตำแหน่ง & หมายเหตุ</th></tr>
        </thead>
        <tbody>
          ${bomRows.map((r) => `<tr><td><b>${r[0]}</b></td><td>${r[1]}</td><td class="mono">${r[2]}</td><td class="mono">${r[3]}</td><td>${r[4]}</td></tr>`).join('')}
        </tbody>
      </table>
    </div>

    <h2 class="dh">2. ตารางเดินสายหลัก (W1–W13) · รายละเอียดรายเส้น 305 เส้นอยู่ในตารางสาย v3</h2>
    <div class="tw">
      <table class="wt">
        <thead>
          <tr><th>สาย</th><th>จาก (ขั้ว)</th><th>ไป (ขั้ว)</th><th>สี</th><th>ขนาด</th><th>หมายเหตุ</th></tr>
        </thead>
        <tbody>
          ${wireRows.map((r) => `<tr><td><b class="mono">${r[0]}</b></td><td>${r[1]}</td><td>${r[2]}</td><td>${r[3]}</td><td class="mono">${r[4]}</td><td>${r[5]}</td></tr>`).join('')}
        </tbody>
      </table>
    </div>

    <h2 class="dh">3. ช่องกลอน ↔ บอร์ดช่องล่าง (DIN 3 แถว) ↔ กล่องฟิวส์ WP-665A2</h2>
    <div class="tw">
      <table class="wt">
        <thead>
          <tr><th>บอร์ด (ID)</th><th>ฟิวส์ WP-665A2</th><th>CH1 / DI1</th><th>CH2 / DI2</th><th>CH3 / DI3</th><th>CH4 / DI4</th><th>CH5 / DI5</th><th>CH6 / DI6</th><th>CH7 / DI7</th><th>CH8 / DI8</th></tr>
        </thead>
        <tbody>
          <tr><td><b>B1 (ID1) · แถว 3 หน้า</b></td><td class="mono">F1 2A / F6 5A</td><td>กลอน 1 (ชั้น 1 ID1)</td><td>กลอน 2 (ชั้น 1 ID2)</td><td>กลอน 3 (ชั้น 1 ID3)</td><td>กลอน 4 (ชั้น 1 ID4)</td><td>กลอน 5 (ชั้น 1 ID5)</td><td>กลอน 6 (ชั้น 2 ID1)</td><td>กลอน 7 (ชั้น 2 ID2)</td><td>สำรอง</td></tr>
          <tr><td><b>B2 (ID2) · แถว 2 กลาง</b></td><td class="mono">F2 2A / F7 5A</td><td>กลอน 8 (ชั้น 2 ID3)</td><td>กลอน 9 (ชั้น 2 ID4)</td><td>กลอน 10 (ชั้น 2 ID5)</td><td>กลอน 11 (ชั้น 3 ID1)</td><td>กลอน 12 (ชั้น 3 ID2)</td><td>กลอน 13 (ชั้น 3 ID3)</td><td>กลอน 14 (ชั้น 3 ID4)</td><td>สำรอง</td></tr>
          <tr><td><b>B3 (ID3) · แถว 2 กลาง</b></td><td class="mono">F3 2A / F8 5A</td><td>กลอน 15 (ชั้น 3 ID5)</td><td>กลอน 16 (ชั้น 4 ID1)</td><td>กลอน 17 (ชั้น 4 ID2)</td><td>กลอน 18 (ชั้น 4 ID3)</td><td>กลอน 19 (ชั้น 4 ID4)</td><td>กลอน 20 (ชั้น 4 ID5)</td><td>กลอน 21 (ชั้น 5 ID1)</td><td>สำรอง</td></tr>
          <tr><td><b>B4 (ID4) · แถว 1 หลัง</b></td><td class="mono">F4 2A / F9 5A</td><td>กลอน 22 (ชั้น 5 ID2)</td><td>กลอน 23 (ชั้น 5 ID3)</td><td>กลอน 24 (ชั้น 5 ID4)</td><td>กลอน 25 (ชั้น 5 ID5)</td><td>กลอน 26 (ชั้น 6 ID1)</td><td>กลอน 27 (ชั้น 6 ID2)</td><td>กลอน 28 (ชั้น 6 ID3)</td><td>สำรอง</td></tr>
          <tr><td><b>B5 (ID5) · แถว 1 หลัง</b></td><td class="mono">F5 2A / F10 5A</td><td>กลอน 29 (ชั้น 6 ID4)</td><td>กลอน 30 (ชั้น 6 ID5)</td><td>กลอน 31 (ชั้น 7 ID1)</td><td>กลอน 32 (ชั้น 7 ID2)</td><td>กลอน 33 (ชั้น 7 ID3)</td><td>กลอน 34 (ชั้น 7 ID4)</td><td>กลอน 35 (ชั้น 7 ID5)</td><td>สำรอง</td></tr>
          <tr><td><b>พัดลม Sunon 80 mm</b></td><td class="mono">F11 1A / บัส GND</td><td colspan="8">2 Ball Bearing · ติดฝาหลังช่องล่าง ดูดลมร้อนออก · ช่อง F12 สำรอง</td></tr>
        </tbody>
      </table>
    </div>
  `;

  container.querySelectorAll('.mode-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (onModeChange) onModeChange(btn.dataset.mode);
    });
  });
}
