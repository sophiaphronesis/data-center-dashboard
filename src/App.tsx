import { useEffect } from 'react';
import { tables, reducers } from './module_bindings';
import { useSpacetimeDB, useTable, useReducer } from 'spacetimedb/react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, ReferenceLine } from 'recharts';

function App() {
  const conn = useSpacetimeDB();
  const { isActive: connected } = conn;
  const [readings] = useTable(tables.reading);
  const addReadingReducer = useReducer(reducers.addReading);
  const units: any = { noise: 'dB', water: 'mg/L', electricity: 'kWh', price: '$' };
  
  const thresholds: any = {
    noise: { max: 85, label: 'Safe: <85 dB' },
    water: { max: 25, label: 'Safe: <25 mg/L' },
    electricity: { max: 1200, label: 'Safe: <1200 kWh' },
    price: { max: 0.15, label: 'Safe: <$0.15/kWh' },
  };

  useEffect(() => {
    if (!connected) return;
    const interval = setInterval(() => {
      const metrics = ['noise', 'water', 'electricity'];
      const randomMetric = metrics[Math.floor(Math.random() * metrics.length)];
      const locations = ['Data Center A', 'Data Center B', 'Nearby'];
      const randomLocation = locations[Math.floor(Math.random() * locations.length)];
      
      let randomValue;
      switch (randomMetric) {
        case 'noise': randomValue = 70 + Math.random() * 30; break;
        case 'water': randomValue = Math.random() * 50; break;
        case 'electricity': randomValue = 1000 + Math.random() * 500; break;
        default: randomValue = 0;
      }
      
      addReadingReducer({ metric: randomMetric, value: Math.round(randomValue * 100) / 100, unit: units[randomMetric], location: randomLocation, timestamp: BigInt(Date.now()) });
    }, 3000);
    return () => clearInterval(interval);
  }, [connected, addReadingReducer, units]);

  const readingsByMetric: any = {};
  readings.forEach((r: any) => {
    if (!readingsByMetric[r.metric]) {
      readingsByMetric[r.metric] = [];
    }
    readingsByMetric[r.metric].push(r);
  });

  Object.keys(readingsByMetric).forEach(m => {
    if (readingsByMetric[m].length > 20) {
      readingsByMetric[m] = readingsByMetric[m].slice(-20);
    }
  });

  const getStatus = (metricName: string, latestValue: number) => {
    const threshold = thresholds[metricName].max;
    if (latestValue > threshold * 1.2) return { status: 'DANGER', color: '#d32f2f', bgColor: '#ffebee' };
    if (latestValue > threshold) return { status: 'WARNING', color: '#f57c00', bgColor: '#fff3e0' };
    return { status: 'SAFE', color: '#388e3c', bgColor: '#e8f5e9' };
  };

  return (
    <div style={{ padding: '2rem', fontFamily: 'Arial, sans-serif' }}>
      <h1>Data Center Monitoring Dashboard</h1>
      <p style={{ color: connected ? 'green' : 'red' }}>Status: {connected ? 'Connected' : 'Disconnected'}</p>

      <h2>Monitoring Data</h2>
      {Object.keys(readingsByMetric).length === 0 ? <p>No data yet</p> : Object.keys(readingsByMetric).map((m: any) => {
        const data = readingsByMetric[m].map((r: any) => ({ time: new Date(Number(r.timestamp)).toLocaleTimeString(), value: r.value, location: r.location }));
        const latestReading = readingsByMetric[m][readingsByMetric[m].length - 1];
        const statusInfo = getStatus(m, latestReading.value);
        const threshold = thresholds[m].max;
        
        return (
          <div key={m} style={{ marginBottom: '2rem', padding: '1rem', backgroundColor: '#fff', border: '1px solid #ddd', borderRadius: '8px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h3>{m.charAt(0).toUpperCase() + m.slice(1)} ({readingsByMetric[m][0].unit})</h3>
              <div style={{ padding: '0.5rem 1rem', backgroundColor: statusInfo.bgColor, color: statusInfo.color, borderRadius: '4px', fontWeight: 'bold' }}>
                {statusInfo.status}: {latestReading.value} {latestReading.unit}
              </div>
            </div>
            <p style={{ fontSize: '0.9rem', color: '#666' }}>Threshold: {thresholds[m].label} | Showing last 20 readings</p>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={data}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="time" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="value" stroke="#8884d8" name={m} />
                <ReferenceLine y={threshold} stroke="#d32f2f" strokeDasharray="5 5" label={{ value: `Safe Limit: ${threshold}`, position: 'right', fill: '#d32f2f' }} />
              </LineChart>
            </ResponsiveContainer>
            <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: '1rem' }}>
              <thead><tr style={{ backgroundColor: '#f0f0f0', borderBottom: '2px solid #333' }}><th style={{ padding: '0.5rem', textAlign: 'left' }}>Location</th><th style={{ padding: '0.5rem', textAlign: 'left' }}>Value</th><th style={{ padding: '0.5rem', textAlign: 'left' }}>Time</th></tr></thead>
              <tbody>{data.map((r: any, i: any) => (<tr key={i} style={{ borderBottom: '1px solid #ddd' }}><td style={{ padding: '0.5rem' }}>{readingsByMetric[m][i].location}</td><td style={{ padding: '0.5rem' }}>{r.value} {readingsByMetric[m][0].unit}</td><td style={{ padding: '0.5rem' }}>{r.time}</td></tr>))}</tbody>
            </table>
          </div>
        );
      })}
    </div>
  );
}
export default App;
