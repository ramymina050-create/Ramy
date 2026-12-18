import React from 'react';

interface ClubBadgeProps {
  clubId?: string;
  clubName?: string;
  size?: number;
  className?: string;
}

export const ClubBadge: React.FC<ClubBadgeProps> = ({ clubId = '', clubName = '', size = 32, className = '' }) => {
  const id = clubId.toLowerCase();
  const name = clubName.toLowerCase();

  // Al Ahly
  if (id.includes('ahly') || name.includes('الأهلي') || name.includes('اهلي')) {
    return (
      <svg width={size} height={size} viewBox="0 0 100 100" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M50 5 L90 20 L90 60 C90 80 50 95 50 95 C50 95 10 80 10 60 L10 20 Z" fill="#c81e2b" stroke="#facc15" strokeWidth="4" />
        <path d="M50 12 L82 24 L82 58 C82 74 50 87 50 87 C50 87 18 74 18 58 L18 24 Z" fill="#991b1b" stroke="#facc15" strokeWidth="2" />
        <path d="M50 25 C55 30 60 30 58 38 C63 35 68 40 65 45 C60 48 55 45 50 50 C45 45 40 48 35 45 C32 40 37 35 42 38 C40 30 45 25 50 25 Z" fill="#facc15" />
        <circle cx="50" cy="40" r="8" fill="#facc15" />
        <text x="50" y="68" fill="#ffffff" fontSize="11" fontWeight="bold" textAnchor="middle">الأهلي</text>
        <text x="50" y="80" fill="#facc15" fontSize="9" fontWeight="bold" textAnchor="middle">1907</text>
        <polygon points="50,15 52,20 57,20 53,23 55,28 50,25 45,28 47,23 43,20 48,20" fill="#facc15" transform="scale(0.5) translate(50, 2)" />
      </svg>
    );
  }

  // Zamalek
  if (id.includes('zamalek') || name.includes('الزمالك')) {
    return (
      <svg width={size} height={size} viewBox="0 0 100 100" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect x="15" y="10" width="70" height="80" rx="8" fill="#ffffff" stroke="#dc2626" strokeWidth="6" />
        <rect x="15" y="38" width="70" height="24" fill="#dc2626" />
        <path d="M30 50 L70 50 M60 40 L70 50 L60 60" stroke="#ffffff" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="50" cy="50" r="12" fill="#ffffff" stroke="#dc2626" strokeWidth="3" />
        <text x="50" y="30" fill="#1e293b" fontSize="10" fontWeight="bold" textAnchor="middle">الزمالك</text>
        <text x="50" y="82" fill="#1e293b" fontSize="9" fontWeight="bold" textAnchor="middle">1911</text>
      </svg>
    );
  }

  // Pyramids
  if (id.includes('pyramids') || name.includes('بيراميدز')) {
    return (
      <svg width={size} height={size} viewBox="0 0 100 100" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M50 10 L90 85 L10 85 Z" fill="#1d4ed8" stroke="#38bdf8" strokeWidth="4" />
        <path d="M50 25 L75 75 L25 75 Z" fill="#38bdf8" />
        <polygon points="50,35 53,45 60,45 55,49 57,55 50,52 43,55 45,49 40,45 47,45" fill="#ffffff" />
        <text x="50" y="94" fill="#1d4ed8" fontSize="9" fontWeight="bold" textAnchor="middle">PYRAMIDS</text>
      </svg>
    );
  }

  // Ismaily
  if (id.includes('ismaily') || name.includes('الإسماعيلي') || name.includes('الدراويش')) {
    return (
      <svg width={size} height={size} viewBox="0 0 100 100" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M50 8 L92 25 L92 65 C92 85 50 96 50 96 C50 96 8 85 8 65 L8 25 Z" fill="#eab308" stroke="#1d4ed8" strokeWidth="5" />
        <path d="M50 15 L82 30 L82 60 C82 76 50 88 50 88 C50 88 18 76 18 60 L18 30 Z" fill="#1e40af" />
        <circle cx="50" cy="50" r="18" fill="#eab308" />
        <text x="50" y="46" fill="#111827" fontSize="9" fontWeight="bold" textAnchor="middle">الإسماعيلي</text>
        <text x="50" y="58" fill="#ffffff" fontSize="9" fontWeight="bold" textAnchor="middle">1924</text>
      </svg>
    );
  }

  // Al Masry
  if (id.includes('masry') || name.includes('المصري')) {
    return (
      <svg width={size} height={size} viewBox="0 0 100 100" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M50 5 L90 20 L90 60 C90 82 50 95 50 95 C50 95 10 82 10 60 L10 20 Z" fill="#15803d" stroke="#ffffff" strokeWidth="4" />
        <circle cx="50" cy="45" r="22" fill="#ffffff" />
        <path d="M38 45 L50 30 L62 45 L50 60 Z" fill="#15803d" />
        <text x="50" y="80" fill="#ffffff" fontSize="9" fontWeight="bold" textAnchor="middle">المصري</text>
      </svg>
    );
  }

  // Smouha
  if (id.includes('smouha') || name.includes('سموحة')) {
    return (
      <svg width={size} height={size} viewBox="0 0 100 100" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
        <circle cx="50" cy="50" r="44" fill="#0284c7" stroke="#ffffff" strokeWidth="5" />
        <path d="M15 60 Q 35 45, 50 60 T 85 60" fill="none" stroke="#ffffff" strokeWidth="6" />
        <path d="M15 72 Q 35 57, 50 72 T 85 72" fill="none" stroke="#93c5fd" strokeWidth="4" />
        <text x="50" y="32" fill="#ffffff" fontSize="11" fontWeight="bold" textAnchor="middle">سموحة</text>
      </svg>
    );
  }

  // ENPPI
  if (id.includes('enppi') || name.includes('إنبي')) {
    return (
      <svg width={size} height={size} viewBox="0 0 100 100" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
        <polygon points="50,6 94,30 94,70 50,94 6,70 6,30" fill="#f97316" stroke="#1e3a8a" strokeWidth="5" />
        <polygon points="50,15 85,35 85,65 50,85 15,65 15,35" fill="#1e3a8a" />
        <text x="50" y="54" fill="#ffffff" fontSize="12" fontWeight="bold" textAnchor="middle">ENPPI</text>
      </svg>
    );
  }

  // Real Madrid
  if (id.includes('real') || name.includes('ريال مدريد') || id.includes('cwc_real')) {
    return (
      <svg width={size} height={size} viewBox="0 0 100 100" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M40 18 L50 8 L60 18 L55 22 L45 22 Z" fill="#fbbf24" />
        <path d="M25 24 L75 24 L85 75 C85 88, 50 94, 50 94 C50 94, 15 88, 15 75 Z" fill="#ffffff" stroke="#fbbf24" strokeWidth="5" />
        <circle cx="50" cy="55" r="22" fill="#3b82f6" />
        <text x="50" y="60" fill="#ffffff" fontSize="11" fontWeight="bold" textAnchor="middle">RMCF</text>
      </svg>
    );
  }

  // Barcelona
  if (id.includes('barcelona') || name.includes('برشلونة')) {
    return (
      <svg width={size} height={size} viewBox="0 0 100 100" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M50 5 L90 15 L90 60 C90 82, 50 95, 50 95 C50 95, 10 82, 10 60 L10 15 Z" fill="#1e3a8a" stroke="#fbbf24" strokeWidth="5" />
        <path d="M30 5 L70 5 L70 95 L30 95 Z" fill="#dc2626" />
        <text x="50" y="55" fill="#fbbf24" fontSize="11" fontWeight="bold" textAnchor="middle">FCB</text>
      </svg>
    );
  }

  // Liverpool
  if (id.includes('liverpool') || name.includes('ليفربول')) {
    return (
      <svg width={size} height={size} viewBox="0 0 100 100" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect x="15" y="10" width="70" height="80" rx="10" fill="#c8102e" stroke="#ffffff" strokeWidth="4" />
        <path d="M50 25 C55 30 60 40 55 55 C60 50 65 52 68 60 C62 65 55 60 50 70 C45 60 38 65 32 60 C35 52 40 50 45 55 C40 40 45 30 50 25 Z" fill="#ffffff" />
        <text x="50" y="84" fill="#ffffff" fontSize="10" fontWeight="bold" textAnchor="middle">LFC</text>
      </svg>
    );
  }

  // Man City / Default
  if (id.includes('city') || name.includes('سيتي') || name.includes('مانشستر')) {
    return (
      <svg width={size} height={size} viewBox="0 0 100 100" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
        <circle cx="50" cy="50" r="44" fill="#38bdf8" stroke="#1e3a8a" strokeWidth="6" />
        <circle cx="50" cy="50" r="32" fill="#1e3a8a" />
        <text x="50" y="54" fill="#ffffff" fontSize="10" fontWeight="bold" textAnchor="middle">MCFC</text>
      </svg>
    );
  }

  // Default fallback badge
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="50" cy="50" r="45" fill="#334155" stroke="#94a3b8" strokeWidth="4" />
      <text x="50" y="55" fill="#ffffff" fontSize="11" fontWeight="bold" textAnchor="middle">
        {name ? name.slice(0, 3).toUpperCase() : 'CFC'}
      </text>
    </svg>
  );
};
