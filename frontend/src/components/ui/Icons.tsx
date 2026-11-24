import React from "react";

export interface IconProps extends React.SVGProps<SVGSVGElement> {
  size?: number | string;
  className?: string;
  title?: string;
}

const baseProps = (size: number | string = 20, className = "", title?: string) => ({
  width: size,
  height: size,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.75,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  className,
  ...(title ? { role: "img", "aria-label": title } : { "aria-hidden": true }),
});

export const MicIcon: React.FC<IconProps> = ({ size = 20, className = "", title, ...props }) => (
  <svg {...baseProps(size, className, title)} {...props}>
    <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
    <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
    <line x1="12" x2="12" y1="19" y2="22" />
  </svg>
);

export const PlayIcon: React.FC<IconProps> = ({ size = 20, className = "", title, ...props }) => (
  <svg {...baseProps(size, className, title)} {...props}>
    <polygon points="6 3 20 12 6 21 6 3" />
  </svg>
);

export const PauseIcon: React.FC<IconProps> = ({ size = 20, className = "", title, ...props }) => (
  <svg {...baseProps(size, className, title)} {...props}>
    <rect x="6" y="4" width="4" height="16" />
    <rect x="14" y="4" width="4" height="16" />
  </svg>
);

export const SquareIcon: React.FC<IconProps> = ({ size = 20, className = "", title, ...props }) => (
  <svg {...baseProps(size, className, title)} {...props}>
    <rect width="18" height="18" x="3" y="3" rx="2" />
  </svg>
);

export const RotateCcwIcon: React.FC<IconProps> = ({ size = 20, className = "", title, ...props }) => (
  <svg {...baseProps(size, className, title)} {...props}>
    <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
    <path d="M3 3v5h5" />
  </svg>
);

export const SearchIcon: React.FC<IconProps> = ({ size = 20, className = "", title, ...props }) => (
  <svg {...baseProps(size, className, title)} {...props}>
    <circle cx="11" cy="11" r="8" />
    <path d="m21 21-4.3-4.3" />
  </svg>
);

export const BellIcon: React.FC<IconProps> = ({ size = 20, className = "", title, ...props }) => (
  <svg {...baseProps(size, className, title)} {...props}>
    <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
    <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
  </svg>
);

export const UserIcon: React.FC<IconProps> = ({ size = 20, className = "", title, ...props }) => (
  <svg {...baseProps(size, className, title)} {...props}>
    <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
    <circle cx="12" cy="7" r="4" />
  </svg>
);

export const LayoutDashboardIcon: React.FC<IconProps> = ({ size = 20, className = "", title, ...props }) => (
  <svg {...baseProps(size, className, title)} {...props}>
    <rect width="7" height="9" x="3" y="3" rx="1" />
    <rect width="7" height="5" x="14" y="3" rx="1" />
    <rect width="7" height="9" x="14" y="12" rx="1" />
    <rect width="7" height="5" x="3" y="16" rx="1" />
  </svg>
);

export const SparklesIcon: React.FC<IconProps> = ({ size = 20, className = "", title, ...props }) => (
  <svg {...baseProps(size, className, title)} {...props}>
    <path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z" />
    <path d="M5 3v4" />
    <path d="M19 17v4" />
    <path d="M3 5h4" />
    <path d="M17 19h4" />
  </svg>
);

export const FileTextIcon: React.FC<IconProps> = ({ size = 20, className = "", title, ...props }) => (
  <svg {...baseProps(size, className, title)} {...props}>
    <path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z" />
    <path d="M14 2v4a2 2 0 0 0 2 2h4" />
    <path d="M10 9H8" />
    <path d="M16 13H8" />
    <path d="M16 17H8" />
  </svg>
);

export const FolderArchiveIcon: React.FC<IconProps> = ({ size = 20, className = "", title, ...props }) => (
  <svg {...baseProps(size, className, title)} {...props}>
    <circle cx="12" cy="12" r="1" />
    <path d="M20.9 19.8A2 2 0 0 0 22 18V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 8 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h16" />
    <line x1="10" x2="14" y1="12" y2="12" />
  </svg>
);

export const SettingsIcon: React.FC<IconProps> = ({ size = 20, className = "", title, ...props }) => (
  <svg {...baseProps(size, className, title)} {...props}>
    <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z" />
    <circle cx="12" cy="12" r="3" />
  </svg>
);

export const ChevronLeftIcon: React.FC<IconProps> = ({ size = 20, className = "", title, ...props }) => (
  <svg {...baseProps(size, className, title)} {...props}>
    <path d="m15 18-6-6 6-6" />
  </svg>
);

export const ChevronRightIcon: React.FC<IconProps> = ({ size = 20, className = "", title, ...props }) => (
  <svg {...baseProps(size, className, title)} {...props}>
    <path d="m9 18 6-6-6-6" />
  </svg>
);

export const MenuIcon: React.FC<IconProps> = ({ size = 20, className = "", title, ...props }) => (
  <svg {...baseProps(size, className, title)} {...props}>
    <line x1="4" x2="20" y1="12" y2="12" />
    <line x1="4" x2="20" y1="6" y2="6" />
    <line x1="4" x2="20" y1="18" y2="18" />
  </svg>
);

export const XIcon: React.FC<IconProps> = ({ size = 20, className = "", title, ...props }) => (
  <svg {...baseProps(size, className, title)} {...props}>
    <path d="M18 6 6 18" />
    <path d="m6 6 12 12" />
  </svg>
);

export const CommandIcon: React.FC<IconProps> = ({ size = 16, className = "", title, ...props }) => (
  <svg {...baseProps(size, className, title)} {...props}>
    <path d="M15 6v12a3 3 0 1 0 3-3H6a3 3 0 1 0 3 3V6a3 3 0 1 0-3 3h12a3 3 0 1 0-3-3" />
  </svg>
);

export const NewspaperIcon: React.FC<IconProps> = ({ size = 20, className = "", title, ...props }) => (
  <svg {...baseProps(size, className, title)} {...props}>
    <path d="M4 22h16a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v16a2 2 0 0 1-2 2Zm0 0a2 2 0 0 1-2-2v-9c0-1.1.9-2 2-2h2" />
    <path d="M18 14h-8" />
    <path d="M15 18h-5" />
    <path d="M10 6h8v4h-8V6Z" />
  </svg>
);

export const BookOpenIcon: React.FC<IconProps> = ({ size = 20, className = "", title, ...props }) => (
  <svg {...baseProps(size, className, title)} {...props}>
    <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
    <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
  </svg>
);

export const GraduationCapIcon: React.FC<IconProps> = ({ size = 20, className = "", title, ...props }) => (
  <svg {...baseProps(size, className, title)} {...props}>
    <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
    <path d="M6 12v5c3 3 9 3 12 0v-5" />
  </svg>
);

export const FeatherIcon: React.FC<IconProps> = ({ size = 20, className = "", title, ...props }) => (
  <svg {...baseProps(size, className, title)} {...props}>
    <path d="M20.24 12.24a6 6 0 0 0-8.49-8.49L5 10.5V19h8.5z" />
    <line x1="16" x2="2" y1="8" y2="22" />
    <line x1="17.5" x2="9" y1="15" y2="15" />
  </svg>
);

export const ScaleIcon: React.FC<IconProps> = ({ size = 20, className = "", title, ...props }) => (
  <svg {...baseProps(size, className, title)} {...props}>
    <path d="m16 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z" />
    <path d="m2 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z" />
    <path d="M7 21h10" />
    <path d="M12 3v18" />
    <path d="M3 7h2c2 0 5-1 7-2 2 1 5 2 7 2h2" />
  </svg>
);

export const UsersIcon: React.FC<IconProps> = ({ size = 20, className = "", title, ...props }) => (
  <svg {...baseProps(size, className, title)} {...props}>
    <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
    <circle cx="9" cy="7" r="4" />
    <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
    <path d="M16 3.13a4 4 0 0 1 0 7.75" />
  </svg>
);

export const PenToolIcon: React.FC<IconProps> = ({ size = 20, className = "", title, ...props }) => (
  <svg {...baseProps(size, className, title)} {...props}>
    <path d="m12 19 7-7 3 3-7 7-3-3z" />
    <path d="m18 13-1.5-7.5L2 2l3.5 14.5L13 18l5-5z" />
    <path d="m2 2 7.586 7.586" />
    <circle cx="11" cy="11" r="2" />
  </svg>
);

export const CheckCheckIcon: React.FC<IconProps> = ({ size = 20, className = "", title, ...props }) => (
  <svg {...baseProps(size, className, title)} {...props}>
    <path d="m18 6-9.5 9.5-3.5-3.5" />
    <path d="m22 10-9.5 9.5-2-2" />
  </svg>
);

export const CompassIcon: React.FC<IconProps> = ({ size = 20, className = "", title, ...props }) => (
  <svg {...baseProps(size, className, title)} {...props}>
    <circle cx="12" cy="12" r="10" />
    <polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76" />
  </svg>
);

export const Volume2Icon: React.FC<IconProps> = ({ size = 20, className = "", title, ...props }) => (
  <svg {...baseProps(size, className, title)} {...props}>
    <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
    <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
    <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
  </svg>
);

export const RadioIcon: React.FC<IconProps> = ({ size = 20, className = "", title, ...props }) => (
  <svg {...baseProps(size, className, title)} {...props}>
    <circle cx="12" cy="12" r="2" />
    <path d="M16.24 7.76a6 6 0 0 1 0 8.49m-8.48-.01a6 6 0 0 1 0-8.49m11.31-2.82a10 10 0 0 1 0 14.14m-14.14 0a10 10 0 0 1 0-14.14" />
  </svg>
);

export const ClockIcon: React.FC<IconProps> = ({ size = 20, className = "", title, ...props }) => (
  <svg {...baseProps(size, className, title)} {...props}>
    <circle cx="12" cy="12" r="10" />
    <polyline points="12 6 12 12 16 14" />
  </svg>
);

export const CalendarIcon: React.FC<IconProps> = ({ size = 20, className = "", title, ...props }) => (
  <svg {...baseProps(size, className, title)} {...props}>
    <path d="M8 2v4" />
    <path d="M16 2v4" />
    <rect width="18" height="18" x="3" y="4" rx="2" />
    <path d="M3 10h18" />
  </svg>
);

export const FilterIcon: React.FC<IconProps> = ({ size = 20, className = "", title, ...props }) => (
  <svg {...baseProps(size, className, title)} {...props}>
    <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />
  </svg>
);

export const PlusIcon: React.FC<IconProps> = ({ size = 20, className = "", title, ...props }) => (
  <svg {...baseProps(size, className, title)} {...props}>
    <path d="M5 12h14" />
    <path d="M12 5v14" />
  </svg>
);

export const ExternalLinkIcon: React.FC<IconProps> = ({ size = 20, className = "", title, ...props }) => (
  <svg {...baseProps(size, className, title)} {...props}>
    <path d="M15 3h6v6" />
    <path d="M10 14 21 3" />
    <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
  </svg>
);

export const DownloadIcon: React.FC<IconProps> = ({ size = 20, className = "", title, ...props }) => (
  <svg {...baseProps(size, className, title)} {...props}>
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
    <polyline points="7 10 12 15 17 10" />
    <line x1="12" x2="12" y1="15" y2="3" />
  </svg>
);

export const EyeIcon: React.FC<IconProps> = ({ size = 20, className = "", title, ...props }) => (
  <svg {...baseProps(size, className, title)} {...props}>
    <path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0" />
    <circle cx="12" cy="12" r="3" />
  </svg>
);

export const CheckIcon: React.FC<IconProps> = ({ size = 20, className = "", title, ...props }) => (
  <svg {...baseProps(size, className, title)} {...props}>
    <polyline points="20 6 9 17 4 12" />
  </svg>
);

export const InfoIcon: React.FC<IconProps> = ({ size = 20, className = "", title, ...props }) => (
  <svg {...baseProps(size, className, title)} {...props}>
    <circle cx="12" cy="12" r="10" />
    <path d="M12 16v-4" />
    <path d="M12 8h.01" />
  </svg>
);

export const DiscIcon: React.FC<IconProps> = ({ size = 20, className = "", title, ...props }) => (
  <svg {...baseProps(size, className, title)} {...props}>
    <circle cx="12" cy="12" r="10" />
    <circle cx="12" cy="12" r="4" />
    <line x1="12" x2="12.01" y1="12" y2="12" />
  </svg>
);

export const MessageSquareQuoteIcon: React.FC<IconProps> = ({ size = 20, className = "", title, ...props }) => (
  <svg {...baseProps(size, className, title)} {...props}>
    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
    <path d="M8 12a2 2 0 0 0 2-2V8H8" />
    <path d="M14 12a2 2 0 0 0 2-2V8h-2" />
  </svg>
);

export const BookMarkedIcon: React.FC<IconProps> = ({ size = 20, className = "", title, ...props }) => (
  <svg {...baseProps(size, className, title)} {...props}>
    <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1-2.5-2.5Z" />
    <polyline points="10 2 10 10 13 7 16 10 16 2" />
  </svg>
);

export const BrainIcon: React.FC<IconProps> = ({ size = 20, className = "", title, ...props }) => (
  <svg {...baseProps(size, className, title)} {...props}>
    <path d="M12 5a3 3 0 1 0-5.997.125 4 4 0 0 0-2.526 5.77 4 4 0 0 0 .556 6.588A4 4 0 1 0 12 18Z" />
    <path d="M12 5a3 3 0 1 1 5.997.125 4 4 0 0 1 2.526 5.77 4 4 0 0 1-.556 6.588A4 4 0 1 1 12 18Z" />
    <path d="M12 5v13" />
  </svg>
);

export const AlertCircleIcon: React.FC<IconProps> = ({ size = 20, className = "", title, ...props }) => (
  <svg {...baseProps(size, className, title)} {...props}>
    <circle cx="12" cy="12" r="10" />
    <line x1="12" x2="12" y1="8" y2="12" />
    <line x1="12" x2="12.01" y1="16" y2="16" />
  </svg>
);

export type IconName =
  | "mic"
  | "play"
  | "pause"
  | "square"
  | "rotate-ccw"
  | "search"
  | "bell"
  | "user"
  | "dashboard"
  | "sparkles"
  | "file-text"
  | "folder-archive"
  | "settings"
  | "chevron-left"
  | "chevron-right"
  | "menu"
  | "x"
  | "command"
  | "newspaper"
  | "book-open"
  | "graduation-cap"
  | "feather"
  | "scale"
  | "users"
  | "pen-tool"
  | "check-check"
  | "compass"
  | "volume-2"
  | "radio"
  | "clock"
  | "calendar"
  | "filter"
  | "plus"
  | "external-link"
  | "download"
  | "eye"
  | "check"
  | "info"
  | "disc"
  | "message-quote"
  | "book-marked"
  | "brain"
  | "alert-circle";

export const Icon: React.FC<IconProps & { name: IconName }> = ({ name, ...props }) => {
  switch (name) {
    case "mic":
      return <MicIcon {...props} />;
    case "play":
      return <PlayIcon {...props} />;
    case "pause":
      return <PauseIcon {...props} />;
    case "square":
      return <SquareIcon {...props} />;
    case "rotate-ccw":
      return <RotateCcwIcon {...props} />;
    case "search":
      return <SearchIcon {...props} />;
    case "bell":
      return <BellIcon {...props} />;
    case "user":
      return <UserIcon {...props} />;
    case "dashboard":
      return <LayoutDashboardIcon {...props} />;
    case "sparkles":
      return <SparklesIcon {...props} />;
    case "file-text":
      return <FileTextIcon {...props} />;
    case "folder-archive":
      return <FolderArchiveIcon {...props} />;
    case "settings":
      return <SettingsIcon {...props} />;
    case "chevron-left":
      return <ChevronLeftIcon {...props} />;
    case "chevron-right":
      return <ChevronRightIcon {...props} />;
    case "menu":
      return <MenuIcon {...props} />;
    case "x":
      return <XIcon {...props} />;
    case "command":
      return <CommandIcon {...props} />;
    case "newspaper":
      return <NewspaperIcon {...props} />;
    case "book-open":
      return <BookOpenIcon {...props} />;
    case "graduation-cap":
      return <GraduationCapIcon {...props} />;
    case "feather":
      return <FeatherIcon {...props} />;
    case "scale":
      return <ScaleIcon {...props} />;
    case "users":
      return <UsersIcon {...props} />;
    case "pen-tool":
      return <PenToolIcon {...props} />;
    case "check-check":
      return <CheckCheckIcon {...props} />;
    case "compass":
      return <CompassIcon {...props} />;
    case "volume-2":
      return <Volume2Icon {...props} />;
    case "radio":
      return <RadioIcon {...props} />;
    case "clock":
      return <ClockIcon {...props} />;
    case "calendar":
      return <CalendarIcon {...props} />;
    case "filter":
      return <FilterIcon {...props} />;
    case "plus":
      return <PlusIcon {...props} />;
    case "external-link":
      return <ExternalLinkIcon {...props} />;
    case "download":
      return <DownloadIcon {...props} />;
    case "eye":
      return <EyeIcon {...props} />;
    case "check":
      return <CheckIcon {...props} />;
    case "info":
      return <InfoIcon {...props} />;
    case "disc":
      return <DiscIcon {...props} />;
    case "message-quote":
      return <MessageSquareQuoteIcon {...props} />;
    case "book-marked":
      return <BookMarkedIcon {...props} />;
    case "brain":
      return <BrainIcon {...props} />;
    case "alert-circle":
      return <AlertCircleIcon {...props} />;
    default:
      return <SparklesIcon {...props} />;
  }
};

