import React, { useEffect, useState } from 'react';
import API from '../api';
import { getImageSrc } from '../utils/images';

export default function AdminBakeries(){
  const [bakeries, setBakeries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ name:'', location:'', image:'' });
  const [searchTerm, setSearchTerm] = useState('');
  const [adminBakery, setAdminBakery] = useState(null); // Store admin's assigned bakery

  const load = async () => {
    setLoading(true);
    try {
      // Fetch admin's assigned bakery
      try {
        const adminRes = await API.get('/orders/admin/me');
        if (adminRes.data && adminRes.data.bakery) {
          console.log('✅ Admin bakery fetched:', adminRes.data.bakery._id);
          setAdminBakery(adminRes.data.bakery);
          setBakeries([adminRes.data.bakery]); // Only show admin's bakery
        }
      } catch (err) {
        console.log('⚠️ Could not fetch admin bakery:', err.message);
        setBakeries([]);
      }
    } catch (err) {
      alert('Failed to load bakeries');
    } finally { setLoading(false); }
  };

  useEffect(()=>{ load(); }, []);

  const submit = async (e) => {
    e.preventDefault();
    try {
      if (editing) {
        // Only allow editing if it's their bakery
        if (adminBakery && String(adminBakery._id) !== String(editing)) {
          alert('You can only edit your own bakery');
          return;
        }
        await API.put(`/bakeries/${editing}`, form);
      } else {
        // Only allow creating if they don't have a bakery yet
        if (adminBakery) {
          alert('You already have a bakery assigned. You can only manage one bakery.');
          return;
        }
        await API.post('/bakeries', form);
      }
      setForm({ name:'', location:'', image:'' });
      setEditing(null);
      await load();
    } catch (err) {
      alert(err.response?.data?.message || 'Save failed');
    }
  };

  const startEdit = (b) => { 
    if (adminBakery && String(adminBakery._id) !== String(b._id)) {
      alert('You can only edit your own bakery');
      return;
    }
    setEditing(b._id); 
    setForm({ name:b.name, location:b.location, image:b.image || '' }); 
  };
  
  const remove = async (id) => { 
    if (adminBakery && String(adminBakery._id) !== String(id)) {
      alert('You can only delete your own bakery');
      return;
    }
    if (!confirm('Delete bakery?')) return; 
    await API.delete(`/bakeries/${id}`); 
    await load(); 
  };

  const filteredBakeries = bakeries.filter(b => 
    b.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    b.location.toLowerCase().includes(searchTerm.toLowerCase())
  );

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
      <h2 style={{color:'#8b1533', marginBottom: 24}}>🏪 Manage Bakeries</h2>
      
      <div style={{display:'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 24}}>
        <div>
          <h3 style={{marginBottom: 16, fontSize: 16, color: '#333'}}>Your Bakery</h3>
          
          <div style={{marginBottom: 16}}>
            <input 
              type="text"
              placeholder="Search your bakery..." 
              value={searchTerm} 
              onChange={e => setSearchTerm(e.target.value)}
              style={{...inputStyle, width: '100%'}}
              disabled={!adminBakery}
            />
          </div>

          {loading ? (
            <div style={{textAlign: 'center', padding: 40, color: '#6b6b6b'}}>Loading...</div>
          ) : adminBakery ? (
            <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(200px,1fr))',gap:12}}>
              <div className="card card-large" style={{
                overflow: 'hidden',
                border: '1.5px solid #f1e6e9',
                transition: 'all 0.3s ease',
                cursor: 'pointer'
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
                  <img src={getImageSrc(adminBakery.image)} alt={adminBakery.name} className="card-image" />
                </div>
                <div style={{padding:12}}>
                  <div style={{fontWeight:700, fontSize: 14, marginBottom: 4}}>{adminBakery.name}</div>
                  <div style={{color:'#6b6b6b', fontSize: 12, marginBottom: 10}}>📍 {adminBakery.location}</div>
                  <div style={{display:'flex', gap:6}}>
                    <button className="btn" onClick={()=>startEdit(adminBakery)} style={{flex: 1, fontSize: 12, padding: '8px 6px'}}>✏️ Edit</button>
                    <button className="btn" onClick={()=>remove(adminBakery._id)} style={{flex: 1, fontSize: 12, padding: '8px 6px', backgroundColor: '#dc3545'}}>🗑️ Delete</button>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div style={{textAlign: 'center', padding: 40, color: '#6b6b6b', backgroundColor: '#f9f9f9', borderRadius: '8px', border: '1px dashed #ccc'}}>
              📭 No bakery assigned yet. Create one using the form on the right.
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
            {adminBakery ? '✏️ Edit Your Bakery' : '➕ Create Your Bakery'}
          </h3>
          {adminBakery && !editing && (
            <div style={{backgroundColor: '#f0f8ff', border: '1.5px solid #b3d9ff', borderRadius: '8px', padding: '12px', marginBottom: '16px', color: '#0c5460', fontSize: '13px'}}>
              📍 You currently manage: <strong>{adminBakery.name}</strong>
            </div>
          )}
          <form onSubmit={submit} style={{display:'flex',flexDirection:'column',gap:12}}>
            <div>
              <label style={{fontWeight: 700, fontSize: 12, color: '#333', display: 'block', marginBottom: 6}}>Bakery Name *</label>
              <input 
                required 
                placeholder="Enter bakery name" 
                value={form.name} 
                onChange={e=>setForm({...form,name:e.target.value})}
                style={inputStyle}
                disabled={adminBakery && !editing}
              />
            </div>
            
            <div>
              <label style={{fontWeight: 700, fontSize: 12, color: '#333', display: 'block', marginBottom: 6}}>Location</label>
              <input 
                placeholder="Enter location" 
                value={form.location} 
                onChange={e=>setForm({...form,location:e.target.value})}
                style={inputStyle}
              />
            </div>
            
            <div>
              <label style={{fontWeight: 700, fontSize: 12, color: '#333', display: 'block', marginBottom: 6}}>Image Path (Optional)</label>
              <input 
                placeholder="/images/bakery1.jpg" 
                value={form.image} 
                onChange={e=>setForm({...form,image:e.target.value})}
                style={inputStyle}
              />
              <div style={{fontSize: 11, color: '#6b6b6b', marginTop: 6}}>💡 Leave empty for auto-generated image</div>
            </div>

            <div style={{display:'flex',gap:8, marginTop: 8}}>
              <button className="btn" type="submit" style={{flex: 1, padding: '10px', fontSize: 13, fontWeight: 700}} disabled={adminBakery && !editing}>
                {editing ? '💾 Update' : adminBakery ? '✓ Already Assigned' : '✓ Create'}
              </button>
              {editing && (
                <button 
                  type="button" 
                  onClick={()=>{ setEditing(null); setForm({name:'',location:'',image:''}); }}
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
