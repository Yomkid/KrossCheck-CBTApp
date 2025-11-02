'use client';

import React from 'react';
import { useAuth } from '@/contexts/AuthContext';
import StudentResults from './components/StudentResults';
import OrgResults from './components/OrgResults';

export default function ResultsPage() {
  const { user, role, org: activeOrg } = useAuth();
  const isOrg = !!activeOrg && !role?.isSystem ? true : false;
  const isSystemAdmin = role?.isSystem;

  // If user belongs to an org, show OrgResults; otherwise, StudentResults
  return (
    <div className="p-6">
      {isSystemAdmin || isOrg ? <OrgResults /> : <StudentResults />}
    </div>
  );
}
