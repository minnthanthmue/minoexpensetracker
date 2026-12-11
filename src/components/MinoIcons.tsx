import React from 'react';

export interface MinoIconProps {
  className?: string;
  strokeWidth?: number;
  active?: boolean;
}

const baseSvgProps = (className = 'w-5 h-5') => ({
  viewBox: '0 0 24 24',
  fill: 'none',
  xmlns: 'http://www.w3.org/2000/svg',
  className,
  'aria-hidden': true as const,
});

export const MinoHomeIcon: React.FC<MinoIconProps> = ({
  className = 'w-5 h-5',
  strokeWidth = 1.75,
}) => (
  <svg {...baseSvgProps(className)}>
    <path
      d="M4.5 10.6 11.2 4.9a1.25 1.25 0 0 1 1.6 0l6.7 5.7c.32.27.5.67.5 1.1v6.05A2.25 2.25 0 0 1 17.75 20H6.25A2.25 2.25 0 0 1 4 17.75V11.7c0-.43.18-.83.5-1.1Z"
      fill="currentColor"
      fillOpacity={0.15}
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M9.75 20v-4.5a2.25 2.25 0 0 1 4.5 0V20"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const MinoPlusIcon: React.FC<MinoIconProps> = ({
  className = 'w-5 h-5',
  strokeWidth = 2,
}) => (
  <svg {...baseSvgProps(className)}>
    <path
      d="M12 5.25v13.5M5.25 12h13.5"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const MinoInsightsIcon: React.FC<MinoIconProps> = ({
  className = 'w-5 h-5',
  strokeWidth = 1.75,
}) => (
  <svg {...baseSvgProps(className)}>
    <rect
      x="4.25"
      y="12.5"
      width="3.75"
      height="7"
      rx="1.875"
      fill="currentColor"
      fillOpacity={0.16}
      stroke="currentColor"
      strokeWidth={strokeWidth}
    />
    <rect
      x="10.125"
      y="5.25"
      width="3.75"
      height="14.25"
      rx="1.875"
      fill="currentColor"
      fillOpacity={0.22}
      stroke="currentColor"
      strokeWidth={strokeWidth}
    />
    <rect
      x="16"
      y="9"
      width="3.75"
      height="10.5"
      rx="1.875"
      fill="currentColor"
      fillOpacity={0.16}
      stroke="currentColor"
      strokeWidth={strokeWidth}
    />
  </svg>
);

export const MinoSettingsIcon: React.FC<MinoIconProps> = ({
  className = 'w-5 h-5',
  strokeWidth = 1.75,
}) => (
  <svg {...baseSvgProps(className)}>
    <g transform="translate(1.2 1.2) scale(0.9)">
      <path
        d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"
        fill="currentColor"
        fillOpacity={0.14}
        stroke="currentColor"
        strokeWidth={strokeWidth / 0.9}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle
        cx="12"
        cy="12"
        r="3"
        fill="currentColor"
        fillOpacity={0.2}
        stroke="currentColor"
        strokeWidth={strokeWidth / 0.9}
      />
    </g>
  </svg>
);

export const MinoArrowLeftIcon: React.FC<MinoIconProps> = ({
  className = 'w-5 h-5',
  strokeWidth = 1.75,
}) => (
  <svg {...baseSvgProps(className)}>
    <path
      d="M19 12H5.5M10.5 6.75 5.25 12l5.25 5.25"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const MinoArrowRightIcon: React.FC<MinoIconProps> = ({
  className = 'w-4 h-4',
  strokeWidth = 1.75,
}) => (
  <svg {...baseSvgProps(className)}>
    <path
      d="M5 12h13.5M13.5 6.75 18.75 12l-5.25 5.25"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const MinoIncomeIcon: React.FC<MinoIconProps> = ({
  className = 'w-3.5 h-3.5',
  strokeWidth = 1.85,
}) => (
  <svg {...baseSvgProps(className)}>
    <path
      d="M16.75 7.25 7.5 16.5M14.5 16.5h-7v-7"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const MinoExpenseIcon: React.FC<MinoIconProps> = ({
  className = 'w-3.5 h-3.5',
  strokeWidth = 1.85,
}) => (
  <svg {...baseSvgProps(className)}>
    <path
      d="M7.25 16.75 16.5 7.5M9.5 7.5h7v7"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const MinoChevronLeftIcon: React.FC<MinoIconProps> = ({
  className = 'w-4 h-4',
  strokeWidth = 1.85,
}) => (
  <svg {...baseSvgProps(className)}>
    <path
      d="M14.5 6.5 9 12l5.5 5.5"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const MinoChevronRightIcon: React.FC<MinoIconProps> = ({
  className = 'w-4 h-4',
  strokeWidth = 1.85,
}) => (
  <svg {...baseSvgProps(className)}>
    <path
      d="M9.5 6.5 15 12l-5.5 5.5"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const MinoChevronDownIcon: React.FC<MinoIconProps> = ({
  className = 'w-4 h-4',
  strokeWidth = 1.85,
}) => (
  <svg {...baseSvgProps(className)}>
    <path
      d="M6.5 9.5 12 15l5.5-5.5"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const MinoSearchIcon: React.FC<MinoIconProps> = ({
  className = 'w-4 h-4',
  strokeWidth = 1.75,
}) => (
  <svg {...baseSvgProps(className)}>
    <circle
      cx="10.75"
      cy="10.75"
      r="6"
      fill="currentColor"
      fillOpacity={0.12}
      stroke="currentColor"
      strokeWidth={strokeWidth}
    />
    <path
      d="m15.25 15.25 4.25 4.25"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
    />
  </svg>
);

export const MinoFilterIcon: React.FC<MinoIconProps> = ({
  className = 'w-4 h-4',
  strokeWidth = 1.75,
}) => (
  <svg {...baseSvgProps(className)}>
    <path
      d="M4.5 7.5h15M4.5 16.5h15"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
    />
    <circle
      cx="9"
      cy="7.5"
      r="2.1"
      fill="currentColor"
      fillOpacity={0.22}
      stroke="currentColor"
      strokeWidth={strokeWidth}
    />
    <circle
      cx="15"
      cy="16.5"
      r="2.1"
      fill="currentColor"
      fillOpacity={0.22}
      stroke="currentColor"
      strokeWidth={strokeWidth}
    />
  </svg>
);

export const MinoCloseIcon: React.FC<MinoIconProps> = ({
  className = 'w-4 h-4',
  strokeWidth = 1.85,
}) => (
  <svg {...baseSvgProps(className)}>
    <path
      d="m6.75 6.75 10.5 10.5M17.25 6.75l-10.5 10.5"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const MinoCheckIcon: React.FC<MinoIconProps> = ({
  className = 'w-4 h-4',
  strokeWidth = 2,
}) => (
  <svg {...baseSvgProps(className)}>
    <path
      d="m5.5 12.5 4.25 4.25L18.5 7.75"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const MinoTrashIcon: React.FC<MinoIconProps> = ({
  className = 'w-4 h-4',
  strokeWidth = 1.75,
}) => (
  <svg {...baseSvgProps(className)}>
    <path
      d="M6.5 7.5h11l-.85 10.35A2 2 0 0 1 14.66 19.7H9.34a2 2 0 0 1-1.99-1.85L6.5 7.5Z"
      fill="currentColor"
      fillOpacity={0.14}
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinejoin="round"
    />
    <path
      d="M4.75 7.5h14.5M9.5 7.5V5.6c0-.75.6-1.35 1.35-1.35h2.3c.75 0 1.35.6 1.35 1.35v1.9M10.25 11.25v4.5M13.75 11.25v4.5"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const MinoEditIcon: React.FC<MinoIconProps> = ({
  className = 'w-4 h-4',
  strokeWidth = 1.75,
}) => (
  <svg {...baseSvgProps(className)}>
    <path
      d="m14.8 5.2 4 4L9.2 18.8l-4.5.7.7-4.5 9.4-9.8Z"
      fill="currentColor"
      fillOpacity={0.15}
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const MinoPauseIcon: React.FC<MinoIconProps> = ({
  className = 'w-3.5 h-3.5',
  strokeWidth = 1.75,
}) => (
  <svg {...baseSvgProps(className)}>
    <rect
      x="6.25"
      y="5.25"
      width="4"
      height="13.5"
      rx="1.5"
      fill="currentColor"
      fillOpacity={0.2}
      stroke="currentColor"
      strokeWidth={strokeWidth}
    />
    <rect
      x="13.75"
      y="5.25"
      width="4"
      height="13.5"
      rx="1.5"
      fill="currentColor"
      fillOpacity={0.2}
      stroke="currentColor"
      strokeWidth={strokeWidth}
    />
  </svg>
);

export const MinoPlayIcon: React.FC<MinoIconProps> = ({
  className = 'w-3.5 h-3.5',
  strokeWidth = 1.75,
}) => (
  <svg {...baseSvgProps(className)}>
    <path
      d="M7.5 5.8c0-.95 1.04-1.53 1.85-1.03l9.2 5.7c.76.47.76 1.59 0 2.06l-9.2 5.7c-.81.5-1.85-.08-1.85-1.03V5.8Z"
      fill="currentColor"
      fillOpacity={0.2}
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinejoin="round"
    />
  </svg>
);

export const MinoRepeatIcon: React.FC<MinoIconProps> = ({
  className = 'w-3.5 h-3.5',
  strokeWidth = 1.75,
}) => (
  <svg {...baseSvgProps(className)}>
    <path
      d="M4.5 11.25V9.5A3.5 3.5 0 0 1 8 6h10.5M16 3.5 18.75 6 16 8.5M19.5 12.75v1.75A3.5 3.5 0 0 1 16 18H5.5M8 20.5 5.25 18 8 15.5"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const MinoDownloadIcon: React.FC<MinoIconProps> = ({
  className = 'w-4 h-4',
  strokeWidth = 1.75,
}) => (
  <svg {...baseSvgProps(className)}>
    <path
      d="M4.75 15.25v2A2.25 2.25 0 0 0 7 19.5h10a2.25 2.25 0 0 0 2.25-2.25v-2"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M12 4.5v10.25M8.25 11.25 12 15l3.75-3.75"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const MinoUploadIcon: React.FC<MinoIconProps> = ({
  className = 'w-4 h-4',
  strokeWidth = 1.75,
}) => (
  <svg {...baseSvgProps(className)}>
    <path
      d="M4.75 15.25v2A2.25 2.25 0 0 0 7 19.5h10a2.25 2.25 0 0 0 2.25-2.25v-2"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M12 14.75V4.5M8.25 8.25 12 4.5l3.75 3.75"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const MinoDeviceIcon: React.FC<MinoIconProps> = ({
  className = 'w-4 h-4',
  strokeWidth = 1.75,
}) => (
  <svg {...baseSvgProps(className)}>
    <rect
      x="6.5"
      y="3.25"
      width="11"
      height="17.5"
      rx="2.75"
      fill="currentColor"
      fillOpacity={0.14}
      stroke="currentColor"
      strokeWidth={strokeWidth}
    />
    <path
      d="M10.5 6.25h3M10.5 17.5h3"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
    />
  </svg>
);

export const MinoOfflineIcon: React.FC<MinoIconProps> = ({
  className = 'w-4 h-4',
  strokeWidth = 1.75,
}) => (
  <svg {...baseSvgProps(className)}>
    <path
      d="M4.5 9.5a11.5 11.5 0 0 1 15 0M7.75 13a7 7 0 0 1 8.5 0M11.25 16.5a1.25 1.25 0 0 1 1.5 0M4.75 4.75l14.5 14.5"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const MinoUserIcon: React.FC<MinoIconProps> = ({
  className = 'w-6 h-6',
  strokeWidth = 1.75,
}) => (
  <svg {...baseSvgProps(className)}>
    <circle
      cx="12"
      cy="8.5"
      r="3.6"
      fill="currentColor"
      fillOpacity={0.16}
      stroke="currentColor"
      strokeWidth={strokeWidth}
    />
    <path
      d="M5.25 19.25a6.75 6.75 0 0 1 13.5 0"
      fill="currentColor"
      fillOpacity={0.14}
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
    />
  </svg>
);

export const MinoCameraIcon: React.FC<MinoIconProps> = ({
  className = 'w-4 h-4',
  strokeWidth = 1.75,
}) => (
  <svg {...baseSvgProps(className)}>
    <path
      d="M4.5 8.5A2.25 2.25 0 0 1 6.75 6.25h1.6l1.15-1.5a1 1 0 0 1 .8-.4h3.4a1 1 0 0 1 .8.4l1.15 1.5h1.6A2.25 2.25 0 0 1 19.5 8.5v8.25A2.25 2.25 0 0 1 17.25 19H6.75A2.25 2.25 0 0 1 4.5 16.75V8.5Z"
      fill="currentColor"
      fillOpacity={0.14}
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinejoin="round"
    />
    <circle
      cx="12"
      cy="12.6"
      r="2.85"
      fill="currentColor"
      fillOpacity={0.2}
      stroke="currentColor"
      strokeWidth={strokeWidth}
    />
  </svg>
);
