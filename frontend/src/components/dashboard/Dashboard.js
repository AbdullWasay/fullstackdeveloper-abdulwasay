import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import FileUpload from './FileUpload';
import KPICards from './KPICards';
import LogTable from './LogTable';
import TopSections from './TopSections';

const Dashboard = () => {
  const { user, logout } = useAuth();
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  const handleLogout = () => {
    logout();
  };

  const handleFileUploadSuccess = () => {
    // Trigger refresh of all dashboard components
    setRefreshTrigger(prev => prev + 1);
  };

  return (
    <div className="dashboard-container">
      <header className="dashboard-header">
        <div className="header-content">
          <button className="logout-button" onClick={handleLogout}>
            Logout
          </button>
        </div>
      </header>

      <main className="dashboard-main">
        <div className="dashboard-content">
          <div className="dashboard-welcome">
            <h1 className="dashboard-title">Welcome, {user?.email?.split('@')[0] || 'User'}</h1>
          </div>

          {/* KPI Cards */}
          <KPICards refreshTrigger={refreshTrigger} />

        

          {/* Log Table with Filters */}
          <LogTable refreshTrigger={refreshTrigger} />

          {/* Bottom Sections: Top Pages, Top IPs, and Charts */}
          <div className="bottom-sections">
            <TopSections refreshTrigger={refreshTrigger} />
          </div>

            {/* File Upload Section */}
          <FileUpload onUploadSuccess={handleFileUploadSuccess} />
        </div>
      </main>
    </div>
  );
};

export default Dashboard;
