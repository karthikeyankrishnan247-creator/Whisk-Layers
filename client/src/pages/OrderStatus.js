import React, { useEffect, useState, useRef } from "react";
// Payment options
const paymentModes = [
  { value: 'online', label: 'Online' },
  { value: 'cod', label: 'Cash on Delivery' }
];
const paymentWays = {
  online: [
    { value: 'upi', label: 'UPI' },
    { value: 'card', label: 'Card' },
    { value: 'netbanking', label: 'Netbanking' },
    { value: 'wallet', label: 'Wallet' }
  ],
  cod: [
    { value: 'cash', label: 'Cash' },
    { value: 'upi', label: 'UPI' }
  ]
};
import API from "../api";
import { useParams, useNavigate } from "react-router-dom";

export default function OrderStatus() {

  const { id } = useParams();
  const navigate = useNavigate();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [currentStep, setCurrentStep] = useState(0);
  const [finalized, setFinalized] = useState(false); // true when order reached Delivered and should not change
  // Always show advanced tracking
  const [autoAdvance, setAutoAdvance] = useState(false);
  // Payment state
  const [showPayment, setShowPayment] = useState(true);
  const [paymentMode, setPaymentMode] = useState('');
  const [paymentWay, setPaymentWay] = useState('');
  // 'pending', 'success', 'failed'
  const [paymentStatus, setPaymentStatus] = useState('pending');
  const intervalRef = useRef(null);
  const deliveredRef = useRef(false);
  // keep a mutable ref for currentStep so async callbacks see latest value
  const currentStepRef = useRef(currentStep);

  const orderSteps = [
    { status: 'placed', label: 'Order Placed', icon: '📝', description: 'Your order has been received' },
    { status: 'accepted', label: 'Order Accepted', icon: '✅', description: 'Your order has been accepted' },
    { status: 'confirmed', label: 'Order Confirmed', icon: '✅', description: 'We\'ve confirmed your order' },
    { status: 'preparing', label: 'Preparing', icon: '👨‍🍳', description: 'Our baker is preparing your order' },
    { status: 'out for delivery', label: 'Out for Delivery', icon: '🚚', description: 'Your order is on its way' },
    { status: 'delivered', label: 'Delivered', icon: '🎉', description: 'Order delivered successfully' }
  ];

  // If virtual order (fallback cake), animate order status steps
  // Accept both 'virtual_' and fallback cake ids (p1, p2, etc) as virtual
  const isVirtualOrder = id && (id.startsWith('virtual_') || id.startsWith('p'));
  const [virtualStep, setVirtualStep] = useState(0);
  const [virtualAutoAdvance, setVirtualAutoAdvance] = useState(false);
  const virtualIntervalRef = useRef(null);
  useEffect(() => {
    // Only animate if virtual order and tracking is enabled
    if (isVirtualOrder) {
      setVirtualStep(0);
    }
  }, [id, isVirtualOrder]);

  // If the order was previously marked delivered in localStorage, respect that and avoid polling/updates
  useEffect(() => {
    try {
      const key = `order_delivered_${id}`;
      if (localStorage.getItem(key) === 'true') {
        deliveredRef.current = true;
        setFinalized(true);
        setCurrentStep(orderSteps.length - 1);
      }
    } catch (e) { /* ignore localStorage errors */ }
  }, [id, orderSteps.length]);

  // keep currentStepRef in sync with state for use in async callbacks
  useEffect(() => {
    currentStepRef.current = currentStep;
  }, [currentStep]);

  useEffect(() => {
    if (!isVirtualOrder) return;
    if (!virtualAutoAdvance || virtualStep >= orderSteps.length - 1) {
      clearInterval(virtualIntervalRef.current);
      return;
    }
    virtualIntervalRef.current = setInterval(() => {
      setVirtualStep((prev) => {
        if (prev >= orderSteps.length - 1) {
          clearInterval(virtualIntervalRef.current);
          return prev;
        }
        return prev + 1;
      });
    }, 1200);
    return () => clearInterval(virtualIntervalRef.current);
  }, [virtualAutoAdvance, virtualStep, isVirtualOrder]);
  if (isVirtualOrder) {
    // For cash on delivery, payment is only 'paid' after delivery
    useEffect(() => {
      if (paymentMode === 'cod' && virtualStep === orderSteps.length-1 && paymentStatus !== 'success') {
        setPaymentStatus('success');
      }
    }, [paymentMode, virtualStep, orderSteps.length, paymentStatus]);
    return (
      <div className="order-status-container">
        <h2>Order Tracking</h2>
        <p>Order ID: <b>{id.replace('virtual_', 'ORDER-')}</b></p>
        {/* Payment status always visible after payment attempt */}
        {(!showPayment || paymentStatus !== 'pending') && paymentMode && paymentWay && (
          <div style={{margin:'0 auto 24px auto', maxWidth:400, textAlign:'center'}}>
            <span style={{
              display:'inline-block',
              background: paymentStatus==='success' ? '#4caf50' : paymentStatus==='failed' ? '#e53935' : '#ffb347',
              color: paymentStatus==='success' ? '#fff' : paymentStatus==='failed' ? '#fff' : '#8b1533',
              borderRadius: 20,
              padding: '6px 24px',
              fontWeight: 700,
              fontSize: 16,
              letterSpacing: 1,
              boxShadow: '0 1px 4px #f3e6e9',
              marginBottom: 8
            }}>
              {paymentStatus==='success' ? 'Payment Successful' : paymentStatus==='failed' ? 'Payment Failed' : paymentStatus==='pending' && paymentMode==='cod' ? (virtualStep === orderSteps.length-1 ? 'Payment Pending (COD - will be paid on delivery)' : 'Payment Pending (COD)') : 'Payment Pending'}
            </span>
            <div style={{marginTop:6, color:'#8b1533', fontWeight:500}}>
              Mode: {paymentModes.find(m=>m.value===paymentMode)?.label}, Way: {paymentWays[paymentMode].find(w=>w.value===paymentWay)?.label}
            </div>
          </div>
        )}
        {showPayment && (
          <div style={{background:'#fff', borderRadius:12, boxShadow:'0 2px 8px #f3e6e9', padding:32, maxWidth:400, margin:'32px auto', textAlign:'left'}}>
            <h3 style={{color:'#8b1533', marginBottom:16}}>Payment Details</h3>
            <div style={{marginBottom:16}}>
              <label style={{fontWeight:600}}>Mode of Payment:</label><br/>
              <select value={paymentMode} onChange={e => {setPaymentMode(e.target.value); setPaymentWay('');}} style={{marginTop:6, width:'100%', padding:8, borderRadius:6, border:'1px solid #eee'}}>
                <option value="">Select Mode</option>
                {paymentModes.map(opt => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
              </select>
            </div>
            {paymentMode && (
              <div style={{marginBottom:16}}>
                <label style={{fontWeight:600}}>Way of Payment:</label><br/>
                <select value={paymentWay} onChange={e => setPaymentWay(e.target.value)} style={{marginTop:6, width:'100%', padding:8, borderRadius:6, border:'1px solid #eee'}}>
                  <option value="">Select Way</option>
                  {paymentWays[paymentMode].map(opt => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
                </select>
              </div>
            )}
            <button className="btn" style={{marginTop:12, width:'100%'}} disabled={!paymentMode || !paymentWay || paymentStatus==='success'}
              onClick={() => {
                setPaymentStatus('pending');
                setTimeout(() => {
                  if (paymentMode === 'online') {
                    setPaymentStatus('success');
                    setShowPayment(false);
                  } else {
                    // For COD, keep status pending until delivered
                    setShowPayment(false);
                  }
                }, 1200);
              }}>
              {paymentStatus==='pending' ? 'Pay Now' : paymentStatus==='success' ? 'Paid' : 'Pay Now'}
            </button>
            {paymentStatus==='pending' && paymentMode && paymentWay && <div style={{marginTop:10, color:'#8b1533'}}>Processing payment...</div>}
            {paymentStatus==='success' && <div style={{marginTop:10, color:'#388e3c', fontWeight:600}}>Payment Successful!</div>}
          </div>
        )}
        {!showPayment && <>
        <button
          className="btn"
          style={{marginBottom: 18, fontSize:15, fontWeight:700, boxShadow:'0 1px 4px #f3e6e9', background: virtualStep === orderSteps.length-1 ? '#4caf50' : undefined, color: virtualStep === orderSteps.length-1 ? '#fff' : undefined, cursor: virtualStep === orderSteps.length-1 ? 'default' : 'pointer'}}
          onClick={() => {
            if (virtualStep === orderSteps.length-1) return;
            setVirtualAutoAdvance((v) => !v);
          }}
          disabled={virtualStep === orderSteps.length-1}
        >
          {virtualStep === orderSteps.length-1 ? 'Order Delivered' : (virtualAutoAdvance ? 'Pause Live Tracking' : 'Track Live')}
        </button>
        <div className="order-status-progress" style={{margin: '32px 0'}}>
          <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
            {orderSteps.map((step, idx) => (
              <div key={idx} style={{textAlign: 'center', flex: 1}}>
                <div style={{
                  width: 38,
                  height: 38,
                  borderRadius: '50%',
                  background: idx <= virtualStep ? '#ffb347' : '#f3f3f3',
                  color: idx <= virtualStep ? '#fff' : '#8b1533',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 20,
                  margin: '0 auto 6px auto',
                  border: idx === virtualStep ? '2px solid #8b1533' : '2px solid #f3f3f3',
                  transition: 'background 0.3s, border 0.3s'
                }}>{step.icon}</div>
                <div style={{fontSize: 12, color: idx <= virtualStep ? '#8b1533' : '#bbb', fontWeight: idx <= virtualStep ? 600 : 400}}>{step.label}</div>
              </div>
            ))}
          </div>
        </div>
        {/* Moving Map Simulation */}
        <div className="svg-map-container" style={{margin:'32px 0'}}>
          <MovingMap orderStep={virtualStep} />
        </div>
        <div className="order-status-text" style={{marginTop:24}}>
          <p style={{fontWeight:600, color:'#8b1533'}}>{orderSteps[virtualStep].description}</p>
        </div>
        </>}
        <button className="btn" style={{marginTop: 24}} onClick={() => navigate("/")}>Back to Home</button>
      </div>
    );
  }

  // Real order: show loading, fetch order, and show progress
  useEffect(() => {
    setLoading(true);
    API.get(`/orders/${id}`)
      .then(res => {
        setOrder(res.data);
        const stepIndex = orderSteps.findIndex(step => step.status.toLowerCase() === (res.data.status || '').toLowerCase());
        const newIndex = stepIndex >= 0 ? stepIndex : 0;
        setCurrentStep(newIndex);
        if ((res.data.status || '').toLowerCase() === 'delivered') {
          deliveredRef.current = true;
          setFinalized(true);
          try { localStorage.setItem(`order_delivered_${id}`, 'true'); } catch (e) {}
        }
      })
      .catch(() => setOrder(null))
      .finally(() => setLoading(false));
  }, [id]);

  // Animate progress for real orders if enabled and not delivered
  useEffect(() => {
    if (!order || order.status?.toLowerCase() === 'delivered' || !autoAdvance || deliveredRef.current || finalized) return;
    // ensure we don't leave previous intervals running
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      console.debug('OrderStatus: cleared existing autoAdvance interval before starting a new one');
    }
    intervalRef.current = setInterval(() => {
      setCurrentStep((prev) => {
        // use deliveredRef.current (mutable ref) so the interval callback
        // immediately sees updates when order becomes Delivered and stops
        if (deliveredRef.current) {
          clearInterval(intervalRef.current);
          console.debug('OrderStatus: autoAdvance interval cleared because deliveredRef is true');
          return prev;
        }
        if (prev < orderSteps.length - 1) {
          return prev + 1;
        } else {
          clearInterval(intervalRef.current);
          return prev;
        }
      });
    }, 1500);
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        console.debug('OrderStatus: autoAdvance interval cleared on cleanup');
      }
    };
  }, [autoAdvance, order, finalized]);

  // Poll server for order status to simulate a real-time tracking experience
  useEffect(() => {
    if (isVirtualOrder) return; // only poll for real orders
    let pollInterval = null;
    const doPoll = async () => {
      try {
        const res = await API.get(`/orders/${id}`);
        if (res?.data) {
            setOrder(res.data);
            const stepIndex = orderSteps.findIndex(step => step.status.toLowerCase() === (res.data.status || '').toLowerCase());
            const newIndex = stepIndex >= 0 ? stepIndex : 0;
            // Always update the UI to match the current server status
            setCurrentStep(newIndex);
            // stop polling and mark deliveredRef when delivered
            if ((res.data.status || '').toLowerCase() === 'delivered') {
              deliveredRef.current = true;
              console.debug('OrderStatus: poll detected delivered');
              setFinalized(true);
              try { localStorage.setItem(`order_delivered_${id}`, 'true'); } catch (e) {}
              if (pollInterval) clearInterval(pollInterval);
              // also clear any manual autoAdvance interval
              if (intervalRef.current) {
                clearInterval(intervalRef.current);
                console.debug('OrderStatus: cleared intervalRef due to poll delivered');
              }
              setAutoAdvance(false);
              setCurrentStep(orderSteps.length - 1);
            }
        }
      } catch (err) {
        // stop polling on 404 or auth errors
        const status = err?.response?.status;
        if (status === 404 || status === 401) {
          if (pollInterval) clearInterval(pollInterval);
        }
      }
    };
    // initial fetch already done above; start polling every 5s
    pollInterval = setInterval(doPoll, 5000);
    // do one immediate poll too to pick up quick updates
    doPoll();
    return () => { if (pollInterval) clearInterval(pollInterval); };
  }, [id, isVirtualOrder]);

  // Ensure any manual autoAdvance interval stops when order becomes Delivered
  useEffect(() => {
    if (!order) return;
    if (order.status?.toLowerCase() === 'delivered') {
      setAutoAdvance(false);
      if (intervalRef.current) { clearInterval(intervalRef.current); console.debug('OrderStatus: cleared intervalRef due to order.status delivered (effect)'); }
      setCurrentStep(orderSteps.length - 1);
      // Navigate to PaymentSuccess immediately when delivered; PaymentSuccess will poll
      // and show 'Payment Pending' for COD until server marks it Paid.
      setTimeout(() => {
        try {
          try { localStorage.setItem(`order_delivered_${id}`, 'true'); } catch (e) {}
          navigate(`/order-status/${id}`);
        } catch (e) { /* ignore */ }
      }, 2000);
    }
  }, [order]);

  if (loading) {
    return <div className="page container"><div style={{textAlign:'center',padding:'60px'}}>Loading order...</div></div>;
  }
  if (!order) {
    return <div className="page container"><div style={{textAlign:'center',padding:'60px'}}>Order not found.</div></div>;
  }

  // Check if order is rejected
  const isRejected = order.status?.toLowerCase() === 'rejected';
  
  // Check if order is still waiting for admin acceptance (Placed status)
  const isAwaitingAcceptance = order.status?.toLowerCase() === 'placed';

  // Derive a stable active index from server status so header/progress stay in sync
  const _serverIndex = orderSteps.findIndex(step => step.status.toLowerCase() === (order.status || '').toLowerCase());
  const activeIndex = (order.status || '').toLowerCase() === 'delivered' ? orderSteps.length - 1 : (_serverIndex >= 0 ? _serverIndex : currentStep);

  return (
    <div className="order-status-container" style={{background:'#fdf6f8', borderRadius:16, padding:'32px 0 48px 0', boxShadow:'0 2px 16px #f3e6e9', maxWidth:1200, margin:'32px auto'}}>
      <h2 style={{fontWeight:800, fontSize:32, color:'#8b1533', marginBottom:8}}>Order Tracking</h2>
      
      {/* REJECTED ORDER - Show rejection message only */}
      {isRejected && (
        <div style={{
          marginBottom: 24,
          padding: 24,
          backgroundColor: '#ffebee',
          border: '2px solid #dc3545',
          borderRadius: 12,
          textAlign: 'center'
        }}>
          <div style={{fontSize: 28, fontWeight: 700, color: '#c41c3b', marginBottom: 12}}>❌ Order Rejected</div>
          <div style={{fontSize: 16, color: '#d32f2f', marginBottom: 16}}>
            Unfortunately, the products in your order are not available at the moment.
          </div>
          <div style={{fontSize: 14, color: '#666', marginBottom: 20}}>
            Your payment has been refunded to your original payment method.
          </div>
          
          {/* Order Items Display */}
          <div style={{marginTop: 20, marginBottom: 20, backgroundColor: '#fff', borderRadius: 8, padding: 16, textAlign: 'left'}}>
            <h3 style={{fontWeight: 700, fontSize: 16, color: '#8b1533', marginBottom: 12}}>Order Items</h3>
            {(order.orderItems || []).length > 0 ? (
              <div style={{display: 'grid', gap: 12}}>
                {(order.orderItems || []).map((item, idx) => (
                  <div key={idx} style={{padding: 12, border: '1px solid #f1e6e9', borderRadius: 6, backgroundColor: '#fdf6f8'}}>
                    <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
                      <div>
                        <div style={{fontWeight: 700, fontSize: 14, color: '#8b1533'}}>{(item.product && item.product.name) || item.name || 'Product'}</div>
                        <div style={{fontSize: 13, color: '#666', marginTop: 4}}>Qty: {item.quantity || 1}</div>
                      </div>
                      <div style={{textAlign: 'right', fontWeight: 700, fontSize: 14, color: '#d32f2f'}}>
                        ₹{(item.price || item.unitPrice * (item.quantity || 1)).toFixed(2)}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div style={{backgroundColor: '#f5f5f5', padding: 12, borderRadius: 6, border: '1px solid #ddd'}}>
                <div style={{fontSize: 14, fontWeight: 700, color: '#8b1533', marginBottom: 8}}>Order Total: ₹{(order.totalAmount || order.finalAmount || 0).toFixed(2)}</div>
                <div style={{fontSize: 12, color: '#999', fontStyle: 'italic'}}>Order placed but detailed items are not available.</div>
              </div>
            )}
          </div>

          <button className="btn" style={{marginTop: 16, fontSize:16, fontWeight:700, boxShadow:'0 1px 4px #f3e6e9'}} onClick={() => navigate("/bakeries")}>
            Continue Shopping
          </button>
          <button className="btn" style={{marginTop: 12, fontSize:16, fontWeight:700, boxShadow:'0 1px 4px #f3e6e9'}} onClick={() => navigate("/")}>
            Back to Home
          </button>
        </div>
      )}

      {/* AWAITING ACCEPTANCE - Show waiting message */}
      {isAwaitingAcceptance && !isRejected && (
        <div style={{
          marginBottom: 24,
          padding: 24,
          backgroundColor: '#e3f2fd',
          border: '2px solid #2196f3',
          borderRadius: 12,
          textAlign: 'center'
        }}>
          <div style={{fontSize: 28, fontWeight: 700, color: '#1976d2', marginBottom: 12}}>⏳ Waiting for Admin Confirmation</div>
          <div style={{fontSize: 16, color: '#1565c0', marginBottom: 8}}>
            Your order has been successfully placed!
          </div>
          <div style={{fontSize: 14, color: '#0d47a1', marginBottom: 20}}>
            We're checking product availability. The baker will confirm your order shortly. Once confirmed, you can track your order in real-time.
          </div>
          
          {/* Order Items Display */}
          <div style={{marginTop: 20, marginBottom: 20, backgroundColor: '#fff', borderRadius: 8, padding: 16, textAlign: 'left'}}>
            <h3 style={{fontWeight: 700, fontSize: 16, color: '#8b1533', marginBottom: 12}}>Order Items</h3>
            {(order.orderItems || []).length > 0 ? (
              <div style={{display: 'grid', gap: 12}}>
                {(order.orderItems || []).map((item, idx) => (
                  <div key={idx} style={{padding: 12, border: '1px solid #f1e6e9', borderRadius: 6, backgroundColor: '#fdf6f8'}}>
                    <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
                      <div>
                        <div style={{fontWeight: 700, fontSize: 14, color: '#8b1533'}}>{(item.product && item.product.name) || item.name || 'Product'}</div>
                        <div style={{fontSize: 13, color: '#666', marginTop: 4}}>Qty: {item.quantity || 1}</div>
                      </div>
                      <div style={{textAlign: 'right', fontWeight: 700, fontSize: 14, color: '#28a745'}}>
                        ₹{(item.price || item.unitPrice * (item.quantity || 1)).toFixed(2)}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div style={{backgroundColor: '#f5f5f5', padding: 12, borderRadius: 6, border: '1px solid #ddd'}}>
                <div style={{fontSize: 14, fontWeight: 700, color: '#8b1533', marginBottom: 8}}>Order Total: ₹{(order.totalAmount || order.finalAmount || 0).toFixed(2)}</div>
                <div style={{fontSize: 12, color: '#999', fontStyle: 'italic'}}>Detailed item information will be available once confirmed.</div>
              </div>
            )}
          </div>

          <div style={{marginTop: 20, padding: 12, backgroundColor: '#f5f5f5', borderRadius: 8, fontSize: 13, color: '#666'}}>
            💡 Keep this tab open to see updates in real-time
          </div>

          <button className="btn" style={{marginTop: 16, fontSize:16, fontWeight:700, boxShadow:'0 1px 4px #f3e6e9'}} onClick={() => navigate("/")}>
            Back to Home
          </button>
        </div>
      )}

      {/* ACCEPTED/IN PROGRESS - Show tracking */}
      {!isRejected && !isAwaitingAcceptance && (
        <>
      <div style={{display:'flex', alignItems:'center', gap:16, marginBottom:8, flexWrap:'wrap'}}>
        <span style={{fontSize:18}}>Order ID: <b>{order._id}</b></span>
        {/* Payment summary */}
        <div style={{marginLeft:8, display:'flex', gap:8, alignItems:'center'}}>
          <div style={{background: order.paymentStatus === 'Paid' ? '#4caf50' : '#ffb347', color: order.paymentStatus === 'Paid' ? '#fff' : '#8b1533', borderRadius: 20, padding: '6px 12px', fontWeight:700}}>
            {order.paymentStatus === 'Paid' ? 'Payment Paid' : order.paymentStatus}
          </div>
          <div style={{color:'#6b6b6b'}}>
            {order.paymentMode ? `${order.paymentMode}${order.paymentWay ? ` • ${order.paymentWay}` : ''}` : (order.paymentMethod || '')}
          </div>
        </div>
        {/* Derive a stable active step from server status so the header and progress stay in sync */}
        <span style={{
          background: activeIndex === orderSteps.length-1 ? '#4caf50' : '#ffb347',
          color: activeIndex === orderSteps.length-1 ? '#fff' : '#8b1533',
          borderRadius: 20,
          padding: '4px 18px',
          fontWeight: 700,
          fontSize: 15,
          letterSpacing: 1,
          boxShadow: '0 1px 4px #f3e6e9',
          marginLeft: 8,
          transition: 'background 0.3s, color 0.3s'
        }}>{orderSteps[activeIndex]?.label}</span>
      </div>
      {/* Hide manual live-tracking control for delivered orders to avoid confusion */}
      { (order.status || '').toLowerCase() !== 'delivered' && (
        <button
          className="btn"
          style={{marginBottom: 18, fontSize:15, fontWeight:700, boxShadow:'0 1px 4px #f3e6e9', background: currentStep === orderSteps.length-1 ? '#4caf50' : undefined, color: currentStep === orderSteps.length-1 ? '#fff' : undefined, cursor: currentStep === orderSteps.length-1 ? 'default' : 'pointer'}}
          onClick={() => {
            if (finalized || currentStep === orderSteps.length-1) return;
            if (!autoAdvance) setAutoAdvance(true);
            else setAutoAdvance(false);
          }}
          disabled={finalized || currentStep === orderSteps.length-1}
        >
          {finalized || currentStep === orderSteps.length-1 ? 'Order Delivered' : (autoAdvance ? 'Pause Live Tracking' : 'Track Live')}
        </button>
      )}
      <div className="order-status-progress" style={{margin: '40px 0 32px 0'}}>
        <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap:8}}>
          {orderSteps.map((step, idx) => {
            // use the pre-computed activeIndex for consistent visuals
            return (
              <div key={idx} style={{textAlign: 'center', flex: 1}}>
                <div style={{
                  width: 48,
                  height: 48,
                  borderRadius: '50%',
                  background: idx < activeIndex ? '#ffb347' : idx === activeIndex ? '#8b1533' : '#f3f3f3',
                  color: idx < activeIndex ? '#fff' : idx === activeIndex ? '#fff' : '#8b1533',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 26,
                  margin: '0 auto 8px auto',
                  border: idx === activeIndex ? '3px solid #ffb347' : '2px solid #f3f3f3',
                  boxShadow: idx === activeIndex ? '0 2px 12px #ffb34755' : 'none',
                  transition: 'background 0.3s, border 0.3s, color 0.3s, box-shadow 0.3s'
                }}>{step.icon}</div>
                <div style={{fontSize: 14, color: idx <= activeIndex ? '#8b1533' : '#bbb', fontWeight: idx <= activeIndex ? 700 : 400, letterSpacing:0.5}}>{step.label}</div>
              </div>
            );
          })}
        </div>
      </div>
      {/* Animated Map */}
      <div className="svg-map-container" style={{margin:'32px 0'}}>
        <MovingMap orderStep={activeIndex} />
      </div>

      {/* Order Items Display */}
      <div style={{marginBottom: 24, marginTop: 24, backgroundColor: '#fff', borderRadius: 8, padding: 16}}>
        <h3 style={{fontWeight: 700, fontSize: 16, color: '#8b1533', marginBottom: 12}}>Order Items</h3>
        {(order.orderItems || []).length > 0 ? (
          <div style={{display: 'grid', gap: 12}}>
            {(order.orderItems || []).map((item, idx) => (
              <div key={idx} style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: 12,
                padding: 12,
                border: '1px solid #f1e6e9',
                borderRadius: 6,
                backgroundColor: '#fdf6f8'
              }}>
                <div>
                  <div style={{fontWeight: 700, fontSize: 14, marginBottom: 4, color: '#8b1533'}}>
                    {(item.product && item.product.name) || item.name || 'Product'}
                  </div>
                  <div style={{fontSize: 13, color: '#666', marginBottom: 4}}>
                    Qty: <strong>{item.quantity || 1}</strong>
                  </div>
                        <div style={{fontSize: 13, color: '#666', marginTop: 4}}>
                          {/* Unit price hidden in tracking view */}
                        </div>
                  {item.customization && (
                    <div style={{
                      marginTop: 8,
                      padding: 6,
                      backgroundColor: '#f9f9f9',
                      borderRadius: 4,
                      fontSize: 12,
                      color: '#666'
                    }}>
                      <strong>Customization:</strong> {item.customization}
                    </div>
                  )}
                </div>
                <div style={{textAlign: 'right', display: 'flex', flexDirection: 'column', justifyContent: 'flex-start'}}>
                  <div style={{fontSize: 13, fontWeight: 700, color: '#8b1533', marginBottom: 4}}>Item Total</div>
                  <div style={{fontSize: 18, fontWeight: 700, color: '#28a745', marginBottom: 12}}>
                    ₹{(item.price || item.unitPrice * (item.quantity || 1)).toFixed(2)}
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div style={{backgroundColor: '#f5f5f5', padding: 16, borderRadius: 6, border: '1px solid #ddd'}}>
            <div style={{color: '#666', marginBottom: 12, fontSize: 14}}>
              📋 <strong>Order Summary:</strong>
            </div>
            <div style={{display: 'grid', gap: 12}}>
              <div style={{padding: 12, backgroundColor: '#fff', borderRadius: 4, border: '1px solid #f1e6e9'}}>
                <div style={{fontSize: 13, color: '#666', marginBottom: 4}}>Order Total Amount</div>
                <div style={{fontSize: 24, fontWeight: 700, color: '#8b1533'}}>₹{(order.totalAmount || order.finalAmount || 0).toFixed(2)}</div>
              </div>
              {order.address && (
                <div style={{marginTop:8}}>
                  <div style={{display:'flex', justifyContent:'space-between', alignItems:'flex-start'}}>
                    <div style={{fontSize:12, fontWeight:700, color:'#004085'}}>📍 Delivery Address</div>
                    <button className="btn" style={{fontSize:12, padding:'4px 8px'}} onClick={() => { if (navigator.clipboard) { navigator.clipboard.writeText(order.address).then(() => alert('Address copied to clipboard')); } else { alert('Clipboard not supported'); } }}>
                      Copy
                    </button>
                  </div>
                  <div style={{marginTop:6, padding:12, backgroundColor:'#f0f8ff', borderRadius:6, border:'1px solid #b3d9ff', color:'#0c5460', lineHeight:'1.6'}}>
                    {order.address}
                  </div>
                </div>
              )}
              <div style={{fontSize: 12, color: '#999', fontStyle: 'italic'}}>
                💡 Detailed item information will be available once the order is confirmed by the baker.
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="order-status-text" style={{marginTop:24}}>
        <p style={{fontWeight:700, color:'#8b1533', fontSize:20, letterSpacing:0.2, textShadow:'0 1px 2px #f3e6e9'}}>{orderSteps[activeIndex]?.description || order.status}</p>
      </div>
      <button className="btn" style={{marginTop: 36, fontSize:16, fontWeight:700, boxShadow:'0 1px 4px #f3e6e9'}} onClick={() => navigate("/")}>Back to Home</button>
        </>
      )}
    </div>
  );
}

// MovingMap: Simulated map with moving marker for order tracking
export function MovingMap({ orderStep }) {
  const path = [
    { x: 30, y: 180 },
    { x: 120, y: 120 },
    { x: 220, y: 100 },
    { x: 350, y: 80 },
    { x: 450, y: 40 }
  ];
  const step = Math.max(0, Math.min(orderStep, path.length - 1));
  return (
    <svg width="100%" height="220" viewBox="0 0 500 220">
      {/* Path line */}
      <polyline points={path.map(p => `${p.x},${p.y}`).join(' ')} fill="none" stroke="#8b1533" strokeWidth="4" strokeDasharray="8 8" />
      {/* Bakery marker */}
      <circle cx={path[0].x} cy={path[0].y} r="16" fill="#ffecb3" stroke="#8b1533" strokeWidth="3" />
      <text x={path[0].x} y={path[0].y + 32} textAnchor="middle" fontSize="13" fill="#8b1533">Bakery</text>
      {/* Customer marker */}
      <circle cx={path[path.length-1].x} cy={path[path.length-1].y} r="16" fill="#c8e6c9" stroke="#388e3c" strokeWidth="3" />
      <text x={path[path.length-1].x} y={path[path.length-1].y - 20} textAnchor="middle" fontSize="13" fill="#388e3c">You</text>
      {/* Moving marker */}
      <circle cx={path[step].x} cy={path[step].y} r="14" fill="#8b1533" stroke="#fff" strokeWidth="4" />
      <text x={path[step].x} y={path[step].y + 5} textAnchor="middle" fontSize="18" fill="#fff">🚚</text>
    </svg>
  );
}
// ...existing code...
// ...existing code...
