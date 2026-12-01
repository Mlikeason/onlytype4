import React from 'react';

interface LogoProps {
  className?: string;
  size?: number;
}

/**
 * OnlyType minimal pale geometric mark:
 * 4 slender vertical lines crossed cleanly by 1 slender horizontal line.
 */
export const OnlyTypeLogo: React.FC<LogoProps> = ({ className = '', size = 40 }) => {
  const height = Math.round((size * 56) / 64);
  return (
    <svg
      width={size}
      height={height}
      viewBox="0 0 64 56"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <g
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      >
        <line x1="16" y1="10" x2="16" y2="46" />
        <line x1="26.67" y1="10" x2="26.67" y2="46" />
        <line x1="37.33" y1="10" x2="37.33" y2="46" />
        <line x1="48" y1="10" x2="48" y2="46" />
        <line x1="7" y1="28" x2="57" y2="28" />
      </g>
    </svg>
  );
};

interface WordmarkProps {
  className?: string;
  logoSize?: number;
  orientation?: 'horizontal' | 'vertical';
}

export const OnlyTypeWordmark: React.FC<WordmarkProps> = ({
  className = '',
  logoSize = 28,
  orientation = 'horizontal',
}) => {
  return (
    <div
      className={`onlytype-wordmark onlytype-wordmark--${orientation} ${className}`}
    >
      <OnlyTypeLogo size={logoSize} className="onlytype-logo-mark" />
      <span className="onlytype-brand-name">OnlyType</span>
    </div>
  );
};
