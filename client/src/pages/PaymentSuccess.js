import React, { useEffect, useState } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import API from "../api"; // Assuming you have this API instance
import { getImageSrc } from "../utils/images";

export default function PaymentSuccess() {
    // FIX: Use useParams to get the ID from the URL path (/order-status/:id)
    const { id } = useParams(); 
    const location = useLocation();
    
    // State to hold the fetched order details
    const [orderDetails, setOrderDetails] = useState(null);
    const [loading, setLoading] = useState(true);
    const nav = useNavigate();

    // Fetch order details when the component mounts
    useEffect(() => {
        const fetchOrder = async () => {
            try {
                // If id is provided via route param, fetch order directly
                if (id) {
                    const res = await API.get(`/orders/${id}`);
                    setOrderDetails(res.data);
                    setLoading(false);
                    return;
                }

                // If no id param, check for session_id in query (Stripe checkout)
                const q = new URLSearchParams(location.search);
                const sessionId = q.get('session_id');
                if (sessionId) {
                    // Confirm session on backend which will create the order and return it
                                        try {
                                            const res = await API.post('/payments/stripe/confirm', { sessionId, demo: true });
                                              const createdOrder = res.data?.order || res.data;
                                              // Clear any pending session marker
                                              try { localStorage.removeItem('pending_stripe_session'); } catch (e) {}
                                              setOrderDetails(createdOrder);
                                            // update browser URL to order-status/:id for consistency
                                            if (createdOrder && createdOrder._id) nav(`/order-status/${createdOrder._id}`, { replace: true });
                                            setLoading(false);
                                            return;
                                        } catch (err) {
                                            console.error('Stripe confirm failed:', err);
                                            // If not authenticated, redirect to login preserving the return URL so user can confirm after login
                                            const status = err.response?.status;
                                            const msg = err.response?.data?.message || err.message;
                                            if (status === 401 || /no token|unauthorized/i.test(msg)) {
                                                // Save sessionId to localStorage so we can confirm after login if needed
                                                try { localStorage.setItem('pending_stripe_session', sessionId); } catch (e) {}
                                                const returnTo = encodeURIComponent(location.pathname + location.search);
                                                navigate(`/login?next=${returnTo}`);
                                                return;
                                            }
                                            setOrderDetails({});
                                            setLoading(false);
                                            return;
                                        }
                }

                // Nothing to fetch
                setOrderDetails({});
            } catch (error) {
                console.error("Error fetching order details:", error);
                setOrderDetails({});
            } finally {
                setLoading(false);
            }
        };
        fetchOrder();
    }, [id, location?.search]);

    // Poll the order for updates (useful for COD -> Paid or status updates)
    useEffect(() => {
        let poll = null;
        const orderId = orderDetails?._id || id;
        if (!orderId) return;

        // Detect if this order is Cash On Delivery (server uses paymentMethod or paymentMode)
        const isCOD = ((orderDetails?.paymentMethod || '').toLowerCase() === 'cash') || (orderDetails?.paymentMode === 'cod');

        // For COD we must poll until paymentStatus === 'Paid'. For non-COD, poll until order is Delivered.
        const shouldPoll = () => {
            if (isCOD) {
                return orderDetails?.paymentStatus !== 'Paid';
            }
            return (orderDetails?.status || '').toLowerCase() !== 'delivered';
        };

        if (shouldPoll()) {
            poll = setInterval(async () => {
                try {
                    const res = await API.get(`/orders/${orderId}`);
                    if (res?.data) {
                        setOrderDetails(res.data);
                        const paid = res.data.paymentStatus === 'Paid';
                        const delivered = (res.data.status || '').toLowerCase() === 'delivered';
                        if (isCOD) {
                            if (paid) {
                                clearInterval(poll);
                            }
                        } else {
                            if (delivered) {
                                clearInterval(poll);
                            }
                        }
                    }
                } catch (e) {
                    // stop on errors like 404/401
                    clearInterval(poll);
                }
            }, 5000);
        }
        return () => { if (poll) clearInterval(poll); };
    }, [orderDetails?._id, id]);

    if (loading) {
        return (
            <main className="page container" style={{ textAlign: 'center', padding: '100px 0' }}>
                <p>Loading order details...</p>
            </main>
        );
    }
    
    // Destructure payment details for display
    const paymentMode = orderDetails?.paymentMode || 'N/A';
    const paymentWay = orderDetails?.paymentWay || 'N/A';
    
    // FIX: Prioritize finalAmount (new field) or totalAmount (existing field)
    const finalAmount = orderDetails?.finalAmount || orderDetails?.totalAmount || 'N/A';


    return (
        <main className="page container">
            <div className="card" style={{ textAlign: 'center', maxWidth: 700, margin: '40px auto', padding: 30 }}>
                {/* 🎯 CHANGE HERE: Centering the image */}
                <img 
                    src={getImageSrc('/images/success.png')} 
                    alt="success" 
                    style={{ 
                        width: 120, 
                        marginBottom: 20, 
                        display: 'block', // Crucial for margin: auto to work
                        margin: '0 auto 20px auto' // Top/bottom margin + auto for left/right
                    }} 
                />
                <h2 style={{ color: "#8b1533" }}>Payment Successful 🎉</h2>
                
                <p style={{ fontSize: '1.1em', marginBottom: 10 }}>
                    Your order ID: <strong>{orderDetails?._id || id || 'N/A'}</strong>
                </p>

                {/* Display Payment Information */}
                <div style={{ 
                    marginTop: 20, 
                    padding: '15px', 
                    border: '1px dashed #e0c5cc', 
                    borderRadius: '8px',
                    textAlign: 'left',
                    display: 'inline-block',
                    minWidth: '300px'
                }}>
                    <h4 style={{ marginBottom: 10, color: '#8b1533' }}>Payment Details</h4>
                    <p>
                        <strong>Amount Paid:</strong> 
                        <span style={{ fontWeight: 700 }}>
                            {/* Check if the amount is a valid number before formatting */}
                            ₹{
                                isNaN(parseFloat(finalAmount)) 
                                ? 'N/A' 
                                : parseFloat(finalAmount).toFixed(2)
                            }
                        </span>
                    </p>
                    <p>
                        <strong>Mode of Payment:</strong> {paymentMode}
                    </p>
                    <p>
                        <strong>Way of Payment:</strong> {paymentWay}
                    </p>
                    <p>
                        <strong>Payment Status:</strong> {orderDetails?.paymentStatus || 'N/A'}
                    </p>
                    {orderDetails?.paymentMethod === 'cash' && orderDetails?.paymentStatus === 'Paid' && (
                        <p style={{ color: '#388e3c', fontWeight: 700 }}>Cash paid on delivery</p>
                    )}
                </div>

                <p style={{ marginTop: 20 }}>
                    Thank you for shopping with us!
                </p>

                <div style={{ marginTop: 24 }}>
                    <button className="btn" onClick={() => nav(`/order/${orderDetails?._id || id}`)} style={{ padding: '12px 24px' }}>
                        Track Order
                    </button>
                    <button className="btn" style={{ marginLeft: 16, background: '#ff6f8e', padding: '12px 24px' }} onClick={() => nav('/')}>
                        Continue Shopping
                    </button>
                </div>
            </div>
        </main>
    );
}