import React, { useEffect, useState } from 'react';
import API from '../api';

export default function AdminOrders(){
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [adminBakery, setAdminBakery] = useState(null);
  const [adminName, setAdminName] = useState('');
  const [statusFilter, setStatusFilter] = useState('placed');
  const [searchTerm, setSearchTerm] = useState('');
  const [expandedOrders, setExpandedOrders] = useState({});

  // Load current admin's bakery info and orders
  const loadAdminInfo = async () => {
    try {
      const res = await API.get('/orders/admin/me');
      setAdminBakery(res.data.bakery);
      setAdminName(res.data.adminName);
    } catch (err) {
      console.error('Failed to load admin info', err);
      alert('Failed to load your bakery info. Make sure your account is assigned to a bakery.');
    }
  };

  const loadOrders = async () => {
    setLoading(true);
    try {
      const res = await API.get('/orders/admin/all');
      setOrders(res.data || []);
    } catch (err) {
      console.error('Failed to load orders', err);
      alert('Failed to load orders');
    } finally {
      setLoading(false);
    }
  };

  // Fetch order details and infer items if missing
  const fetchOrderDetails = async (orderId) => {
    const currentOrder = orders.find(o => o._id === orderId);
    
    // If already expanded, collapse it
    if (expandedOrders[orderId]) {
      toggleOrderExpand(orderId);
      return;
    }
    
    // First expand
    toggleOrderExpand(orderId);
    
    // If no items, try to infer them
    if ((currentOrder.orderItems || []).length === 0) {
      try {
        const inferRes = await API.get(`/orders/${orderId}/infer`);
        if (inferRes.data?.inferred) {
          // Update the order with inferred items
          setOrders(prev => prev.map(o => {
            if (o._id === orderId) {
              return {
                ...o,
                orderItems: [{
                  _id: 'inferred-' + orderId,
                  name: inferRes.data.inferred,
                  quantity: 1,
                  unitPrice: o.totalAmount || o.finalAmount,
                  price: o.totalAmount || o.finalAmount,
                  customization: '',
                  product: null
                }]
              };
            }
            return o;
          }));
        }
      } catch (inferErr) {
        console.log('Could not infer items:', inferErr);
      }
    }
  };

  useEffect(()=>{ loadAdminInfo(); }, []);
  useEffect(()=>{ loadOrders(); }, []);

  const updateStatus = async (id, status) => {
    try {
      await API.put(`/orders/admin/${id}`, { status });
      await loadOrders();
    } catch (err) {
      console.error('Update failed', err);
      alert('Update failed: ' + (err.response?.data?.message || err.message));
    }
  };

  // Filter orders by status and search term (case-insensitive)
  const filteredOrders = orders.filter(o => {
    const matchStatus = statusFilter === 'all' || (o.status && o.status.toLowerCase() === statusFilter.toLowerCase());
    const matchSearch = !searchTerm || o._id.toLowerCase().includes(searchTerm.toLowerCase()) || (o.user && o.user.name && o.user.name.toLowerCase().includes(searchTerm.toLowerCase())) || (o.user && o.user.email && o.user.email.toLowerCase().includes(searchTerm.toLowerCase()));
    return matchStatus && matchSearch;
  });

  const getStatusColor = (status) => {
    const statusLower = (status || '').toLowerCase();
    const colors = {
      'placed': '#6c757d',
      'accepted': '#28a745',
      'rejected': '#dc3545',
      'confirmed': '#2196f3',
      'preparing': '#ffc107',
      'out for delivery': '#17a2b8',
      'delivered': '#6f42c1'
    };
    return colors[statusLower] || '#6c757d';
  };

  const toggleOrderExpand = (id) => {
    setExpandedOrders(prev => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <main className="page container">
      <h2 style={{color:'#8b1533', marginBottom: 8}}>📦 Admin Orders Dashboard</h2>
      {adminBakery && (
        <div style={{fontSize: 14, color: '#6b6b6b', marginBottom: 20, paddingBottom: 12, borderBottom: '1px solid #e0e0e0'}}>
          Welcome, <strong>{adminName}</strong>! Viewing orders for <strong style={{color:'#8b1533'}}>{adminBakery.name}</strong>
        </div>
      )}

      <div style={{display:'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: 12, marginBottom: 20}}>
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
          <label style={{fontWeight:700, display:'block', marginBottom:6}}>Search by Order ID / Customer:</label>
          <input type="text" placeholder="Search..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} style={{width:'100%', padding:8, borderRadius:4, border:'1px solid #ddd'}} />
        </div>
      </div>

      {loading ? <div style={{textAlign:'center', padding:40}}>Loading orders...</div> : (
        <div>
          <div style={{marginBottom:12, color:'#6b6b6b', fontSize:14}}>Found {filteredOrders.length} order(s)</div>
          <div style={{display:'grid',gap:12}}>
          {filteredOrders.map(o => (
            <div key={o._id} className="card" style={{borderLeft: `4px solid ${getStatusColor(o.status)}`}}>
              <div style={{display:'flex',justifyContent:'space-between', alignItems:'flex-start', cursor:'pointer'}} onClick={() => fetchOrderDetails(o._id)}>
                <div>
                  <div style={{fontWeight:700, fontSize:16}}>Order #{o._id.slice(-8)}</div>
                  {o.user && (
                    <>
                      <div style={{color:'#6b6b6b', fontSize:13, marginTop:6}}>Customer: {o.user.name || 'N/A'}</div>
                      <div style={{color:'#6b6b6b', fontSize:12}}>Email: {o.user.email || 'N/A'}</div>
                      {o.user.phone && <div style={{color:'#6b6b6b', fontSize:12}}>Phone: {o.user.phone}</div>}
                      {(o.user.address || o.address) && <div style={{color:'#6b6b6b', fontSize:12}}>📍 {(o.user.address || o.address).substring(0, 40)}{(o.user.address || o.address).length > 40 ? '...' : ''}</div>}
                    </>
                  )}
                  <div style={{marginTop:6}}>Total: <strong>₹{o.finalAmount || o.totalAmount}</strong></div>
                </div>
                <div style={{textAlign:'right'}}>
                  <div style={{backgroundColor: getStatusColor(o.status), color:'white', padding:'6px 12px', borderRadius:4, fontSize:13, fontWeight:700, marginBottom:8}}>
                    {o.status ? o.status.charAt(0).toUpperCase() + o.status.slice(1).toLowerCase() : 'Unknown'}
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
                        <div key={idx} style={{display:'grid', gridTemplateColumns:'1fr 1fr', gap:12, padding:10, border:'1px solid #f1e6e9', borderRadius:8, backgroundColor: it._id?.startsWith('inferred-') ? '#f5f5f5' : '#fff'}}>
                          <div>
                            <div style={{fontWeight:700, fontSize:14, marginBottom:6, color: it._id?.startsWith('inferred-') ? '#ff6f00' : '#8b1533'}}>
                              {(it.product && it.product.name) || it.name || 'Product'}
                              {it._id?.startsWith('inferred-') && <span style={{fontSize:11, color:'#ff6f00'}}> (inferred)</span>}
                            </div>
                            <div style={{color:'#6b6b6b', fontSize:13}}>
                              Quantity: <strong>{it.quantity || it.qty || 1}</strong>
                            </div>
                            <div style={{color:'#6b6b6b', fontSize:13, marginTop:4}}>
                              {/* Unit price intentionally hidden in order items list to reduce clutter */}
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
                              <div style={{backgroundColor: getStatusColor(it.status || o.status || 'Pending'), color:'white', padding:'6px 10px', borderRadius:4, fontSize:12, fontWeight:700, textAlign:'center'}}>
                                {it.status || o.status || 'Pending'}
                              </div>
                            </div>
                            {o.status && o.status.toLowerCase() === 'placed' && (
                              <div style={{display:'flex', gap:6, marginTop:8}}>
                                <button className="btn" style={{flex:1, fontSize:12, padding:'6px 8px'}} onClick={async ()=>{ try{ await API.put(`/orders/admin/${o._id}/items/${it._id}`, { status: 'Accepted' }); await loadOrders(); } catch(e){ alert('Action failed: ' + (e.response?.data?.message || e.message)); } }}>✓ Accept</button>
                                <button className="btn" style={{flex:1, fontSize:12, padding:'6px 8px', backgroundColor:'#dc3545'}} onClick={async ()=>{ try{ await API.put(`/orders/admin/${o._id}/items/${it._id}`, { status: 'Rejected' }); await loadOrders(); } catch(e){ alert('Action failed: ' + (e.response?.data?.message || e.message)); } }}>✗ Reject</button>
                              </div>
                            )}
                          </div>
                        </div>
                      ))
                    ) : (
                      <div style={{backgroundColor:'#f5f5f5', padding:12, borderRadius:8, border:'1px solid #ddd'}}>
                        <div style={{fontSize:14, fontWeight:700, color:'#8b1533', marginBottom:12}}>📋 Order Summary</div>
                        <div style={{display:'grid', gap:12}}>
                          <div>
                            <div style={{fontSize:12, color:'#666', marginBottom:4}}>Order ID:</div>
                            <div style={{fontSize:13, fontWeight:700}}>{o._id}</div>
                          </div>
                          <div>
                            <div style={{fontSize:12, color:'#666', marginBottom:4}}>Total Amount:</div>
                            <div style={{fontSize:16, fontWeight:700, color:'#28a745'}}>₹{o.totalAmount || o.finalAmount}</div>
                          </div>
                          <div>
                            <div style={{fontSize:12, color:'#666', marginBottom:4}}>Final Amount:</div>
                            <div style={{fontSize:14, fontWeight:700}}>₹{o.finalAmount || o.totalAmount}</div>
                          </div>
                          <div style={{marginTop:6}}>
                            <div style={{display:'flex', justifyContent:'space-between', alignItems:'flex-start'}}>
                              <div style={{fontSize:12, fontWeight:700, color:'#004085'}}>📍 Delivery Address</div>
                              {o.address && (
                                <button className="btn" style={{fontSize:12, padding:'4px 8px'}} onClick={() => { if (navigator.clipboard) { navigator.clipboard.writeText(o.address).then(() => alert('Address copied to clipboard')); } else { alert('Clipboard not supported'); } }}>
                                  Copy
                                </button>
                              )}
                            </div>
                            <div style={{marginTop:6, fontSize:13, color:'#0c5460', backgroundColor:'#f0f8ff', padding:8, borderRadius:6, border:'1px solid #d0e8ff'}}>
                              {o.address || 'Not provided'}
                            </div>
                          </div>
                          <div>
                            <div style={{fontSize:12, color:'#666', marginBottom:4}}>Payment Details:</div>
                            <div style={{fontSize:13}}>
                              Mode: <strong>{o.paymentMode || 'N/A'}</strong> | Way: <strong>{o.paymentWay || 'N/A'}</strong>
                            </div>
                          </div>
                          <div style={{backgroundColor:'#fff9e6', padding:10, borderRadius:4, borderLeft:'3px solid #ffc107'}}>
                            <div style={{fontSize:12, color:'#856404', fontStyle:'italic'}}>
                              📌 Note: Detailed item information will be populated once the order has item-level data stored.
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {o.status !== 'Rejected' && (
                    <div style={{marginTop:16, paddingTop:16, borderTop:'1px solid #e0e0e0'}}>
                      <div style={{fontWeight:700, marginBottom:12, fontSize:14}}>⚙️ Order Actions</div>
                      {o.status && o.status.toLowerCase() === 'placed' && (
                        <div style={{display:'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap:8}}>
                          <button className="btn" style={{fontSize:12, padding:10, fontWeight:700}} onClick={()=>updateStatus(o._id,'Accepted')}>✓ Accept Order</button>
                          <button className="btn" style={{fontSize:12, padding:10, fontWeight:700, backgroundColor:'#dc3545'}} onClick={()=>updateStatus(o._id,'Rejected')}>✗ Reject Order</button>
                        </div>
                      )}
                      {o.status && o.status.toLowerCase() !== 'placed' && (
                        <div style={{padding:10, backgroundColor:'#f0f0f0', borderRadius:4, color:'#666', fontSize:13}}>
                          Order already {o.status}. Status will advance automatically.
                        </div>
                      )}
                    </div>
                  )}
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
