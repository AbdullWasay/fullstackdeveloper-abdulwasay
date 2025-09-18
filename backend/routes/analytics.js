const express = require('express');
const { pool } = require('../config/database');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// KPI Summary Endpoint
router.get('/kpi', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;

    // Total Request Count
    const [totalRequests] = await pool.execute(
      'SELECT COUNT(*) as total FROM log_entries WHERE user_id = ?',
      [userId]
    );

    // Unique Visitor Count (unique IP addresses)
    const [uniqueVisitors] = await pool.execute(
      'SELECT COUNT(DISTINCT ip_address) as unique_visitors FROM log_entries WHERE user_id = ?',
      [userId]
    );

    // Total Server Errors (5xx)
    const [serverErrors] = await pool.execute(
      'SELECT COUNT(*) as server_errors FROM log_entries WHERE user_id = ? AND status_code >= 500 AND status_code < 600',
      [userId]
    );

    // Total Client Errors (4xx)
    const [clientErrors] = await pool.execute(
      'SELECT COUNT(*) as client_errors FROM log_entries WHERE user_id = ? AND status_code >= 400 AND status_code < 500',
      [userId]
    );

    res.json({
      success: true,
      data: {
        totalRequests: totalRequests[0].total,
        uniqueVisitors: uniqueVisitors[0].unique_visitors,
        serverErrors: serverErrors[0].server_errors,
        clientErrors: clientErrors[0].client_errors
      }
    });

  } catch (error) {
    console.error('Error fetching KPI data:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching KPI data'
    });
  }
});

// Logs Endpoint with Filtering and Pagination
router.get('/logs', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 50;
    const offset = (page - 1) * limit;

    // Build dynamic WHERE clause based on filters
    let whereConditions = ['user_id = ?'];
    let queryParams = [userId];

    // Status Code filter
    if (req.query.statusCode) {
      whereConditions.push('status_code = ?');
      queryParams.push(parseInt(req.query.statusCode));
    }

    // HTTP Method filter
    if (req.query.method) {
      whereConditions.push('method = ?');
      queryParams.push(req.query.method.toUpperCase());
    }

    // IP Address filter
    if (req.query.ipAddress) {
      whereConditions.push('ip_address = ?');
      queryParams.push(req.query.ipAddress);
    }

    // Date range filter
    if (req.query.startDate) {
      whereConditions.push('timestamp >= ?');
      queryParams.push(req.query.startDate);
    }

    if (req.query.endDate) {
      whereConditions.push('timestamp <= ?');
      queryParams.push(req.query.endDate);
    }

    // URL filter (partial match)
    if (req.query.url) {
      whereConditions.push('url LIKE ?');
      queryParams.push(`%${req.query.url}%`);
    }

    // Global search filter (searches across multiple fields)
    if (req.query.search) {
      const searchTerm = `%${req.query.search}%`;
      whereConditions.push('(url LIKE ? OR ip_address LIKE ? OR user_agent LIKE ? OR operating_system LIKE ?)');
      queryParams.push(searchTerm, searchTerm, searchTerm, searchTerm);
    }

    const whereClause = whereConditions.join(' AND ');

    // Get total count for pagination
    const countQuery = `SELECT COUNT(*) as total FROM log_entries WHERE ${whereClause}`;
    const [countResult] = await pool.execute(countQuery, queryParams);
    const totalCount = countResult[0].total;

    // Get paginated results
    const dataQuery = `
      SELECT 
        id, ip_address, timestamp, method, url, status_code, 
        response_size, user_agent, operating_system, filename
      FROM log_entries 
      WHERE ${whereClause}
      ORDER BY timestamp DESC 
      LIMIT ? OFFSET ?
    `;

    const [logs] = await pool.execute(dataQuery, [...queryParams, limit, offset]);

    res.json({
      success: true,
      data: {
        logs,
        pagination: {
          page,
          limit,
          totalCount,
          totalPages: Math.ceil(totalCount / limit),
          hasNext: page < Math.ceil(totalCount / limit),
          hasPrev: page > 1
        }
      }
    });

  } catch (error) {
    console.error('Error fetching logs:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching logs'
    });
  }
});

// Top 10 Most Requested URLs
router.get('/top-urls', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;

    const query = `
      SELECT 
        url, 
        COUNT(*) as request_count,
        COUNT(DISTINCT ip_address) as unique_visitors
      FROM log_entries 
      WHERE user_id = ? AND url IS NOT NULL
      GROUP BY url 
      ORDER BY request_count DESC 
      LIMIT 10
    `;

    const [results] = await pool.execute(query, [userId]);

    res.json({
      success: true,
      data: results
    });

  } catch (error) {
    console.error('Error fetching top URLs:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching top URLs'
    });
  }
});

// Top 10 Most Active IP Addresses
router.get('/top-ips', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;

    const query = `
      SELECT 
        ip_address, 
        COUNT(*) as request_count,
        COUNT(DISTINCT url) as unique_pages_visited,
        MAX(timestamp) as last_visit
      FROM log_entries 
      WHERE user_id = ? AND ip_address IS NOT NULL
      GROUP BY ip_address 
      ORDER BY request_count DESC 
      LIMIT 10
    `;

    const [results] = await pool.execute(query, [userId]);

    res.json({
      success: true,
      data: results
    });

  } catch (error) {
    console.error('Error fetching top IPs:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching top IPs'
    });
  }
});

// Method Breakdown Endpoint
router.get('/method-breakdown', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;

    const query = `
      SELECT 
        method, 
        COUNT(*) as count,
        ROUND((COUNT(*) * 100.0 / (SELECT COUNT(*) FROM log_entries WHERE user_id = ?)), 2) as percentage
      FROM log_entries 
      WHERE user_id = ? AND method IS NOT NULL
      GROUP BY method 
      ORDER BY count DESC
    `;

    const [results] = await pool.execute(query, [userId, userId]);

    res.json({
      success: true,
      data: results
    });

  } catch (error) {
    console.error('Error fetching method breakdown:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching method breakdown'
    });
  }
});

// Operating System Breakdown (Bonus Feature)
router.get('/os-breakdown', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;

    const query = `
      SELECT 
        operating_system, 
        COUNT(*) as count,
        ROUND((COUNT(*) * 100.0 / (SELECT COUNT(*) FROM log_entries WHERE user_id = ?)), 2) as percentage
      FROM log_entries 
      WHERE user_id = ? AND operating_system IS NOT NULL
      GROUP BY operating_system 
      ORDER BY count DESC
    `;

    const [results] = await pool.execute(query, [userId, userId]);

    res.json({
      success: true,
      data: results
    });

  } catch (error) {
    console.error('Error fetching OS breakdown:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching OS breakdown'
    });
  }
});

module.exports = router;
