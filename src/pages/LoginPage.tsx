import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuthStore } from '../stores/authStore';
import { Lock, User, AlertCircle, Eye, EyeOff } from 'lucide-react';
import tradenxtLogo from '../assets/tradenxt-logo-white.svg';

const PAGE_BG   = 'linear-gradient(135deg, hsl(230,55%,6%) 0%, hsl(255,60%,10%) 50%, hsl(267,65%,13%) 100%)';
const CARD_BG   = 'rgba(255,255,255,0.04)';
const BTN_BG    = 'linear-gradient(135deg, #863bff, #7014ff)';
const BTN_HOVER = 'linear-gradient(135deg, #9a52ff, #863bff)';

export default function LoginPage() {
  const [username,    setUsername]    = useState('');
  const [password,    setPassword]    = useState('');
  const [showPwd,     setShowPwd]     = useState(false);
  const [loading,     setLoading]     = useState(false);
  const [error,       setError]       = useState('');
  const [btnHover,    setBtnHover]    = useState(false);

  const login    = useAuthStore((state) => state.login);
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(username, password);
      navigate('/dashboard');
    } catch (err: any) {
      setError(err.message || 'Login failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ minHeight: '100vh', background: PAGE_BG, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px 16px', position: 'relative', overflow: 'hidden' }}>

      {/* Background glow blobs */}
      <div style={{ position: 'absolute', width: 500, height: 500, borderRadius: '50%', background: 'radial-gradient(circle, rgba(134,59,255,0.12) 0%, transparent 70%)', top: '-100px', left: '-100px', pointerEvents: 'none' }} />
      <div style={{ position: 'absolute', width: 400, height: 400, borderRadius: '50%', background: 'radial-gradient(circle, rgba(71,191,255,0.08) 0%, transparent 70%)', bottom: '-80px', right: '-80px', pointerEvents: 'none' }} />

      <div style={{ width: '100%', maxWidth: 420, position: 'relative', zIndex: 1 }}>

        {/* Logo + heading */}
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <div style={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'center', gap: 10, marginBottom: 16 }}>
            <img src={tradenxtLogo} alt="TradeNXT ™" style={{ height: 52, width: 'auto', objectFit: 'contain' }} />
          </div>
          <h1 style={{ fontSize: 22, fontWeight: 800, color: 'rgba(255,255,255,0.92)', letterSpacing: '-0.3px', marginBottom: 6 }}>
            Vendor Portal
          </h1>
          <p style={{ fontSize: 13, color: 'rgba(196,160,255,0.55)' }}>
            Sign in to manage your orders &amp; fulfillment
          </p>
        </div>

        {/* Card */}
        <div style={{
          background: CARD_BG,
          borderRadius: 16,
          border: '1px solid rgba(134,59,255,0.2)',
          backdropFilter: 'blur(16px)',
          boxShadow: '0 24px 64px rgba(0,0,0,0.4), 0 0 0 1px rgba(134,59,255,0.08)',
          padding: '32px 28px',
        }}>
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>

            {/* Error */}
            {error && (
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, padding: '10px 14px', borderRadius: 8, background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.25)' }}>
                <AlertCircle style={{ width: 15, height: 15, color: '#f87171', flexShrink: 0, marginTop: 1 }} />
                <p style={{ fontSize: 13, color: '#fca5a5', margin: 0 }}>{error}</p>
              </div>
            )}

            {/* Username */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <label style={{ fontSize: 12, fontWeight: 600, color: 'rgba(255,255,255,0.55)', letterSpacing: '0.04em' }}>
                USERNAME
              </label>
              <div style={{ position: 'relative' }}>
                <User style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', width: 15, height: 15, color: 'rgba(196,160,255,0.4)' }} />
                <input
                  type="text"
                  value={username}
                  onChange={e => setUsername(e.target.value)}
                  placeholder="e.g. acme-Ven0001"
                  required
                  disabled={loading}
                  autoComplete="username"
                  style={{
                    width: '100%', padding: '10px 12px 10px 36px',
                    background: 'rgba(255,255,255,0.05)',
                    border: '1px solid rgba(134,59,255,0.25)',
                    borderRadius: 8, fontSize: 13,
                    color: 'rgba(255,255,255,0.85)',
                    outline: 'none', boxSizing: 'border-box',
                  }}
                  onFocus={e => (e.target.style.border = '1px solid rgba(134,59,255,0.7)')}
                  onBlur={e => (e.target.style.border = '1px solid rgba(134,59,255,0.25)')}
                />
              </div>
            </div>

            {/* Password */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <label style={{ fontSize: 12, fontWeight: 600, color: 'rgba(255,255,255,0.55)', letterSpacing: '0.04em' }}>
                PASSWORD
              </label>
              <div style={{ position: 'relative' }}>
                <Lock style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', width: 15, height: 15, color: 'rgba(196,160,255,0.4)' }} />
                <input
                  type={showPwd ? 'text' : 'password'}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  disabled={loading}
                  style={{
                    width: '100%', padding: '10px 38px 10px 36px',
                    background: 'rgba(255,255,255,0.05)',
                    border: '1px solid rgba(134,59,255,0.25)',
                    borderRadius: 8, fontSize: 13,
                    color: 'rgba(255,255,255,0.85)',
                    outline: 'none', boxSizing: 'border-box',
                  }}
                  onFocus={e => (e.target.style.border = '1px solid rgba(134,59,255,0.7)')}
                  onBlur={e => (e.target.style.border = '1px solid rgba(134,59,255,0.25)')}
                />
                <button
                  type="button"
                  onClick={() => setShowPwd(p => !p)}
                  style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'rgba(255,255,255,0.3)', padding: 2 }}
                >
                  {showPwd ? <EyeOff style={{ width: 14, height: 14 }} /> : <Eye style={{ width: 14, height: 14 }} />}
                </button>
              </div>
            </div>

            {/* Submit */}
            <button
              type="submit"
              disabled={loading}
              onMouseEnter={() => setBtnHover(true)}
              onMouseLeave={() => setBtnHover(false)}
              style={{
                padding: '12px',
                background: loading ? 'rgba(134,59,255,0.4)' : btnHover ? BTN_HOVER : BTN_BG,
                border: 'none', borderRadius: 8,
                color: '#fff', fontWeight: 700, fontSize: 14,
                cursor: loading ? 'not-allowed' : 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                marginTop: 4,
                boxShadow: loading ? 'none' : '0 4px 20px rgba(134,59,255,0.35)',
                transition: 'all 0.2s',
              }}
            >
              {loading ? (
                <>
                  <span style={{ width: 16, height: 16, border: '2px solid rgba(255,255,255,0.3)', borderTopColor: '#fff', borderRadius: '50%', display: 'inline-block', animation: 'spin 0.7s linear infinite' }} />
                  Signing in…
                </>
              ) : 'Sign In'}
            </button>
          </form>

          {/* Links */}
          <div style={{ marginTop: 20, textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 8 }}>
            <p style={{ fontSize: 12, color: 'rgba(255,255,255,0.3)', margin: 0 }}>
              Need help?{' '}
              <a href="mailto:vendor-support@tradenxt.com"
                style={{ color: '#a066ff', fontWeight: 600, textDecoration: 'none' }}
                onMouseEnter={e => (e.currentTarget.style.color = '#c4a0ff')}
                onMouseLeave={e => (e.currentTarget.style.color = '#a066ff')}
              >Contact Support</a>
            </p>
            <p style={{ fontSize: 12, color: 'rgba(255,255,255,0.3)', margin: 0 }}>
              New vendor?{' '}
              <Link to="/request-onboarding"
                style={{ color: '#47bfff', fontWeight: 600, textDecoration: 'none' }}
                onMouseEnter={e => (e.currentTarget.style.color = '#93deff')}
                onMouseLeave={e => (e.currentTarget.style.color = '#47bfff')}
              >Request to Onboard</Link>
            </p>
          </div>
        </div>

        {/* Version tag */}
        <p style={{ textAlign: 'center', marginTop: 20, fontSize: 11, color: 'rgba(255,255,255,0.18)' }}>
          TradeNXT ™ Vendor Portal v1.0.0
        </p>
      </div>

      {/* Spin keyframe */}
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}
