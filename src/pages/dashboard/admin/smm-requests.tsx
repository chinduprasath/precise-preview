import React from 'react';
import Sidebar from '@/components/layout/Sidebar';
import Header from '@/components/layout/Header';
import SmmOperationsWorkspace from '@/components/admin/marketing/SmmOperationsWorkspace';
import { Briefcase } from 'lucide-react';

const AdminSmmRequestsPage: React.FC = () => {
  return (
    <div className="flex h-screen bg-background">
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <Header />
        <main className="flex-1 overflow-y-auto p-6">
          <div className="max-w-7xl mx-auto space-y-5">
            <div>
              <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
                <Briefcase className="h-6 w-6 text-primary" />
                <span>Social Media Management Operations</span>
              </h1>
              <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
                Internal Marketing Operations workspace for reviewing agency SMM requests, preparing custom proposals, and managing active client workspaces.
              </p>
            </div>

            <SmmOperationsWorkspace />
          </div>
        </main>
      </div>
    </div>
  );
};

export default AdminSmmRequestsPage;
