import { useState } from 'react';
import type { Product } from '../../shared/types.ts';

interface ProductVisualProps {
  product: Product;
  className?: string;
}

function StudioArtApple() {
  return (
    <svg
      viewBox="0 0 400 300"
      className="h-full w-full"
      role="img"
      aria-label="Apple Choco Delight — crisp apple slices dipped in smooth chocolate"
    >
      <defs>
        <linearGradient id="travertineApple" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#EFE7DA" />
          <stop offset="100%" stopColor="#E1D5C1" />
        </linearGradient>
        <linearGradient id="appleFlesh" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#F8EED8" />
          <stop offset="100%" stopColor="#E8D2A7" />
        </linearGradient>
        <linearGradient id="darkChoco" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#4A2B1D" />
          <stop offset="55%" stopColor="#2A160E" />
          <stop offset="100%" stopColor="#1B0E08" />
        </linearGradient>
        <linearGradient id="whiteChoco" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FFFBF4" />
          <stop offset="100%" stopColor="#E7D8C0" />
        </linearGradient>
      </defs>
      <rect width="400" height="300" fill="url(#travertineApple)" />
      {/* Limestone slab */}
      <polygon points="36,192 364,192 384,234 16,234" fill="#D9CCB7" />
      <rect x="16" y="234" width="368" height="22" fill="#C4B49B" />
      {/* Five studio apple wedges dipped in chocolate */}
      {[
        { x: 76, y: 184, rot: -18, white: false },
        { x: 138, y: 172, rot: -6, white: true },
        { x: 202, y: 178, rot: 4, white: false },
        { x: 266, y: 170, rot: 10, white: true },
        { x: 324, y: 184, rot: 20, white: false },
      ].map((slice, idx) => (
        <g key={idx} transform={`translate(${slice.x}, ${slice.y}) rotate(${slice.rot})`}>
          <ellipse cx="2" cy="36" rx="34" ry="8" fill="#543F2D" opacity="0.18" />
          {/* Apple wedge silhouette */}
          <path
            d="M -34 10 C -34 -34, 34 -34, 34 10 C 30 30, -30 30, -34 10 Z"
            fill="url(#appleFlesh)"
            stroke="#B63D34"
            strokeWidth="4"
          />
          {/* Half-dipped chocolate coat */}
          <path
            d="M -35 2 C -18 12, -8 -4, 4 6 C 14 14, 24 0, 35 6 L 34 14 C 28 32, -28 32, -34 14 Z"
            fill={slice.white ? 'url(#whiteChoco)' : 'url(#darkChoco)'}
          />
          {/* Delicate sheen */}
          <path
            d="M -18 14 Q -4 20 12 16"
            fill="none"
            stroke={slice.white ? '#FFFFFF' : '#7B513E'}
            strokeWidth="2"
            strokeLinecap="round"
            opacity="0.6"
          />
          {/* Drizzle */}
          <path
            d="M -22 10 Q -8 24 6 12 T 24 18"
            fill="none"
            stroke={slice.white ? '#3A2116' : '#F4EAD8'}
            strokeWidth="1.6"
            strokeLinecap="round"
            opacity="0.85"
          />
        </g>
      ))}
      <text
        x="200"
        y="46"
        textAnchor="middle"
        fill="#6D4735"
        fontSize="11"
        fontFamily="Plus Jakarta Sans, sans-serif"
        letterSpacing="2.8"
      >
        5 PIECES · ARTISAN BATCH
      </text>
      <text
        x="200"
        y="74"
        textAnchor="middle"
        fill="#241610"
        fontSize="22"
        fontFamily="Playfair Display, Georgia, serif"
        fontWeight="600"
      >
        Apple Choco Delight
      </text>
    </svg>
  );
}

function StudioArtBanana() {
  return (
    <svg
      viewBox="0 0 400 300"
      className="h-full w-full"
      role="img"
      aria-label="Banana Choco Dream — soft banana bites coated in creamy chocolate"
    >
      <defs>
        <linearGradient id="travertineBanana" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#F1E9DC" />
          <stop offset="100%" stopColor="#DFD2BC" />
        </linearGradient>
        <linearGradient id="bananaCore" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FBEAB6" />
          <stop offset="100%" stopColor="#E6C97D" />
        </linearGradient>
        <linearGradient id="darkBananaChoco" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#4F2E1E" />
          <stop offset="60%" stopColor="#28150D" />
          <stop offset="100%" stopColor="#1A0E08" />
        </linearGradient>
        <linearGradient id="whiteBananaChoco" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FFFDF8" />
          <stop offset="100%" stopColor="#E5D5BA" />
        </linearGradient>
      </defs>
      <rect width="400" height="300" fill="url(#travertineBanana)" />
      {/* Travertine pedestal */}
      <polygon points="36,192 364,192 384,234 16,234" fill="#D9CCB7" />
      <rect x="16" y="234" width="368" height="22" fill="#C2B196" />
      {/* Five gourmet chocolate-dipped banana coins */}
      {[
        { x: 78, y: 194, white: false },
        { x: 139, y: 178, white: true },
        { x: 200, y: 196, white: false },
        { x: 262, y: 178, white: true },
        { x: 322, y: 194, white: false },
      ].map((bite, idx) => (
        <g key={idx} transform={`translate(${bite.x}, ${bite.y})`}>
          <ellipse cx="0" cy="22" rx="28" ry="8" fill="#523C2B" opacity="0.2" />
          {/* Coin side */}
          <path
            d="M -25 0 L -25 14 A 25 12 0 0 0 25 14 L 25 0 Z"
            fill={bite.white ? '#D9C5A3' : '#1E0F09'}
          />
          {/* Top banana disc */}
          <ellipse cx="0" cy="0" rx="25" ry="12" fill="url(#bananaCore)" />
          <ellipse cx="0" cy="0" rx="25" ry="12" fill="none" stroke="#C8A962" strokeWidth="1" opacity="0.5" />
          {/* Glossy dipped half */}
          <path
            d="M -25 0 A 25 12 0 0 0 25 0 C 18 -3, 12 5, 0 2 C -12 -1, -16 4, -25 0 Z"
            fill={bite.white ? 'url(#whiteBananaChoco)' : 'url(#darkBananaChoco)'}
          />
          {/* Subtle gold leaf fleck */}
          <circle cx="8" cy="6" r="1.7" fill="#C8A56B" />
          <circle cx="-10" cy="-2" r="1.2" fill="#C8A56B" opacity="0.7" />
        </g>
      ))}
      <text
        x="200"
        y="46"
        textAnchor="middle"
        fill="#6D4735"
        fontSize="11"
        fontFamily="Plus Jakarta Sans, sans-serif"
        letterSpacing="2.8"
      >
        5 PIECES · ARTISAN BATCH
      </text>
      <text
        x="200"
        y="74"
        textAnchor="middle"
        fill="#241610"
        fontSize="22"
        fontFamily="Playfair Display, Georgia, serif"
        fontWeight="600"
      >
        Banana Choco Dream
      </text>
    </svg>
  );
}

export function ProductVisual({ product, className = '' }: ProductVisualProps) {
  const [imgFailed, setImgFailed] = useState(false);

  if (product.imageUrl && !imgFailed) {
    return (
      <img
        src={product.imageUrl}
        alt={product.name}
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className={`h-full w-full object-cover ${className}`}
      />
    );
  }

  if (product.visualKey === 'apple') {
    return <StudioArtApple />;
  }

  if (product.visualKey === 'banana') {
    return <StudioArtBanana />;
  }

  return (
    <div
      className={`flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#F3EDE3] to-[#E6DCCB] px-6 text-center ${className}`}
    >
      <span className="text-xs tracking-[0.2em] text-[#6D4735] uppercase">
        {product.piecesPerPack} Pieces Per Pack
      </span>
      <span className="mt-2 font-display text-2xl font-semibold text-[#241610]">
        {product.name}
      </span>
    </div>
  );
}
