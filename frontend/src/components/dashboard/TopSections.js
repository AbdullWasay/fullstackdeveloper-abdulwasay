import axios from 'axios';
import { useEffect, useState } from 'react';
import Chart from './Chart';

const TopSections = ({ refreshTrigger }) => {
  const [topUrls, setTopUrls] = useState([]);
  const [topIps, setTopIps] = useState([]);
  const [methodBreakdown, setMethodBreakdown] = useState([]);
  const [osBreakdown, setOsBreakdown] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAllData();
  }, [refreshTrigger]);

  const fetchAllData = async () => {
    try {
      setLoading(true);
      const [urlsRes, ipsRes, methodsRes, osRes] = await Promise.all([
        axios.get(`${process.env.REACT_APP_API_URL}/analytics/top-urls`),
        axios.get(`${process.env.REACT_APP_API_URL}/analytics/top-ips`),
        axios.get(`${process.env.REACT_APP_API_URL}/analytics/method-breakdown`),
        axios.get(`${process.env.REACT_APP_API_URL}/analytics/os-breakdown`)
      ]);

      if (urlsRes.data.success) setTopUrls(urlsRes.data.data);
      if (ipsRes.data.success) setTopIps(ipsRes.data.data);
      if (methodsRes.data.success) setMethodBreakdown(methodsRes.data.data);
      if (osRes.data.success) setOsBreakdown(osRes.data.data);
    } catch (error) {
      console.error('Error fetching top sections data:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="top-sections">
        <div className="loading-container">
          <div className="loading-spinner"></div>
          <span>Loading analytics...</span>
        </div>
      </div>
    );
  }

  return (
    <>
      {/* Top row: Top Pages, Top IPs, HTTP Methods Chart */}
      <div className="top-row-sections">
        {/* Top 5 Most Requested Pages */}
        <div className="bottom-section">
          <h3 className="section-title">Top 5 Most Requested Pages</h3>
          <div className="top-list">
            {topUrls.slice(0, 5).map((item, index) => (
              <div key={index} className="top-item">
                <div className="item-info">
                  <span className="item-name" title={item.url}>
                    {item.url.length > 30 ? `${item.url.substring(0, 30)}...` : item.url}
                  </span>
                  <span className="item-count">{item.request_count} requests</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Top 5 Active IPs */}
        <div className="bottom-section">
          <h3 className="section-title">Top 5 Active IPs</h3>
          <div className="top-list">
            {topIps.slice(0, 5).map((item, index) => (
              <div key={index} className="top-item">
                <div className="item-info">
                  <span className="item-name">{item.ip_address}</span>
                  <span className="item-count">{item.request_count} requests</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* HTTP Methods Chart */}
        <div className="bottom-section chart-section">
          <h3 className="section-title">Requests by HTTP Method</h3>
          <Chart
            data={methodBreakdown}
            type="pie"
            dataKey="count"
            nameKey="method"
            colors={['#4db6ac', '#26a69a', '#00695c', '#80cbc4', '#b2dfdb']}
          />
        </div>
      </div>

      {/* Bottom row: Operating Systems Chart - Full Width */}
      <div className="full-width-section">
        <div className="bottom-section chart-section os-chart">
          <h3 className="section-title">Visitors by Operating System</h3>
          <Chart
            data={osBreakdown.slice(0, 6)} // Show top 6 OS
            type="pie"
            dataKey="count"
            nameKey="operating_system"
            colors={['#4db6ac', '#26a69a', '#00695c', '#80cbc4', '#b2dfdb', '#006064']}
          />
        </div>
      </div>
    </>
  );
};

export default TopSections;
