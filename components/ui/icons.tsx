import type { SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement> & { size?: number };

function Svg({ size = 24, children, ...rest }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...rest}
    >
      {children}
    </svg>
  );
}

export const BoltIcon = (p: IconProps) => <Svg {...p}><path d="M13 2L4 14h7l-1 8 9-12h-7z" /></Svg>;
export const WaterIcon = (p: IconProps) => <Svg {...p}><path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z" /></Svg>;
export const WifiIcon = (p: IconProps) => <Svg {...p}><path d="M2 9a15 15 0 0 1 20 0M5 12.5a10 10 0 0 1 14 0M8.5 16a5 5 0 0 1 7 0M12 19.5h.01" /></Svg>;
export const ShieldIcon = (p: IconProps) => <Svg {...p}><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z" /></Svg>;
export const SofaIcon = (p: IconProps) => <Svg {...p}><path d="M4 11V8a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v3M2 11h20v6H2zM4 17v2M20 17v2" /></Svg>;
export const BusIcon = (p: IconProps) => <Svg {...p}><path d="M5 4h14a1 1 0 0 1 1 1v11H4V5a1 1 0 0 1 1-1zM4 11h16M7 19v-3M17 19v-3" /></Svg>;
export const ParkingIcon = (p: IconProps) => <Svg {...p}><rect x="4" y="4" width="16" height="16" rx="3" /><path d="M10 16V8h3a2.5 2.5 0 0 1 0 5h-3" /></Svg>;
export const PinIcon = (p: IconProps) => <Svg {...p}><path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21z" /><circle cx="12" cy="9.5" r="2" /></Svg>;
export const BedIcon = (p: IconProps) => <Svg strokeWidth={1.7} {...p}><path d="M3 18V7M3 14h18v4M21 14v-2a3 3 0 0 0-3-3h-7v5" /><circle cx="7" cy="11" r="1.6" /></Svg>;
export const LaundryIcon = (p: IconProps) => <Svg strokeWidth={1.7} {...p}><rect x="5" y="3" width="14" height="18" rx="2" /><circle cx="12" cy="13" r="4" /><path d="M8 6.5h.01" /></Svg>;
export const FoodIcon = (p: IconProps) => <Svg strokeWidth={1.7} {...p}><path d="M7 3v18M4 3v5a3 3 0 0 0 6 0V3M17 21V3c-2 0-3.5 2.5-3.5 6s1.5 4 3.5 4" /></Svg>;
export const PlusIcon = (p: IconProps) => <Svg {...p}><path d="M12 5v14M5 12h14" /></Svg>;
export const HomeIcon = (p: IconProps) => <Svg strokeWidth={2.2} {...p}><path d="M4 11l8-7 8 7v9H4z" /></Svg>;
export const MenuIcon = (p: IconProps) => <Svg strokeWidth={2} {...p}><path d="M4 8h16M4 16h16" /></Svg>;
export const CloseIcon = (p: IconProps) => <Svg strokeWidth={2} {...p}><path d="M6 6l12 12M18 6L6 18" /></Svg>;

export function WhatsAppIcon({ size = 28, ...rest }: IconProps) {
  return (
    <Svg size={size} {...rest}>
      <path d="M4 20l1.3-3.9A8 8 0 1 1 8 19z" />
      <path
        d="M9.5 9.5c.3 1.7 1.8 3.4 3.5 4l1-1 1.6.8c-.2 1-1 1.6-2 1.5-2.7-.4-4.9-2.6-5.3-5.3-.1-1 .5-1.8 1.5-2l.8 1.6z"
        fill="currentColor"
        stroke="none"
      />
    </Svg>
  );
}

export function Logo({ size = 30 }: { size?: number }) {
  return (
    <svg width={size} height={(size * 34) / 30} viewBox="0 0 32 34" aria-hidden="true">
      <path d="M16 2C9.4 2 4 7.2 4 13.6 4 22 16 32 16 32s12-10 12-18.4C28 7.2 22.6 2 16 2z" fill="#6CC2FF" />
      <path
        d="M10.5 18V10.5l5.5 5.5 5.5-5.5V18"
        fill="none"
        stroke="#060C2E"
        strokeWidth="2.4"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </svg>
  );
}
