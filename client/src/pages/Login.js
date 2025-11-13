import React, { useState } from "react";
import API from "../api";
import { useNavigate, Link, useLocation } from "react-router-dom";

export default function Login(){
  const [form, setForm] = useState({ email:'', password:'' });
  const nav = useNavigate();
  const location = useLocation();
  // parse next from query string if provided
  const params = new URLSearchParams(location.search);
  const nextPath = params.get('next');

  const submit = async () => {
    try {
      const res = await API.post("/auth/login", form);
      localStorage.setItem("token", res.data.token);
      localStorage.setItem("user", JSON.stringify(res.data.user));
      
      // Role-based redirect
      const userRole = res.data.user.role;
      const pending = localStorage.getItem('pending_stripe_session');
      
      if (pending) {
        localStorage.removeItem('pending_stripe_session');
        nav(`/stripe-result?session_id=${encodeURIComponent(pending)}`);
        return;
      }
      
      if (nextPath) {
        nav(nextPath);
      } else if (userRole === 'admin') {
        nav("/admin-dashboard");
      } else {
        nav("/dashboard");
      }
    } catch (err) {
      alert(err.response?.data?.message || err.response?.data?.msg || "Login failed");
    }
  };

  return (
    <main className="page container">
      <div className="card" style={{maxWidth:520,margin:'40px auto'}}>
        <h2>Login</h2>
        <input className="form-input" placeholder="Email" value={form.email} onChange={e=>setForm({...form,email:e.target.value})} />
        <input className="form-input" placeholder="Password" type="password" value={form.password} onChange={e=>setForm({...form,password:e.target.value})} />
        <button className="btn" onClick={submit}>Login</button>
        <div style={{marginTop:12, display:'flex', justifyContent:'space-between'}}>
          <div style={{fontSize:13}}>Don't have an account? <Link to="/register" style={{color:'#8b1533'}}>Sign up</Link></div>
          <div style={{fontSize:13}}>Register admin? <Link to="/admin/register" style={{color:'#8b1533'}}>Admin Sign up</Link></div>
        </div>
      </div>
    </main>
  );
}
