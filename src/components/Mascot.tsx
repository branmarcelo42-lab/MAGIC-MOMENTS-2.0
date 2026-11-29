import { useId, useState } from 'react';
import { useT } from '../i18n/useT';

interface MascotProps {
  size?: number;
  className?: string;
  /** Decorative mascots (e.g. in a heading) should not be announced twice. */
  decorative?: boolean;
}

/**
 * MAGI's original artwork lives at /magi/magi.png (public/magi/magi.png) and is
 * used untouched the moment that file exists. Until then a clearly-marked
 * star-shaped stand-in is drawn: iridescent purple, blue, pink and cyan, big
 * eyes, a friendly smile and a little floating dust — never a redesign of the
 * original character.
 */
export function Mascot({ size = 180, className = '', decorative = false }: MascotProps) {
  const t = useT();
  const [missing, setMissing] = useState(false);
  const uid = useId().replace(/:/g, '');

  if (!missing) {
    return (
      <img
        className={`magi ${className}`}
        src="/magi/magi.png"
        alt={decorative ? '' : t('a11y.magi')}
        width={size}
        height={size}
        onError={() => setMissing(true)}
        draggable={false}
      />
    );
  }

  return (
    <svg
      className={`magi magi--placeholder ${className}`}
      viewBox="0 0 240 240"
      width={size}
      height={size}
      role={decorative ? 'presentation' : 'img'}
      aria-label={decorative ? undefined : t('a11y.magi')}
      aria-hidden={decorative || undefined}
    >
      <defs>
        <radialGradient id={`halo-${uid}`} cx="50%" cy="46%" r="54%">
          <stop offset="0%" stopColor="#FFE9A8" stopOpacity="0.5" />
          <stop offset="62%" stopColor="#C6A6FF" stopOpacity="0.2" />
          <stop offset="100%" stopColor="#C6A6FF" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`body-${uid}`} x1="12%" y1="4%" x2="88%" y2="98%">
          <stop offset="0%" stopColor="#B98CFF" />
          <stop offset="28%" stopColor="#8C7BFF" />
          <stop offset="52%" stopColor="#63C9FF" />
          <stop offset="74%" stopColor="#7DF3E1" />
          <stop offset="100%" stopColor="#FF9ED8" />
        </linearGradient>
        <linearGradient id={`rim-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFD9F2" />
          <stop offset="50%" stopColor="#C9B6FF" />
          <stop offset="100%" stopColor="#8CF0FF" />
        </linearGradient>
        <radialGradient id={`gloss-${uid}`} cx="34%" cy="24%" r="42%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.62" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`cheek-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#FF9EC0" stopOpacity="0.15" />
          <stop offset="50%" stopColor="#FF7FB4" stopOpacity="0.7" />
          <stop offset="100%" stopColor="#FF9EC0" stopOpacity="0.15" />
        </linearGradient>
      </defs>

      <circle cx="120" cy="120" r="116" fill={`url(#halo-${uid})`} />

      {/* Star body: five soft points, iridescent, with a rounded pearl rim. */}
      <path
        d="M120 26 L143 88 L209 96 L159 139 L176 203 L120 167 L64 203 L81 139 L31 96 L97 88 Z"
        fill={`url(#body-${uid})`}
        stroke={`url(#rim-${uid})`}
        strokeWidth="13"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <path
        d="M120 26 L143 88 L209 96 L159 139 L176 203 L120 167 L64 203 L81 139 L31 96 L97 88 Z"
        fill={`url(#gloss-${uid})`}
        opacity="0.55"
      />

      {/* Face */}
      <ellipse cx="96" cy="116" rx="15.5" ry="19.5" fill="#2A1244" opacity="0.92" />
      <ellipse cx="146" cy="116" rx="15.5" ry="19.5" fill="#2A1244" opacity="0.92" />
      <circle cx="96" cy="110" r="7" fill="#FFFDF8" />
      <circle cx="146" cy="110" r="7" fill="#FFFDF8" />
      <circle cx="100" cy="122" r="3.4" fill="#FFFDF8" opacity="0.85" />
      <circle cx="150" cy="122" r="3.4" fill="#FFFDF8" opacity="0.85" />

      <ellipse cx="70" cy="140" rx="13" ry="7" fill={`url(#cheek-${uid})`} />
      <ellipse cx="172" cy="140" rx="13" ry="7" fill={`url(#cheek-${uid})`} />

      <path
        d="M104 141c5 10 26 10 31 0"
        fill="none"
        stroke="#3A1C54"
        strokeWidth="4.4"
        strokeLinecap="round"
      />
      <path d="M111 152c4 3 13 3 17 0" fill="none" stroke="#FF9ED8" strokeWidth="2.6" strokeLinecap="round" opacity="0.8" />

      {/* Little dust motes that drift around MAGI */}
      <g className="magi__dust">
        <path d="M198 58l2.6 7 7 2.6-7 2.6-2.6 7-2.6-7-7-2.6 7-2.6 2.6-7Z" fill="#FFEFC2" opacity="0.95" />
        <circle cx="40" cy="86" r="3.4" fill="#FFF7DE" opacity="0.9" />
        <circle cx="206" cy="142" r="2.8" fill="#B7F5FF" opacity="0.85" />
        <circle cx="54" cy="176" r="2.4" fill="#FFD6F0" opacity="0.8" />
        <path d="M176 190l1.8 4.6 4.6 1.8-4.6 1.8-1.8 4.6-1.8-4.6-4.6-1.8 4.6-1.8 1.8-4.6Z" fill="#FFEFC2" opacity="0.8" />
      </g>
    </svg>
  );
}
