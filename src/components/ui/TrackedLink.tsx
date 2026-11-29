'use client';

import { gaEvent } from '@/lib/analytics';

interface TrackedLinkProps extends React.AnchorHTMLAttributes<HTMLAnchorElement> {
  event: string;
  params?: Record<string, unknown>;
}

export default function TrackedLink({ event, params, onClick, ...props }: TrackedLinkProps) {
  return (
    <a
      {...props}
      onClick={(e) => {
        gaEvent(event, params);
        onClick?.(e);
      }}
    />
  );
}
