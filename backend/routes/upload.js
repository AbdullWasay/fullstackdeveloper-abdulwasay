const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { pool } = require('../config/database');
const { authenticateToken } = require('../middleware/auth');
const { processLogFile, validateLogFile } = require('../utils/logParser');

const router = express.Router();

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, '../uploads');
    
    // Create uploads directory if it doesn't exist
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    // Generate unique filename with timestamp
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, `${uniqueSuffix}-${file.originalname}`);
  }
});

// File filter to only allow .log files
const fileFilter = (req, file, cb) => {
  if (file.mimetype === 'text/plain' || path.extname(file.originalname).toLowerCase() === '.log') {
    cb(null, true);
  } else {
    cb(new Error('Only .log files are allowed'), false);
  }
};

const upload = multer({
  storage: storage,
  fileFilter: fileFilter,
  limits: {
    fileSize: 50 * 1024 * 1024 // 50MB limit
  }
});

// File upload endpoint
router.post('/log', authenticateToken, upload.single('logFile'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No file uploaded'
      });
    }

    const userId = req.user.userId;
    const filename = req.file.originalname;
    const filePath = req.file.path;

    console.log(`Processing log file: ${filename} for user: ${userId}`);

    // Validate log file format
    const validation = await validateLogFile(filePath);
    
    if (!validation.isValid) {
      // Clean up uploaded file
      fs.unlinkSync(filePath);
      
      return res.status(400).json({
        success: false,
        message: 'Invalid log file format. Please upload a valid Nginx log file.',
        details: validation
      });
    }

    if (validation.validPercentage < 50) {
      // Clean up uploaded file
      fs.unlinkSync(filePath);
      
      return res.status(400).json({
        success: false,
        message: 'Log file contains too many invalid entries. Please check the file format.',
        details: validation
      });
    }

    // Process log file and insert data
    let insertedCount = 0;
    let errorCount = 0;

    const result = await processLogFile(filePath, async (logData, lineNumber) => {
      try {
        const insertQuery = `
          INSERT INTO log_entries (
            user_id, filename, ip_address, timestamp, method, url, 
            status_code, response_size, referer, user_agent, operating_system
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `;

        await pool.execute(insertQuery, [
          userId,
          filename,
          logData.ipAddress,
          logData.timestamp,
          logData.method,
          logData.url,
          logData.statusCode,
          logData.responseSize,
          logData.referer,
          logData.userAgent,
          logData.operatingSystem
        ]);

        insertedCount++;
      } catch (error) {
        errorCount++;
        console.error(`Error inserting log entry at line ${lineNumber}:`, error);
      }
    });

    // Clean up uploaded file after processing
    fs.unlinkSync(filePath);

    console.log(`File processing completed: ${insertedCount} entries inserted, ${errorCount} errors`);

    res.json({
      success: true,
      message: 'Log file processed successfully',
      data: {
        filename,
        totalLines: result.totalLines,
        processedCount: result.processedCount,
        insertedCount,
        errorCount: result.errorCount + errorCount,
        validation
      }
    });

  } catch (error) {
    console.error('File upload error:', error);

    // Clean up uploaded file if it exists
    if (req.file && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }

    if (error.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        success: false,
        message: 'File too large. Maximum size is 50MB.'
      });
    }

    if (error.message === 'Only .log files are allowed') {
      return res.status(400).json({
        success: false,
        message: 'Only .log files are allowed'
      });
    }

    res.status(500).json({
      success: false,
      message: 'Error processing log file',
      error: error.message
    });
  }
});

module.exports = router;
