const fs = require('fs');
const readline = require('readline');

// Nginx log format regex pattern
// Matches: IP - - [timestamp] "METHOD URL HTTP/1.1" status size "referer" "user-agent"
const NGINX_LOG_REGEX = /^(\S+) - - \[([^\]]+)\] "(\S+) ([^"]*) HTTP\/[\d.]+" (\d+) (\d+) "([^"]*)" "([^"]*)"/;

// User-Agent parsing for Operating System detection
const parseOperatingSystem = (userAgent) => {
  if (!userAgent || userAgent === '-') return 'Unknown';
  
  const ua = userAgent.toLowerCase();
  
  if (ua.includes('windows nt 10.0')) return 'Windows 10';
  if (ua.includes('windows nt 6.3')) return 'Windows 8.1';
  if (ua.includes('windows nt 6.2')) return 'Windows 8';
  if (ua.includes('windows nt 6.1')) return 'Windows 7';
  if (ua.includes('windows nt')) return 'Windows';
  if (ua.includes('mac os x 10_15')) return 'macOS Catalina';
  if (ua.includes('mac os x 10_14')) return 'macOS Mojave';
  if (ua.includes('mac os x 10_13')) return 'macOS High Sierra';
  if (ua.includes('mac os x')) return 'macOS';
  if (ua.includes('iphone')) return 'iOS';
  if (ua.includes('ipad')) return 'iPadOS';
  if (ua.includes('android')) return 'Android';
  if (ua.includes('ubuntu')) return 'Ubuntu';
  if (ua.includes('linux')) return 'Linux';
  if (ua.includes('bot') || ua.includes('crawler') || ua.includes('spider')) return 'Bot/Crawler';
  
  return 'Unknown';
};

// Parse timestamp from Nginx log format
const parseTimestamp = (timestampStr) => {
  try {
    // Convert from "17/Sep/2025:12:00:03 +0500" to MySQL DATETIME format
    const parts = timestampStr.split(' ');
    const datePart = parts[0];
    const timePart = parts[1];
    
    // Parse date part: "17/Sep/2025:12:00:03"
    const [day, month, yearTime] = datePart.split('/');
    const [year, time] = yearTime.split(':');
    
    const monthMap = {
      'Jan': '01', 'Feb': '02', 'Mar': '03', 'Apr': '04',
      'May': '05', 'Jun': '06', 'Jul': '07', 'Aug': '08',
      'Sep': '09', 'Oct': '10', 'Nov': '11', 'Dec': '12'
    };
    
    const monthNum = monthMap[month] || '01';
    
    // Reconstruct time part
    const timeStr = time + ':' + timePart.split(':').slice(1).join(':');
    
    // Format: YYYY-MM-DD HH:MM:SS
    return `${year}-${monthNum}-${day.padStart(2, '0')} ${timeStr}`;
  } catch (error) {
    console.error('Error parsing timestamp:', timestampStr, error);
    return new Date().toISOString().slice(0, 19).replace('T', ' ');
  }
};

// Parse a single log line
const parseLogLine = (line) => {
  const match = line.match(NGINX_LOG_REGEX);
  
  if (!match) {
    return null; // Invalid log line format
  }
  
  const [
    ,
    ipAddress,
    timestamp,
    method,
    url,
    statusCode,
    responseSize,
    referer,
    userAgent
  ] = match;
  
  return {
    ipAddress: ipAddress || null,
    timestamp: parseTimestamp(timestamp),
    method: method || null,
    url: url || null,
    statusCode: parseInt(statusCode) || null,
    responseSize: parseInt(responseSize) || null,
    referer: referer === '-' ? null : referer,
    userAgent: userAgent === '-' ? null : userAgent,
    operatingSystem: parseOperatingSystem(userAgent)
  };
};

// Process log file line by line (stream processing for large files)
const processLogFile = async (filePath, callback) => {
  return new Promise((resolve, reject) => {
    const fileStream = fs.createReadStream(filePath);
    const rl = readline.createInterface({
      input: fileStream,
      crlfDelay: Infinity
    });
    
    let lineNumber = 0;
    let processedCount = 0;
    let errorCount = 0;
    
    rl.on('line', async (line) => {
      lineNumber++;
      
      if (line.trim() === '') {
        return; // Skip empty lines
      }
      
      try {
        const parsedData = parseLogLine(line.trim());
        
        if (parsedData) {
          await callback(parsedData, lineNumber);
          processedCount++;
        } else {
          errorCount++;
          console.warn(`Invalid log format at line ${lineNumber}: ${line}`);
        }
      } catch (error) {
        errorCount++;
        console.error(`Error processing line ${lineNumber}:`, error);
      }
    });
    
    rl.on('close', () => {
      resolve({
        totalLines: lineNumber,
        processedCount,
        errorCount
      });
    });
    
    rl.on('error', (error) => {
      reject(error);
    });
  });
};

// Validate log file format
const validateLogFile = async (filePath) => {
  return new Promise((resolve, reject) => {
    const fileStream = fs.createReadStream(filePath);
    const rl = readline.createInterface({
      input: fileStream,
      crlfDelay: Infinity
    });
    
    let lineCount = 0;
    let validLines = 0;
    const maxLinesToCheck = 10; // Check first 10 lines
    
    rl.on('line', (line) => {
      lineCount++;
      
      if (line.trim() === '') {
        return;
      }
      
      const parsedData = parseLogLine(line.trim());
      if (parsedData) {
        validLines++;
      }
      
      if (lineCount >= maxLinesToCheck) {
        rl.close();
      }
    });
    
    rl.on('close', () => {
      const validationResult = {
        isValid: validLines > 0,
        validLines,
        totalChecked: lineCount,
        validPercentage: lineCount > 0 ? (validLines / lineCount) * 100 : 0
      };
      
      resolve(validationResult);
    });
    
    rl.on('error', (error) => {
      reject(error);
    });
  });
};

module.exports = {
  parseLogLine,
  processLogFile,
  validateLogFile,
  parseOperatingSystem,
  parseTimestamp
};
