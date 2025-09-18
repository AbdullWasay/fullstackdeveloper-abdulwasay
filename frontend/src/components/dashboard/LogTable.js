import axios from 'axios';
import { useEffect, useState } from 'react';

const LogTable = ({ refreshTrigger }) => {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 20,
    totalCount: 0,
    totalPages: 0
  });
  const [filters, setFilters] = useState({
    statusCode: '',
    method: '',
    ipAddress: '',
    url: '',
    search: '' // Global search field
  });

  useEffect(() => {
    fetchLogs();
  }, [refreshTrigger, pagination.page, filters]);

  const fetchLogs = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        page: pagination.page,
        limit: pagination.limit,
        ...Object.fromEntries(
          Object.entries(filters).filter(([_, value]) => value !== '')
        )
      });

      const response = await axios.get(
        `${process.env.REACT_APP_API_URL}/analytics/logs?${params}`
      );

      if (response.data.success) {
        setLogs(response.data.data.logs);
        setPagination(prev => ({
          ...prev,
          ...response.data.data.pagination
        }));
      }
    } catch (error) {
      console.error('Error fetching logs:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleFilterChange = (filterName, value) => {
    setFilters(prev => ({
      ...prev,
      [filterName]: value
    }));
    setPagination(prev => ({ ...prev, page: 1 })); // Reset to first page
  };

  const handlePageChange = (newPage) => {
    setPagination(prev => ({ ...prev, page: newPage }));
  };

  const formatTimestamp = (timestamp) => {
    return new Date(timestamp).toLocaleString();
  };

  const getStatusColor = (statusCode) => {
    if (statusCode >= 200 && statusCode < 300) return '#10b981'; // green
    if (statusCode >= 300 && statusCode < 400) return '#3b82f6'; // blue
    if (statusCode >= 400 && statusCode < 500) return '#f59e0b'; // yellow
    if (statusCode >= 500) return '#ef4444'; // red
    return '#6b7280'; // gray
  };

  return (
    <div className="log-table-section">
      <div className="section-header">
        <h2 className="section-title">All Log Entries</h2>

        {/* Simplified Filters - Right Aligned */}
        <div className="filters-container">
          <div className="filter-group">
            <input
              type="text"
              placeholder="Search URL, IP, User Agent..."
              value={filters.search}
              onChange={(e) => handleFilterChange('search', e.target.value)}
              className="filter-input"
            />
          </div>

          <div className="filter-group">
            <select
              value={filters.method}
              onChange={(e) => handleFilterChange('method', e.target.value)}
              className="filter-select"
            >
              <option value="">All</option>
              <option value="GET">GET</option>
              <option value="POST">POST</option>
              <option value="PUT">PUT</option>
              <option value="DELETE">DELETE</option>
            </select>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="loading-container">
          <div className="loading-spinner"></div>
          <span>Loading logs...</span>
        </div>
      ) : (
        <>
          <div className="table-container">
            <table className="log-table">
              <thead>
                <tr>
                  <th>Timestamp</th>
                  <th>URL</th>
                  <th>Method</th>
                  <th>Status Code</th>
                  <th>User Agent</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((log) => (
                  <tr key={log.id}>
                    <td>{formatTimestamp(log.timestamp)}</td>
                    <td className="url-cell" title={log.url}>
                      {log.url}
                    </td>
                    <td>
                      <span className={`method-badge method-${log.method?.toLowerCase()}`}>
                        {log.method}
                      </span>
                    </td>
                    <td>
                      <span
                        className="status-badge"
                        style={{ color: getStatusColor(log.status_code) }}
                      >
                        {log.status_code}
                      </span>
                    </td>
                    <td className="user-agent-cell" title={log.user_agent}>
                      {log.user_agent}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="pagination">
            <button
              onClick={() => handlePageChange(pagination.page - 1)}
              disabled={pagination.page <= 1}
              className="pagination-btn"
            >
              Previous
            </button>
            
            <span className="pagination-info">
              Page {pagination.page} of {pagination.totalPages} 
              ({pagination.totalCount} total entries)
            </span>
            
            <button
              onClick={() => handlePageChange(pagination.page + 1)}
              disabled={pagination.page >= pagination.totalPages}
              className="pagination-btn"
            >
              Next
            </button>
          </div>
        </>
      )}
    </div>
  );
};

export default LogTable;
