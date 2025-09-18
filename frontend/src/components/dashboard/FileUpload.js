import axios from 'axios';
import { useState } from 'react';

const FileUpload = ({ onUploadSuccess }) => {
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadResult, setUploadResult] = useState(null);
  const [error, setError] = useState('');

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile) {
      if (selectedFile.name.endsWith('.log') || selectedFile.type === 'text/plain') {
        setFile(selectedFile);
        setError('');
        setUploadResult(null);
      } else {
        setError('Please select a .log file');
        setFile(null);
      }
    }
  };

  const handleUpload = async () => {
    if (!file) {
      setError('Please select a file first');
      return;
    }

    setUploading(true);
    setError('');

    const formData = new FormData();
    formData.append('logFile', file);

    try {
      const response = await axios.post(
        `${process.env.REACT_APP_API_URL}/upload/log`,
        formData,
        {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
        }
      );

      if (response.data.success) {
        setUploadResult(response.data.data);
        setFile(null);
        // Reset file input
        const fileInput = document.getElementById('log-file-input');
        if (fileInput) fileInput.value = '';
        
        // Notify parent component
        if (onUploadSuccess) {
          onUploadSuccess();
        }
      } else {
        setError(response.data.message || 'Upload failed');
      }
    } catch (error) {
      console.error('Upload error:', error);
      setError(
        error.response?.data?.message || 
        'Upload failed. Please try again.'
      );
    } finally {
      setUploading(false);
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
  };

  const handleDrop = (e) => {
    e.preventDefault();
    const droppedFile = e.dataTransfer.files[0];
    if (droppedFile) {
      if (droppedFile.name.endsWith('.log') || droppedFile.type === 'text/plain') {
        setFile(droppedFile);
        setError('');
        setUploadResult(null);
      } else {
        setError('Please select a .log file');
      }
    }
  };

  return (
    <div className="file-upload-section">
      <h2 className="upload-title">Upload Log File</h2>
      
      <div 
        className={`upload-area ${file ? 'has-file' : ''}`}
        onDragOver={handleDragOver}
        onDrop={handleDrop}
      >
        <input
          id="log-file-input"
          type="file"
          accept=".log,text/plain"
          onChange={handleFileChange}
          className="file-input"
        />
        
        <div className="upload-content">
          {file ? (
            <div className="file-selected">
              <span className="file-icon">📄</span>
              <span className="file-name">{file.name}</span>
              <span className="file-size">
                ({(file.size / 1024 / 1024).toFixed(2)} MB)
              </span>
            </div>
          ) : (
            <div className="upload-placeholder">
              <span className="upload-icon">📁</span>
              <p>Drag & drop your .log file here or click to browse</p>
            </div>
          )}
        </div>
        
        <label htmlFor="log-file-input" className="upload-label">
          {file ? 'Change File' : 'Choose File'}
        </label>
      </div>

      {error && <div className="error-message">{error}</div>}
      
      {uploadResult && (
        <div className="success-message">
          <h4>Upload Successful!</h4>
          <p>
            Processed {uploadResult.insertedCount} log entries from {uploadResult.filename}
          </p>
          {uploadResult.errorCount > 0 && (
            <p className="warning">
              {uploadResult.errorCount} entries could not be processed
            </p>
          )}
        </div>
      )}

      <button 
        className="upload-button"
        onClick={handleUpload}
        disabled={!file || uploading}
      >
        {uploading ? (
          <>
            <span className="loading-spinner"></span>
            Uploading...
          </>
        ) : (
          'Upload & Process'
        )}
      </button>
    </div>
  );
};

export default FileUpload;
