import { Suspense, useLayoutEffect, useRef } from 'react';
import type { ReactNode } from 'react';
import type { PageId } from '../types/crm';
import { WorkspaceLoader } from './WorkspaceLoader';

function PageMotion({ page, children }: { page: PageId; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    if (!ref.current?.animate || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const animation = ref.current.animate(
      [{ opacity: 0, transform: 'translateY(4px)' }, { opacity: 1, transform: 'translateY(0)' }],
      { duration: 180, easing: 'ease-out' },
    );
    return () => animation.cancel();
  }, [page]);

  return <div ref={ref} data-workspace-page={page}>{children}</div>;
}

export function WorkspacePage({ page, loadingLabel, children }: { page: PageId; loadingLabel: string; children: ReactNode }) {
  return (
    <Suspense fallback={<WorkspaceLoader label={loadingLabel} />}>
      <PageMotion page={page}>{children}</PageMotion>
    </Suspense>
  );
}
