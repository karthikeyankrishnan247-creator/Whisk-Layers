import React, { useEffect, useState } from 'react';
import API from '../api';
import { useNavigate } from 'react-router-dom';

export default function CustomerDashboard(){
  const [recent, setRecent] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      try {
        const res = await API.get('/orders');
        if (!mounted) return;
        const arr = Array.isArray(res.data) ? res.data : [];
        setRecent(arr.slice(0,3));
      } catch (e) {
        setRecent([]);
      } finally {
        if (mounted) setLoading(false);
      }
    };
    load();
    return () => { mounted = false; };
  }, []);

  return (
    <main className="page container">
      <h2 style={{color:'#8b1533'}}>My Dashboard</h2>
      <p>Welcome back — quick access to your recent orders and profile actions.</p>

      <div style={{marginTop:18}}>
        <h3>Recent Orders</h3>
        {loading ? (
          <div>Loading...</div>
        ) : recent.length === 0 ? (
          <div className="card">No recent orders</div>
        ) : (
          <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(260px,1fr))',gap:12}}>
            {recent.map(o => (
              <div className="card" key={o._id} style={{padding:12}}>
                <div style={{fontWeight:700}}>Order #{o._id}</div>
                <div style={{color:'#6b6b6b',fontSize:13}}>{new Date(o.createdAt).toLocaleString()}</div>
                <div style={{marginTop:8,fontWeight:800,color:'#8b1533'}}>₹{(o.finalAmount || o.totalAmount || 0).toFixed ? (o.finalAmount || o.totalAmount).toFixed(2) : (o.finalAmount || o.totalAmount)}</div>
                <div style={{marginTop:8}}>
                  <button className="btn" onClick={() => navigate(`/order/${o._id}`)} style={{marginRight:8}}>Track</button>
                  <button className="btn" onClick={() => navigate('/profile')}>Profile</button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
