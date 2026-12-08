'use strict';
/* Turno Nocturno · Escenas SVG de cada cámara */

/* Escenas de cada cámara (fondo, enemigos, frente). spots[personaje] = [x, y, ancho] */
const ROOMS = {
  6: {
    spots: { bigotes: [690, 300, 220], cebollin: [420, 360, 180], rallado: [940, 330, 200] },
    back: `<rect width="1600" height="900" fill="#1a1216"/>
      <rect x="300" y="110" width="1000" height="520" fill="#121629"/>
      <g fill="#f2e7b8"><circle cx="420" cy="200" r="4"/><circle cx="1180" cy="300" r="3"/><circle cx="560" cy="340" r="3"/><circle cx="1060" cy="180" r="4"/><circle cx="960" cy="400" r="2"/><circle cx="380" cy="460" r="3"/></g>
      <path d="M1150 260 a60 60 0 1 0 40 105 a48 48 0 1 1 -40 -105z" fill="#f2e7b8" opacity=".85"/>
      <text x="800" y="240" text-anchor="middle" font-family="Creepster, Impact, sans-serif" font-size="80" fill="#f2c14e">PIZZERÍA MEDIANOCHE</text>
      <path d="M800 0 L520 640 H1080Z" fill="#fff4cf" opacity=".08"/>
      <rect x="230" y="470" width="110" height="150" fill="#16161a"/><circle cx="285" cy="520" r="30" fill="#2b2b33"/><circle cx="285" cy="590" r="16" fill="#2b2b33"/>
      <rect x="1260" y="470" width="110" height="150" fill="#16161a"/><circle cx="1315" cy="520" r="30" fill="#2b2b33"/><circle cx="1315" cy="590" r="16" fill="#2b2b33"/>
      <path d="M520 620 V430" stroke="#333" stroke-width="8"/><ellipse cx="520" cy="424" rx="14" ry="20" fill="#555"/>
      <rect x="160" y="620" width="1280" height="56" fill="#5a3722"/><rect x="160" y="620" width="1280" height="6" fill="#8f6a3e"/>
      <rect x="160" y="676" width="1280" height="224" fill="#2a1a11"/>`,
    front: `<path d="M0 0 H330 C290 260 360 560 300 900 H0Z" fill="#6b1520"/>
      <path d="M90 0 C70 300 120 600 90 900 M190 0 C170 300 220 600 190 900" stroke="#4a0d15" stroke-width="10" fill="none"/>
      <path d="M1600 0 H1270 C1310 260 1240 560 1300 900 H1600Z" fill="#6b1520"/>
      <path d="M1510 0 C1530 300 1480 600 1510 900 M1410 0 C1430 300 1380 600 1410 900" stroke="#4a0d15" stroke-width="10" fill="none"/>
      <path d="M0 0 H1600 V90 Q1400 140 1200 90 Q1000 140 800 90 Q600 140 400 90 Q200 140 0 90Z" fill="#82202b"/>`
  },
  5: {
    spots: { bigotes: [1010, 330, 200], cebollin: [700, 380, 160], rallado: [1240, 330, 190] },
    back: `<rect width="1600" height="560" fill="#2b2230"/>
      <rect y="420" width="1600" height="140" fill="#3a1d24"/><rect y="410" width="1600" height="12" fill="#b3262f"/>
      <rect y="560" width="1600" height="340" fill="url(#chk)"/><rect y="560" width="1600" height="340" fill="#000" opacity=".45"/>
      <path d="M0 110 Q400 190 800 110 Q1200 190 1600 110" stroke="#888" stroke-width="3" fill="none"/>
      <g><path d="M90 128 l40 8 l-24 40z" fill="#b3262f"/><path d="M250 150 l40 6 l-22 40z" fill="#f2c14e"/><path d="M410 162 l40 2 l-20 40z" fill="#3fb3a5"/><path d="M570 156 l40 -4 l-16 40z" fill="#b3262f"/><path d="M730 132 l40 -6 l-14 40z" fill="#f2c14e"/><path d="M890 128 l40 6 l-24 40z" fill="#3fb3a5"/><path d="M1050 150 l40 6 l-22 40z" fill="#b3262f"/><path d="M1210 162 l40 2 l-20 40z" fill="#f2c14e"/><path d="M1370 156 l40 -4 l-16 40z" fill="#3fb3a5"/></g>
      <text x="800" y="310" text-anchor="middle" font-family="Rubik, sans-serif" font-weight="800" font-size="70" fill="#f2c14e" opacity=".75">¡FELIZ CUMPLE!</text>
      <ellipse cx="420" cy="600" rx="230" ry="40" fill="#e7e1d1"/><rect x="200" y="600" width="440" height="90" fill="#c9c2af"/>
      <path d="M340 590 l20 -70 l20 70z" fill="#3fb3a5"/><path d="M460 594 l20 -70 l20 70z" fill="#b3262f"/>
      <rect x="180" y="640" width="40" height="120" fill="#5b3a2a"/><rect x="620" y="640" width="40" height="120" fill="#5b3a2a"/>`,
    front: `<ellipse cx="1100" cy="690" rx="340" ry="60" fill="#efe9da"/>
      <path d="M760 690 H1440 L1430 840 H770Z" fill="#d1c9b4"/>
      <path d="M760 692 H1440" stroke="#b3262f" stroke-width="12" stroke-dasharray="34 34"/>
      <path d="M930 676 l25 -80 l25 80z" fill="#f2c14e"/><path d="M1220 680 l25 -80 l25 80z" fill="#3fb3a5"/>
      <ellipse cx="1090" cy="690" rx="64" ry="14" fill="#fff"/><path d="M1060 688 l50 -10 l-10 18z" fill="#e0a33a"/>`
  },
  4: {
    spots: { bigotes: [420, 210, 230], rallado: [760, 240, 210], cebollin: [1130, 420, 160] },
    back: `<rect width="1600" height="900" fill="url(#tile)"/><rect width="1600" height="900" fill="#0d1a17" opacity=".55"/>
      <rect y="640" width="1600" height="260" fill="#3a3a3e"/>
      <rect x="80" y="180" width="200" height="460" fill="#cfd4d6"/><rect x="80" y="380" width="200" height="6" fill="#999"/><rect x="250" y="250" width="10" height="90" fill="#888"/><rect x="250" y="420" width="10" height="90" fill="#888"/>
      <path d="M960 120 H1420 L1380 230 H1000Z" fill="#5e6168"/>
      <rect x="1000" y="300" width="380" height="340" fill="#4b4e55"/>
      <rect x="1040" y="380" width="300" height="160" rx="12" fill="#1a0a05"/><rect x="1060" y="400" width="260" height="120" rx="10" fill="#ff7a1a" opacity=".55"/>
      <g fill="#222"><circle cx="1080" cy="340" r="14"/><circle cx="1140" cy="340" r="14"/><circle cx="1200" cy="340" r="14"/></g>
      <text x="1190" y="600" text-anchor="middle" font-family="Rubik, sans-serif" font-weight="800" font-size="34" fill="#ccc">HORNO</text>
      <g stroke="#222" stroke-width="3"><line x1="560" y1="0" x2="560" y2="120"/><line x1="680" y1="0" x2="680" y2="90"/><line x1="800" y1="0" x2="800" y2="140"/></g>
      <circle cx="560" cy="160" r="42" fill="#2c2c30"/><circle cx="680" cy="125" r="36" fill="#34343a"/><circle cx="800" cy="180" r="44" fill="#2c2c30"/>`,
    front: `<rect x="180" y="540" width="740" height="30" fill="#a8acb2"/><rect x="200" y="570" width="700" height="330" fill="#7a7d84"/>
      <rect x="240" y="610" width="300" height="250" fill="#6c6f76"/><rect x="580" y="610" width="300" height="250" fill="#6c6f76"/>
      <ellipse cx="300" cy="530" rx="50" ry="16" fill="#f1e6cf"/><ellipse cx="380" cy="528" rx="40" ry="14" fill="#f1e6cf"/>
      <rect x="640" y="516" width="200" height="22" rx="11" fill="#b78a55"/>`
  },
  3: {
    spots: { bigotes: [700, 260, 220], cebollin: [1230, 380, 190] },
    back: `<rect width="1600" height="900" fill="#1d1a16"/><rect y="680" width="1600" height="220" fill="#2a2520"/>
      <circle cx="800" cy="100" r="320" fill="url(#glow)"/>
      <line x1="800" y1="0" x2="800" y2="86" stroke="#222" stroke-width="3"/><circle cx="800" cy="100" r="14" fill="#ffe9a8"/>
      <g fill="#4a3a28"><rect x="60" y="200" width="420" height="16"/><rect x="60" y="380" width="420" height="16"/><rect x="60" y="560" width="420" height="16"/><rect x="60" y="180" width="16" height="520"/><rect x="464" y="180" width="16" height="520"/>
      <rect x="1120" y="200" width="420" height="16"/><rect x="1120" y="380" width="420" height="16"/><rect x="1120" y="560" width="420" height="16"/><rect x="1120" y="180" width="16" height="520"/><rect x="1524" y="180" width="16" height="520"/></g>
      <g fill="#9c7b4f"><rect x="90" y="130" width="120" height="70"/><rect x="230" y="150" width="90" height="50"/><rect x="100" y="300" width="160" height="80"/><rect x="290" y="320" width="150" height="60"/><rect x="120" y="490" width="110" height="70"/><rect x="1150" y="140" width="130" height="60"/><rect x="1160" y="480" width="180" height="80"/><rect x="1380" y="500" width="120" height="60"/></g>
      <ellipse cx="1330" cy="338" rx="44" ry="38" fill="#a85b26"/><path d="M1290 314 l6 -40 l26 26z M1370 314 l-6 -40 l-26 26z" fill="#a85b26"/>
      <ellipse cx="1314" cy="332" rx="10" ry="12" fill="#0a0604"/><ellipse cx="1346" cy="332" rx="10" ry="12" fill="#0a0604"/>
      <path d="M1420 380 q30 -40 60 0z" fill="#ebe6da"/>`,
    front: `<rect x="520" y="640" width="220" height="170" fill="#8a6a40"/><rect x="520" y="716" width="220" height="14" fill="#c9b285"/>
      <rect x="560" y="550" width="160" height="100" fill="#9c7b4f"/>
      <text x="630" y="790" text-anchor="middle" font-family="Rubik, sans-serif" font-weight="800" font-size="30" fill="#5a1b1b">FRÁGIL</text>
      <rect x="900" y="600" width="260" height="220" fill="#7a5c36"/><path d="M900 600 L1160 820 M1160 600 L900 820" stroke="#5a4428" stroke-width="12"/>`
  },
  2: {
    spots: { bigotes: [640, 360, 180], rallado: [830, 340, 200] },
    back: `<rect width="1600" height="900" fill="#14161c"/>
      <path d="M0 0 H1600 L960 300 H640Z" fill="#0e1014"/>
      <path d="M0 0 L640 300 L640 600 L0 900Z" fill="#262a33"/><path d="M1600 0 L960 300 L960 600 L1600 900Z" fill="#20242c"/>
      <path d="M0 900 L640 600 H960 L1600 900Z" fill="url(#chk)"/><path d="M0 900 L640 600 H960 L1600 900Z" fill="#000" opacity=".5"/>
      <path d="M0 610 L640 480 V498 L0 650Z" fill="#8e1f2a"/><path d="M1600 610 L960 480 V498 L1600 650Z" fill="#8e1f2a"/>
      <rect x="640" y="300" width="320" height="300" fill="#0a0b0e"/><rect x="740" y="380" width="120" height="220" fill="#1c1f26"/>
      <path d="M120 230 L320 300 L320 450 L120 410Z" fill="#d9cfb4"/><path d="M150 260 L290 310 L290 340 L150 296Z" fill="#b3262f"/>
      <path d="M1480 230 L1280 300 L1280 450 L1480 410Z" fill="#c2b593"/><path d="M1440 280 L1320 320 L1320 400 L1440 370Z" fill="#16203a"/>
      <ellipse cx="800" cy="120" rx="90" ry="12" fill="#ffe9a8" opacity=".6"/><ellipse cx="800" cy="230" rx="40" ry="6" fill="#ffe9a8" opacity=".4"/>`,
    front: ''
  },
  1: {
    spots: { bigotes: [420, 90, 440], rallado: [880, 130, 410] },
    back: `<rect width="1600" height="900" fill="#171a21"/>
      <rect y="700" width="1600" height="200" fill="url(#chk)"/><rect y="700" width="1600" height="200" fill="#000" opacity=".5"/>
      <rect y="520" width="1600" height="14" fill="#8e1f2a"/>
      <rect x="40" y="180" width="260" height="520" fill="#050506"/><rect x="1300" y="180" width="260" height="520" fill="#050506"/>
      <text x="170" y="150" text-anchor="middle" font-family="Rubik, sans-serif" font-weight="800" font-size="40" fill="#cfc8b6">← OFICINA</text>
      <text x="1430" y="150" text-anchor="middle" font-family="Rubik, sans-serif" font-weight="800" font-size="40" fill="#cfc8b6">OFICINA →</text>
      <rect x="1080" y="260" width="150" height="210" fill="#3b3f48"/><path d="M1155 300 L1195 370 H1115Z" fill="#f2c14e"/><text x="1155" y="430" text-anchor="middle" font-family="Rubik, sans-serif" font-size="20" fill="#ccc">PELIGRO</text>
      <rect x="380" y="240" width="150" height="110" fill="#e9dfc4"/><text x="455" y="292" text-anchor="middle" font-family="Rubik, sans-serif" font-weight="800" font-size="18" fill="#b3262f">NO CORRER</text>`,
    front: ''
  },
  7: {
    spots: { cebollin: [650, 330, 300] },
    back: `<rect width="1600" height="900" fill="#0f1114"/>
      <path d="M0 0 H1600 L1100 250 H500Z" fill="#2a2e35"/><path d="M0 900 H1600 L1100 650 H500Z" fill="#23272d"/>
      <path d="M0 0 L500 250 V650 L0 900Z" fill="#30353d"/><path d="M1600 0 L1100 250 V650 L1600 900Z" fill="#272b32"/>
      <rect x="250" y="125" width="1100" height="650" fill="none" stroke="#3d434c" stroke-width="12"/>
      <rect x="380" y="190" width="840" height="520" fill="none" stroke="#353a42" stroke-width="8"/>
      <rect x="500" y="250" width="600" height="400" fill="#050607"/>
      <g stroke="#2c3037" stroke-width="7"><line x1="500" y1="300" x2="1100" y2="300"/><line x1="500" y1="360" x2="1100" y2="360"/><line x1="500" y1="420" x2="1100" y2="420"/><line x1="500" y1="480" x2="1100" y2="480"/><line x1="500" y1="540" x2="1100" y2="540"/><line x1="500" y1="600" x2="1100" y2="600"/></g>
      <text x="140" y="470" font-family="Rubik, sans-serif" font-weight="800" font-size="44" fill="#4d535d" transform="rotate(26 140 470)">VENT-02</text>
      <g fill="#6a6f78" opacity=".5"><circle cx="420" cy="760" r="5"/><circle cx="1210" cy="720" r="4"/><circle cx="980" cy="800" r="6"/><circle cx="610" cy="700" r="3"/></g>`,
    front: `<path d="M0 900 L250 775 H1350 L1600 900Z" fill="#000" opacity=".35"/>`
  },
};
