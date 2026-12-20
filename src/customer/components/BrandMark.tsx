import { useState } from 'react';
import { useStore } from '../context/StoreContext.tsx';

interface BrandMarkProps {
  tone?: 'dark' | 'light';
  size?: 'sm' | 'md' | 'lg';
}

export function BrandMark({ tone = 'dark', size = 'md' }: BrandMarkProps) {
  const { settings } = useStore();
  const [imgFailed, setImgFailed] = useState(false);

  const heightClass = size === 'lg' ? 'h-12' : size === 'sm' ? 'h-7' : 'h-8';
  const textSize =
    size === 'lg' ? 'text-3xl' : size === 'sm' ? 'text-lg' : 'text-[22px]';
  const colorClass = tone === 'light' ? 'text-[#FAF7F2]' : 'text-[#241610]';

  if (settings.logoUrl && !imgFailed) {
    return (
      <img
        src={settings.logoUrl}
        alt={settings.brandName || 'CacaoBloom'}
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className={`${heightClass} w-auto max-w-[180px] object-contain shrink-0`}
      />
    );
  }

  return (
    <span
      className={`font-display ${textSize} font-semibold tracking-tight whitespace-nowrap shrink-0 ${colorClass}`}
    >
      Cacao<span className="text-[#B08A4E]">Bloom</span>
    </span>
  );
}
