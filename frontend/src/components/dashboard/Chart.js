import { useEffect, useRef } from 'react';

const Chart = ({ data, type = 'pie', dataKey, nameKey, colors = [] }) => {
  const canvasRef = useRef(null);

  useEffect(() => {
    if (data && data.length > 0) {
      drawChart();
    }
  }, [data, type, dataKey, nameKey, colors]);

  const drawChart = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    const { width, height } = canvas;
    
    // Clear canvas
    ctx.clearRect(0, 0, width, height);

    if (type === 'pie') {
      drawPieChart(ctx, width, height);
    }
  };

  const drawPieChart = (ctx, width, height) => {
    // Reserve space for legend (140px from right)
    const chartWidth = width - 140;
    const centerX = chartWidth / 2;
    const centerY = height / 2;
    const radius = Math.min(chartWidth, height) / 2 - 20;

    // Calculate total
    const total = data.reduce((sum, item) => sum + item[dataKey], 0);
    
    let currentAngle = -Math.PI / 2; // Start from top

    data.forEach((item, index) => {
      const sliceAngle = (item[dataKey] / total) * 2 * Math.PI;
      const color = colors[index % colors.length] || `hsl(${(index * 360) / data.length}, 70%, 50%)`;

      // Draw slice
      ctx.beginPath();
      ctx.moveTo(centerX, centerY);
      ctx.arc(centerX, centerY, radius, currentAngle, currentAngle + sliceAngle);
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();

      // Draw border
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.stroke();

      currentAngle += sliceAngle;
    });

    // Draw legend
    drawLegend(ctx, width, height);
  };

  const drawLegend = (ctx, width, height) => {
    const legendX = width - 140; // Move legend further right
    const legendY = 30;
    const itemHeight = 22; // Increased spacing

    ctx.font = '11px Arial';
    ctx.textAlign = 'left';

    data.forEach((item, index) => {
      const y = legendY + index * itemHeight;
      const color = colors[index % colors.length] || `hsl(${(index * 360) / data.length}, 70%, 50%)`;

      // Draw color box
      ctx.fillStyle = color;
      ctx.fillRect(legendX, y, 12, 12);

      // Draw text with percentage
      ctx.fillStyle = '#374151';
      const total = data.reduce((sum, item) => sum + item[dataKey], 0);
      const percentage = ((item[dataKey] / total) * 100).toFixed(1);
      const text = `${item[nameKey]}: ${percentage}%`;
      ctx.fillText(text, legendX + 18, y + 10);
    });
  };

  const getChartSummary = () => {
    if (!data || data.length === 0) return 'No data available';
    
    const total = data.reduce((sum, item) => sum + item[dataKey], 0);
    const topItem = data[0];
    
    return `Total: ${total} | Top: ${topItem[nameKey]} (${topItem[dataKey]})`;
  };

  return (
    <div className="chart-container">
      {data && data.length > 0 ? (
        <>
          <canvas
            ref={canvasRef}
            width={300}
            height={200}
            className="chart-canvas"
          />
          <div className="chart-summary">
            {getChartSummary()}
          </div>
        </>
      ) : (
        <div className="no-data">
          <span>No data available</span>
        </div>
      )}
    </div>
  );
};

export default Chart;
