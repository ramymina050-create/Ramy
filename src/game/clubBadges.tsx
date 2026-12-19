import React from 'react';

interface ClubBadgeProps {
  clubId?: string;
  clubName?: string;
  primaryHex?: string;
  trimHex?: string;
  size?: number;
  className?: string;
}

export const PremierLeagueBadge: React.FC<{ size?: number; className?: string }> = ({
  size = 36,
  className = '',
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 64 64"
    className={`shrink-0 select-none drop-shadow ${className}`}
    aria-label="الدوري المصري الممتاز"
  >
    <defs>
      <linearGradient id="eplGreen" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#059669" />
        <stop offset="55%" stopColor="#065f46" />
        <stop offset="100%" stopColor="#022c22" />
      </linearGradient>
      <linearGradient id="eplGold" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#fef08a" />
        <stop offset="50%" stopColor="#f59e0b" />
        <stop offset="100%" stopColor="#b45309" />
      </linearGradient>
    </defs>
    <path
      d="M12 8 H52 V30 C52 46 32 58 32 58 C32 58 12 46 12 30 Z"
      fill="url(#eplGreen)"
      stroke="url(#eplGold)"
      strokeWidth="3.5"
    />
    <path d="M18 14 H46 L42 21 H22 Z" fill="url(#eplGold)" />
    <circle cx="32" cy="34" r="11" fill="#ffffff" stroke="url(#eplGold)" strokeWidth="2.5" />
    <polygon points="32,26 35,31 40,32 36,36 37,41 32,38 27,41 28,36 24,32 29,31" fill="#065f46" />
    <text x="32" y="51" fontSize="6.5" fontWeight="900" fill="#fef08a" textAnchor="middle" fontFamily="Arial, sans-serif">
      EPL
    </text>
  </svg>
);

export const ClubBadge: React.FC<ClubBadgeProps> = ({
  clubId = '',
  clubName = '',
  primaryHex = '#dc2626',
  trimHex = '#ffffff',
  size = 28,
  className = '',
}) => {
  const id = clubId.toLowerCase();
  const nm = clubName.toLowerCase();
  const cls = `shrink-0 select-none drop-shadow ${className}`;

  // 1. Al Ahly (الأهلي) - Red shield, Golden eagle, Stars, الأهلي, 1907
  if (id.includes('ahly') || nm.includes('الأهلي') || nm.includes('ahly')) {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" className={cls} aria-label="النادي الأهلي">
        <defs>
          <linearGradient id="ahlyRed" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ef4444" />
            <stop offset="50%" stopColor="#c8102e" />
            <stop offset="100%" stopColor="#7f1d1d" />
          </linearGradient>
        </defs>
        <g fill="#facc15" stroke="#92400e" strokeWidth="0.6">
          <polygon points="20,4 21.5,8 25.5,8 22.3,10.5 23.5,14.5 20,12 16.5,14.5 17.7,10.5 14.5,8 18.5,8" />
          <polygon points="32,1 33.8,6 39,6 34.8,9 36.2,14 32,11 27.8,14 29.2,9 25,6 30.2,6" />
          <polygon points="44,4 45.5,8 49.5,8 46.3,10.5 47.5,14.5 44,12 40.5,14.5 41.7,10.5 38.5,8 42.5,8" />
        </g>
        <path d="M12 15 H52 V34 C52 48 32 59 32 59 C32 59 12 48 12 34 Z" fill="url(#ahlyRed)" stroke="#facc15" strokeWidth="3" />
        <rect x="16" y="19" width="32" height="8" rx="1.5" fill="#7f1d1d" />
        <text x="32" y="25.5" fontSize="6.8" fontWeight="900" fill="#fde047" textAnchor="middle" fontFamily="Cairo, sans-serif">
          الأهلي
        </text>
        {/* Golden Eagle */}
        <path
          d="M32 29 L45 34 L39 38 L42 44 L36 41 L32 47 L28 41 L22 44 L25 38 L19 34 Z"
          fill="#facc15"
          stroke="#78350f"
          strokeWidth="0.9"
        />
        <text x="32" y="54.5" fontSize="6.5" fontWeight="900" fill="#ffffff" textAnchor="middle" fontFamily="Arial, sans-serif">
          1907
        </text>
      </svg>
    );
  }

  // 2. Zamalek (الزمالك) - White shield, two red stripes, archer figure, نادي الزمالك, 1911
  if (id.includes('zamalek') || nm.includes('الزمالك') || nm.includes('zamalek')) {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" className={cls} aria-label="نادي الزمالك">
        <path d="M11 8 H53 V33 C53 47 32 59 32 59 C32 59 11 47 11 33 Z" fill="#ffffff" stroke="#dc2626" strokeWidth="3.5" />
        <rect x="14" y="25" width="36" height="4.5" fill="#dc2626" />
        <rect x="14" y="34" width="36" height="4.5" fill="#dc2626" />
        {/* Stylized Archer */}
        <circle cx="32" cy="18" r="3" fill="#111827" />
        <path d="M27 21 C34 17 41 21 41 31" fill="none" stroke="#111827" strokeWidth="2.4" strokeLinecap="round" />
        <line x1="25" y1="30" x2="43" y2="17" stroke="#111827" strokeWidth="2" strokeLinecap="round" />
        <polygon points="43,17 38,17.5 40.5,21.5" fill="#111827" />
        <text x="32" y="45.5" fontSize="5.4" fontWeight="900" fill="#dc2626" textAnchor="middle" fontFamily="Cairo, sans-serif">
          نادي الزمالك
        </text>
        <text x="32" y="53" fontSize="6" fontWeight="900" fill="#111827" textAnchor="middle" fontFamily="Arial, sans-serif">
          1911
        </text>
      </svg>
    );
  }

  // 3. Pyramids FC (بيراميدز)
  if (id.includes('pyramids') || nm.includes('بيراميدز') || nm.includes('pyramids')) {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" className={cls} aria-label="بيراميدز">
        <path d="M12 8 H52 V32 C52 47 32 59 32 59 C32 59 12 47 12 32 Z" fill="#0f2b6d" stroke="#38bdf8" strokeWidth="3.2" />
        <polygon points="32,16 50,43 14,43" fill="#38bdf8" />
        <polygon points="32,16 50,43 32,43" fill="#0284c7" />
        <polygon points="22,28 32,43 14,43" fill="#7dd3fc" opacity="0.7" />
        <text x="32" y="51.5" fontSize="5.2" fontWeight="900" fill="#e0f2fe" textAnchor="middle" fontFamily="Arial, sans-serif">
          PYRAMIDS FC
        </text>
      </svg>
    );
  }

  // 4. Ismaily (الإسماعيلي)
  if (id.includes('ismaily') || nm.includes('الإسماعيلي') || nm.includes('الدراويش')) {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" className={cls} aria-label="الإسماعيلي">
        <path d="M12 8 H52 V32 C52 47 32 59 32 59 C32 59 12 47 12 32 Z" fill="#facc15" stroke="#1d4ed8" strokeWidth="3.5" />
        <rect x="15" y="23" width="34" height="12" fill="#1d4ed8" rx="1" />
        <text x="32" y="31.5" fontSize="6.5" fontWeight="900" fill="#fde047" textAnchor="middle" fontFamily="Cairo, sans-serif">
          الإسماعيلي
        </text>
        <text x="32" y="19" fontSize="6" fontWeight="900" fill="#1e3a8a" textAnchor="middle" fontFamily="Arial, sans-serif">
          ISC
        </text>
        <text x="32" y="48" fontSize="7.5" fontWeight="900" fill="#1e3a8a" textAnchor="middle" fontFamily="Arial, sans-serif">
          1924
        </text>
      </svg>
    );
  }

  // 5. Al Masry (المصري)
  if (id.includes('masry') || nm.includes('المصري')) {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" className={cls} aria-label="المصري البورسعيدي">
        <path d="M12 8 H52 V33 C52 47 32 59 32 59 C32 59 12 47 12 33 Z" fill="#15803d" stroke="#ffffff" strokeWidth="3.2" />
        <path d="M32 16 L46 28 L39 32 L32 42 L25 32 L18 28 Z" fill="#ffffff" />
        <text x="32" y="31" fontSize="6.2" fontWeight="900" fill="#14532d" textAnchor="middle" fontFamily="Cairo, sans-serif">
          المصري
        </text>
        <text x="32" y="51" fontSize="6.8" fontWeight="900" fill="#dcfce7" textAnchor="middle" fontFamily="Arial, sans-serif">
          1920
        </text>
      </svg>
    );
  }

  // 6. Smouha (سموحة)
  if (id.includes('smouha') || nm.includes('سموحة')) {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" className={cls} aria-label="سموحة">
        <circle cx="32" cy="32" r="26" fill="#0284c7" stroke="#e0f2fe" strokeWidth="3.5" />
        <path d="M10 34 Q22 20 32 34 T54 34" fill="none" stroke="#ffffff" strokeWidth="4.5" strokeLinecap="round" />
        <path d="M14 43 Q24 34 32 43 T50 43" fill="none" stroke="#7dd3fc" strokeWidth="3" strokeLinecap="round" />
        <text x="32" y="24" fontSize="6.8" fontWeight="900" fill="#ffffff" textAnchor="middle" fontFamily="Cairo, sans-serif">
          سموحة
        </text>
      </svg>
    );
  }

  // 7. ENPPI (إنبي)
  if (id.includes('enppi') || nm.includes('إنبي')) {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" className={cls} aria-label="إنبي">
        <path d="M12 8 H52 V32 C52 47 32 59 32 59 C32 59 12 47 12 32 Z" fill="#1d4ed8" stroke="#f97316" strokeWidth="3.5" />
        <rect x="15" y="24" width="34" height="14" fill="#f97316" rx="1.5" />
        <text x="32" y="33.5" fontSize="8" fontWeight="900" fill="#ffffff" textAnchor="middle" fontFamily="Arial, sans-serif">
          ENPPI
        </text>
        <text x="32" y="49" fontSize="6.2" fontWeight="900" fill="#fde68a" textAnchor="middle" fontFamily="Arial, sans-serif">
          SC
        </text>
      </svg>
    );
  }

  // 7b. Ceramica Cleopatra (سيراميكا كليوباترا) - Red + Gold
  if (id.includes('ceramica') || nm.includes('سيراميكا')) {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" className={cls} aria-label="سيراميكا كليوباترا">
        <path d="M12 8 H52 V32 C52 47 32 59 32 59 C32 59 12 47 12 32 Z" fill="#991b1b" stroke="#facc15" strokeWidth="3.2" />
        <polygon points="32,16 42,30 32,42 22,30" fill="#facc15" />
        <circle cx="32" cy="29" r="5" fill="#991b1b" />
        <text x="32" y="51" fontSize="5.4" fontWeight="900" fill="#fef08a" textAnchor="middle" fontFamily="Cairo, sans-serif">
          سيراميكا
        </text>
      </svg>
    );
  }

  // 7c. Al Ittihad Alexandria (الاتحاد السكندري) - Green + White
  if (id.includes('ittihad') || nm.includes('الاتحاد')) {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" className={cls} aria-label="الاتحاد السكندري">
        <path d="M12 8 H52 V32 C52 47 32 59 32 59 C32 59 12 47 12 32 Z" fill="#166534" stroke="#ffffff" strokeWidth="3.2" />
        <rect x="20" y="13" width="6" height="39" fill="#ffffff" opacity="0.22" />
        <rect x="38" y="13" width="6" height="39" fill="#ffffff" opacity="0.22" />
        <text x="32" y="30" fontSize="6.5" fontWeight="900" fill="#ffffff" textAnchor="middle" fontFamily="Cairo, sans-serif">
          الاتحاد
        </text>
        <text x="32" y="47" fontSize="6.5" fontWeight="900" fill="#dcfce7" textAnchor="middle" fontFamily="Arial, sans-serif">
          1914
        </text>
      </svg>
    );
  }

  // 7d. National Bank of Egypt (البنك الأهلي) - Green + Orange/Gold
  if (id.includes('bank') || nm.includes('البنك')) {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" className={cls} aria-label="البنك الأهلي المصري">
        <path d="M12 8 H52 V32 C52 47 32 59 32 59 C32 59 12 47 12 32 Z" fill="#14532d" stroke="#f97316" strokeWidth="3.4" />
        <polygon points="32,15 47,26 17,26" fill="#facc15" />
        <rect x="20" y="28" width="5" height="12" fill="#ffffff" />
        <rect x="29.5" y="28" width="5" height="12" fill="#ffffff" />
        <rect x="39" y="28" width="5" height="12" fill="#ffffff" />
        <text x="32" y="51" fontSize="6" fontWeight="900" fill="#fed7aa" textAnchor="middle" fontFamily="Arial, sans-serif">
          NBE SC
        </text>
      </svg>
    );
  }

  // 7e. Modern Sport (مودرن سبورت) - White + Red/Black
  if (id.includes('modern') || nm.includes('مودرن')) {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" className={cls} aria-label="مودرن سبورت">
        <path d="M12 8 H52 V32 C52 47 32 59 32 59 C32 59 12 47 12 32 Z" fill="#f8fafc" stroke="#111827" strokeWidth="3.2" />
        <path d="M18 40 L24 18 L32 32 L40 18 L46 40" fill="none" stroke="#dc2626" strokeWidth="4.2" strokeLinejoin="round" />
        <text x="32" y="51" fontSize="5.6" fontWeight="900" fill="#111827" textAnchor="middle" fontFamily="Arial, sans-serif">
          MODERN
        </text>
      </svg>
    );
  }

  // 7f. Petrojet (بتروجيت) - Red + Blue flame
  if (id.includes('petrojet') || nm.includes('بتروجيت')) {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" className={cls} aria-label="بتروجيت">
        <path d="M12 8 H52 V32 C52 47 32 59 32 59 C32 59 12 47 12 32 Z" fill="#be123c" stroke="#38bdf8" strokeWidth="3.2" />
        <path d="M32 15 C40 24 41 33 32 41 C23 33 24 24 32 15 Z" fill="#38bdf8" />
        <path d="M32 23 C36 28 36 33 32 38 C28 33 28 28 32 23 Z" fill="#facc15" />
        <text x="32" y="51" fontSize="5.6" fontWeight="900" fill="#ffffff" textAnchor="middle" fontFamily="Cairo, sans-serif">
          بتروجيت
        </text>
      </svg>
    );
  }

  // 7g. Ghazl El Mahalla (غزل المحلة) - Sky Blue + White
  if (id.includes('mahalla') || nm.includes('المحلة')) {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" className={cls} aria-label="غزل المحلة">
        <circle cx="32" cy="32" r="26" fill="#0ea5e9" stroke="#ffffff" strokeWidth="3.5" />
        <rect x="14" y="25" width="36" height="14" rx="2" fill="#0369a1" />
        <text x="32" y="34" fontSize="6.4" fontWeight="900" fill="#ffffff" textAnchor="middle" fontFamily="Cairo, sans-serif">
          المحلة
        </text>
        <text x="32" y="48" fontSize="6" fontWeight="900" fill="#e0f2fe" textAnchor="middle" fontFamily="Arial, sans-serif">
          1936
        </text>
      </svg>
    );
  }

  // 7h. El Gouna (الجونة) - Black + Yellow/Gold
  if (id.includes('gouna') || nm.includes('الجونة')) {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" className={cls} aria-label="الجونة">
        <path d="M12 8 H52 V32 C52 47 32 59 32 59 C32 59 12 47 12 32 Z" fill="#facc15" stroke="#0f172a" strokeWidth="3.5" />
        <circle cx="32" cy="27" r="10" fill="#0f172a" />
        <text x="32" y="30" fontSize="8" fontWeight="900" fill="#facc15" textAnchor="middle" fontFamily="Arial, sans-serif">
          EG
        </text>
        <text x="32" y="49" fontSize="6.4" fontWeight="900" fill="#0f172a" textAnchor="middle" fontFamily="Cairo, sans-serif">
          الجونة
        </text>
      </svg>
    );
  }

  // 7i. Tala'ea El Gaish (طلائع الجيش) - Red + Black
  if (id.includes('talaea') || nm.includes('طلائع') || nm.includes('الجيش')) {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" className={cls} aria-label="طلائع الجيش">
        <path d="M12 8 H52 V32 C52 47 32 59 32 59 C32 59 12 47 12 32 Z" fill="#b91c1c" stroke="#111827" strokeWidth="3.5" />
        <polygon points="32,16 35,25 45,25 37,31 40,40 32,34 24,40 27,31 19,25 29,25" fill="#facc15" />
        <text x="32" y="51" fontSize="5.4" fontWeight="900" fill="#ffffff" textAnchor="middle" fontFamily="Cairo, sans-serif">
          الطلائع
        </text>
      </svg>
    );
  }

  // 7j. Haras El Hodoud (حرس الحدود) - Red + White/Black
  if (id.includes('haras') || nm.includes('حرس الحدود')) {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" className={cls} aria-label="حرس الحدود">
        <path d="M12 8 H52 V32 C52 47 32 59 32 59 C32 59 12 47 12 32 Z" fill="#991b1b" stroke="#f8fafc" strokeWidth="3.2" />
        <path d="M22 20 H42 V32 C42 39 32 44 32 44 C32 44 22 39 22 32 Z" fill="#111827" stroke="#facc15" strokeWidth="1.5" />
        <text x="32" y="34" fontSize="6" fontWeight="900" fill="#facc15" textAnchor="middle" fontFamily="Cairo, sans-serif">
          الحرس
        </text>
        <text x="32" y="52" fontSize="5.4" fontWeight="900" fill="#ffffff" textAnchor="middle" fontFamily="Arial, sans-serif">
          1932
        </text>
      </svg>
    );
  }

  // 7k. ZED FC (زد إف سي) - Black + Gold/Green
  if (id.includes('zed') || nm.includes('زد')) {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" className={cls} aria-label="زد إف سي">
        <path d="M12 8 H52 V32 C52 47 32 59 32 59 C32 59 12 47 12 32 Z" fill="#111827" stroke="#a3e635" strokeWidth="3.2" />
        <text x="32" y="37" fontSize="22" fontWeight="900" fill="#a3e635" textAnchor="middle" fontFamily="Arial, sans-serif">
          Z
        </text>
        <text x="32" y="50" fontSize="6" fontWeight="900" fill="#ffffff" textAnchor="middle" fontFamily="Arial, sans-serif">
          ZED FC
        </text>
      </svg>
    );
  }

  // 7l. Pharco FC (فاركو) - Orange + Dark Navy
  if (id.includes('pharco') || nm.includes('فاركو')) {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" className={cls} aria-label="فاركو">
        <path d="M12 8 H52 V32 C52 47 32 59 32 59 C32 59 12 47 12 32 Z" fill="#ea580c" stroke="#ffffff" strokeWidth="3.2" />
        <circle cx="32" cy="27" r="9.5" fill="#0f172a" />
        <text x="32" y="30" fontSize="7" fontWeight="900" fill="#fdba74" textAnchor="middle" fontFamily="Arial, sans-serif">
          PFC
        </text>
        <text x="32" y="49" fontSize="6.4" fontWeight="900" fill="#ffffff" textAnchor="middle" fontFamily="Cairo, sans-serif">
          فاركو
        </text>
      </svg>
    );
  }

  // 7m. Kahraba Ismailia (كهرباء الإسماعيلية) - Yellow + Blue lightning bolt
  if (id.includes('kahraba') || nm.includes('كهرباء')) {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" className={cls} aria-label="كهرباء الإسماعيلية">
        <path d="M12 8 H52 V32 C52 47 32 59 32 59 C32 59 12 47 12 32 Z" fill="#facc15" stroke="#1e3a8a" strokeWidth="3.2" />
        <polygon points="36,14 23,31 32,31 28,45 42,27 33,27" fill="#1e3a8a" />
        <text x="32" y="53" fontSize="5.4" fontWeight="900" fill="#1e3a8a" textAnchor="middle" fontFamily="Cairo, sans-serif">
          كهرباء
        </text>
      </svg>
    );
  }

  // 7n. Al Mokawloon (المقاولون العرب) - Yellow + Black
  if (id.includes('mokawloon') || nm.includes('المقاولون')) {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" className={cls} aria-label="المقاولون العرب">
        <path d="M12 8 H52 V32 C52 47 32 59 32 59 C32 59 12 47 12 32 Z" fill="#eab308" stroke="#111827" strokeWidth="3.5" />
        <rect x="14" y="21" width="36" height="8" fill="#111827" />
        <rect x="14" y="34" width="36" height="5" fill="#111827" />
        <text x="32" y="27.5" fontSize="5.2" fontWeight="900" fill="#fde047" textAnchor="middle" fontFamily="Cairo, sans-serif">
          المقاولون
        </text>
        <text x="32" y="50" fontSize="6.4" fontWeight="900" fill="#111827" textAnchor="middle" fontFamily="Arial, sans-serif">
          1973
        </text>
      </svg>
    );
  }

  // 7o. Wadi Degla (وادي دجلة) - Yellow + Black stripes
  if (id.includes('degla') || id.includes('wadi') || nm.includes('دجلة')) {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" className={cls} aria-label="وادي دجلة">
        <circle cx="32" cy="32" r="26" fill="#f59e0b" stroke="#111827" strokeWidth="4" />
        <polygon points="18,41 25,20 32,33 39,20 46,41" fill="none" stroke="#111827" strokeWidth="3.5" strokeLinejoin="round" />
        <text x="32" y="49" fontSize="5.6" fontWeight="900" fill="#111827" textAnchor="middle" fontFamily="Cairo, sans-serif">
          دجلة
        </text>
      </svg>
    );
  }

  // 8. Real Madrid (ريال مدريد)
  if (id.includes('real') || nm.includes('ريال مدريد')) {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" className={cls} aria-label="Real Madrid">
        <path d="M20 15 L26 6 L32 13 L38 6 L44 15 Z" fill="#f59e0b" stroke="#92400e" strokeWidth="1.2" />
        <circle cx="32" cy="36" r="21" fill="#ffffff" stroke="#f59e0b" strokeWidth="4" />
        <line x1="18" y1="49" x2="46" y2="23" stroke="#1d4ed8" strokeWidth="6" />
        <text x="32" y="40" fontSize="11" fontWeight="900" fill="#1e3a8a" textAnchor="middle" fontFamily="Georgia, serif">
          RMCF
        </text>
      </svg>
    );
  }

  // 9. Barcelona (برشلونة)
  if (id.includes('barcelona') || nm.includes('برشلونة')) {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" className={cls} aria-label="FC Barcelona">
        <path d="M12 10 H52 V34 C52 48 32 58 32 58 C32 58 12 48 12 34 Z" fill="#1e3a8a" stroke="#facc15" strokeWidth="3.2" />
        <rect x="15" y="13" width="16" height="16" fill="#dc2626" />
        <rect x="21" y="13" width="4" height="16" fill="#ffffff" />
        <rect x="15" y="19" width="16" height="4" fill="#ffffff" />
        <rect x="33" y="13" width="16" height="16" fill="#facc15" />
        <rect x="36" y="13" width="3" height="16" fill="#dc2626" />
        <rect x="43" y="13" width="3" height="16" fill="#dc2626" />
        <rect x="14" y="29" width="36" height="9" fill="#facc15" />
        <text x="32" y="36" fontSize="7.2" fontWeight="900" fill="#111827" textAnchor="middle" fontFamily="Arial, sans-serif">
          FCB
        </text>
        <rect x="28" y="39" width="8" height="16" fill="#dc2626" />
      </svg>
    );
  }

  // 10. Liverpool (ليفربول)
  if (id.includes('liverpool') || nm.includes('ليفربول')) {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" className={cls} aria-label="Liverpool FC">
        <path d="M12 8 H52 V32 C52 47 32 59 32 59 C32 59 12 47 12 32 Z" fill="#b91c1c" stroke="#fde047" strokeWidth="3" />
        <path d="M31 18 C38 20 40 28 36 37 L40 43 L27 43 L29 36 C24 31 24 23 31 18 Z" fill="#fde047" />
        <text x="32" y="53" fontSize="7.5" fontWeight="900" fill="#ffffff" textAnchor="middle" fontFamily="Arial, sans-serif">
          LFC
        </text>
      </svg>
    );
  }

  // 11. Man City (مانشستر سيتي)
  if (id.includes('city') || nm.includes('مانشستر سيتي')) {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" className={cls} aria-label="Manchester City">
        <circle cx="32" cy="32" r="26" fill="#38bdf8" stroke="#ffffff" strokeWidth="3.5" />
        <circle cx="32" cy="32" r="18" fill="none" stroke="#1e3a8a" strokeWidth="1.8" />
        <path d="M22 24 H42 V36 C42 43 32 48 32 48 C32 48 22 43 22 36 Z" fill="#0284c7" stroke="#facc15" strokeWidth="1.5" />
        <polygon points="26,33 38,33 36,39 28,39" fill="#facc15" />
        <text x="32" y="16" fontSize="5.5" fontWeight="900" fill="#1e3a8a" textAnchor="middle" fontFamily="Arial, sans-serif">
          MCFC
        </text>
      </svg>
    );
  }

  // Egypt National Team
  if (id.includes('egypt') || nm.includes('منتخب مصر') || nm === 'مصر') {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" className={cls} aria-label="منتخب مصر">
        <path d="M12 8 H52 V32 C52 47 32 59 32 59 C32 59 12 47 12 32 Z" fill="#dc2626" stroke="#facc15" strokeWidth="3" />
        <rect x="15" y="25" width="34" height="12" fill="#ffffff" />
        <rect x="17" y="37" width="30" height="12" fill="#111827" />
        <circle cx="32" cy="31" r="5" fill="#f59e0b" />
        <text x="32" y="20" fontSize="6.8" fontWeight="900" fill="#fde047" textAnchor="middle" fontFamily="Cairo, sans-serif">
          مصر
        </text>
      </svg>
    );
  }

  // Default authentic club shield with club colors & monogram
  const shortText = (clubName || '').replace(/^نادي\s+|^النادي\s+/g, '').slice(0, 5) || 'FC';
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" className={cls} aria-label={clubName || 'Club'}>
      <path
        d="M12 8 H52 V33 C52 47 32 59 32 59 C32 59 12 47 12 33 Z"
        fill={primaryHex}
        stroke={trimHex || '#facc15'}
        strokeWidth="3.2"
      />
      <circle cx="32" cy="27" r="9" fill="#ffffff" opacity="0.92" />
      <polygon points="32,20 34,24 38,25 35,28 36,32 32,30 28,32 29,28 26,25 30,24" fill={primaryHex} />
      <text x="32" y="48" fontSize="6.2" fontWeight="900" fill={trimHex || '#ffffff'} textAnchor="middle" fontFamily="Cairo, sans-serif">
        {shortText}
      </text>
    </svg>
  );
};
