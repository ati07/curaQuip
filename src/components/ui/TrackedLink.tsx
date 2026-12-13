'use client';

import { gaEvent, logWaClick, logCallClick } from '@/lib/analytics';

interface TrackedLinkProps extends React.AnchorHTMLAttributes<HTMLAnchorElement> {
  event: string;
  params?: Record<string, unknown>;
}

export default function TrackedLink({ event, params, onClick, ...props }: TrackedLinkProps) {
  return (
    <a
      {...props}
      onClick={(e) => {
        if (event === 'whatsapp_click') {
          logWaClick(String(params?.source ?? 'unknown'));
        } else if (event === 'call_click') {
          logCallClick(String(params?.source ?? 'unknown'));
        } else {
          gaEvent(event, params);
        }
        onClick?.(e);
      }}
    />
  );
}
