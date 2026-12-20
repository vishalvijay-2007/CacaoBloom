interface ChocolateDripDividerProps {
  topColor: string;
  bottomColor: string;
  flip?: boolean;
  className?: string;
}

/**
 * Sculpted melted-chocolate wave divider transitioning seamlessly between
 * deep cocoa and warm cream/ivory boutique sections.
 */
export function ChocolateDripDivider({
  topColor,
  bottomColor,
  flip = false,
  className = '',
}: ChocolateDripDividerProps) {
  return (
    <div
      aria-hidden="true"
      className={`relative -my-px w-full overflow-hidden leading-none ${className}`}
      style={{ backgroundColor: bottomColor }}
    >
      <svg
        viewBox="0 0 1440 110"
        preserveAspectRatio="none"
        className={`block h-14 w-full sm:h-20 lg:h-24 ${flip ? 'scale-y-[-1]' : ''}`}
      >
        <path
          d="M0,0 L1440,0 L1440,42 C1360,54 1315,96 1265,92 C1215,88 1190,46 1135,44 C1078,42 1045,104 995,102 C944,100 924,52 868,46 C810,40 785,84 730,86 C675,88 648,38 590,34 C532,30 500,98 446,96 C392,94 364,44 306,42 C248,40 218,86 164,84 C112,82 70,40 0,48 Z"
          fill={topColor}
        />
        <path
          d="M0,46 C70,38 112,80 164,82 C218,84 248,38 306,40 C364,42 392,92 446,94 C500,96 532,28 590,32 C648,36 675,86 730,84 C785,82 810,38 868,44 C924,50 944,98 995,100 C1045,102 1078,40 1135,42 C1190,44 1215,86 1265,90 C1315,94 1360,52 1440,40"
          fill="none"
          stroke="#C8A56B"
          strokeOpacity="0.28"
          strokeWidth="1.5"
        />
      </svg>
    </div>
  );
}
