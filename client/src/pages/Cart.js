import React, { useEffect, useState } from "react";
import API from "../api";
import { useNavigate } from "react-router-dom";
import { useCart } from "../context/CartContext";

export default function Cart() {
  const { cart, setCart, fetchCart, loading } = useCart();
  const navigate = useNavigate();
  const [paymentMethod, setPaymentMethod] = useState('card');
  const [address, setAddress] = useState('');

  // Merge backend cart and virtual cart
  let virtualCart = [];
  try {
    virtualCart = JSON.parse(localStorage.getItem("virtualCart") || "[]");
  } catch {}

  const virtualCartItems = virtualCart.map(item => ({
    _id: item._id,
    product: item,
    quantity: item.quantity,
    price: item.price * item.quantity,
  }));

  const mergedCart = [...cart, ...virtualCartItems];

  useEffect(() => {
    fetchCart();
    // eslint-disable-next-line
  }, []);

  const updateQuantity = async (itemId, newQuantity) => {
    if (newQuantity < 1) return;

    try {
      const { data } = await API.put(`/cart/${itemId}`, { quantity: newQuantity });
      setCart(cart.map(item => 
        item._id === itemId ? { ...item, quantity: data.quantity, price: data.price } : item
      ));
      fetchCart();
    } catch (err) {
      console.error("Failed to update quantity:", err);
      alert("Failed to update quantity");
    }
  };

  const removeItem = async (itemId) => {
    try {
      await API.delete(`/cart/${itemId}`);
      setCart(cart.filter(item => item._id !== itemId));
      fetchCart();
    } catch (err) {
      console.error("Failed to remove item:", err);
      alert("Failed to remove item");
    }
  };

  // Direct order placement without payment modal
  const handlePlaceOrder = async () => {
    const hasReal = mergedCart.some(it => !String(it._id).startsWith('p'));
    const hasVirtual = mergedCart.some(it => String(it._id).startsWith('p'));

    if (!hasReal && !hasVirtual) {
      alert('Cart is empty. Please add products to cart.');
      return;
    }

    // Require login for checkout flow which creates Stripe session on server
    const token = localStorage.getItem('token');
    if (!token) {
      navigate('/login?next=/cart');
      return;
    }

    try {
      // Build items for stripe and amount
      const items = mergedCart.map(it => {
        const prod = it.product || it.product; // normalized
        const unitPrice = prod?.price || (it.price && it.quantity ? Math.round(it.price / it.quantity) : 0);
        return {
          name: prod?.name || prod?.title || 'Product',
          amount: unitPrice,
          quantity: it.quantity || 1
        };
      });

      // Address is required for delivery
      if (!address || String(address).trim().length < 5) {
        alert('Please enter a valid delivery address before placing the order.');
        return;
      }

      // If Cash on Delivery selected, create order directly on server
      if (paymentMethod === 'cod' || paymentMethod === 'cash') {
        try {
          // Build items payload from mergedCart so server can create an order for virtual/local-only items
          const items = mergedCart.map(it => {
            const prod = it.product || it.product;
            const unitPrice = prod?.price || (it.price && it.quantity ? Math.round(it.price / it.quantity) : 0);
            return {
              productId: prod?._id || null,
              name: prod?.name || prod?.title || 'Product',
              unitPrice,
              quantity: it.quantity || 1,
              customization: it.customization || ''
            };
          });

          const payload = {
            paymentMethod: 'cash',
            paymentStatus: 'Pending',
            paymentMode: 'Cash',
            paymentWay: 'Cash On Delivery',
            finalAmount: totalAmount,
            items,
            address,
            demo: true
          };

          const createRes = await API.post('/orders', payload);
          const createdOrder = createRes.data?.order || createRes.data;
          if (createdOrder && createdOrder._id) {
            // Navigate to tracking page first; PaymentSuccess will be shown after delivery via redirect
            navigate(`/order/${createdOrder._id}`);
            return;
          }
        } catch (err) {
          console.error('Failed to create COD order:', err);
          alert(err.response?.data?.message || 'Failed to place COD order');
          return;
        }
      }

      // For online payments (card/upi) create a Stripe Checkout session
      const res = await API.post('/payments/stripe/create-session', {
        items,
        amount: totalAmount,
        paymentMethod: paymentMethod === 'upi' ? 'upi' : 'card',
        // include placeholder so Stripe will append the session id on redirect
        successUrl: `${window.location.origin}/stripe-result?session_id={CHECKOUT_SESSION_ID}`,
        cancelUrl: `${window.location.origin}/cart`,
        metadata: { address }
      });

      const sessionUrl = res.data?.url || res.data?.sessionUrl;
      if (sessionUrl) {
        // Redirect to Stripe Checkout
        window.location.href = sessionUrl;
      } else {
        console.error('Stripe session creation returned unexpected response', res.data);
        alert('Failed to start payment. Please try again.');
      }
    } catch (err) {
      console.error('Failed to create checkout session:', err);
      const msg = err.response?.data?.message || err.message || 'Failed to start payment';
      alert(msg);
    }
  };

  const totalAmount = mergedCart.reduce((sum, item) => sum + item.price, 0);

  if (loading) {
    return <div className="p-6">Loading cart...</div>;
  }

  return (
    <div className="page container">
      <h1 style={{color: '#8b1533', marginBottom: '24px'}}>Your Cart</h1>

      {mergedCart.length === 0 ? (
        <div style={{textAlign: 'center', padding: '40px'}}>
          <img src="/images/empty-cart.png" alt="Empty cart" style={{width: '200px', marginBottom: '16px'}} />
          <p style={{color: '#6b6b6b'}}>Your cart is empty</p>
          <button 
            onClick={() => navigate('/bakeries')}
            className="btn"
            style={{marginTop: '16px'}}
          >
            Browse Products
          </button>
        </div>
      ) : (
        <>
          <div className="card-container">
            {mergedCart.map((item) => (
              <div key={item._id} className="card">
                {item.product ? (
                  <img 
                    src={item.product.image?.startsWith('/') ? item.product.image : `/images/${item.product.image}`} 
                    alt={item.product.name}
                    style={{width: '100%', height: '200px', objectFit: 'cover', borderRadius: '8px'}}
                  />
                ) : (
                  <div style={{height: '200px', background: '#f8d7da', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '8px', color: '#8b1533', fontWeight: 600}}>
                    Product unavailable
                  </div>
                )}
                <div className="card-body">
                  <h3 className="card-title">{item.product ? item.product.name : 'Unknown Product'}</h3>
                  <p style={{color: '#6b6b6b', marginBottom: '12px'}}>
                    {item.product ? `₹${item.product.price} each` : 'No price info'}
                  </p>
                  {item.customization && (
                    <p style={{fontSize: '14px', color: '#8b1533', marginBottom: '12px'}}>
                      Customization: {item.customization}
                    </p>
                  )}
                  <div style={{display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '12px'}}>
                    <label>Quantity:</label>
                    <div style={{display: 'flex', alignItems: 'center', gap: '8px'}}>
                      <button 
                        onClick={() => {
                          if (item._id.startsWith('p')) {
                            let vCart = JSON.parse(localStorage.getItem('virtualCart') || '[]');
                            vCart = vCart.map(it => it._id === item._id ? { ...it, quantity: Math.max(1, it.quantity - 1) } : it);
                            localStorage.setItem('virtualCart', JSON.stringify(vCart));
                            window.location.reload();
                            return;
                          }
                          updateQuantity(item._id, item.quantity - 1);
                        }}
                        style={{
                          width: '32px', 
                          height: '32px', 
                          borderRadius: '50%', 
                          border: '1px solid #8b1533',
                          background: 'white',
                          color: '#8b1533',
                          cursor: 'pointer'
                        }}
                      >
                        -
                      </button>
                      <span style={{minWidth: '20px', textAlign: 'center'}}>{item.quantity}</span>
                      <button 
                        onClick={() => {
                          if (item._id.startsWith('p')) {
                            let vCart = JSON.parse(localStorage.getItem('virtualCart') || '[]');
                            vCart = vCart.map(it => it._id === item._id ? { ...it, quantity: it.quantity + 1 } : it);
                            localStorage.setItem('virtualCart', JSON.stringify(vCart));
                            window.location.reload();
                            return;
                          }
                          updateQuantity(item._id, item.quantity + 1);
                        }}
                        style={{
                          width: '32px', 
                          height: '32px', 
                          borderRadius: '50%', 
                          border: '1px solid #8b1533',
                          background: 'white',
                          color: '#8b1533',
                          cursor: 'pointer'
                        }}
                      >
                        +
                      </button>
                    </div>
                  </div>
                  <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
                    <span style={{fontWeight: 'bold', color: '#8b1533'}}>₹{item.price}</span>
                    <button 
                      onClick={() => {
                        if (item._id.startsWith('p')) {
                          let vCart = JSON.parse(localStorage.getItem('virtualCart') || '[]');
                          vCart = vCart.filter(it => it._id !== item._id);
                          localStorage.setItem('virtualCart', JSON.stringify(vCart));
                          window.location.reload();
                          return;
                        }
                        removeItem(item._id);
                      }}
                      style={{
                        background: 'transparent',
                        border: '1px solid #ff4444',
                        color: '#ff4444',
                        padding: '4px 8px',
                        borderRadius: '4px',
                        cursor: 'pointer',
                        fontSize: '12px'
                      }}
                    >
                      Remove
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Delivery address input - enhanced */}
          <div style={{marginTop:16, marginBottom:12}}>
            <div style={{display:'flex', justifyContent:'space-between', alignItems:'center'}}>
              <label style={{display:'block', marginBottom:6, color:'#004085', fontWeight:700}}>📍 Delivery Address</label>
              <button className="btn" style={{fontSize:12, padding:'6px 10px'}} onClick={() => {
                try { const u = JSON.parse(localStorage.getItem('user') || '{}'); if (u.address) setAddress(u.address); else alert('No saved address'); } catch { alert('No saved address'); }
              }}>Use saved</button>
            </div>
            <textarea
              value={address}
              onChange={e => setAddress(e.target.value)}
              placeholder="Enter delivery address (house no., street, area, city, postal code)"
              style={{width:'100%', minHeight:90, padding:12, borderRadius:8, border:'1px solid #d9f0ff', background:'#f8feff', resize:'vertical'}}
            />
            <div style={{display:'flex', justifyContent:'space-between', marginTop:8}}>
              <div style={{fontSize:12, color:'#6b6b6b'}}>Address is required to place the order</div>
              <div style={{fontSize:12, color:'#6b6b6b'}}>{address.length}/512</div>
            </div>
          </div>

          <div style={{
            marginTop: '32px',
            padding: '20px',
            background: '#fff',
            borderRadius: '12px',
            border: '1px solid #f1e6e9'
          }}>
            <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px'}}>
              <h3 style={{color: '#8b1533'}}>Total Amount</h3>
              <h3 style={{color: '#8b1533'}}>₹{totalAmount}</h3>
            </div>
            <div style={{marginBottom:16}}>
              <label style={{display:'block', marginBottom:6, color:'#6b6b6b'}}>Choose Payment Method:</label>
              <div style={{display:'flex', gap:12}}>
                <label style={{display:'flex', alignItems:'center', gap:8}}>
                  <input type="radio" name="payment" checked={paymentMethod==='card'} onChange={()=>setPaymentMethod('card')} /> Card
                </label>
                <label style={{display:'flex', alignItems:'center', gap:8}}>
                  <input type="radio" name="payment" checked={paymentMethod==='upi'} onChange={()=>setPaymentMethod('upi')} /> UPI
                </label>
                <label style={{display:'flex', alignItems:'center', gap:8}}>
                  <input type="radio" name="payment" checked={paymentMethod==='cod'} onChange={()=>setPaymentMethod('cod')} /> Cash on Delivery
                </label>
              </div>
            </div>
            <button
              onClick={handlePlaceOrder}
              className="btn"
              disabled={!address || String(address).trim().length < 5}
              style={{
                width: '100%',
                padding: '12px',
                fontSize: '16px',
                fontWeight: 'bold',
                opacity: !address || String(address).trim().length < 5 ? 0.6 : 1,
                cursor: !address || String(address).trim().length < 5 ? 'not-allowed' : 'pointer'
              }}
            >
              Place Order
            </button>
          </div>
        </>
      )}
    </div>
  );
}
