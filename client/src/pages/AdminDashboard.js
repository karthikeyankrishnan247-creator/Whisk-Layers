import React, { useEffect, useState } from 'react';
import API from '../api';
import { useNavigate } from 'react-router-dom';

export default function AdminDashboard(){
  const [stats, setStats] = useState({ bakeries: 0, products: 0, orders: 0, revenue: 0 });
  const [loading, setLoading] = useState(true);
  const [lastRefresh, setLastRefresh] = useState(new Date());
  const navigate = useNavigate();

  const loadStats = async () => {
    try {
      setLoading(true);
      // Use admin-scoped stats endpoint (returns bakery-scoped counts)
      console.log('📊 Fetching dashboard stats...');
      const res = await API.get('/orders/admin/stats');
      const data = res.data || {};
      console.log('✅ Stats received:', data);
      setStats({
        bakeries: data.bakeries || 0,
        products: data.products || 0,
        orders: data.orders || 0,
        revenue: data.revenue || 0
      });
      setLastRefresh(new Date());
    } catch (err) {
      console.error('❌ Failed to load stats:', err.response?.data || err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStats();
  }, []);

  // Auto-refresh stats every 3 seconds so newly created bakeries/products show up immediately
  useEffect(() => {
    const interval = setInterval(() => {
      loadStats();
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  const StatCard = ({ icon, label, value, color, onClick }) => (
    <div 
      onClick={onClick}
      style={{
        backgroundColor: '#fff',
        border: '1.5px solid #f1e6e9',
        borderRadius: '12px',
        padding: '20px',
        textAlign: 'center',
        cursor: 'pointer',
        transition: 'all 0.3s ease',
        boxShadow: '0 2px 8px rgba(139,21,51,0.05)',
        ':hover': { transform: 'translateY(-4px)', boxShadow: '0 4px 16px rgba(139,21,51,0.1)' }
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.transform = 'translateY(-4px)';
        e.currentTarget.style.boxShadow = '0 4px 16px rgba(139,21,51,0.1)';
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.transform = 'translateY(0)';
        e.currentTarget.style.boxShadow = '0 2px 8px rgba(139,21,51,0.05)';
      }}
    >
      <div style={{ fontSize: 32, marginBottom: 8 }}>{icon}</div>
      <div style={{ fontSize: 12, color: '#6b6b6b', marginBottom: 8 }}>{label}</div>
      <div style={{ fontSize: 28, fontWeight: 700, color }}>{value}</div>
    </div>
  );

  return (
    <main className="page container">
      <div style={{ marginBottom: 32 }}>
        <h1 style={{ color: '#8b1533', fontSize: 28, marginBottom: 8 }}>📊 Admin Dashboard</h1>
        <p style={{ color: '#6b6b6b', fontSize: 14 }}>Welcome back! Here's an overview of your bakery management system.</p>
      </div>

      {loading && stats.bakeries === 0 ? (
        <div style={{ textAlign: 'center', padding: 40, fontSize: 16, color: '#6b6b6b' }}>Loading dashboard...</div>
      ) : (
        <>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
            <span style={{ fontSize: 12, color: '#999' }}>Last updated: {lastRefresh.toLocaleTimeString()}</span>
            <button 
              className="btn" 
              onClick={loadStats}
              disabled={loading}
              style={{ fontSize: 12, padding: '6px 12px' }}
            >
              {loading ? '⟳ Refreshing...' : '↻ Refresh Now'}
            </button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16, marginBottom: 32 }}>
            <StatCard 
              icon="🏪" 
              label="Total Bakeries" 
              value={stats.bakeries}
              color="#8b1533"
              onClick={() => navigate('/admin/bakeries')}
            />
            <StatCard 
              icon="🍰" 
              label="Total Products" 
              value={stats.products}
              color="#d64545"
              onClick={() => navigate('/admin/products')}
            />
            <StatCard 
              icon="📦" 
              label="Total Orders" 
              value={stats.orders}
              color="#6c5ce7"
              onClick={() => navigate('/admin/orders')}
            />
            <StatCard 
              icon="💰" 
              label="Total Revenue" 
              value={`₹${stats.revenue.toLocaleString('en-IN')}`}
              color="#27ae60"
              onClick={() => navigate('/admin/orders')}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 16 }}>
            <div style={{
              backgroundColor: '#fff',
              border: '1.5px solid #f1e6e9',
              borderRadius: '12px',
              padding: '20px',
              boxShadow: '0 2px 8px rgba(139,21,51,0.05)'
            }}>
              <h3 style={{ color: '#8b1533', fontSize: 16, marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
                🏪 Manage Bakeries
              </h3>
              <p style={{ color: '#6b6b6b', fontSize: 13, marginBottom: 12 }}>Create, edit, and delete bakeries in your system.</p>
              <button 
                className="btn" 
                onClick={() => navigate('/admin/bakeries')}
                style={{ width: '100%', padding: '12px', borderRadius: '8px' }}
              >
                Go to Bakeries →
              </button>
            </div>

            <div style={{
              backgroundColor: '#fff',
              border: '1.5px solid #f1e6e9',
              borderRadius: '12px',
              padding: '20px',
              boxShadow: '0 2px 8px rgba(139,21,51,0.05)'
            }}>
              <h3 style={{ color: '#8b1533', fontSize: 16, marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
                🍰 Manage Products
              </h3>
              <p style={{ color: '#6b6b6b', fontSize: 13, marginBottom: 12 }}>Add and manage bakery products and their pricing.</p>
              <button 
                className="btn" 
                onClick={() => navigate('/admin/products')}
                style={{ width: '100%', padding: '12px', borderRadius: '8px' }}
              >
                Go to Products →
              </button>
            </div>

            <div style={{
              backgroundColor: '#fff',
              border: '1.5px solid #f1e6e9',
              borderRadius: '12px',
              padding: '20px',
              boxShadow: '0 2px 8px rgba(139,21,51,0.05)'
            }}>
              <h3 style={{ color: '#8b1533', fontSize: 16, marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
                📦 Manage Orders
              </h3>
              <p style={{ color: '#6b6b6b', fontSize: 13, marginBottom: 12 }}>Track, accept, and manage customer orders in real-time.</p>
              <button 
                className="btn" 
                onClick={() => navigate('/admin/orders')}
                style={{ width: '100%', padding: '12px', borderRadius: '8px' }}
              >
                Go to Orders →
              </button>
            </div>
          </div>

          <div style={{
            backgroundColor: '#f0f2f5',
            border: '1px solid #e0e0e0',
            borderRadius: '12px',
            padding: '16px',
            marginTop: 32,
            fontSize: 13,
            color: '#6b6b6b'
          }}>
            💡 <strong>Tip:</strong> Use the menu to navigate through different sections. Dashboard statistics update automatically when you make changes.
          </div>
        </>
      )}
    </main>
  );
}
