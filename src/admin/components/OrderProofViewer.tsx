import { useEffect, useState } from 'react';
import { fetchProtectedProofBlobUrl } from '../api.ts';

interface OrderProofViewerProps {
  proofUrl: string;
  className?: string;
}

export function OrderProofViewer({ proofUrl, className }: OrderProofViewerProps) {
  const [src, setSrc] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    let createdBlob: string | null = null;
    setSrc(null);
    setError(null);
    fetchProtectedProofBlobUrl(proofUrl)
      .then((url) => {
        if (!active) {
          if (url.startsWith('blob:')) URL.revokeObjectURL(url);
          return;
        }
        if (url.startsWith('blob:')) createdBlob = url;
        setSrc(url);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load proof.');
      });
    return () => {
      active = false;
      if (createdBlob) URL.revokeObjectURL(createdBlob);
    };
  }, [proofUrl]);

  if (error) return <p className="text-xs text-[#991B1B]">{error}</p>;
  if (!src) return <div className="h-44 animate-pulse rounded bg-[#EFEAE3]" />;
  return (
    <img
      src={src}
      alt="Customer uploaded UPI payment proof"
      className={
        className ||
        'max-h-72 w-full rounded border border-[#E2DAD0] bg-[#FAF7F2] object-contain'
      }
    />
  );
}
