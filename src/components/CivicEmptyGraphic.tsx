interface CivicSvgProps {
  className?: string;
}

export function CivicEmptyHubSvg({ className }: CivicSvgProps) {
  return (
    <svg
      viewBox="0 0 280 96"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
    >
      {/* Clean canvas frame */}
      <rect
        x="0.5"
        y="0.5"
        width="279"
        height="95"
        rx="8"
        fill="#F7F7F5"
        stroke="#E2E6E2"
      />

      {/* Subtle architectural background blocks */}
      <path
        d="M22 74V46h22v28M44 74V54h16v20M222 74V50h18v24M240 74V42h18v32"
        fill="#FFFFFF"
        stroke="#E2E6E2"
        strokeWidth="1"
        strokeLinejoin="round"
      />
      {/* Window hairlines */}
      <path
        d="M27 52h4M35 52h4M27 59h4M35 59h4M49 60h6M227 56h8M245 48h8M245 55h8M245 62h8"
        stroke="#E2E6E2"
        strokeWidth="1"
        strokeLinecap="round"
      />

      {/* Minimalist street tree left & right */}
      <line x1="69" y1="74" x2="69" y2="57" stroke="#CBD5E1" strokeWidth="1.25" />
      <circle cx="69" cy="51" r="7" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.1" />
      <circle cx="69" cy="51" r="3" fill="#F0FDF4" />

      <line x1="211" y1="74" x2="211" y2="60" stroke="#CBD5E1" strokeWidth="1.25" />
      <circle cx="211" cy="55" r="5.5" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.1" />
      <circle cx="211" cy="55" r="2.2" fill="#F0FDF4" />

      {/* Sidewalk curb & street plane */}
      <line x1="12" y1="74" x2="268" y2="74" stroke="#CBD5E1" strokeWidth="1.25" />
      <line x1="12" y1="79" x2="268" y2="79" stroke="#E2E6E2" strokeWidth="1" />
      <path
        d="M48 74l-4 5M104 74l-2 5M176 74l2 5M232 74l4 5"
        stroke="#E2E6E2"
        strokeWidth="1"
      />
      <line
        x1="28"
        y1="86"
        x2="252"
        y2="86"
        stroke="#CBD5E1"
        strokeWidth="1"
        strokeDasharray="6 6"
      />

      {/* 4-Slot Micro-Hub Kiosk */}
      {/* Base plinth */}
      <rect
        x="80"
        y="70"
        width="120"
        height="4"
        fill="#E2E6E2"
        stroke="#CBD5E1"
        strokeWidth="1"
      />
      {/* Main steel housing */}
      <rect
        x="82"
        y="34"
        width="116"
        height="36"
        rx="2"
        fill="#FFFFFF"
        stroke="#475569"
        strokeWidth="1.25"
      />
      {/* Canopy overhang */}
      <rect
        x="78"
        y="30"
        width="124"
        height="4"
        rx="1"
        fill="#F1F5F9"
        stroke="#475569"
        strokeWidth="1.25"
      />

      {/* Slot 1: Organik (#15803D) */}
      <rect x="90" y="39" width="22" height="3.5" rx="0.75" fill="#15803D" />
      <rect
        x="93"
        y="46"
        width="16"
        height="4"
        rx="1"
        fill="#F7F7F5"
        stroke="#CBD5E1"
        strokeWidth="0.9"
      />
      <rect
        x="90"
        y="54"
        width="22"
        height="12"
        rx="1"
        fill="#F7F7F5"
        stroke="#E2E6E2"
        strokeWidth="0.9"
      />
      <line x1="99" y1="60" x2="103" y2="60" stroke="#CBD5E1" strokeWidth="1.2" strokeLinecap="round" />

      {/* Slot 2: Anorganik (#CA8A04) */}
      <rect x="116" y="39" width="22" height="3.5" rx="0.75" fill="#CA8A04" />
      <rect
        x="119"
        y="46"
        width="16"
        height="4"
        rx="1"
        fill="#F7F7F5"
        stroke="#CBD5E1"
        strokeWidth="0.9"
      />
      <rect
        x="116"
        y="54"
        width="22"
        height="12"
        rx="1"
        fill="#F7F7F5"
        stroke="#E2E6E2"
        strokeWidth="0.9"
      />
      <line x1="125" y1="60" x2="129" y2="60" stroke="#CBD5E1" strokeWidth="1.2" strokeLinecap="round" />

      {/* Slot 3: B3 (#B91C1C) */}
      <rect x="142" y="39" width="22" height="3.5" rx="0.75" fill="#B91C1C" />
      <rect
        x="145"
        y="46"
        width="16"
        height="4"
        rx="1"
        fill="#F7F7F5"
        stroke="#CBD5E1"
        strokeWidth="0.9"
      />
      <rect
        x="142"
        y="54"
        width="22"
        height="12"
        rx="1"
        fill="#F7F7F5"
        stroke="#E2E6E2"
        strokeWidth="0.9"
      />
      <line x1="151" y1="60" x2="155" y2="60" stroke="#CBD5E1" strokeWidth="1.2" strokeLinecap="round" />

      {/* Slot 4: Residu (#475569) */}
      <rect x="168" y="39" width="22" height="3.5" rx="0.75" fill="#475569" />
      <rect
        x="171"
        y="46"
        width="16"
        height="4"
        rx="1"
        fill="#F7F7F5"
        stroke="#CBD5E1"
        strokeWidth="0.9"
      />
      <rect
        x="168"
        y="54"
        width="22"
        height="12"
        rx="1"
        fill="#F7F7F5"
        stroke="#E2E6E2"
        strokeWidth="0.9"
      />
      <line x1="177" y1="60" x2="181" y2="60" stroke="#CBD5E1" strokeWidth="1.2" strokeLinecap="round" />

      {/* Clean status checkmark badge */}
      <circle
        cx="200"
        cy="23"
        r="9"
        fill="#F0FDF4"
        stroke="#15803D"
        strokeWidth="1.25"
      />
      <path
        d="M196 23.2l2.6 2.6 5.2-5.4"
        stroke="#15803D"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Subtle corner drafting ticks */}
      <path
        d="M10 15V10h5M270 15V10h-5"
        stroke="#CBD5E1"
        strokeWidth="1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function OrganicBinEmblemSvg({ className }: CivicSvgProps) {
  return (
    <svg
      viewBox="0 0 44 44"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
    >
      <rect
        x="0.75"
        y="0.75"
        width="42.5"
        height="42.5"
        rx="8"
        fill="#F0FDF4"
        stroke="#BBF7D0"
        strokeWidth="1.25"
      />

      {/* Ground baseline */}
      <line
        x1="9"
        y1="35"
        x2="35"
        y2="35"
        stroke="#86EFAC"
        strokeWidth="1"
        strokeLinecap="round"
      />

      {/* Cylindrical bin body */}
      <rect
        x="13"
        y="17.5"
        width="18"
        height="17.5"
        rx="2"
        fill="#FFFFFF"
        stroke="#475569"
        strokeWidth="1.25"
      />

      {/* Collar rim */}
      <rect
        x="11.5"
        y="15"
        width="21"
        height="2.75"
        rx="1"
        fill="#FFFFFF"
        stroke="#475569"
        strokeWidth="1.25"
      />

      {/* Forest-green hinged lid */}
      <path
        d="M12.5 14.5h19c0-2.8-2.6-4.5-9.5-4.5s-9.5 1.7-9.5 4.5z"
        fill="#15803D"
        stroke="#15803D"
        strokeWidth="1.1"
        strokeLinejoin="round"
      />
      {/* Hinge pin */}
      <circle cx="12.5" cy="14.5" r="1.5" fill="#FFFFFF" stroke="#15803D" strokeWidth="1.1" />
      {/* Lid handle */}
      <path
        d="M19 8.5h6"
        stroke="#15803D"
        strokeWidth="1.5"
        strokeLinecap="round"
      />

      {/* Ventilation slots */}
      <path
        d="M18 22v8.5M22 22v8.5M26 22v8.5"
        stroke="#15803D"
        strokeWidth="1.25"
        strokeLinecap="round"
        strokeOpacity="0.7"
      />
    </svg>
  );
}

export function CompostEmblemSvg({ className }: CivicSvgProps) {
  return (
    <svg
      viewBox="0 0 44 44"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
    >
      <rect
        x="0.75"
        y="0.75"
        width="42.5"
        height="42.5"
        rx="8"
        fill="#F0FDF4"
        stroke="#BBF7D0"
        strokeWidth="1.25"
      />

      {/* Upper cycle arc (#15803D) */}
      <path
        d="M11 21a11 11 0 0 1 20.4-5.5"
        stroke="#15803D"
        strokeWidth="1.35"
        strokeLinecap="round"
      />
      <path
        d="M28.2 15.2l3.4.5-.8-3.3"
        stroke="#15803D"
        strokeWidth="1.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Lower cycle arc (#475569) */}
      <path
        d="M33 23a11 11 0 0 1-20.4 5.5"
        stroke="#475569"
        strokeWidth="1.35"
        strokeLinecap="round"
      />
      <path
        d="M15.8 28.8l-3.4-.5.8 3.3"
        stroke="#475569"
        strokeWidth="1.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Center leaf motif */}
      <path
        d="M22 25.5c0-4.2 3-7.5 6.8-7.5 0 4.2-3 7.5-6.8 7.5z"
        fill="#FFFFFF"
        stroke="#15803D"
        strokeWidth="1.25"
        strokeLinejoin="round"
      />
      <path
        d="M22 25.5c0-3.2-2.2-5.7-5.2-5.7 0 3.2 2.2 5.7 5.2 5.7z"
        fill="#FFFFFF"
        stroke="#15803D"
        strokeWidth="1.25"
        strokeLinejoin="round"
      />
      <line
        x1="22"
        y1="25.5"
        x2="22"
        y2="29"
        stroke="#15803D"
        strokeWidth="1.25"
        strokeLinecap="round"
      />

      {/* Soil strata hairlines */}
      <path
        d="M17 29.5h10M19 32h6"
        stroke="#475569"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
    </svg>
  );
}
