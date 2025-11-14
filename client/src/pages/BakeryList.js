import React, { useEffect, useState } from "react";
import API from "../api";
import { useNavigate } from "react-router-dom";
import { getImageSrc } from "../utils/images";

export default function BakeryList(){
  const [bakeries, setBakeries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const nav = useNavigate();

	useEffect(()=> {
		const fetch = async () => {
			try {
				const res = await API.get("/bakeries");
				if (res.data && res.data.length > 0) setBakeries(res.data);
				else {
					// fallback 6 bakeries with images
					setBakeries([
						{ _id:'b1', name:'Sweet Treats', location:'City Center', image:'/images/bakery1.jpg' },
						{ _id:'b2', name:'Cake Corner', location:'Market Street', image:'/images/bakery2.jpg' },
						{ _id:'b3', name:'Golden Oven', location:'North Side', image:'/images/bakery3.jpg' },
						{ _id:'b4', name:'Choco House', location:'Mall Road', image:'/images/bakery4.jpg' },
						{ _id:'b5', name:'Cake Cottage', location:'River Road', image:'/images/bakery5.jpg' },
						{ _id:'b6', name:'Heavenly Bakes', location:'Oak Avenue', image:'/images/bakery6.jpg' }
					]);
				}
			} catch (err) {
				console.error(err);
				// network or server error — still show fallback bakeries so the page is usable
				setBakeries([
					{ _id:'b1', name:'Sweet Treats', location:'City Center', image:'/images/bakery1.jpg' },
					{ _id:'b2', name:'Cake Corner', location:'Market Street', image:'/images/bakery2.jpg' },
					{ _id:'b3', name:'Golden Oven', location:'North Side', image:'/images/bakery3.jpg' },
					{ _id:'b4', name:'Choco House', location:'Mall Road', image:'/images/bakery4.jpg' },
					{ _id:'b5', name:'Cake Cottage', location:'River Road', image:'/images/bakery5.jpg' },
					{ _id:'b6', name:'Heavenly Bakes', location:'Oak Avenue', image:'/images/bakery6.jpg' }
				]);
			} finally {
				setLoading(false);
			}
		};
		fetch();
	}, []);

  return (
    <main className="page container">
      <h1 style={{color:'#8b1533', textAlign:'center', marginBottom: 20}}>🏪 Choose a bakery</h1>
      <div style={{ display: 'flex', justifyContent: 'center', margin: '20px 0 32px 0' }}>
        <input
          aria-label="Search bakeries"
          placeholder="Search bakeries..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          style={{ width: '100%', maxWidth: 600, padding: '12px 16px', borderRadius: 8, border: '1px solid #ddd', fontSize: '15px' }}
        />
      </div>
      {loading ? <div style={{padding:40, textAlign: 'center'}}>Loading bakeries...</div> : (
        <div style={{ width: '100%', display: 'flex', justifyContent: 'center' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '32px', maxWidth: '1400px', justifyContent: 'center' }}>
						{bakeries.filter(b => b.name.toLowerCase().includes(searchQuery.toLowerCase())).map(b => (
							<div key={b._id} style={{ minWidth: 300, maxWidth: 360, borderRadius: '14px', overflow: 'hidden', boxShadow: '0 4px 16px rgba(0,0,0,0.08)', border: '1px solid #f0f0f0', cursor: 'pointer', transition: 'all 0.3s ease', backgroundColor: '#fff' }} onClick={() => nav(`/bakery/${b._id}`)} onMouseEnter={(e) => { e.currentTarget.style.boxShadow = '0 12px 32px rgba(139,21,51,0.15)'; e.currentTarget.style.transform = 'translateY(-8px)'; }} onMouseLeave={(e) => { e.currentTarget.style.boxShadow = '0 4px 16px rgba(0,0,0,0.08)'; e.currentTarget.style.transform = 'translateY(0)'; }}>
								{/* Image Container - Larger and fully visible */}
								<div className="card-large" style={{ width: '100%', overflow: 'hidden', backgroundColor: '#f0f0f0', position: 'relative' }}>
									<img src={getImageSrc(b.image)} alt={b.name} className="card-image" />
								</div>
								{/* Content */}
								<div style={{ padding: '24px 20px', textAlign: 'center' }}>
									<h3 style={{ fontSize: 26, fontWeight: 700, color: '#8b1533', margin: '0 0 8px 0', lineHeight: '1.2' }}>{b.name}</h3>
									<p style={{color:'#7b7b7b', fontSize: 14, margin: '0 0 16px 0'}}>{b.location}</p>
									<button style={{ width: '100%', padding: '12px 16px', fontSize: 14, fontWeight: 700, backgroundColor: '#8b1533', color: '#fff', border: 'none', borderRadius: '8px', cursor: 'pointer', transition: 'all 0.2s' }} onClick={(e)=>{ e.stopPropagation(); nav(`/bakery/${b._id}`); }} onMouseEnter={(e) => e.target.style.backgroundColor = '#6d0f28'} onMouseLeave={(e) => e.target.style.backgroundColor = '#8b1533'}>View products →</button>
								</div>
							</div>
						))}
          </div>
        </div>
      )}
    </main>
  );
}
