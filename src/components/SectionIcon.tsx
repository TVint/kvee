interface SectionIconProps {
  sectionId: string;
  size?: number;
}

/**
 * Minimal Swiss/Brutalist 1px-grid SVG icons tailored to each KVEE archive section.
 */
export function SectionIcon({ sectionId, size = 15 }: SectionIconProps) {
  const common = {
    width: size,
    height: size,
    viewBox: '0 0 16 16',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.45,
    strokeLinecap: 'square' as const,
    strokeLinejoin: 'miter' as const,
    'aria-hidden': true,
  };

  switch (sectionId) {
    case 'grafica':
      // Graphic design / geometric drafting cross & square
      return (
        <svg {...common}>
          <rect x="2" y="2" width="12" height="12" />
          <line x1="2" y1="14" x2="14" y2="2" />
          <line x1="8" y1="2" x2="8" y2="14" />
        </svg>
      );
    case 'pittura':
      // Canvas / framed painting gesture
      return (
        <svg {...common}>
          <rect x="1.5" y="2.5" width="13" height="11" />
          <path d="M3.5 10.5 L6.5 6.5 L9 9 L11 6.5 L12.5 10.5" />
        </svg>
      );
    case 'installazione':
      // 3D spatial sculpture / isometric wireframe cube
      return (
        <svg {...common}>
          <polygon points="8,1.5 14,4.75 14,11.25 8,14.5 2,11.25 2,4.75" />
          <polyline points="2,4.75 8,8 14,4.75" />
          <line x1="8" y1="8" x2="8" y2="14.5" />
        </svg>
      );
    case 'gallery':
      // Asymmetric masonry grid
      return (
        <svg {...common}>
          <rect x="2" y="2" width="5" height="6.5" />
          <rect x="9" y="2" width="5" height="4" />
          <rect x="2" y="10.5" width="5" height="3.5" />
          <rect x="9" y="8" width="5" height="6" />
        </svg>
      );
    case 'bio':
      // Manifesto / editorial sheet
      return (
        <svg {...common}>
          <rect x="2.5" y="1.5" width="11" height="13" />
          <line x1="5" y1="5" x2="11" y2="5" />
          <line x1="5" y1="8" x2="11" y2="8" />
          <line x1="5" y1="11" x2="8.5" y2="11" />
        </svg>
      );
    case 'shop':
      // Brutalist editions / shop tote
      return (
        <svg {...common}>
          <rect x="2.5" y="5.5" width="11" height="8.5" />
          <path d="M5.5 5.5 V3.5 A2.5 2.5 0 0 1 10.5 3.5 V5.5" />
        </svg>
      );
    default:
      return (
        <svg {...common}>
          <rect x="3" y="3" width="10" height="10" />
        </svg>
      );
  }
}
