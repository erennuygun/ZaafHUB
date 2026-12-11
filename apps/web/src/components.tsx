import type { ReactNode } from 'react';
import { LoaderCircle } from 'lucide-react';

export function Spinner() {
  return <LoaderCircle aria-label="Loading" className="spin" size={16} />;
}

export function Notice({
  children,
  kind = 'info',
}: {
  children: ReactNode;
  kind?: 'success' | 'error' | 'info';
}) {
  return (
    <div className={`notice ${kind}`} role={kind === 'error' ? 'alert' : 'status'}>
      {children}
    </div>
  );
}
