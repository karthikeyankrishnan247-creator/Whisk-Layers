// BakeryProducts.js (Enhanced with better image display)

import React, { useEffect, useState, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import API from "../api";
import { getImageSrc } from "../utils/images";
import { useCart } from "../context/CartContext";
import PaymentModal from "../components/PaymentModal"; 


export default function BakeryProducts() {
    const { id } = useParams();
    const navigate = useNavigate();
    const { fetchCart } = useCart();

    const [showPaymentModal, setShowPaymentModal] = useState(false);
    const [productToOrder, setProductToOrder] = useState(null);
    const [customizationToOrder, setCustomizationToOrder] = useState("");
    const [searchQuery, setSearchQuery] = useState("");

    const fallbackProducts = useRef([
        { _id: "p1", name: "Chocolate Dream Cake", description: "Delicious chocolate dream cake", price: 400, image: "/images/cake1.jpg", customizable: true },
        { _id: "p2", name: "Strawberry Delight", description: "Delicious strawberry delight", price: 450, image: "/images/cake2.jpg", customizable: true },
        { _id: "p3", name: "Vanilla Classic", description: "Delicious vanilla classic", price: 500, image: "/images/cake3.jpg", customizable: true },
        { _id: "p4", name: "Red Velvet Supreme", description: "Delicious red velvet cake", price: 550, image: "/images/cake4.jpg", customizable: true },
        { _id: "p5", name: "Blueberry Cheesecake", description: "Delicious blueberry cheesecake", price: 600, image: "/images/cake5.jpg", customizable: true },
        { _id: "p6", name: "Lemon Drizzle", description: "Delicious lemon drizzle", price: 650, image: "/images/cake6.jpg", customizable: true },
        { _id: "p7", name: "Black Forest", description: "Delicious black forest", price: 700, image: "/images/cake7.jpg", customizable: true },
        { _id: "p8", name: "Nutty Brownie", description: "Delicious nutty brownie", price: 750, image: "/images/cake8.jpg", customizable: true },
        { _id: "p9", name: "Opera Cake", description: "Delicious opera cake", price: 800, image: "/images/cake3.jpg", customizable: true }
    ]);

    const [products, setProducts] = useState([]);
    const [bakery, setBakery] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let isMounted = true;
        const load = async () => {
            try {
                const bRes = await API.get("/bakeries");
                const foundBakery = (bRes.data || []).find(b => b._id === id);
                if (isMounted) setBakery(foundBakery || null);

                const res = await API.get(`/products/bakery/${id}`);
                if (isMounted) {
                    if (res.data && res.data.length > 0) {
                        setProducts(res.data.slice(0, 9));
                    } else {
                        setProducts(fallbackProducts.current.slice(0, 9));
                    }
                }
            } catch (err) {
                setProducts(fallbackProducts.current.slice(0, 9));
            } finally {
                if (isMounted) setLoading(false);
            }
        };

        load();
        return () => {
            isMounted = false;
            setProducts([]);
        };
    }, [id]);

    const finalizeOrder = async (product, customization, paymentDetails) => {
        const token = localStorage.getItem("token");
        if (!token) {
            alert("Please login to place an order!");
            navigate("/login");
            return;
        }

        try {
            await API.post("/cart/add", { productId: product._id, quantity: 1, customization });
            await fetchCart();

            const isCash = (paymentDetails.paymentMode || '').toLowerCase().includes('cash');
            const orderData = { 
                productId: product._id, 
                quantity: 1, 
                customization,
                paymentMode: paymentDetails.paymentMode,
                paymentWay: paymentDetails.paymentWay,
                address: paymentDetails.address || '',
                paymentMethod: isCash ? 'cash' : 'online',
                paymentStatus: isCash ? 'Pending' : 'Paid',
                finalAmount: product.price
            };
            const response = await API.post("/orders", orderData);

            setShowPaymentModal(false);
            setProductToOrder(null);
            setCustomizationToOrder("");

            const orderId = response.data?.order?._id || response.data?._id;
            if (orderId) navigate(`/order-status/${orderId}`);
        } catch (err) {
            setShowPaymentModal(false);
            setProductToOrder(null);
            setCustomizationToOrder("");
            alert("Error placing order: " + (err.response?.data?.message || err.message));
        }
    };

    const handlePreOrder = (product, customization = "") => {
        const token = localStorage.getItem("token");
        if (!token) {
            alert("Please login to place an order!");
            navigate("/login");
            return;
        }
        setProductToOrder(product);
        setCustomizationToOrder(customization);
        setShowPaymentModal(true);
    };

    return (
        <div className="page">
            {/* Bakery Header */}
            {bakery && (
                <div style={{ textAlign: 'center', marginBottom: 32, paddingBottom: 20, borderBottom: '2px solid #f1e6e9' }}>
                    <h1 style={{ color: '#8b1533', fontSize: 32, fontWeight: 700, margin: 0 }}>{bakery.name}</h1>
                    <p style={{ color: '#7b7b7b', fontSize: 16, marginTop: 8 }}>{bakery.location}</p>
                </div>
            )}

            {/* Search within bakery products */}
            <div style={{ display: 'flex', justifyContent: 'center', margin: '20px 0 32px 0' }}>
                <input
                    placeholder="Search products..."
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    style={{ width: '100%', maxWidth: 720, padding: '12px 16px', borderRadius: 8, border: '1px solid #ddd', fontSize: '15px' }}
                />
            </div>

            {showPaymentModal && productToOrder && (
                <PaymentModal
                    finalAmount={productToOrder.price}
                    onConfirmPayment={(paymentDetails) => {
                        finalizeOrder(productToOrder, customizationToOrder, paymentDetails);
                    }}
                    onCancel={() => {
                        setShowPaymentModal(false);
                        setProductToOrder(null);
                        setCustomizationToOrder("");
                    }}
                />
            )}
            
            {loading ? (
                <div style={{ textAlign: "center", padding: 40 }}>Loading products...</div>
            ) : (
                <div style={{ display: "flex", flexWrap: "wrap", gap: 28, justifyContent: "center", maxWidth: '1400px', margin: '0 auto' }}>
                    {products.filter(p => !searchQuery || (p.name || '').toLowerCase().includes(searchQuery.toLowerCase()) || (p.description || '').toLowerCase().includes(searchQuery.toLowerCase())).map(product => (
                        <div 
                            key={product._id} 
                            style={{ 
                                minWidth: 280, 
                                maxWidth: 340, 
                                boxShadow: "0 4px 16px rgba(0,0,0,0.08)", 
                                border: "1.5px solid #f1e6e9", 
                                borderRadius: 12,
                                overflow: 'hidden',
                                backgroundColor: '#fff',
                                cursor: 'pointer',
                                transition: 'all 0.3s ease'
                            }}
                            onMouseEnter={(e) => {
                                e.currentTarget.style.boxShadow = "0 12px 32px rgba(139,21,51,0.15)";
                                e.currentTarget.style.transform = "translateY(-6px)";
                            }}
                            onMouseLeave={(e) => {
                                e.currentTarget.style.boxShadow = "0 4px 16px rgba(0,0,0,0.08)";
                                e.currentTarget.style.transform = "translateY(0)";
                            }}
                        >
                            {/* Image Container - Larger and fully visible */}
                            <div className="card-product" style={{ width: "100%", overflow: 'hidden', backgroundColor: '#f5f5f5', position: 'relative' }}>
                                <img
                                    src={getImageSrc(product.image)}
                                    alt={product.name}
                                    className="product-image"
                                />
                            </div>
                            {/* Content */}
                            <div style={{ padding: '20px 16px' }}>
                                <h3 style={{ fontSize: 20, fontWeight: 700, color: '#8b1533', margin: '0 0 8px 0', lineHeight: '1.3' }}>{product.name}</h3>
                                <p style={{ color: "#6b6b6b", marginBottom: 12, fontSize: 14, lineHeight: '1.4', margin: '8px 0 12px 0' }}>{product.description}</p>
                                <div style={{ fontWeight: 700, fontSize: 20, color: "#8b1533", marginBottom: 16 }}>₹{product.price}</div>

                                {product.customizable ? (
                                    <button 
                                        style={{ 
                                            width: "100%", 
                                            padding: '12px 16px', 
                                            fontSize: 14, 
                                            fontWeight: 700,
                                            backgroundColor: '#8b1533',
                                            color: '#fff',
                                            border: 'none',
                                            borderRadius: '8px',
                                            cursor: 'pointer',
                                            transition: 'all 0.2s'
                                        }}
                                        onClick={() => navigate(`/customize/${product._id}`)}
                                        onMouseEnter={(e) => e.target.style.backgroundColor = '#6d0f28'}
                                        onMouseLeave={(e) => e.target.style.backgroundColor = '#8b1533'}
                                    >
                                        Customize & Order →
                                    </button>
                                ) : (
                                    <button 
                                        style={{ 
                                            width: "100%", 
                                            padding: '12px 16px', 
                                            fontSize: 14, 
                                            fontWeight: 700,
                                            backgroundColor: '#8b1533',
                                            color: '#fff',
                                            border: 'none',
                                            borderRadius: '8px',
                                            cursor: 'pointer',
                                            transition: 'all 0.2s'
                                        }}
                                        onClick={() => handlePreOrder(product)}
                                        onMouseEnter={(e) => e.target.style.backgroundColor = '#6d0f28'}
                                        onMouseLeave={(e) => e.target.style.backgroundColor = '#8b1533'}
                                    >
                                        Order →
                                    </button>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
