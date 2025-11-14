import React, { useEffect, useState } from 'react';
import API from '../api';
import { getImageSrc } from '../utils/images';

export default function AdminProducts(){
  const [products, setProducts] = useState([]);
  const [bakeries, setBakeries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ name:'', description:'', price:0, image:'', bakery:'' , customizable:true});
  const [searchTerm, setSearchTerm] = useState('');
  const [filterBakery, setFilterBakery] = useState('all');
  const [adminBakery, setAdminBakery] = useState(null); // Store admin's assigned bakery

  const load = async () => {
    setLoading(true);
    try {
      const [pRes, bRes] = await Promise.all([API.get('/products'), API.get('/bakeries')]);
      setProducts(pRes.data);
      setBakeries(bRes.data);
      
      // Fetch admin's assigned bakery
      try {
        const adminRes = await API.get('/orders/admin/me');
        if (adminRes.data && adminRes.data.bakery) {
          console.log('✅ Admin bakery fetched:', adminRes.data.bakery._id);
          setAdminBakery(adminRes.data.bakery);
          // Auto-set the bakery in the form to admin's bakery
          setForm(prev => ({ ...prev, bakery: adminRes.data.bakery._id }));
        }
      } catch (err) {
        console.log('⚠️ Could not fetch admin bakery:', err.message);
      }
    } catch (err) {
      alert('Failed to load');
    } finally { setLoading(false); }
  };

  useEffect(()=>{ load(); }, []);

  const submit = async (e) => {
    e.preventDefault();
    try {
      if (editing) {
        // Check if they own this product
        const product = products.find(p => p._id === editing);
        if (adminBakery && product && String(product.bakery?._id || product.bakery) !== String(adminBakery._id)) {
          alert('You can only edit products from your bakery');
          return;
        }
        await API.put(`/products/${editing}`, form);
      } else {
        // Ensure bakery is set to their bakery
        if (!adminBakery) {
          alert('You must be assigned to a bakery first');
          return;
        }
        const formToSubmit = { ...form, bakery: adminBakery._id };
        await API.post('/products', formToSubmit);
      }
      setForm({ name:'', description:'', price:0, image:'', bakery:'', customizable:true });
      setEditing(null);
      await load();
    } catch (err) { alert(err.response?.data?.message || 'Save failed'); }
  };

  const startEdit = (p) => { 
    if (adminBakery && String(p.bakery?._id || p.bakery) !== String(adminBakery._id)) {
      alert('You can only edit products from your bakery');
      return;
    }
    setEditing(p._id); 
    setForm({ name:p.name, description:p.description, price:p.price, image:p.image || '', bakery:p.bakery?._id||p.bakery||'', customizable:p.customizable }); 
  };
  
  const remove = async (id) => { 
    const product = products.find(p => p._id === id);
    if (adminBakery && product && String(product.bakery?._id || product.bakery) !== String(adminBakery._id)) {
      alert('You can only delete products from your bakery');
      return;
    }
    if (!confirm('Delete product?')) return; 
    await API.delete(`/products/${id}`); 
    await load(); 
  };

  const filteredProducts = products.filter(p => {
    const matchSearch = p.name.toLowerCase().includes(searchTerm.toLowerCase()) || p.description.toLowerCase().includes(searchTerm.toLowerCase());
    // If admin has a bakery assigned, only show their products
    const adminBakeryId = adminBakery?._id || adminBakery;
    const matchBakery = adminBakeryId 
      ? (p.bakery?._id || p.bakery) === adminBakeryId
      : (filterBakery === 'all' || (p.bakery?._id || p.bakery) === filterBakery);
    return matchSearch && matchBakery;
  });

  const inputStyle = {
    width: '100%',
    padding: '10px 12px',
    border: '1.5px solid #f1e6e9',
    borderRadius: '8px',
    fontSize: '13px',
    fontFamily: 'Poppins, sans-serif',
    transition: 'all 0.2s ease'
  };

  return (
    <main className="page container">
      <h2 style={{color:'#8b1533', marginBottom: 24}}>🍰 Manage Products</h2>
      
      <div style={{display:'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 24}}>
        <div>
          <h3 style={{marginBottom: 16, fontSize: 16, color: '#333'}}>Products List</h3>
          
          <div style={{display: 'grid', gap: 12, marginBottom: 16}}>
            <input 
              type="text"
              placeholder="Search products..." 
              value={searchTerm} 
              onChange={e => setSearchTerm(e.target.value)}
              style={inputStyle}
            />
            {!adminBakery && (
              <select 
                value={filterBakery} 
                onChange={e => setFilterBakery(e.target.value)}
                style={inputStyle}
              >
                <option value="all">All bakeries</option>
                {bakeries.map(b => <option key={b._id} value={b._id}>{b.name}</option>)}
              </select>
            )}
          </div>

          {loading ? (
            <div style={{textAlign: 'center', padding: 40, color: '#6b6b6b'}}>Loading...</div>
          ) : (
            <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(200px,1fr))',gap:12}}>
              {filteredProducts.map(p => (
                <div key={p._id} className="card" style={{
                  overflow: 'hidden',
                  border: '1.5px solid #f1e6e9',
                  transition: 'all 0.3s ease'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.boxShadow = '0 4px 16px rgba(139,21,51,0.1)';
                  e.currentTarget.style.transform = 'translateY(-2px)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.boxShadow = '0 2px 8px rgba(139,21,51,0.05)';
                  e.currentTarget.style.transform = 'translateY(0)';
                }}>
                  <div style={{ width: '100%', overflow: 'hidden', backgroundColor: '#f5f5f5' }}>
                    <img src={getImageSrc(p.image)} alt={p.name} className="product-image" />
                  </div>
                  <div style={{padding:12}}>
                    <div style={{fontWeight:700, fontSize: 14, marginBottom: 4}}>{p.name}</div>
                    <div style={{color:'#6b6b6b', fontSize: 12, marginBottom: 4, minHeight: 32}}>{p.description}</div>
                    <div style={{color:'#8b1533', fontSize: 14, fontWeight: 700, marginBottom: 8}}>₹{p.price}</div>
                    <div style={{fontSize: 11, color: '#6b6b6b', marginBottom: 8}}>
                      {p.customizable ? '✓ Customizable' : '⊝ Not customizable'}
                    </div>
                    <div style={{display:'flex', gap:6}}>
                      <button className="btn" onClick={()=>startEdit(p)} style={{flex: 1, fontSize: 12, padding: '8px 6px'}}>✏️ Edit</button>
                      <button className="btn" onClick={()=>remove(p._id)} style={{flex: 1, fontSize: 12, padding: '8px 6px', backgroundColor: '#dc3545'}}>🗑️ Delete</button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div style={{
          backgroundColor: '#fff',
          border: '1.5px solid #f1e6e9',
          borderRadius: '12px',
          padding: '20px',
          height: 'fit-content',
          boxShadow: '0 2px 8px rgba(139,21,51,0.05)'
        }}>
          <h3 style={{marginBottom: 16, fontSize: 16, color: '#333', display: 'flex', alignItems: 'center', gap: 8}}>
            {editing ? '✏️ Edit Product' : '➕ Create Product'}
          </h3>
          <form onSubmit={submit} style={{display:'flex',flexDirection:'column',gap:12}}>
            <div>
              <label style={{fontWeight: 700, fontSize: 12, color: '#333', display: 'block', marginBottom: 6}}>Product Name *</label>
              <input 
                required 
                placeholder="Enter product name" 
                value={form.name} 
                onChange={e=>setForm({...form,name:e.target.value})}
                style={inputStyle}
              />
            </div>
            
            <div>
              <label style={{fontWeight: 700, fontSize: 12, color: '#333', display: 'block', marginBottom: 6}}>Description</label>
              <textarea 
                placeholder="Enter description" 
                value={form.description} 
                onChange={e=>setForm({...form,description:e.target.value})}
                style={{...inputStyle, minHeight: 80, fontFamily: 'Poppins, sans-serif'}}
              />
            </div>

            <div>
              <label style={{fontWeight: 700, fontSize: 12, color: '#333', display: 'block', marginBottom: 6}}>Price (₹) *</label>
              <input 
                type="number" 
                required
                placeholder="0" 
                value={form.price} 
                onChange={e=>setForm({...form,price:Number(e.target.value)})}
                style={inputStyle}
              />
            </div>

            <div>
              <label style={{fontWeight: 700, fontSize: 12, color: '#333', display: 'block', marginBottom: 6}}>Bakery *</label>
              {adminBakery ? (
                // Show admin's bakery as read-only (they can only create products for their bakery)
                <div style={{padding: '10px 12px', backgroundColor: '#f0f8ff', border: '1.5px solid #b3d9ff', borderRadius: '8px', color: '#0c5460', fontWeight: 600}}>
                  📍 {adminBakery.name} (Your bakery)
                </div>
              ) : (
                <select 
                  required
                  value={form.bakery} 
                  onChange={e=>setForm({...form,bakery:e.target.value})}
                  style={inputStyle}
                >
                  <option value="">Select a bakery</option>
                  {bakeries.map(b => <option key={b._id} value={b._id}>{b.name}</option>)}
                </select>
              )}
            </div>

            <div>
              <label style={{fontWeight: 700, fontSize: 12, color: '#333', display: 'block', marginBottom: 6}}>Image Path (Optional)</label>
              <input 
                placeholder="/images/cake1.jpg" 
                value={form.image} 
                onChange={e=>setForm({...form,image:e.target.value})}
                style={inputStyle}
              />
              <div style={{fontSize: 11, color: '#6b6b6b', marginTop: 6}}>💡 Leave empty for auto-generated image</div>
            </div>

            <div style={{display: 'flex', alignItems: 'center', gap: 8, padding: '10px', backgroundColor: '#f8f9fa', borderRadius: '8px'}}>
              <input 
                type="checkbox" 
                checked={form.customizable} 
                onChange={e=>setForm({...form,customizable:e.target.checked})}
                style={{cursor: 'pointer', width: 16, height: 16}}
              />
              <label style={{fontWeight: 600, fontSize: 13, cursor: 'pointer'}}>Customers can customize this product</label>
            </div>

            <div style={{display:'flex',gap:8, marginTop: 8}}>
              <button className="btn" type="submit" style={{flex: 1, padding: '10px', fontSize: 13, fontWeight: 700}}>
                {editing ? '💾 Update' : '✓ Create'}
              </button>
              {editing && (
                <button 
                  type="button" 
                  onClick={()=>{ setEditing(null); setForm({ name:'', description:'', price:0, image:'', bakery:'', customizable:true }); }}
                  style={{
                    flex: 1, 
                    padding: '10px', 
                    fontSize: 13, 
                    fontWeight: 700,
                    backgroundColor: '#6c757d',
                    color: '#fff',
                    border: 'none',
                    borderRadius: '8px',
                    cursor: 'pointer'
                  }}
                >
                  ✕ Cancel
                </button>
              )}
            </div>
          </form>
        </div>
      </div>
    </main>
  );
}
