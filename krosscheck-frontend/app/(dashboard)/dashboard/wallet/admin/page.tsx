// app/(dashboard)/dashboard/wallet/admin/page.tsx
import { WalletDashboardOverview } from './components/DashboardOverview';
import { UserSearch } from './components/UserSearch';

export default function AdminWalletDashboard() {
  return (
    <div className="p-6 space-y-6">
      <h1 className="text-3xl font-bold">Wallet Management</h1>
      
      <WalletDashboardOverview />
      
      <UserSearch />
    </div>
  );
}