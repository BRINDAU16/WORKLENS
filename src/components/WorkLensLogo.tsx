interface WorkLensLogoProps {
  /** Width of the camera icon in px */
  size?: number;
  /** Show the wordmark beside the icon */
  showText?: boolean;
  /** Collapsed — show icon only, no text */
  collapsed?: boolean;
  /** Override wordmark text color (e.g. '#ffffff' on dark backgrounds) */
  textColor?: string;
}

/**
 * WorkLens camera logo matching the brand image:
 *  - Navy (#1F2C8B) camera body
 *  - Electric-blue (#2E5BFF) inner details + wifi-arc lines
 *  - Cyan (#26B8FF) bottom stripe accent
 *  - Silver/grey metallic lens ring
 *  - Sparkle stars (white)
 */
export default function WorkLensLogo({
  size = 36,
  showText = true,
  collapsed = false,
  textColor,
}: WorkLensLogoProps) {
  const show = showText && !collapsed;
  // If textColor provided, use it for both halves; otherwise navy for WORK, blue for LENS
  const workColor  = textColor ?? '#1F2C8B';
  const lensColor  = textColor ?? '#2E5BFF';
  const subColor   = textColor ? `${textColor}99` : undefined;

  return (
    <div className="flex items-center gap-2.5 overflow-hidden min-w-0">
      {/* ── Camera SVG icon ── */}
      <svg
        width={size}
        height={Math.round(size * 0.78)}
        viewBox="0 0 46 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="flex-shrink-0"
        aria-label="WorkLens logo"
      >
        {/* Camera body */}
        <rect x="1" y="7" width="44" height="28" rx="5" fill="#1F2C8B" />

        {/* Viewfinder bump on top */}
        <rect x="16" y="2" width="14" height="7" rx="3" fill="#1F2C8B" />

        {/* Flash hotshoe (small rectangle top-right) */}
        <rect x="34" y="4" width="5" height="3" rx="1" fill="#2E5BFF" />

        {/* Bottom cyan stripe — the accent from the logo */}
        <rect x="1" y="30" width="44" height="5" rx="2" fill="#26B8FF" />

        {/* Inner frame (slightly lighter navy) */}
        <rect x="5" y="11" width="36" height="20" rx="3" fill="#253499" />

        {/* Wifi-arc signal lines (electric blue) */}
        <path d="M23 16 Q23 13 26.5 13" stroke="#2E5BFF" strokeWidth="1.6" strokeLinecap="round" fill="none" />
        <path d="M23 16 Q23 11 28.5 10.5" stroke="#2E5BFF" strokeWidth="1.6" strokeLinecap="round" fill="none" />
        <path d="M23 16 Q23 8.5 31 8.5" stroke="#2E5BFF" strokeWidth="1.4" strokeLinecap="round" fill="none" strokeOpacity="0.6" />

        {/* Lens outer ring — silver/grey metallic */}
        <circle cx="23" cy="21" r="9.5" fill="#9CA3AF" />
        <circle cx="23" cy="21" r="8.2" fill="#6B7280" />

        {/* Lens inner rings */}
        <circle cx="23" cy="21" r="6.5" fill="#374151" />
        <circle cx="23" cy="21" r="4.5" fill="#1F2C8B" />
        <circle cx="23" cy="21" r="2.5" fill="#111827" />

        {/* Lens glare highlights */}
        <circle cx="20.5" cy="18.5" r="1.2" fill="white" fillOpacity="0.55" />
        <circle cx="25.5" cy="24" r="0.7" fill="white" fillOpacity="0.35" />

        {/* Sparkle stars — white (top-left and bottom-right of body) */}
        {/* Top-left sparkle */}
        <path d="M9 14 L9.5 12 L10 14 L12 14.5 L10 15 L9.5 17 L9 15 L7 14.5 Z" fill="white" fillOpacity="0.9" />
        {/* Bottom-right sparkle */}
        <path d="M36 23 L36.4 21.5 L36.8 23 L38.3 23.4 L36.8 23.8 L36.4 25.3 L36 23.8 L34.5 23.4 Z" fill="white" fillOpacity="0.75" />

        {/* Right-side small rectangle detail (from the logo) */}
        <rect x="37" y="18" width="3.5" height="5" rx="1" fill="#2E5BFF" fillOpacity="0.7" />
      </svg>

      {/* ── Wordmark ── */}
      {show && (
        <div className="overflow-hidden min-w-0">
          <p className="font-extrabold text-[15px] leading-none tracking-tight whitespace-nowrap">
            <span style={{ color: workColor }}>WORK</span>
            <span style={{ color: lensColor }}>LENS</span>
          </p>
          <p className="text-[10px] mt-0.5 whitespace-nowrap tracking-wide"
            style={{ color: subColor ?? '#8A94B0' }}>
            See Beyond Every Gig
          </p>
        </div>
      )}
    </div>
  );
}
