import React, { useEffect, useState } from "react";
import API from "../api";
import { useNavigate } from "react-router-dom";

export default function Profile() {
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem("user") || "{}");
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState({});
  const [detailedOrders, setDetailedOrders] = useState({});
  const [inferredNames, setInferredNames] = useState({});

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      try {
        const res = await API.get("/orders");
        if (!mounted) return;
        const ordersData = Array.isArray(res.data) ? res.data : [];
        // Pre-populate detailedOrders with the initial order data
        const detailed = {};
        ordersData.forEach(order => {
          detailed[order._id] = order;
        });
        setDetailedOrders(detailed);
        setOrders(ordersData);
      } catch (e) {
        console.error("Failed to load orders", e);
        setOrders([]);
      } finally {
        if (mounted) setLoading(false);
      }
    };
    load();
    return () => {
      mounted = false;
    };
  }, []);

  const toggle = (id) => {
    setExpanded((s) => ({ ...s, [id]: !s[id] }));
    if (!detailedOrders[id]) fetchOrderDetails(id);
    fetchInferredName(id);
  };

  const fetchOrderDetails = async (id) => {
    if (detailedOrders[id]) return detailedOrders[id];
    try {
      const res = await API.get(`/orders/${id}`);
      setDetailedOrders((prev) => ({ ...prev, [id]: res.data }));
      return res.data;
    } catch (e) {
      console.error("Failed to fetch order details for", id, e);
      return null;
    }
  };

  const fetchInferredName = async (id) => {
    if (inferredNames[id] !== undefined) return inferredNames[id];
    try {
      const res = await API.get(`/orders/${id}/infer`);
      const name = res.data && res.data.inferred ? res.data.inferred : null;
      setInferredNames((prev) => ({ ...prev, [id]: name }));
      return name;
    } catch (e) {
      console.error("Failed to infer name for", id, e);
      setInferredNames((prev) => ({ ...prev, [id]: null }));
      return null;
    }
  };

  return (
    <main style={{ padding: "20px" }}>
      <div style={{marginBottom: 24}}>
        <h1 style={{color: '#8b1533', fontSize: 24, marginBottom: 8}}>📦 My Orders</h1>
        <p style={{color: '#6b6b6b', fontSize: 14}}>View and track your orders</p>
      </div>

      {loading ? (
        <div style={{textAlign: 'center', padding: 40}}>Loading your orders...</div>
      ) : orders.length === 0 ? (
        <div className="card" style={{textAlign: 'center', padding: 40}}>
          <div style={{fontSize: 32, marginBottom: 12}}>🛒</div>
          <div style={{fontSize: 16, fontWeight: 600, color: '#333', marginBottom: 6}}>You have no orders yet.</div>
          <div style={{fontSize: 14, color: '#6b6b6b', marginBottom: 16}}>Start by exploring our bakeries and products.</div>
          <button className="btn" onClick={() => window.location.href = '/bakeries'} style={{backgroundColor: '#8b1533'}}>
            🏪 Browse Bakeries
          </button>
        </div>
      ) : (
        <div style={{display: 'grid', gap: 12}}>
          {orders.map((o) => {
            const itemsList =
              detailedOrders[o._id]?.orderItems ||
              o.orderItems ||
              detailedOrders[o._id]?.items ||
              o.items ||
              [];
            const inferred = inferredNames[o._id];
            return (
            <div key={o._id} className="card" style={{ marginBottom: 0, borderLeft: "4px solid #8b1533" }}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "flex-start",
                  cursor: "pointer",
                  padding: "16px 0",
                  borderBottom: expanded[o._id] ? "1px solid #f1e6e9" : "none",
                  paddingBottom: expanded[o._id] ? "16px" : 0,
                }}
                onClick={() => toggle(o._id)}
              >
                <div style={{flex: 1}}>
                  <div style={{ fontWeight: 700, fontSize: 16, color: "#333", marginBottom: 8 }}>
                    🛍️ Order #{o._id.slice(-8).toUpperCase()}
                  </div>
                  <div style={{ color: "#6b6b6b", fontSize: 13, marginBottom: 6 }}>
                    📅 {new Date(o.createdAt).toLocaleString()}
                  </div>
                  <div style={{display: 'flex', gap: 12, flexWrap: 'wrap', fontSize: 13}}>
                    <div>
                      <span style={{color: '#6b6b6b'}}>Items:</span> 
                      <strong style={{marginLeft: 4}}>{itemsList.length}</strong>
                    </div>
                    <div>
                      <span style={{color: '#6b6b6b'}}>Status:</span> 
                      <strong style={{marginLeft: 4, color: '#8b1533'}}>{o.status || "Processing"}</strong>
                    </div>
                  </div>
                </div>
                <div style={{ textAlign: "right", minWidth: 150 }}>
                  <div style={{ fontWeight: 800, color: "#8b1533", fontSize: 18, marginBottom: 8 }}>
                    ₹{(
                      o.finalAmount ||
                      o.totalAmount ||
                      0
                    ).toFixed ? (o.finalAmount || o.totalAmount).toFixed(2) : o.finalAmount || o.totalAmount}
                  </div>
                  <div style={{display: 'flex', gap: 6, justifyContent: 'flex-end'}}>
                    <button
                      className="btn"
                      onClick={(e) => {
                        e.stopPropagation();
                        navigate(`/order/${o._id}`);
                      }}
                      style={{ fontSize: 12, padding: "6px 12px", backgroundColor: "#6c5ce7" }}
                    >
                      📍 Track
                    </button>
                    <button 
                      className="btn" 
                      onClick={(e) => {
                        e.stopPropagation();
                        toggle(o._id);
                      }}
                      style={{ fontSize: 12, padding: "6px 12px" }}
                    >
                      {expanded[o._id] ? "▼ Hide" : "▶ Show"} Details
                    </button>
                  </div>
                  <div style={{fontSize: 12, color: "#6b6b6b", marginTop: 8}}>
                    Payment: <strong>{o.paymentStatus || "Pending"}</strong>
                  </div>
                </div>
              </div>

              {expanded[o._id] && (
                <div
                  style={{
                    marginTop: 12,
                    borderTop: "1px solid #f1e6e9",
                    paddingTop: 12,
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      gap: 12,
                      flexWrap: "wrap",
                    }}
                  >
                    {itemsList.length > 0 ? (
                      itemsList.map((it, idx) => (
                        <div
                          key={idx}
                          style={{
                            flex: 1,
                            minWidth: 280,
                            maxWidth: 320,
                            border: "2px solid #f1e6e9",
                            borderRadius: 12,
                            overflow: "hidden",
                            backgroundColor: "#ffffff",
                            boxShadow: "0 2px 8px rgba(139,21,51,0.08)",
                            transition: "all 0.3s ease",
                            cursor: "pointer",
                          }}
                          onMouseEnter={(e) => {
                            e.currentTarget.style.boxShadow = "0 6px 16px rgba(139,21,51,0.15)";
                            e.currentTarget.style.transform = "translateY(-2px)";
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.style.boxShadow = "0 2px 8px rgba(139,21,51,0.08)";
                            e.currentTarget.style.transform = "translateY(0)";
                          }}
                        >
                          {/* Product Image - Larger and Clearer */}
                          {(it.product?.image || it.productImage) ? (
                            <div style={{position: "relative", overflow: "hidden"}}>
                              <img
                                src={
                                  (it.product?.image || it.productImage).startsWith("/")
                                    ? it.product?.image || it.productImage
                                    : `/images/${it.product?.image || it.productImage}`
                                }
                                alt={it.product?.name || "product"}
                                style={{
                                  width: "100%",
                                  height: 200,
                                  objectFit: "cover",
                                  display: "block",
                                  transition: "transform 0.3s ease",
                                }}
                                onMouseEnter={(e) => {
                                  e.target.style.transform = "scale(1.05)";
                                }}
                                onMouseLeave={(e) => {
                                  e.target.style.transform = "scale(1)";
                                }}
                              />
                              <div style={{
                                position: "absolute",
                                top: 10,
                                right: 10,
                                backgroundColor: "#8b1533",
                                color: "white",
                                padding: "4px 10px",
                                borderRadius: 20,
                                fontSize: 12,
                                fontWeight: 700,
                              }}>
                                Qty: {it.quantity || it.qty || 1}
                              </div>
                            </div>
                          ) : (
                            <div style={{
                              width: "100%",
                              height: 200,
                              backgroundColor: "#f5f5f5",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              fontSize: 40,
                            }}>
                              🍰
                            </div>
                          )}

                          {/* Content Section */}
                          <div style={{padding: 16}}>
                            {/* Product Name */}
                            <div style={{
                              fontWeight: 700,
                              fontSize: 16,
                              marginBottom: 10,
                              color: "#333",
                              lineHeight: 1.3,
                            }}>
                              {it.product?.name || it.name || "Product"}
                            </div>

                            {/* Price Details */}
                            <div style={{
                              backgroundColor: "#f8f4f6",
                              padding: "12px",
                              borderRadius: 8,
                              marginBottom: 12,
                              display: "grid",
                              gridTemplateColumns: "1fr 1fr",
                              gap: 12,
                            }}>
                              <div>
                                <div style={{color: "#6b6b6b", fontSize: 11, fontWeight: 600, textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 4}}>Unit Price</div>
                                <div style={{fontSize: 16, fontWeight: 700, color: "#8b1533"}}>₹{(it.product?.price || it.unitPrice || it.price || 0).toFixed(2)}</div>
                              </div>
                              <div style={{textAlign: "right"}}>
                                <div style={{color: "#6b6b6b", fontSize: 11, fontWeight: 600, textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 4}}>Quantity</div>
                                <div style={{fontSize: 16, fontWeight: 700, color: "#333"}}>{it.quantity || it.qty || 1}</div>
                              </div>
                            </div>

                            {/* Total Amount - Highlighted */}
                            <div style={{
                              backgroundColor: "#fff8f9",
                              border: "2px solid #8b1533",
                              padding: "12px 14px",
                              borderRadius: 8,
                              marginBottom: 12,
                              display: "flex",
                              justifyContent: "space-between",
                              alignItems: "center",
                            }}>
                              <span style={{color: "#6b6b6b", fontSize: 13, fontWeight: 600}}>Total:</span>
                              <span style={{
                                color: "#8b1533",
                                fontSize: 18,
                                fontWeight: 800,
                              }}>
                                ₹{(
                                  (it.product?.price || it.unitPrice || it.price || 0) * 
                                  (it.quantity || it.qty || 1)
                                ).toFixed(2)}
                              </span>
                            </div>

                            {/* Customization Note */}
                            {it.customization && (
                              <div style={{
                                backgroundColor: "#fff8f9",
                                padding: 12,
                                borderRadius: 8,
                                fontSize: 12,
                                borderLeft: "4px solid #d64545",
                                marginBottom: 10,
                              }}>
                                <div style={{fontWeight: 700, color: "#8b1533", marginBottom: 6}}>✨ Special Requests:</div>
                                <div style={{
                                  color: "#555",
                                  wordBreak: "break-word",
                                  lineHeight: 1.4,
                                  fontStyle: "italic",
                                }}>
                                  "{it.customization}"
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      ))
                    ) : (
                      <div style={{padding: 12, color: "#6b6b6b", fontSize: 14}}>
                        <div style={{fontWeight: 600, marginBottom: 8}}>📦 Product Details:</div>
                        <div>
                          Product: <strong>{
                            inferred ||
                            detailedOrders[o._id]?.orderItems?.[0]?.name ||
                            o.orderItems?.[0]?.name ||
                            o.orderItems?.[0]?.product?.name ||
                            "Unknown product"
                          }</strong>
                        </div>
                        <div style={{marginTop: 6, fontSize: 13}}>
                          Item details are not fully available for this order; showing best-effort product information.
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })}
        </div>
      )}
    </main>
  );
}
