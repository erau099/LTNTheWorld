import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import './App.css';

// Set to true to show the Archive menu, or false to hide/disable it for production
const SHOW_ARCHIVE = false;

const steps = [
  {
    icon: (
      <svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" width="36" height="36">
        <path d="M24 4C13 4 4 13 4 24s9 20 20 20 20-9 20-20S35 4 24 4z" fill="#d4edda" />
        <path d="M16 24h16M24 16v16" stroke="#2d7a3a" strokeWidth="3" strokeLinecap="round" />
      </svg>
    ),
    title: "Post Extra Food",
    desc: "List your extra food for others",
  },
  {
    icon: (
      <svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" width="36" height="36">
        <circle cx="20" cy="20" r="13" stroke="#2d7a3a" strokeWidth="3" fill="#d4edda" />
        <path d="M30 30l10 10" stroke="#2d7a3a" strokeWidth="3" strokeLinecap="round" />
      </svg>
    ),
    title: "Find Food Nearby",
    desc: "Search and claim available food",
  },
  {
    icon: (
      <svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" width="36" height="36">
        <path
          d="M24 8C17.4 8 12 13.4 12 20c0 9 12 20 12 20s12-11 12-20c0-6.6-5.4-12-12-12z"
          fill="#d4edda"
          stroke="#2d7a3a"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <circle cx="24" cy="20" r="4" fill="#2d7a3a" />
      </svg>
    ),
    title: "Pick up & Enjoy",
    desc: "Meet up and pick up food",
  },
];

function Home() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [scrolled, setScrolled] = useState(false);
  const [visible, setVisible] = useState(false);
  const [archiveOpen, setArchiveOpen] = useState(false);

  const userRole = String(user?.role || '').toLowerCase();
  const dashboardPath =
    userRole === 'admin'
      ? '/admin-dashboard'
      : userRole === 'recipient'
      ? '/recipient-dashboard'
      : '/donor-dashboard';

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10);
    window.addEventListener("scroll", onScroll);
    const timer = setTimeout(() => setVisible(true), 100);
    return () => {
      window.removeEventListener("scroll", onScroll);
      clearTimeout(timer);
    };
  }, []);

  return (
    <div className='main_page'>
      {/* Header */}
      <nav className={`nav ${scrolled ? "scrolled" : ""}`}>
        <span className='header_title'>Love Thy Neighbor</span>
        
        <div className='header_links'>
          <Link to="/HowItWorks"><button className="headerbtn">How It Works</button></Link>
          <Link to="/about"><button className="headerbtn">About Us</button></Link>

          {/* Archive Dropdown (toggled via SHOW_ARCHIVE) */}
          {SHOW_ARCHIVE && (
            <div 
              className="archive_container" 
              style={{ position: 'relative', display: 'inline-block' }}
              onMouseLeave={() => setArchiveOpen(false)}
            >
              <button 
                type="button"
                className="headerbtn" 
                onClick={() => setArchiveOpen((prev) => !prev)}
              >
                Archive ▾
              </button>

              {archiveOpen && (
                <div 
                  style={{
                    position: 'absolute',
                    top: '100%',
                    left: 0,
                    backgroundColor: '#ffffff',
                    boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
                    borderRadius: '8px',
                    display: 'flex',
                    flexDirection: 'column',
                    padding: '8px 0',
                    minWidth: '200px',
                    zIndex: 9999,
                  }}
                >
                  <Link to="/donor-profile" style={{ padding: '8px 16px', color: '#333', textDecoration: 'none' }} onClick={() => setArchiveOpen(false)}>Donor Profile</Link>
                  <Link to="/receiver-profile" style={{ padding: '8px 16px', color: '#333', textDecoration: 'none' }} onClick={() => setArchiveOpen(false)}>Receiver Profile</Link>
                  <Link to="/recipient-past-orders" style={{ padding: '8px 16px', color: '#333', textDecoration: 'none' }} onClick={() => setArchiveOpen(false)}>Orders</Link>
                  <Link to="/donor-past-listings" style={{ padding: '8px 16px', color: '#333', textDecoration: 'none' }} onClick={() => setArchiveOpen(false)}>Listings</Link>
                  <Link to="/reviews" style={{ padding: '8px 16px', color: '#333', textDecoration: 'none' }} onClick={() => setArchiveOpen(false)}>Reviews</Link>
                  <Link to="/recipient-dashboard" style={{ padding: '8px 16px', color: '#333', textDecoration: 'none' }} onClick={() => setArchiveOpen(false)}>Recipient Dashboard</Link>
                  <Link to="/donor-dashboard" style={{ padding: '8px 16px', color: '#333', textDecoration: 'none' }} onClick={() => setArchiveOpen(false)}>Donor Dashboard</Link>
                </div>
              )}
            </div>
          )}

          {/* Auth Display */}
          {user ? (
            <>
              <Link to={dashboardPath}><button className="headerbtn">Dashboard</button></Link>
              <span className="user_greeting" style={{ color: '#1a3a1f', fontWeight: 600, marginRight: '10px' }}>
                Hi, {user.name}
              </span>
              <button className="loginbtn" onClick={logout}>Logout</button>
            </>
          ) : (
            <>
              <Link to="/Login"><button className='loginbtn'>Login</button></Link>
              <Link to="/Signup"><button className="signupbtn">Sign Up</button></Link>
            </>
          )}
        </div>
      </nav>

      {/* Banner */}
      <section className='banner'>
        <div className={`banner_bg ${visible ? "loaded" : ""}`} />
        <div className='banner_overlay'>
          <div className={`banner_content ${visible ? "visible" : ""}`}>
            <h1 className='banner_title'>
              Share Extra Food<br />
              Help Your Community
            </h1>
            <div className='bannerbtn'>
              <button
                type="button"
                className='btn1'
                onClick={() => navigate(user ? '/recipient-dashboard' : '/Login')}
              >
                Find Food Near Me
              </button>
              <button
                type="button"
                className='btn2'
                onClick={() => navigate(user ? '/UploadFoodDetails' : '/Login')}
              >
                Post Your Extra Food
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className='hiw'>
        <h2 className='hiwtitle'>How It Works</h2>
        <div className='steps'>
          {steps.map((s, i) => (
            <div className="step_card" key={s.title}>
              <div className="step_icon">{s.icon}</div>
              <p className="step_number">Step {i + 1}</p>
              <div className="divider" />
              <p className="steps_title">{s.title}</p>
              <p className="steps_desc">{s.desc}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

export default Home;