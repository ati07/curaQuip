'use client';

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function AccountRentalsPage() {
  const router = useRouter();
  useEffect(() => {
    router.replace('/account');
  }, [router]);

  return <div className="min-h-screen bg-slate-50 flex items-center justify-center text-xs text-slate-500">Redirecting to customer rentals...</div>;
}
