import React, { useEffect, useState } from "react";
import API from "../api";
import { useParams, useNavigate } from "react-router-dom";

export default function Customization(){
  const { id } = useParams();
  const [product, setProduct] = useState(null);
  const [error, setError] = useState(null);
  // simple fallback product catalogue (used when server has no products)
  const FALLBACK = {
    p1: { _id: 'p1', name: 'Chocolate Dream Cake', description: 'Delicious chocolate dream cake', price: 400, image: '/images/cake1.jpg', customizable: true },
    p2: { _id: 'p2', name: 'Strawberry Delight', description: 'Delicious strawberry delight', price: 450, image: '/images/cake2.jpg', customizable: true },
    p3: { _id: 'p3', name: 'Vanilla Classic', description: 'Delicious vanilla classic', price: 500, image: '/images/cake3.jpg', customizable: true },
    p4: { _id: 'p4', name: 'Red Velvet Supreme', description: 'Delicious red velvet cake', price: 550, image: '/images/cake4.jpg', customizable: true },
    p5: { _id: 'p5', name: 'Blueberry Cheesecake', description: 'Delicious blueberry cheesecake', price: 600, image: '/images/cake5.jpg', customizable: true },
    p6: { _id: 'p6', name: 'Lemon Drizzle', description: 'Delicious lemon drizzle', price: 650, image: '/images/cake6.jpg', customizable: true },
    p7: { _id: 'p7', name: 'Black Forest', description: 'Delicious black forest', price: 700, image: '/images/cake7.jpg', customizable: true },
    p8: { _id: 'p8', name: 'Nutty Brownie', description: 'Delicious nutty brownie', price: 750, image: '/images/cake8.jpg', customizable: true },
    p9: { _id: 'p9', name: 'Opera Cake', description: 'Delicious opera cake', price: 800, image: '/images/cake3.jpg', customizable: true }
  };
  const [note, setNote] = useState("");
  const [qty, setQty] = useState(1);
  const nav = useNavigate();

  useEffect(()=> {
    const load = async () => {
      try {
        const res = await API.get(`/products/${id}`);
        if (res.data) setProduct(res.data);
        setError(null);
      } catch (err) {
        console.error(err);
        // If backend has no products (dev mode), support local fallback ids like p1..p9
        if (id && /^p\d+$/.test(id) && FALLBACK[id]) {
          setProduct(FALLBACK[id]);
          setError(null);
        } else {
          setError(err);
        }
      }
    };
    load();
  }, [id]);

  const add = async () => {
    const token = localStorage.getItem("token");
    if (!token) { nav(`/login?next=/customize/${id}`); return; }
    try {
      // If this is a virtual/fallback product (IDs like p1, p2...), store in local virtualCart
      const isVirtual = product && String(product._id).startsWith('p');
      if (isVirtual) {
        try {
          const v = JSON.parse(localStorage.getItem('virtualCart') || '[]');
          const existing = v.find(it => it._id === product._id);
          if (existing) {
            existing.quantity = existing.quantity + qty;
            existing.customization = note || existing.customization;
          } else {
            v.push({ ...product, _id: product._id, quantity: qty, customization: note, price: product.price });
          }
          localStorage.setItem('virtualCart', JSON.stringify(v));
          nav('/cart');
          return;
        } catch (e) {
          console.error('Failed to save virtual cart', e);
          alert('Failed to add to cart');
          return;
        }
      }

      // disable double clicks by awaiting and checking response
      const res = await API.post("/cart/add", { productId: id, quantity: qty, customization: note });
      if (res && (res.status === 200 || res.status === 201)) {
        nav("/cart");
      } else {
        console.error('Add to cart unexpected response', res);
        alert('Failed to add to cart');
      }
    } catch (err) { console.error(err); alert("Failed"); }
  };

  if (!product) return (
    <div style={{padding:40}}>
      {error ? (
        <div>
          <div style={{color:'#900', marginBottom:12}}>Failed to load product: {error?.message || 'Unknown error'}</div>
          <button className="btn" onClick={() => {
            setError(null); setProduct(null);
            (async()=>{ try{ const r = await API.get(`/products/${id}`); if (r.data) setProduct(r.data);}catch(e){ setError(e); console.error(e); } })();
          }}>Retry</button>
        </div>
      ) : (
        <div>Loading...</div>
      )}
    </div>
  );

  const charLimit = 500;
  const charCount = note.length;
  const charPercentage = (charCount / charLimit) * 100;

  return (
    <main className="page container">
      <div style={{maxWidth:740,margin:'0 auto'}} className="card">
        <h2 style={{color:'#8b1533',marginBottom:16}}>Customize - {product.name}</h2>
        <img src={(product.image || '').startsWith('/')?product.image:`/images/${product.image}`} alt={product.name} style={{width:320,borderRadius:12,marginBottom:24}} />
        
        {/* Enhanced Customization Message Box */}
        <div style={{marginBottom:20}}>
          <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:8}}>
            <label style={{fontWeight:700,fontSize:14,color:'#333'}}>✨ Customization/Special Request (Optional)</label>
            <div style={{fontSize:12,color:charCount > charLimit * 0.8 ? '#d64545' : '#6b6b6b',fontWeight:500}}>
              {charCount}/{charLimit}
            </div>
          </div>
          
          <textarea 
            value={note} 
            onChange={e=>setNote(e.target.value.slice(0, charLimit))}
            placeholder="🎂 Add special requests: cake flavor, filling preferences, decorations, allergy information, delivery instructions, special message for the cake, etc."
            style={{
              width:'100%',
              minHeight:120,
              padding:'14px',
              border:`2px solid ${charCount > charLimit * 0.8 ? '#d64545' : '#f1e6e9'}`,
              borderRadius:'10px',
              fontSize:'14px',
              fontFamily:'inherit',
              fontWeight:500,
              resize:'vertical',
              boxSizing:'border-box',
              transition:'all 0.2s ease',
              backgroundColor:charCount > 0 ? '#fafafa' : 'white',
              color:'#333',
              '::placeholder':{color:'#aaa'}
            }}
            onFocus={(e) => {
              e.target.style.borderColor = '#8b1533';
              e.target.style.boxShadow = '0 0 8px rgba(139, 21, 51, 0.1)';
            }}
            onBlur={(e) => {
              e.target.style.borderColor = '#f1e6e9';
              e.target.style.boxShadow = 'none';
            }}
            maxLength={charLimit}
          />
          
          {/* Character count progress bar */}
          <div style={{marginTop:8,display:'flex',alignItems:'center',gap:8}}>
            <div style={{flex:1,height:4,backgroundColor:'#f1e6e9',borderRadius:4,overflow:'hidden'}}>
              <div style={{
                height:'100%',
                width:`${charPercentage}%`,
                backgroundColor:charCount > charLimit * 0.8 ? '#d64545' : '#8b1533',
                transition:'width 0.2s ease',
                borderRadius:4
              }} />
            </div>
            <div style={{fontSize:11,color:'#6b6b6b',whiteSpace:'nowrap',minWidth:30}}>
              {charCount > 0 ? `${charLimit - charCount} left` : ''}
            </div>
          </div>

          {/* Helpful tips */}
          <div style={{marginTop:12,padding:12,backgroundColor:'#f8f4f6',borderRadius:8,fontSize:12,color:'#555',lineHeight:'1.5'}}>
            <div style={{fontWeight:600,color:'#8b1533',marginBottom:6}}>💡 Tips:</div>
            <ul style={{margin:0,paddingLeft:20}}>
              <li>Mention cake flavor or frosting preferences</li>
              <li>Include allergy information</li>
              <li>Add delivery instructions or timing</li>
              <li>Request custom decorations or messages</li>
            </ul>
          </div>
        </div>

        {/* Quantity and Add to Cart */}
        <div style={{display:'flex',gap:12,alignItems:'center',marginTop:24}}>
          <div style={{display:'flex',alignItems:'center',gap:8}}>
            <label style={{fontWeight:700,fontSize:14,color:'#333'}}>Quantity:</label>
            <input 
              type="number" 
              min="1" 
              value={qty} 
              onChange={e=>setQty(Math.max(1,Number(e.target.value)))}
              style={{
                width:80,
                height:40,
                padding:'8px 12px',
                border:'2px solid #f1e6e9',
                borderRadius:'8px',
                fontSize:'14px',
                fontWeight:600,
                textAlign:'center',
                transition:'border-color 0.2s'
              }}
            />
          </div>
          <button 
            className="btn" 
            onClick={add}
            style={{
              flex:1,
              padding:'12px 20px',
              fontSize:'15px',
              fontWeight:700,
              backgroundColor:'#8b1533',
              color:'white',
              border:'none',
              borderRadius:'8px',
              cursor:'pointer',
              transition:'all 0.2s'
            }}
            onMouseOver={(e) => {
              e.target.style.backgroundColor = '#6b1028';
              e.target.style.transform = 'translateY(-2px)';
              e.target.style.boxShadow = '0 4px 12px rgba(139,21,51,0.2)';
            }}
            onMouseOut={(e) => {
              e.target.style.backgroundColor = '#8b1533';
              e.target.style.transform = 'translateY(0)';
              e.target.style.boxShadow = 'none';
            }}
          >
            🛒 Add to Cart
          </button>
        </div>
      </div>
    </main>
  );
}
