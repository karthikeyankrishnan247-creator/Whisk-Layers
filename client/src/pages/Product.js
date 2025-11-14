import React, { useState, useEffect } from "react";
import API from "../api";
import { useParams, useNavigate } from "react-router-dom";
import PaymentModal from "../components/PaymentModal";
import { useCart } from "../context/CartContext";
import { getImageSrc } from "../utils/images";

export default function Product() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [product, setProduct] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [customization, setCustomization] = useState("");
  const [loading, setLoading] = useState(true);
  const [addingToCart, setAddingToCart] = useState(false);
  const { fetchCart } = useCart();
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [productToOrder, setProductToOrder] = useState(null);

  useEffect(() => {
    const fetchProduct = async () => {
      try {
        const { data } = await API.get(`/products/${id}`);
        setProduct(data);
      } catch (err) {
        console.error("Failed to fetch product:", err);
        // Fallback product data
        setProduct({
          id:"id",
          name: "Delicious Cake",
          description: "A wonderful handcrafted cake",
          price: 1200,
          image: "/images/cake1.jpg",
          customizable: true
        });
      } finally {
        setLoading(false);
      }
    };
    fetchProduct();
  }, [id]);

  // Place order: open payment modal to collect payment + address details
  const placeOrder = async () => {
    // Fallback/sample product: simulate order and redirect to virtual order status
    if (!product || !product._id) {
      setTimeout(() => {
        navigate(`/order-status/virtual_${id || 'sample'}`);
      }, 800);
      return;
    }
    const token = localStorage.getItem("token");
    if (!token) {
      alert("Please login to place an order!");
      navigate("/login");
      return;
    }
    setProductToOrder(product);
    setShowPaymentModal(true);
  };

  const onConfirmPayment = async (paymentDetails) => {
    setShowPaymentModal(false);
    setAddingToCart(true);
    try {
      // Add to cart
      await API.post("/cart/add", { productId: product._id, quantity, customization });
      await fetchCart();

      const isCash = (paymentDetails.paymentMode || '').toLowerCase().includes('cash');
      const orderData = {
        productId: product._id,
        quantity,
        customization,
        paymentMode: paymentDetails.paymentMode,
        paymentWay: paymentDetails.paymentWay,
        address: paymentDetails.address || '',
        paymentMethod: isCash ? 'cash' : 'online',
        paymentStatus: isCash ? 'Pending' : 'Paid',
        finalAmount: product.price * quantity
      };
      const response = await API.post("/orders", orderData);
      const orderId = response.data?.order?._id || response.data?._id;
      if (orderId) navigate(`/order-status/${orderId}`);
    } catch (err) {
      alert("Error placing order: " + (err.response?.data?.message || err.message));
    } finally {
      setAddingToCart(false);
      setProductToOrder(null);
    }
  };

  const totalPrice = product ? product.price * quantity : 0;

  if (loading) {
    return (
      <div className="page container">
        <div style={{textAlign: 'center', padding: '40px'}}>
          <div style={{fontSize: '18px', color: '#8b1533'}}>Loading product...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="page container">
      {showPaymentModal && productToOrder && (
        <PaymentModal
          finalAmount={productToOrder.price * quantity}
          onConfirmPayment={(paymentDetails) => onConfirmPayment(paymentDetails)}
          onCancel={() => { setShowPaymentModal(false); setProductToOrder(null); }}
        />
      )}
      {product && (
        <div style={{
          maxWidth: '900px',
          margin: '0 auto',
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: '48px',
          alignItems: 'start'
        }}>
          {/* Product Image - Enhanced display */}
          <div>
            <div className="product-single" style={{
              width: '100%',
              overflow: 'hidden',
              borderRadius: '16px',
              boxShadow: '0 12px 36px rgba(139,21,51,0.15)',
              border: '2px solid #f1e6e9',
              backgroundColor: '#f8f8f8',
              position: 'relative'
            }}>
              <img
                src={getImageSrc(product.image)}
                alt={product.name}
                className="product-image"
                style={{ cursor: 'zoom-in' }}
              />
            </div>
          </div>

          {/* Product Details */}
          <div>
            <h1 style={{fontSize: '32px', fontWeight: 700, color: '#8b1533', marginBottom: '16px', lineHeight: '1.2'}}>
              {product.name}
            </h1>
            
            {product.description && (
              <p style={{color: '#6b6b6b', marginBottom: '28px', lineHeight: '1.8', fontSize: '16px'}}>
                {product.description}
              </p>
            )}

            <div style={{
              background: 'linear-gradient(135deg, #fff0f2 0%, #fff8f9 100%)',
              padding: '24px',
              borderRadius: '14px',
              marginBottom: '32px',
              border: '2px solid #f1e6e9',
              boxShadow: '0 4px 12px rgba(139,21,51,0.06)'
            }}>
              <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px'}}>
                <span style={{fontSize: '16px', color: '#6b6b6b', fontWeight: '600'}}>Price per piece:</span>
                <span style={{fontSize: '28px', fontWeight: '700', color: '#8b1533'}}>₹{product.price}</span>
              </div>
              
              <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '16px', borderTop: '1px solid rgba(139,21,51,0.1)'}}>
                <span style={{fontSize: '16px', color: '#6b6b6b', fontWeight: '600'}}>Total ({quantity} {quantity === 1 ? 'piece' : 'pieces'}):</span>
                <span style={{fontSize: '32px', fontWeight: '700', color: '#8b1533'}}>₹{totalPrice}</span>
              </div>
            </div>

            {/* Quantity Selector */}
            <div style={{marginBottom: '28px'}}>
              <label style={{display: 'block', marginBottom: '12px', fontWeight: '700', color: '#8b1533', fontSize: '16px'}}>
                Quantity:
              </label>
              <div style={{display: 'flex', alignItems: 'center', gap: '12px'}}>
                <button 
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  style={{
                    width: '44px',
                    height: '44px',
                    borderRadius: '8px',
                    border: '2px solid #8b1533',
                    background: 'white',
                    color: '#8b1533',
                    cursor: 'pointer',
                    fontSize: '20px',
                    fontWeight: 'bold',
                    transition: 'all 0.2s',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}
                  onMouseEnter={(e) => {
                    e.target.style.background = '#8b1533';
                    e.target.style.color = 'white';
                  }}
                  onMouseLeave={(e) => {
                    e.target.style.background = 'white';
                    e.target.style.color = '#8b1533';
                  }}
                >
                  −
                </button>
                <input
                  type="number"
                  min="1"
                  value={quantity}
                  onChange={(e) => setQuantity(Math.max(1, Number(e.target.value)))}
                  style={{
                    width: '80px',
                    height: '44px',
                    border: '2px solid #f1e6e9',
                    borderRadius: '8px',
                    textAlign: 'center',
                    fontSize: '18px',
                    fontWeight: '700'
                  }}
                />
                <button 
                  onClick={() => setQuantity(quantity + 1)}
                  style={{
                    width: '44px',
                    height: '44px',
                    borderRadius: '8px',
                    border: '2px solid #8b1533',
                    background: 'white',
                    color: '#8b1533',
                    cursor: 'pointer',
                    fontSize: '20px',
                    fontWeight: 'bold',
                    transition: 'all 0.2s',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}
                  onMouseEnter={(e) => {
                    e.target.style.background = '#8b1533';
                    e.target.style.color = 'white';
                  }}
                  onMouseLeave={(e) => {
                    e.target.style.background = 'white';
                    e.target.style.color = '#8b1533';
                  }}
                >
                  +
                </button>
              </div>
            </div>

            {/* Customization */}
            {product.customizable && (
              <div style={{marginBottom: '28px'}}>
                <label style={{display: 'block', marginBottom: '12px', fontWeight: '700', color: '#8b1533', fontSize: '16px'}}>
                  Customization (Optional):
                </label>
                <textarea
                  value={customization}
                  onChange={(e) => setCustomization(e.target.value)}
                  placeholder="Any special requests or customizations..."
                  style={{
                    width: '100%',
                    height: '100px',
                    border: '2px solid #f1e6e9',
                    borderRadius: '8px',
                    padding: '12px',
                    fontSize: '15px',
                    resize: 'vertical',
                    fontFamily: 'inherit',
                    transition: 'border-color 0.2s'
                  }}
                  onFocus={(e) => e.target.style.borderColor = '#8b1533'}
                  onBlur={(e) => e.target.style.borderColor = '#f1e6e9'}
                />
              </div>
            )}

            {/* Add to Cart Button */}
            <button
              onClick={async () => {
                setAddingToCart(true);
                // Fallback/sample product: add to virtual cart in localStorage
                if (!product || !product._id || product._id.startsWith('p')) {
                  const virtualCart = JSON.parse(localStorage.getItem('virtualCart') || '[]');
                  const existing = virtualCart.find(item => item._id === product._id);
                  if (existing) {
                    existing.quantity += 1;
                  } else {
                    virtualCart.push({ ...product, quantity: 1 });
                  }
                  localStorage.setItem('virtualCart', JSON.stringify(virtualCart));
                  setAddingToCart(false);
                  window.location = `/cart?added=${Date.now()}`;
                  return;
                }
                // Real product: add to backend cart
                const token = localStorage.getItem("token");
                if (!token) {
                  alert("Please login to add items to cart!");
                  setAddingToCart(false);
                  window.location = "/login";
                  return;
                }
                try {
                  const requestData = {
                    productId: product._id,
                    quantity,
                    customization,
                  };
                  await API.post("/cart/add", requestData);
                  setAddingToCart(false);
                  window.location = `/cart?added=${Date.now()}`;
                } catch (err) {
                  setAddingToCart(false);
                  alert("Error adding to cart: " + (err.response?.data?.message || err.message));
                }
              }}
              disabled={addingToCart}
              style={{
                width: '100%',
                padding: '16px',
                fontSize: '18px',
                fontWeight: 'bold',
                background: addingToCart ? '#ccc' : '#8b1533',
                color: 'white',
                border: 'none',
                borderRadius: '8px',
                cursor: addingToCart ? 'not-allowed' : 'pointer',
                transition: 'all 0.2s',
                marginBottom: '12px'
              }}
              onMouseEnter={(e) => !addingToCart && (e.target.style.background = '#6d0f28')}
              onMouseLeave={(e) => !addingToCart && (e.target.style.background = '#8b1533')}
            >
              {addingToCart ? 'Adding...' : 'Add to Cart'}
            </button>
            {(!product || !product._id) && (
              <div style={{color:'#8b1533',marginTop:12,fontWeight:600}}>
                This is a sample product. Please browse real bakeries for available products.
              </div>
            )}

            <button
              onClick={() => navigate('/bakeries')}
              style={{
                width: '100%',
                background: 'transparent',
                border: '2px solid #8b1533',
                color: '#8b1533',
                padding: '14px 24px',
                borderRadius: '8px',
                cursor: 'pointer',
                fontSize: '16px',
                fontWeight: '700',
                transition: 'all 0.2s'
              }}
              onMouseEnter={(e) => {
                e.target.style.background = '#fff0f2';
              }}
              onMouseLeave={(e) => {
                e.target.style.background = 'transparent';
              }}
            >
              ← Back to Bakeries
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
