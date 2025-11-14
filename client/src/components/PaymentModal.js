// src/components/PaymentModal.js (New File)

import React, { useState } from 'react';
import API from '../api';

const PaymentModal = ({ finalAmount, onConfirmPayment, onCancel }) => {
    const [paymentMode, setPaymentMode] = useState('');
    const [paymentWay, setPaymentWay] = useState('');
    const [address, setAddress] = useState(() => {
        try {
            const u = JSON.parse(localStorage.getItem('user') || '{}');
            return u.address || '';
        } catch { return '' }
    });
    const [isProcessing, setIsProcessing] = useState(false);

    // Dynamic list of 'Ways' based on the selected 'Mode'
    const paymentWays = {
        'Card': ['Visa', 'Mastercard', 'American Express'],
        'UPI': ['Google Pay (GPay)', 'PhonePe', 'Paytm'],
        'Net Banking': ['ICICI Bank', 'HDFC Bank', 'SBI'],
        'Cash On Delivery': ['Exact Change', 'Change Needed']
    };

    const handleConfirm = async () => {
        if (!paymentMode || !paymentWay) {
            alert("Please select both a Payment Mode and Way of Payment.");
            return;
        }
        if (!address || String(address).trim().length < 5) {
            alert('Please enter a valid delivery address.');
            return;
        }
        setIsProcessing(true);

        // If user chose Card, attempt to create a Stripe Checkout session via backend
        if (paymentMode === 'Card') {
            try {
                const res = await API.post('/payments/stripe/create-session', {
                    amount: finalAmount,
                    items: [{ name: 'Order', amount: finalAmount, quantity: 1 }],
                    successUrl: window.location.origin + '/stripe-result?session_id={CHECKOUT_SESSION_ID}',
                    cancelUrl: window.location.origin + '/cart',
                    metadata: { address }
                });
                const data = res.data;
                if (data && data.url) {
                    window.location = data.url;
                    return;
                }
            } catch (err) {
                console.error('Stripe session creation failed', err);
                alert('Stripe payment currently unavailable — falling back to in-app payment.');
            } finally {
                setIsProcessing(false);
            }
        }

        // Fallback simulated payment flow
        setTimeout(() => {
            setIsProcessing(false);
            // Pass the collected payment details and address back to the parent component
            onConfirmPayment({ paymentMode, paymentWay, address });
        }, 800);
    };

    // Inline styles for a modern, functional modal appearance
    const modalStyle = {
        position: 'fixed', top: 0, left: 0, width: '100%', height: '100%',
        backgroundColor: 'rgba(0, 0, 0, 0.6)', display: 'flex', justifyContent: 'center', 
        alignItems: 'center', zIndex: 1000
    };
    const contentStyle = {
        backgroundColor: 'white', padding: '30px', borderRadius: '10px',
        width: '90%', maxWidth: '450px', boxShadow: '0 8px 30px rgba(0,0,0,0.15)'
    };

    return (
        <div style={modalStyle}>
            <div style={contentStyle}>
                <h3 style={{ color: "#8b1533", marginBottom: '20px' }}>Complete Your Payment 💳</h3>
                
                <p style={{ fontSize: '20px', fontWeight: 'bold', marginBottom: '20px' }}>
                    Total: <span style={{ color: '#8b1533' }}>₹{finalAmount.toFixed(2)}</span>
                </p>

                {/* 1. Payment Mode Selection */}
                <div style={{ marginBottom: '20px' }}>
                    <label style={{ display: 'block', marginBottom: '8px', fontWeight: '600' }}>Mode of Payment:</label>
                    <select
                        value={paymentMode}
                        onChange={(e) => {
                            setPaymentMode(e.target.value);
                            setPaymentWay('');
                        }}
                        style={{ width: '100%', padding: '10px', borderRadius: '5px', border: '1px solid #ccc' }}
                        disabled={isProcessing}
                    >
                        <option value="" disabled>Select Mode</option>
                        {Object.keys(paymentWays).map(mode => (
                            <option key={mode} value={mode}>{mode}</option>
                        ))}
                    </select>
                </div>

                {/* 2. Way of Payment Selection */}
                {paymentMode && (
                    <div style={{ marginBottom: '30px' }}>
                        <label style={{ display: 'block', marginBottom: '8px', fontWeight: '600' }}>Way of Payment:</label>
                        <select
                            value={paymentWay}
                            onChange={(e) => setPaymentWay(e.target.value)}
                            style={{ width: '100%', padding: '10px', borderRadius: '5px', border: '1px solid #ccc' }}
                            disabled={isProcessing}
                        >
                            <option value="" disabled>Select Way ({paymentMode})</option>
                            {paymentWays[paymentMode].map(way => (
                                <option key={way} value={way}>{way}</option>
                            ))}
                        </select>
                    </div>
                )}
                {/* 3. Delivery Address - enhanced UI */}
                <div style={{ marginBottom: '20px', textAlign: 'left' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <label style={{ display: 'block', marginBottom: '8px', fontWeight: '700', color: '#004085' }}>📍 Delivery Address</label>
                        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                            <button
                                type="button"
                                className="btn"
                                onClick={() => {
                                    try {
                                        const u = JSON.parse(localStorage.getItem('user') || '{}');
                                        if (u.address) setAddress(u.address);
                                        else alert('No saved address found in profile');
                                    } catch { alert('No saved address found') }
                                }}
                                style={{ fontSize: 12, padding: '6px 10px' }}
                                disabled={isProcessing}
                            >Use saved</button>
                        </div>
                    </div>

                    <textarea
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                        placeholder="House no., street, area, city, postal code"
                        style={{ width: '100%', minHeight: 100, padding: '12px', borderRadius: 8, border: '1px solid #d9f0ff', background: '#f8feff', resize: 'vertical' }}
                        disabled={isProcessing}
                    />
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 8 }}>
                        <div style={{ fontSize: 12, color: '#6b6b6b' }}>Please provide a complete address for delivery</div>
                        <div style={{ fontSize: 12, color: '#6b6b6b' }}>{address.length}/512</div>
                    </div>
                </div>
                
                {/* Action Buttons */}
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: '10px' }}>
                    <button 
                        className="btn" 
                        onClick={handleConfirm}
                        disabled={!paymentMode || !paymentWay || isProcessing}
                        style={{ flex: 1, padding: '12px 20px', opacity: isProcessing ? 0.7 : 1 }}
                    >
                        {isProcessing ? 'Processing...' : 'Pay & Confirm Order'}
                    </button>
                    <button 
                        onClick={onCancel}
                        disabled={isProcessing}
                        style={{ 
                            background: 'transparent', 
                            border: '1px solid #ccc', 
                            color: '#6b6b6b', 
                            padding: '12px 20px', 
                            borderRadius: '8px',
                            cursor: 'pointer'
                        }}
                    >
                        Cancel
                    </button>
                </div>
            </div>
        </div>
    );
};

export default PaymentModal;