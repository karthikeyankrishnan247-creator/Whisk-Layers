import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import API from '../api';

export default function UserOrders(){
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');
  const [expandedOrders, setExpandedOrders] = useState({});
  const [detailedOrders, setDetailedOrders] = useState({});
  const navigate = useNavigate();

  const loadOrders = async () => {
    setLoading(true);
    try {
      const res = await API.get('/orders');
      setOrders(res.data || []);
    } catch (err) {
      console.error('Failed to load orders', err);
      alert('Failed to load orders');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrders();
    // Poll every 5 seconds for live tracking
    const interval = setInterval(() => {
      loadOrders();
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  // Fetch detailed order info when expanding
  const fetchOrderDetails = async (orderId) => {
    if (detailedOrders[orderId]) {
      toggleOrderExpand(orderId);
      return;
    }
    try {
      const res = await API.get(`/orders/${orderId}`);
      let orderData = res.data;
      
      // If order has no items, try to infer them
      if (!orderData.orderItems || orderData.orderItems.length === 0) {
        try {
          const inferRes = await API.get(`/orders/${orderId}/infer`);
          if (inferRes.data?.inferred) {
            // Create a synthetic orderItem with inferred product name
            orderData = {
              ...orderData,
              orderItems: [{
                _id: 'inferred-' + orderId,
                name: inferRes.data.inferred,
                quantity: 1,
                unitPrice: orderData.totalAmount || orderData.finalAmount,
                price: orderData.totalAmount || orderData.finalAmount,
                customization: ''
              }]
            };
          }
        } catch (inferErr) {
          console.log('Could not infer items:', inferErr);
        }
      }
      
      setDetailedOrders(prev => ({ ...prev, [orderId]: orderData }));
      toggleOrderExpand(orderId);
    } catch (err) {
      console.error('Failed to fetch order details', err);
      alert('Failed to fetch order details');
    }
  };

  const toggleOrderExpand = (id) => {
    setExpandedOrders(prev => ({ ...prev, [id]: !prev[id] }));
  };

  // Filter orders by status - FIXED to work properly
  const filteredOrders = orders.filter(o => {
    if (statusFilter === 'all') return true;
    return o.status === statusFilter;
  });

  const getStatusColor = (status) => {
    const colors = {
      'Placed': '#6c757d',
      'Accepted': '#28a745',
      'Rejected': '#dc3545',
      'Preparing': '#ffc107',
      'Out for Delivery': '#17a2b8',
      'Delivered': '#6f42c1',
      'Confirmed': '#007bff'
    };
    return colors[status] || '#6c757d';
  };

  const getStatusLabel = (status) => {
    const labels = {
      'Placed': '📋 Placed',
      'Confirmed': '✓ Confirmed',
      'Accepted': '👍 Accepted',
      'Rejected': '❌ Rejected',
      'Preparing': '👨‍🍳 Preparing',
      'Out for Delivery': '🚚 Out for Delivery',
      'Delivered': '📦 Delivered'
    };
    return labels[status] || status;
  };

  const formatDate = (dateString) => {
    try {
      return new Date(dateString).toLocaleDateString('en-IN', { 
        year: 'numeric', 
        month: 'short', 
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch {
      return dateString;
    }
  };

  return (
    <main className="page container">
      <h2 style={{color:'#8b1533', marginBottom: 20}}>🛒 My Orders</h2>

      <div style={{display:'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: 12, marginBottom: 20}}>
        <div>
          <label style={{fontWeight:700, display:'block', marginBottom:6}}>Filter by status:</label>
          <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} style={{width:'100%', padding:8, borderRadius:4, border:'1px solid #ddd'}}>
            <option value="all">All orders</option>
            <option value="Placed">Placed</option>
            <option value="Confirmed">Confirmed</option>
            <option value="Accepted">Accepted</option>
            <option value="Preparing">Preparing</option>
            <option value="Out for Delivery">Out for Delivery</option>
            <option value="Delivered">Delivered</option>
            <option value="Rejected">Rejected</option>
          </select>
        </div>
        <div>
          <label style={{fontWeight:700, display:'block', marginBottom:6}}>Live Tracking</label>
          <div style={{padding:10, backgroundColor:'#e7f3ff', borderRadius:4, fontSize:13, color:'#004085'}}>
                    Auto-refreshing every 5 seconds
          </div>
        </div>
      </div>

      {loading ? (
        <div style={{textAlign:'center', padding:40}}>Loading your orders...</div>
      ) : filteredOrders.length === 0 ? (
        <div style={{textAlign:'center', padding:40, color:'#6b6b6b'}}>
          <div style={{fontSize:16, marginBottom:10}}>No orders found</div>
          <button className="btn" onClick={() => navigate('/products')}>Start Shopping</button>
        </div>
      ) : (
        <div>
          <div style={{marginBottom:12, color:'#6b6b6b', fontSize:14}}>Found {filteredOrders.length} order(s)</div>
          <div style={{display:'grid', gap:12}}>
            {filteredOrders.map(o => (
              <div key={o._id} className="card" style={{borderLeft: `4px solid ${getStatusColor(o.status)}`}}>
                <div style={{display:'flex', justifyContent:'space-between', alignItems:'flex-start', cursor:'pointer'}} onClick={() => fetchOrderDetails(o._id)}>
                  <div>
                    <div style={{fontWeight:700, fontSize:16}}>Order #{o._id.slice(-8)}</div>
                    <div style={{color:'#6b6b6b', fontSize:13, marginTop:4}}>
                      Placed on: {formatDate(o.createdAt)}
                    </div>
                    <div style={{marginTop:8}}>
                      <div style={{fontSize:13, color:'#6b6b6b'}}>
                        Items: <strong>{(o.orderItems && o.orderItems.length > 0) ? o.orderItems.length : (o.quantity || 1)}</strong>
                      </div>
                      <div style={{fontSize:15, fontWeight:700, marginTop:4}}>
                        Total: ₹{o.finalAmount || o.totalAmount}
                      </div>
                    </div>
                  </div>
                  <div style={{textAlign:'right'}}>
                    <div style={{backgroundColor: getStatusColor(o.status), color:'white', padding:'8px 14px', borderRadius:4, fontSize:13, fontWeight:700, marginBottom:10}}>
                      {getStatusLabel(o.status)}
                    </div>
                    <div style={{fontSize:12, color:'#6b6b6b', marginTop:8}}>
                      <div>Payment: <strong>{o.paymentStatus}</strong></div>
                      <div style={{marginTop:4}}>Mode: <strong>{o.paymentMode || o.paymentWay}</strong></div>
                    </div>
                    <div style={{marginTop:10}}>
                      <button 
                        className="btn" 
                        style={{fontSize:12, padding:6}} 
                        onClick={() => navigate(`/order-status/${o._id}`)}
                      >
                        📍 Track
                      </button>
                    </div>
                  </div>
                </div>

                {expandedOrders[o._id] && detailedOrders[o._id] && (
                  <div style={{marginTop:16, paddingTop:16, borderTop:'1px solid #e0e0e0'}}>
                    <div style={{fontWeight:700, marginBottom:12, fontSize:14}}>📦 Order Details</div>
                    
                    <div style={{display:'grid', gap:10}}>
                      {(detailedOrders[o._id].orderItems || []).length > 0 ? (
                        (detailedOrders[o._id].orderItems || []).map((it, idx) => (
                          <div key={idx} style={{padding:10, border:'1px solid #f1e6e9', borderRadius:8, backgroundColor: it._id?.startsWith('inferred-') ? '#f5f5f5' : '#fff'}}>
                            <div style={{display:'grid', gridTemplateColumns:'2fr 1fr', gap:12}}>
                              <div>
                                <div style={{fontWeight:700, fontSize:14, marginBottom:6, color: it._id?.startsWith('inferred-') ? '#ff6f00' : '#8b1533'}}>
                                  {(it.product && it.product.name) || it.name || 'Product'}
                                  {it._id?.startsWith('inferred-') && <span style={{fontSize:11, color:'#ff6f00'}}> (inferred)</span>}
                                </div>
                                <div style={{color:'#6b6b6b', fontSize:13}}>
                                  Quantity: <strong>{it.quantity || it.qty || 1}</strong>
                                </div>
                                <div style={{color:'#6b6b6b', fontSize:13, marginTop:4}}>
                                  {/* Unit price hidden to simplify item view */}
                                </div>
                                {it.customization && (
                                  <div style={{backgroundColor:'#f8f9fa', padding:8, borderRadius:4, marginTop:8, fontSize:12}}>
                                    <strong>🎨 Customization:</strong> {it.customization}
                                  </div>
                                )}
                              </div>
                              <div style={{display:'flex', flexDirection:'column', justifyContent:'center', alignItems:'center'}}>
                                <div style={{fontSize:11, color:'#6b6b6b', marginBottom:6}}>Item Status:</div>
                                <div style={{backgroundColor: getStatusColor(it.status || 'Pending'), color:'white', padding:'6px 10px', borderRadius:4, fontSize:12, fontWeight:700, textAlign:'center', minWidth:100}}>
                                  {it.status || 'Pending'}
                                </div>
                              </div>
                            </div>
                          </div>
                        ))
                      ) : (
                        <div style={{backgroundColor:'#f5f5f5', padding:12, borderRadius:8, border:'1px solid #ddd'}}>
                          <div style={{fontSize:14, fontWeight:700, color:'#8b1533', marginBottom:8}}>📋 Order Summary</div>
                          <div style={{fontSize:16, fontWeight:700, color:'#28a745', marginBottom:12}}>Total: ₹{detailedOrders[o._id].totalAmount || detailedOrders[o._id].finalAmount}</div>
                          <div style={{fontSize:12, color:'#999', fontStyle:'italic'}}>
                            Detailed item information will be shown once available.
                          </div>
                        </div>
                      )}
                    </div>

                    <div style={{marginTop:16, paddingTop:16, borderTop:'1px solid #e0e0e0', display:'grid', gridTemplateColumns:'repeat(auto-fit, minmax(150px, 1fr))', gap:12}}>
                      <div>
                        <div style={{fontSize:12, color:'#6b6b6b', marginBottom:4}}>Payment Status</div>
                        <div style={{fontWeight:700, fontSize:13}}>{detailedOrders[o._id].paymentStatus}</div>
                      </div>
                      <div>
                        <div style={{fontSize:12, color:'#6b6b6b', marginBottom:4}}>Payment Mode</div>
                        <div style={{fontWeight:700, fontSize:13}}>{detailedOrders[o._id].paymentMode || detailedOrders[o._id].paymentWay}</div>
                      </div>
                      <div>
                        <div style={{fontSize:12, color:'#6b6b6b', marginBottom:4}}>Order Total</div>
                        <div style={{fontWeight:700, fontSize:13}}>₹{detailedOrders[o._id].finalAmount || detailedOrders[o._id].totalAmount}</div>
                      </div>
                    </div>

                    {detailedOrders[o._id].address && (
                      <div style={{marginTop:16}}>
                        <div style={{display:'flex', justifyContent:'space-between', alignItems:'flex-start'}}>
                          <div style={{fontSize:12, fontWeight:700, color:'#004085'}}>📍 Delivery Address</div>
                          <button className="btn" style={{fontSize:12, padding:'4px 8px'}} onClick={() => { const a = detailedOrders[o._id].address; if (navigator.clipboard) { navigator.clipboard.writeText(a).then(() => alert('Address copied to clipboard')); } else { alert('Clipboard not supported'); } }}>
                            Copy
                          </button>
                        </div>
                        <div style={{marginTop:8, fontSize:13, color:'#0c5460', lineHeight:'1.6', backgroundColor:'#f8feff', padding:10, borderRadius:6, border:'1px solid #d9f0ff'}}>
                          {detailedOrders[o._id].address}
                        </div>
                      </div>
                    )}

                    <div style={{marginTop:16}}>
                      <button className="btn" onClick={() => toggleOrderExpand(o._id)} style={{width:'100%'}}>
                        Hide Details
                      </button>
                    </div>
                  </div>
                )}

                {expandedOrders[o._id] && !detailedOrders[o._id] && (
                  <div style={{marginTop:16, paddingTop:16, borderTop:'1px solid #e0e0e0', textAlign:'center', color:'#6b6b6b'}}>
                    Loading details...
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
