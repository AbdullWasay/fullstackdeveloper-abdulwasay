import axios from 'axios';
import { useEffect, useState } from 'react';

const KPICards = ({ refreshTrigger }) => {
  const [kpiData, setKpiData] = useState({
    totalRequests: 0,
    uniqueVisitors: 0,
    serverErrors: 0,
    clientErrors: 0
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchKPIData();
  }, [refreshTrigger]);

  const fetchKPIData = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`${process.env.REACT_APP_API_URL}/analytics/kpi`);
      if (response.data.success) {
        setKpiData(response.data.data);
      }
    } catch (error) {
      console.error('Error fetching KPI data:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatNumber = (num) => {
    if (num >= 1000000) {
      return (num / 1000000).toFixed(1) + 'M';
    } else if (num >= 1000) {
      return (num / 1000).toFixed(1) + 'K';
    }
    return num.toString();
  };

  const kpiCards = [
    {
      title: 'Total Requests',
      value: formatNumber(kpiData.totalRequests)
    },
    {
      title: 'Unique Visitors',
      value: formatNumber(kpiData.uniqueVisitors)
    },
    {
      title: 'Server Errors',
      value: formatNumber(kpiData.serverErrors)
    },
    {
      title: 'Client Errors',
      value: formatNumber(kpiData.clientErrors)
    }
  ];

  if (loading) {
    return (
      <div className="kpi-section">
        <div className="kpi-grid">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="kpi-card loading">
              <div className="loading-placeholder"></div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="kpi-section">
      <div className="kpi-grid">
        {kpiCards.map((card, index) => (
          <div
            key={index}
            className="kpi-card"
          >
            <div className="kpi-content">
              <h3 className="kpi-title">{card.title}</h3>
              <div className="kpi-value">
                {card.value}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default KPICards;
