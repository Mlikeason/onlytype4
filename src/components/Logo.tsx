import React, { useId } from 'react';

interface LogoProps {
  className?: string;
  size?: number;
  variant?: 'mono' | 'gold-glow';
}

/**
 * OnlyType geometric mark:
 * 7 staggered circles (4 top row, 3 bottom row) evoking vintage typewriter keys.
 * Supports monochrome hairline ('mono') and luminous golden orb ('gold-glow').
 */
export const OnlyTypeLogo: React.FC<LogoProps> = ({
  className = '',
  size = 40,
  variant = 'mono',
}) => {
  const uid = useId().replace(/:/g, '');

  if (variant === 'gold-glow') {
    const height = Math.round((size * 58) / 88);
    const heroGrad = `otHero-${uid}`;
    const orbAGrad = `otOrbA-${uid}`;
    const orbBGrad = `otOrbB-${uid}`;
    const orbCGrad = `otOrbC-${uid}`;
    const heroGlow = `otHeroGlow-${uid}`;
    const softGlow = `otSoftGlow-${uid}`;

    return (
      <svg
        width={size}
        height={height}
        viewBox="0 0 88 58"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={className}
        aria-hidden="true"
      >
        <defs>
          <radialGradient id={heroGrad} cx="50%" cy="50%" r="52%">
            <stop offset="0%" stopColor="#fffce8" />
            <stop offset="58%" stopColor="#ffe07d" />
            <stop offset="100%" stopColor="#f5ba4a" />
          </radialGradient>
          <radialGradient id={orbAGrad} cx="50%" cy="50%" r="55%">
            <stop offset="0%" stopColor="#f5cc70" />
            <stop offset="100%" stopColor="#cf8d28" />
          </radialGradient>
          <radialGradient id={orbBGrad} cx="50%" cy="50%" r="55%">
            <stop offset="0%" stopColor="#dfac4d" />
            <stop offset="100%" stopColor="#ae701c" />
          </radialGradient>
          <radialGradient id={orbCGrad} cx="50%" cy="50%" r="55%">
            <stop offset="0%" stopColor="#c58d35" />
            <stop offset="100%" stopColor="#8f5916" />
          </radialGradient>
          <filter id={heroGlow} x="-120%" y="-120%" width="340%" height="340%">
            <feGaussianBlur in="SourceGraphic" stdDeviation="4.5" result="blurWide" />
            <feGaussianBlur in="SourceGraphic" stdDeviation="1.6" result="blurTight" />
            <feMerge>
              <feMergeNode in="blurWide" />
              <feMergeNode in="blurTight" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <filter id={softGlow} x="-80%" y="-80%" width="260%" height="260%">
            <feGaussianBlur in="SourceGraphic" stdDeviation="2.4" result="blur" />
            <feColorMatrix
              in="blur"
              type="matrix"
              values="1 0 0 0 0  0 0.84 0 0 0  0 0 0.45 0 0  0 0 0 0.48 0"
              result="warmBlur"
            />
            <feMerge>
              <feMergeNode in="warmBlur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        <g filter={`url(#${softGlow})`}>
          <circle cx="21.5" cy="22" r="5" fill={`url(#${orbBGrad})`} />
          <circle cx="36.5" cy="22" r="5" fill={`url(#${orbAGrad})`} />
          <circle cx="51.5" cy="22" r="5" fill={`url(#${orbBGrad})`} />
          <circle cx="66.5" cy="22" r="5" fill={`url(#${orbCGrad})`} />
          <circle cx="29" cy="35.2" r="5" fill={`url(#${orbCGrad})`} />
          <circle cx="59" cy="35.2" r="5" fill={`url(#${orbAGrad})`} />
        </g>
        <circle
          cx="44"
          cy="35.2"
          r="5"
          fill={`url(#${heroGrad})`}
          filter={`url(#${heroGlow})`}
        />
      </svg>
    );
  }

  const height = Math.round((size * 40) / 64);
  return (
    <svg
      width={size}
      height={height}
      viewBox="0 0 64 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <g stroke="currentColor" strokeWidth="1.65">
        <circle cx="11" cy="14" r="4.6" />
        <circle cx="25" cy="14" r="4.6" />
        <circle cx="39" cy="14" r="4.6" />
        <circle cx="53" cy="14" r="4.6" />
        <circle cx="18" cy="26.2" r="4.6" />
        <circle cx="32" cy="26.2" r="4.6" />
        <circle cx="46" cy="26.2" r="4.6" />
      </g>
    </svg>
  );
};
