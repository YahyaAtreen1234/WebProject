'use client';

import { Suspense } from 'react';
import UserPanel from '@/components/UserPanel';

export default function UserDashboardPage() {
  return (
    <Suspense fallback={<div className="min-h-[65vh] animate-pulse bg-midnight-950" />}>
      <UserPanel />
    </Suspense>
  );
}
