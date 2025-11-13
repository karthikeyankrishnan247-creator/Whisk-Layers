import React, { useEffect, useState } from 'react';
import API from '../api';

export default function AdminOrders(){
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [bakeries, setBakeries] = useState([]);
  const [selectedBakery, setSelectedBakery] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [expandedOrders, setExpandedOrders] = useState({});

  const loadBakeries = async () => {
    try {
      const res = await API.get('/bakeries');
      setBakeries(res.data || []);
    } catch (err) {
      console.error('Failed to load bakeries', err);
      setBakeries([]);
    }
  };

  const load = async () => {
    setLoading(true);
    try {
      if (selectedBakery && selectedBakery !== 'all'){
        const res = await API.get(`/orders/admin/bakery/${selectedBakery}`);
        setOrders(res.data || []);
      } else {
        const res = await API.get('/orders/admin/all');
        setOrders(res.data || []);
      }
    } catch (err) { console.error('Failed to load orders', err); alert('Failed to load orders'); }
    finally { setLoading(false); }
  };

  useEffect(()=>{ loadBakeries(); }, []);
  useEffect(()=>{ load(); }, [selectedBakery]);

  const updateStatus = async (id, status) => {
    try {
      await API.put(`/orders/admin/${id}`, { status });
      await load();
    } catch (err) { console.error('Update failed', err); alert('Update failed'); }
  };

  // Filter orders by status and search term
  const filteredOrders = orders.filter(o => {
    const matchStatus = statusFilter === 'all' || o.status === statusFilter;
    const matchSearch = !searchTerm || o._id.toLowerCase().includes(searchTerm.toLowerCase());
    return matchStatus && matchSearch;
  });

  const getStatusColor = (status) => {
    const colors = {
      'Placed': '#6c757d',
      'Accepted': '#28a745',
      'Rejected': '#dc3545',
      'Preparing': '#ffc107',
      'Out for Delivery': '#17a2b8',
      'Delivered': '#6f42c1'
    };
    return colors[status] || '#6c757d';
  };

  const toggleOrderExpand = (id) => {
    setExpandedOrders(prev => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <main className="page container">
      <h2 style={{color:'#8b1533', marginBottom: 20}}>📦 Admin Orders Dashboard</h2>

      <div style={{display:'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: 12, marginBottom: 20}}>
        <div>
          <label style={{fontWeight:700, display:'block', marginBottom:6}}>Filter by bakery:</label>
          <select value={selectedBakery} onChange={e => setSelectedBakery(e.target.value)} style={{width:'100%', padding:8, borderRadius:4, border:'1px solid #ddd'}}>
            <option value="all">All bakeries</option>
            {bakeries.map(b => <option key={b._id} value={b._id}>{b.name}</option>)}
          </select>
        </div>
        <div>
          <label style={{fontWeight:700, display:'block', marginBottom:6}}>Filter by status:</label>
          <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} style={{width:'100%', padding:8, borderRadius:4, border:'1px solid #ddd'}}>
            <option value="all">All statuses</option>
            <option value="Placed">Placed</option>
            <option value="Accepted">Accepted</option>
            <option value="Rejected">Rejected</option>
            <option value="Preparing">Preparing</option>
            <option value="Out for Delivery">Out for Delivery</option>
            <option value="Delivered">Delivered</option>
          </select>
        </div>
        <div>
          <label style={{fontWeight:700, display:'block', marginBottom:6}}>Search by Order ID:</label>
          <input type="text" placeholder="Search..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} style={{width:'100%', padding:8, borderRadius:4, border:'1px solid #ddd'}} />
        </div>
      </div>

      {loading ? <div style={{textAlign:'center', padding:40}}>Loading orders...</div> : (
        <div>
          <div style={{marginBottom:12, color:'#6b6b6b', fontSize:14}}>Found {filteredOrders.length} order(s)</div>
          <div style={{display:'grid',gap:12}}>
          {filteredOrders.map(o => (
            <div key={o._id} className="card" style={{borderLeft: `4px solid ${getStatusColor(o.status)}`}}>
              <div style={{display:'flex',justifyContent:'space-between', alignItems:'flex-start', cursor:'pointer'}} onClick={() => toggleOrderExpand(o._id)}>
                <div>
                  <div style={{fontWeight:700, fontSize:16}}>Order #{o._id.slice(-8)}</div>
                  <div style={{color:'#6b6b6b', fontSize:13}}>User: {o.user}</div>
                  <div style={{marginTop:6}}>Total: <strong>₹{o.finalAmount || o.totalAmount}</strong></div>
                </div>
                <div style={{textAlign:'right'}}>
                  <div style={{backgroundColor: getStatusColor(o.status), color:'white', padding:'6px 12px', borderRadius:4, fontSize:13, fontWeight:700, marginBottom:8}}>
                    {o.status}
                  </div>
                  <div style={{fontSize:12, color:'#6b6b6b'}}>Payment: {o.paymentStatus}</div>
                  <div style={{fontSize:12, color:'#6b6b6b', marginTop:4}}>Mode: {o.paymentMode || o.paymentWay}</div>
                </div>
              </div>

              {expandedOrders[o._id] && (
                <div style={{marginTop:16, paddingTop:16, borderTop:'1px solid #e0e0e0'}}>
                  <div style={{fontWeight:700, marginBottom:12, fontSize:14}}>📦 Order Items</div>
                  <div style={{display:'grid',gap:10}}>
                    {(o.orderItems || []).length > 0 ? (
                      (o.orderItems || []).map((it, idx) => (
                        <div key={idx} style={{display:'grid', gridTemplateColumns:'1fr 1fr', gap:12, padding:10, border:'1px solid #f1e6e9', borderRadius:8}}>
                          <div>
                            <div style={{fontWeight:700, fontSize:14, marginBottom:6}}>{(it.product && it.product.name) || it.name || 'Product'}</div>
                            <div style={{color:'#6b6b6b', fontSize:13}}>
                              Quantity: <strong>{it.quantity || it.qty || 1}</strong>
                            </div>
                            <div style={{color:'#6b6b6b', fontSize:13, marginTop:4}}>
                              Unit Price: <strong>₹{it.unitPrice || 'N/A'}</strong>
                            </div>
                            {it.customization && (
                              <div style={{backgroundColor:'#f8f9fa', padding:8, borderRadius:4, marginTop:8, fontSize:12}}>
                                <strong>Customization:</strong> {it.customization}
                              </div>
                            )}
                          </div>
                          <div style={{display:'flex', flexDirection:'column', justifyContent:'space-between'}}>
                            <div>
                              <div style={{fontSize:13, marginBottom:6}}>Item Status:</div>
                              <div style={{backgroundColor: getStatusColor(it.status || 'Pending'), color:'white', padding:'6px 10px', borderRadius:4, fontSize:12, fontWeight:700, textAlign:'center'}}>
                                {it.status || 'Pending'}
                              </div>
                            </div>
                            <div style={{display:'flex', gap:6}}>
                              <button className="btn" style={{flex:1, fontSize:12, padding:'6px 8px'}} onClick={async ()=>{ try{ await API.put(`/orders/admin/${o._id}/items/${it._id}`, { status: 'Accepted' }); await load(); } catch(e){ alert('Action failed'); } }}>✓ Accept</button>
                              <button className="btn" style={{flex:1, fontSize:12, padding:'6px 8px', backgroundColor:'#dc3545'}} onClick={async ()=>{ try{ await API.put(`/orders/admin/${o._id}/items/${it._id}`, { status: 'Rejected' }); await load(); } catch(e){ alert('Action failed'); } }}>✗ Reject</button>
                            </div>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div style={{color:'#6b6b6b', padding:10}}>No items found</div>
                    )}
                  </div>

                  <div style={{marginTop:16, paddingTop:16, borderTop:'1px solid #e0e0e0'}}>
                    <div style={{fontWeight:700, marginBottom:12, fontSize:14}}>⚙️ Order Actions</div>
                    <div style={{display:'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap:8}}>
                      <button className="btn" style={{fontSize:12, padding:8}} onClick={()=>updateStatus(o._id,'Accepted')}>Accept</button>
                      <button className="btn" style={{fontSize:12, padding:8, backgroundColor:'#dc3545'}} onClick={()=>updateStatus(o._id,'Rejected')}>Reject</button>
                      <button className="btn" style={{fontSize:12, padding:8, backgroundColor:'#ffc107', color:'#000'}} onClick={()=>updateStatus(o._id,'Preparing')}>Preparing</button>
                      <button className="btn" style={{fontSize:12, padding:8, backgroundColor:'#17a2b8'}} onClick={()=>updateStatus(o._id,'Out for Delivery')}>Out for Delivery</button>
                      <button className="btn" style={{fontSize:12, padding:8, backgroundColor:'#6f42c1'}} onClick={()=>updateStatus(o._id,'Delivered')}>Delivered</button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ))}
          </div>
        </div>
      )}
    </main>
  );
}
