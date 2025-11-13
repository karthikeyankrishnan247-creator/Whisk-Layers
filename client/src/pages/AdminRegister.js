import React, { useState, useEffect } from "react";
import API from "../api";
import { useNavigate } from "react-router-dom";

export default function AdminRegister() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const [bakeries, setBakeries] = useState([]);
  const [selectedBakery, setSelectedBakery] = useState('');
  const [error, setError] = useState("");
  const nav = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await API.post("/auth/register", { name, email, password, phone, role: 'admin', bakery: selectedBakery });
      localStorage.setItem("token", res.data.token);
      localStorage.setItem("user", JSON.stringify(res.data.user));
      nav('/admin-dashboard');
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  useEffect(()=>{
    const load = async ()=>{
      try { const res = await API.get('/bakeries'); setBakeries(res.data || []); } catch(e){ console.error('Failed to load bakeries', e); }
    };
    load();
  }, []);

  const inputStyle = {
    width: '100%',
    padding: '12px 14px',
    border: '1.5px solid #f1e6e9',
    borderRadius: '10px',
    fontSize: '14px',
    fontFamily: 'Poppins, sans-serif',
    transition: 'all 0.3s ease',
  };

  const inputFocusStyle = {
    ...inputStyle,
    borderColor: '#8b1533',
    boxShadow: '0 0 0 3px rgba(139,21,51,0.1)',
  };

  return (
    <main className="page container" style={{ maxWidth: 600, minHeight: '80vh', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
      <div style={{ textAlign: 'center', marginBottom: 32 }}>
        <h1 style={{ color: '#8b1533', fontSize: 28, marginBottom: 8 }}>👨‍💼 Admin Registration</h1>
        <p style={{ color: '#6b6b6b', fontSize: 14 }}>Create a new admin account to manage the bakery system</p>
      </div>

      {error && (
        <div style={{ 
          backgroundColor: '#fee', 
          color: '#c33', 
          padding: '12px 14px', 
          borderRadius: '8px', 
          marginBottom: 16,
          border: '1px solid #fcc',
          fontSize: 13
        }}>
          ⚠️ {error}
        </div>
      )}

      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div>
          <label style={{ fontWeight: 700, display: 'block', marginBottom: 6, fontSize: 13, color: '#333' }}>Full Name *</label>
          <input 
            required 
            placeholder="Enter your full name" 
            value={name} 
            onChange={e=>setName(e.target.value)}
            style={inputStyle}
            onFocus={(e) => e.target.style.borderColor = '#8b1533'}
            onBlur={(e) => e.target.style.borderColor = '#f1e6e9'}
          />
        </div>

        <div>
          <label style={{ fontWeight: 700, display: 'block', marginBottom: 6, fontSize: 13, color: '#333' }}>Email Address *</label>
          <input 
            required 
            type="email" 
            placeholder="your@email.com" 
            value={email} 
            onChange={e=>setEmail(e.target.value)}
            style={inputStyle}
            onFocus={(e) => e.target.style.borderColor = '#8b1533'}
            onBlur={(e) => e.target.style.borderColor = '#f1e6e9'}
          />
        </div>

        <div>
          <label style={{ fontWeight: 700, display: 'block', marginBottom: 6, fontSize: 13, color: '#333' }}>Password *</label>
          <input 
            required 
            type="password" 
            placeholder="Create a strong password" 
            value={password} 
            onChange={e=>setPassword(e.target.value)}
            style={inputStyle}
            onFocus={(e) => e.target.style.borderColor = '#8b1533'}
            onBlur={(e) => e.target.style.borderColor = '#f1e6e9'}
          />
        </div>

        <div>
          <label style={{ fontWeight: 700, display: 'block', marginBottom: 6, fontSize: 13, color: '#333' }}>Phone Number</label>
          <input 
            placeholder="+91 XXXXX XXXXX" 
            value={phone} 
            onChange={e=>setPhone(e.target.value)}
            style={inputStyle}
            onFocus={(e) => e.target.style.borderColor = '#8b1533'}
            onBlur={(e) => e.target.style.borderColor = '#f1e6e9'}
          />
        </div>

        <div>
          <label style={{ fontWeight: 700, display: 'block', marginBottom: 6, fontSize: 13, color: '#333' }}>Assign Bakery</label>
          <select 
            value={selectedBakery} 
            onChange={e=>setSelectedBakery(e.target.value)}
            style={{
              ...inputStyle,
              cursor: 'pointer',
              appearance: 'none',
              paddingRight: 30,
              backgroundColor: '#fff',
              backgroundImage: 'url("data:image/svg+xml;charset=UTF-8,%3csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 24 24%27 fill=%27none%27 stroke=%278b1533%27 stroke-width=%272%27 stroke-linecap=%27round%27 stroke-linejoin=%27round%27%3e%3cpolyline points=%276 9 12 15 18 9%27%3e%3c/polyline%3e%3c/svg%3e")',
              backgroundRepeat: 'no-repeat',
              backgroundPosition: 'right 10px center',
              backgroundSize: '20px'
            }}
          >
            <option value="">-- None --</option>
            { bakeries.map(b => <option key={b._id} value={b._id}>{b.name}</option>) }
          </select>
        </div>

        <button 
          className="btn" 
          type="submit" 
          disabled={loading}
          style={{
            marginTop: 8,
            padding: '14px',
            fontSize: 15,
            fontWeight: 700,
            cursor: loading ? 'not-allowed' : 'pointer',
            opacity: loading ? 0.7 : 1,
            transition: 'all 0.3s ease'
          }}
        >
          {loading ? '⏳ Creating Admin Account...' : '✓ Create Admin Account'}
        </button>

        <div style={{ 
          textAlign: 'center', 
          fontSize: 13, 
          color: '#6b6b6b',
          marginTop: 12,
          padding: '12px 14px',
          backgroundColor: '#f8f9fa',
          borderRadius: '8px',
          border: '1px solid #e0e0e0'
        }}>
          Already have an account? <a href="/login" style={{ color: '#8b1533', fontWeight: 700, textDecoration: 'none' }}>Login here</a>
        </div>
      </form>
    </main>
  );
}
