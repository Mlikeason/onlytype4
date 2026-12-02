import React from 'react';

interface IconProps {
  size?: number;
  className?: string;
}

const baseProps = (size: number, className = '') => ({
  width: size,
  height: size,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.25,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  className,
});

export const IconAtmosphere: React.FC<IconProps> = ({ size = 18, className }) => (
  <svg {...baseProps(size, className)}>
    <circle cx="12" cy="12" r="4.5" />
    <path d="M12 2.5v2M12 19.5v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2.5 12h2M19.5 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
  </svg>
);

export const IconTypography: React.FC<IconProps> = ({ size = 18, className }) => (
  <svg {...baseProps(size, className)}>
    <path d="M5 6V4.5h14V6" />
    <path d="M12 4.5v15" />
    <path d="M9 19.5h6" />
  </svg>
);

export const IconAmbientSound: React.FC<IconProps> = ({ size = 18, className }) => (
  <svg {...baseProps(size, className)}>
    <path d="M9 17.5V6.5l10-2v11" />
    <circle cx="6.5" cy="17.5" r="2.5" />
    <circle cx="16.5" cy="15.5" r="2.5" />
  </svg>
);

export const IconTypewriter: React.FC<IconProps> = ({ size = 18, className }) => (
  <svg {...baseProps(size, className)}>
    <rect x="3" y="6" width="18" height="12" rx="2.5" />
    <path d="M7 10h.01M10.33 10h.01M13.67 10h.01M17 10h.01M8.5 14h7" />
  </svg>
);

export const IconFullscreen: React.FC<IconProps & { active?: boolean }> = ({
  size = 18,
  className,
  active,
}) =>
  active ? (
    <svg {...baseProps(size, className)}>
      <path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" />
    </svg>
  ) : (
    <svg {...baseProps(size, className)}>
      <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
    </svg>
  );

export const IconNewDoc: React.FC<IconProps> = ({ size = 18, className }) => (
  <svg {...baseProps(size, className)}>
    <path d="M12 5v14M5 12h14" />
  </svg>
);

export const IconDrafts: React.FC<IconProps> = ({ size = 18, className }) => (
  <svg {...baseProps(size, className)}>
    <path d="M6 4.5h9l4 4v11a1.5 1.5 0 0 1-1.5 1.5h-11.5A1.5 1.5 0 0 1 4.5 19.5V6A1.5 1.5 0 0 1 6 4.5z" />
    <path d="M15 4.5V8.5h4" />
    <path d="M8.5 12.5h7M8.5 16h5" />
  </svg>
);

export const IconExport: React.FC<IconProps> = ({ size = 18, className }) => (
  <svg {...baseProps(size, className)}>
    <path d="M12 15V4.5M8 8.5l4-4 4 4" />
    <path d="M4.5 14.5v4A1.5 1.5 0 0 0 6 20h12a1.5 1.5 0 0 0 1.5-1.5v-4" />
  </svg>
);

export const IconVolume: React.FC<IconProps & { muted?: boolean }> = ({
  size = 15,
  className,
  muted,
}) =>
  muted ? (
    <svg {...baseProps(size, className)}>
      <path d="M11 5L6 9H3v6h3l5 4V5z" />
      <path d="M21 9l-6 6M15 9l6 6" />
    </svg>
  ) : (
    <svg {...baseProps(size, className)}>
      <path d="M11 5L6 9H3v6h3l5 4V5z" />
      <path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" />
    </svg>
  );

export const IconHeadphones: React.FC<IconProps> = ({ size = 16, className }) => (
  <svg {...baseProps(size, className)}>
    <path d="M4 14v-2a8 8 0 0 1 16 0v2" />
    <rect x="3" y="13" width="3.5" height="6" rx="1.5" />
    <rect x="17.5" y="13" width="3.5" height="6" rx="1.5" />
  </svg>
);

export const IconClose: React.FC<IconProps> = ({ size = 16, className }) => (
  <svg {...baseProps(size, className)}>
    <path d="M6 6l12 12M18 6L6 18" />
  </svg>
);

export const IconTrash: React.FC<IconProps> = ({ size = 14, className }) => (
  <svg {...baseProps(size, className)}>
    <path d="M4.5 7h15M9.5 7V4.5h5V7M7.5 7l.8 12h7.4l.8-12" />
  </svg>
);

export const IconCheck: React.FC<IconProps> = ({ size = 14, className }) => (
  <svg {...baseProps(size, className)}>
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  </svg>
);

export const IconSpark: React.FC<IconProps> = ({ size = 18, className }) => (
  <svg {...baseProps(size, className)}>
    <path d="M12 3.5c.45 4.55 3.95 8.05 8.5 8.5-4.55.45-8.05 3.95-8.5 8.5-.45-4.55-3.95-8.05-8.5-8.5 4.55-.45 8.05-3.95 8.5-8.5z" />
  </svg>
);

export const IconCompass: React.FC<IconProps> = ({ size = 15, className }) => (
  <svg {...baseProps(size, className)}>
    <circle cx="12" cy="12" r="8.5" />
    <polygon points="15.2 8.8 13.4 13.4 8.8 15.2 10.6 10.6 15.2 8.8" />
  </svg>
);

export const IconBook: React.FC<IconProps> = ({ size = 15, className }) => (
  <svg {...baseProps(size, className)}>
    <path d="M4.5 5.5A2.5 2.5 0 0 1 7 3h12.5v16H7a2.5 2.5 0 0 0-2.5 2.5V5.5z" />
    <path d="M4.5 18.5A2.5 2.5 0 0 1 7 16h12.5" />
  </svg>
);

export const IconFeather: React.FC<IconProps> = ({ size = 15, className }) => (
  <svg {...baseProps(size, className)}>
    <path d="M19.5 4.5c-4.5 0-8.5 2.5-11 7l-3 8 8-3c4.5-2.5 7-6.5 7-11z" />
    <path d="M5.5 19.5l9-9" />
  </svg>
);

export const IconSliders: React.FC<IconProps> = ({ size = 14, className }) => (
  <svg {...baseProps(size, className)}>
    <path d="M4 7h16M4 17h16" />
    <circle cx="9" cy="7" r="2" />
    <circle cx="15" cy="17" r="2" />
  </svg>
);

export const IconRefresh: React.FC<IconProps> = ({ size = 13, className }) => (
  <svg {...baseProps(size, className)}>
    <path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3" />
    <path d="M19.5 4.5v4h-4" />
  </svg>
);

export const IconUndo: React.FC<IconProps> = ({ size = 13, className }) => (
  <svg {...baseProps(size, className)}>
    <path d="M8.5 7.5H4.5v4" />
    <path d="M4.5 11.5a7.5 7.5 0 1 1 2.2 5.3" />
  </svg>
);

export const IconGlobe: React.FC<IconProps> = ({ size = 14, className }) => (
  <svg {...baseProps(size, className)}>
    <circle cx="12" cy="12" r="9" />
    <path d="M3.6 9h16.8M3.6 15h16.8" />
    <ellipse cx="12" cy="12" rx="4.2" ry="9" />
  </svg>
);

export const IconFolder: React.FC<IconProps> = ({ size = 15, className }) => (
  <svg {...baseProps(size, className)}>
    <path d="M3.5 7A1.5 1.5 0 0 1 5 5.5h4.2l1.6 1.8H19a1.5 1.5 0 0 1 1.5 1.5v8.7A1.5 1.5 0 0 1 19 19H5a1.5 1.5 0 0 1-1.5-1.5V7z" />
  </svg>
);

export const IconGoogleDrive: React.FC<IconProps> = ({ size = 18, className }) => (
  <svg {...baseProps(size, className)}>
    <path d="M9.4 4.5h5.2l5.9 10.2-2.6 4.5H6.1l-2.6-4.5L9.4 4.5z" />
    <path d="M6.1 19.2l5.9-10.2M12 9l5.9 10.2M3.5 14.7h17" />
  </svg>
);

export const IconExternalLink: React.FC<IconProps> = ({ size = 12, className }) => (
  <svg {...baseProps(size, className)}>
    <path d="M14 5h5v5M19 5l-8.5 8.5M18 13.5V18a1.5 1.5 0 0 1-1.5 1.5h-10A1.5 1.5 0 0 1 5 18V8A1.5 1.5 0 0 1 6.5 6.5H11" />
  </svg>
);
