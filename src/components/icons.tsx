import { Eye, EyeOff, HelpCircle } from 'lucide-react';
import {
  CameraBoldDuotone,
  CameraLinear,
  CheckCircleBoldDuotone,
  ClockCircleLinear,
  CloseCircleLinear,
  CpuBoltBoldDuotone,
  CpuBoltLinear,
  DangerTriangleBoldDuotone,
  DeliveryBoldDuotone,
  DeliveryLinear,
  Home2BoldDuotone,
  Home2Linear,
  InfoCircleLinear,
  LeafBoldDuotone,
  Logout2Linear,
  MapPointBoldDuotone,
  MapPointLinear,
  QrCodeBoldDuotone,
  QrCodeLinear,
  RefreshLinear,
  RestartCircleBoldDuotone,
  ShieldCheckBoldDuotone,
  ShieldCheckLinear,
  SuitcaseLinear,
  TrashBinTrashBoldDuotone,
  UploadLinear,
  UserBoldDuotone,
  UserLinear,
} from '@icons-d2/react';

export {
  CameraBoldDuotone,
  CameraLinear,
  CheckCircleBoldDuotone,
  ClockCircleLinear,
  CloseCircleLinear,
  CpuBoltBoldDuotone,
  CpuBoltLinear,
  DangerTriangleBoldDuotone,
  DeliveryBoldDuotone,
  DeliveryLinear,
  Home2BoldDuotone,
  Home2Linear,
  InfoCircleLinear,
  LeafBoldDuotone,
  Logout2Linear,
  MapPointBoldDuotone,
  MapPointLinear,
  QrCodeBoldDuotone,
  QrCodeLinear,
  RefreshLinear,
  RestartCircleBoldDuotone,
  ShieldCheckBoldDuotone,
  ShieldCheckLinear,
  SuitcaseLinear,
  TrashBinTrashBoldDuotone,
  UploadLinear,
  UserBoldDuotone,
  UserLinear,
};

export function EyeIcon({ size = 18, className }: { size?: number; className?: string }) {
  return <Eye size={size} strokeWidth={1.75} className={className} aria-hidden="true" />;
}

export function EyeOffIcon({ size = 18, className }: { size?: number; className?: string }) {
  return <EyeOff size={size} strokeWidth={1.75} className={className} aria-hidden="true" />;
}

export function HelpCircleIcon({ size = 16, className }: { size?: number; className?: string }) {
  return <HelpCircle size={size} strokeWidth={1.75} className={className} aria-hidden="true" />;
}

export function MenuLinear({ size = 20, className }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M4 8.5H20M4 15.5H20"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function ArrowUpRightLinear({ size = 16, className }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M7 17L17 7M17 7H8M17 7V16"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function TotoriaMark({
  size = 36,
  decorative = true,
}: {
  size?: number;
  decorative?: boolean;
}) {
  const dim = Math.max(28, size >= 24 ? size : 36);
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center"
      style={{ width: dim, height: dim }}
    >
      <svg
        width={dim}
        height={dim}
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        {...(decorative
          ? { 'aria-hidden': true }
          : { role: 'img', 'aria-label': 'Totoria' })}
      >
        <rect
          x="1"
          y="1"
          width="38"
          height="38"
          rx="10"
          fill="#FFFFFF"
          stroke="#E2E6E2"
          strokeWidth="1.5"
        />
        {/* 4-arc circular waste-sorting ring (Ingub DKI No. 5/2026) */}
        {/* Top-right: Organik (Hijau) */}
        <path
          d="M22.2 6.2A14 14 0 0 1 33.8 17.8"
          stroke="#15803D"
          strokeWidth="3.6"
          strokeLinecap="round"
        />
        {/* Bottom-right: Anorganik (Kuning) */}
        <path
          d="M33.8 22.2A14 14 0 0 1 22.2 33.8"
          stroke="#CA8A04"
          strokeWidth="3.6"
          strokeLinecap="round"
        />
        {/* Bottom-left: B3 (Merah) */}
        <path
          d="M17.8 33.8A14 14 0 0 1 6.2 22.2"
          stroke="#B91C1C"
          strokeWidth="3.6"
          strokeLinecap="round"
        />
        {/* Top-left: Residu (Abu-abu) */}
        <path
          d="M6.2 17.8A14 14 0 0 1 17.8 6.2"
          stroke="#475569"
          strokeWidth="3.6"
          strokeLinecap="round"
        />
        {/* Center organic leaf / sprout */}
        <path
          d="M20 27.5C20 21.8 23.2 17.6 26.8 14.8C22.4 14.8 17.8 16.4 15.2 20.6C13.9 22.7 13.7 25.1 14.8 26.8C16.3 27.6 18.2 27.8 20 27.5Z"
          fill="#15803D"
        />
        <path
          d="M15.8 26.2C17.4 23.2 20.1 20.2 24.4 17.3"
          stroke="#FFFFFF"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </svg>
    </span>
  );
}

export function GoogleIcon({ size = 18 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0"
    >
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
    </svg>
  );
}

export function CategoryIcon({
  category,
  size = 15,
}: {
  category: string;
  size?: number;
}) {
  switch (category) {
    case 'ORGANIK':
      return <LeafBoldDuotone size={size} aria-hidden="true" />;
    case 'ANORGANIK':
      return <RestartCircleBoldDuotone size={size} aria-hidden="true" />;
    case 'B3':
      return <DangerTriangleBoldDuotone size={size} aria-hidden="true" />;
    default:
      return <TrashBinTrashBoldDuotone size={size} aria-hidden="true" />;
  }
}
