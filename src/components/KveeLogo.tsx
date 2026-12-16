interface KveeLogoProps {
  height?: number;
  className?: string;
}

/**
 * Exact vector geometry from /assets/logo.svg (Logo.svg),
 * rendered with currentColor to strictly follow the 2-tone Dark/Light inversion.
 */
export function KveeLogo({ height = 24, className }: KveeLogoProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="65 33 332 123"
      height={height}
      fill="currentColor"
      aria-label="KVEE"
      role="img"
      className={className}
      style={{ display: 'block', width: 'auto' }}
    >
      <polygon points="65.5 94.65 88.49 64 130.07 64 103.18 97.65 140.06 155 184.88 155 140.15 64 179.46 64 196.34 115 213.42 64 250.1 64 213.44 155.26 321.5 155.14 321.5 128 259.5 128 259.5 103 321.5 103 321.5 88 260.5 88 260.5 64 321.5 64 321.5 33 65.5 33 65.5 94.65" />
      <polygon points="67.5 134.55 67.5 155 103.39 155 81.21 120.93 67.5 134.55" />
      <rect x="348.5" y="68" width="48" height="17" />
      <rect x="348.5" y="103" width="48" height="24" />
    </svg>
  );
}
