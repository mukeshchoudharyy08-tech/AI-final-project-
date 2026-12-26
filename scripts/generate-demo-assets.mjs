import fs from 'node:fs';
import path from 'node:path';

const outDir = path.resolve(process.cwd(), 'public/demo');
fs.mkdirSync(outDir, { recursive: true });

const avatars = [
  { name: 'avatar-1.svg', initials: 'AK', bg1: '#263B50', bg2: '#358BA6', ring: '#E5BE72' },
  { name: 'avatar-2.svg', initials: 'MD', bg1: '#17283B', bg2: '#55AFC4', ring: '#8ACBD5' },
  { name: 'avatar-3.svg', initials: 'RN', bg1: '#263B50', bg2: '#30485F', ring: '#55AFC4' },
  { name: 'avatar-4.svg', initials: 'AV', bg1: '#101C2C', bg2: '#358BA6', ring: '#E5BE72' },
  { name: 'avatar-5.svg', initials: 'KM', bg1: '#17283B', bg2: '#263B50', ring: '#55AFC4' },
  { name: 'avatar-6.svg', initials: 'SK', bg1: '#30485F', bg2: '#358BA6', ring: '#F0D39A' },
  { name: 'avatar-admin.svg', initials: 'BN', bg1: '#101C2C', bg2: '#263B50', ring: '#E5BE72' },
];

for (const a of avatars) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
  <defs>
    <linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${a.bg1}"/>
      <stop offset="100%" stop-color="${a.bg2}"/>
    </linearGradient>
  </defs>
  <rect width="120" height="120" rx="28" fill="url(#g)"/>
  <circle cx="96" cy="24" r="30" fill="${a.ring}" fill-opacity="0.14"/>
  <text x="60" y="72" text-anchor="middle" font-family="Plus Jakarta Sans, Inter, sans-serif" font-weight="700" font-size="38" fill="#F7FAFC" letter-spacing="1">${a.initials}</text>
</svg>`;
  fs.writeFileSync(path.join(outDir, a.name), svg);
}

const banners = [
  { name: 'banner-blue.svg', c1: '#101C2C', c2: '#263B50', accent: '#55AFC4', gold: '#E5BE72' },
  { name: 'banner-cyan.svg', c1: '#101C2C', c2: '#17283B', accent: '#358BA6', gold: '#F0D39A' },
  { name: 'banner-navy.svg', c1: '#17283B', c2: '#30485F', accent: '#8ACBD5', gold: '#E5BE72' },
];

for (const b of banners) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 360">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${b.c1}"/>
      <stop offset="65%" stop-color="${b.c2}"/>
      <stop offset="100%" stop-color="#101C2C"/>
    </linearGradient>
    <pattern id="grid" width="48" height="48" patternUnits="userSpaceOnUse">
      <path d="M 48 0 L 0 0 0 48" fill="none" stroke="${b.accent}" stroke-opacity="0.12" stroke-width="1"/>
    </pattern>
  </defs>
  <rect width="1200" height="360" fill="url(#bg)"/>
  <rect width="1200" height="360" fill="url(#grid)"/>
  <circle cx="960" cy="140" r="220" fill="${b.accent}" fill-opacity="0.1"/>
  <circle cx="240" cy="280" r="180" fill="${b.gold}" fill-opacity="0.06"/>
</svg>`;
  fs.writeFileSync(path.join(outDir, b.name), svg);
}

const covers = [
  { name: 'cover-gridpulse.svg', logo: 'proj-gridpulse.svg', title: 'GRIDPULSE OS', tag: 'Micro-Grid Edge Telemetry', code: 'GP', stat: '34% Diesel Saved · Navi Mumbai' },
  { name: 'cover-navbot.svg', logo: 'proj-navbot.svg', title: 'NAVBOT-X2', tag: 'ROS2 Autonomous Mobile Rover', code: 'NB', stat: '3cm SLAM Drift · Kharghar Lab' },
  { name: 'cover-campusmesh.svg', logo: 'proj-campusmesh.svg', title: 'CAMPUSMESH', tag: 'Student Builder Network', code: 'CM', stat: '1,200+ Builders · Pune' },
  { name: 'cover-swasthya.svg', logo: 'proj-swasthya.svg', title: 'SWASTHYAVOICE', tag: 'Indic Clinical Voice Agent', code: 'SV', stat: '210ms Streaming ASR · Bangalore' },
  { name: 'cover-slatekit.svg', logo: 'proj-slatekit.svg', title: 'SLATEKIT UI', tag: 'Deep Navy + Teal Design System', code: 'SK', stat: 'WCAG AA · Open Source' },
  { name: 'cover-craftlink.svg', logo: 'proj-craftlink.svg', title: 'CRAFTLINK', tag: 'D2C Supply &amp; Ledger OS', code: 'CL', stat: '45 Pilot Workshops · Delhi' },
];

for (const c of covers) {
  const coverSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 630">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#101C2C"/>
      <stop offset="55%" stop-color="#17283B"/>
      <stop offset="100%" stop-color="#263B50"/>
    </linearGradient>
    <linearGradient id="card" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#263B50" stop-opacity="0.82"/>
      <stop offset="100%" stop-color="#17283B" stop-opacity="0.92"/>
    </linearGradient>
    <pattern id="dots" width="32" height="32" patternUnits="userSpaceOnUse">
      <circle cx="2" cy="2" r="1.2" fill="#55AFC4" fill-opacity="0.24"/>
    </pattern>
  </defs>
  <rect width="1200" height="630" fill="url(#bg)"/>
  <rect width="1200" height="630" fill="url(#dots)"/>
  <circle cx="1020" cy="120" r="260" fill="#358BA6" fill-opacity="0.16"/>
  <circle cx="190" cy="520" r="200" fill="#E5BE72" fill-opacity="0.06"/>
  <rect x="72" y="88" width="1056" height="454" rx="28" fill="url(#card)" stroke="#344A60" stroke-width="2"/>
  <rect x="120" y="142" width="84" height="84" rx="20" fill="#17283B" stroke="#358BA6" stroke-width="2"/>
  <text x="162" y="196" text-anchor="middle" font-family="Plus Jakarta Sans, Inter, sans-serif" font-weight="800" font-size="30" fill="#F7FAFC">${c.code}</text>
  <text x="232" y="182" font-family="Plus Jakarta Sans, Inter, sans-serif" font-weight="800" font-size="42" fill="#F7FAFC" letter-spacing="1">${c.title}</text>
  <text x="232" y="220" font-family="Inter, sans-serif" font-weight="500" font-size="22" fill="#DCE8F0" fill-opacity="0.88">${c.tag}</text>
  <rect x="120" y="278" width="960" height="142" rx="18" fill="#101C2C" fill-opacity="0.72" stroke="#293E53"/>
  <polyline points="160,388 260,362 350,374 460,322 570,336 690,298 820,316 940,292 1030,305" fill="none" stroke="#55AFC4" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
  <circle cx="690" cy="298" r="6" fill="#E5BE72"/>
  <circle cx="940" cy="292" r="6" fill="#8ACBD5"/>
  <rect x="120" y="446" width="440" height="48" rx="24" fill="#101C2C" stroke="#358BA6" stroke-opacity="0.6"/>
  <text x="150" y="477" font-family="JetBrains Mono, monospace" font-weight="500" font-size="18" fill="#8ACBD5">${c.stat}</text>
  <text x="1080" y="477" text-anchor="end" font-family="Inter, sans-serif" font-weight="600" font-size="16" fill="#E5BE72" fill-opacity="0.9">BUILDNEST DEMO</text>
</svg>`;
  fs.writeFileSync(path.join(outDir, c.name), coverSvg);

  const logoSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
  <defs>
    <linearGradient id="lg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#263B50"/>
      <stop offset="100%" stop-color="#17283B"/>
    </linearGradient>
  </defs>
  <rect width="120" height="120" rx="26" fill="url(#lg)" stroke="#358BA6" stroke-width="2.5"/>
  <text x="60" y="73" text-anchor="middle" font-family="Plus Jakarta Sans, Inter, sans-serif" font-weight="800" font-size="40" fill="#F7FAFC">${c.code}</text>
</svg>`;
  fs.writeFileSync(path.join(outDir, c.logo), logoSvg);
}

console.log('Regenerated Deep Navy + Teal + Gold demo SVG assets in public/demo');
