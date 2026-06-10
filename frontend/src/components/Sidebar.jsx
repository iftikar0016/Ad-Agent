import React from 'react';
import { TrendingUp, FolderHeart, Zap, ShieldCheck } from 'lucide-react';

export default function Sidebar({ activeTab, setActiveTab }) {
  const menuItems = [
    { id: 'trends', label: 'Trend Report', icon: TrendingUp },
    { id: 'swipe', label: 'Swipe File', icon: FolderHeart },
    { id: 'generator', label: 'Ad Generator', icon: Zap },
  ];

  return (
    <aside style={styles.sidebar}>
      <div style={styles.logoSection}>
        <div style={styles.logoBadge}>AD</div>
        <h2 style={styles.logoText}>AdAgent<span>.ai</span></h2>
      </div>

      <nav style={styles.nav}>
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              style={{
                ...styles.navButton,
                ...(isActive ? styles.navButtonActive : {}),
              }}
            >
              <Icon size={18} style={isActive ? styles.iconActive : styles.icon} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div style={styles.footer}>
        <div style={styles.statusDot}></div>
        <span style={styles.statusText}>Agent State: Active</span>
      </div>
    </aside>
  );
}

const styles = {
  sidebar: {
    background: 'rgba(12, 12, 16, 0.95)',
    borderRight: '1px solid hsl(var(--border-color))',
    display: 'flex',
    flexDirection: 'column',
    padding: '2rem 1.5rem',
    height: '100vh',
    position: 'sticky',
    top: 0,
  },
  logoSection: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    marginBottom: '3rem',
  },
  logoBadge: {
    background: 'linear-gradient(135deg, hsl(var(--primary)) 0%, hsl(var(--secondary)) 100%)',
    color: '#0b0f19',
    fontWeight: '800',
    fontSize: '0.9rem',
    width: '32px',
    height: '32px',
    borderRadius: '8px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontFamily: 'var(--font-display)',
  },
  logoText: {
    fontSize: '1.25rem',
    color: 'hsl(var(--text-main))',
    fontWeight: '700',
    fontFamily: 'var(--font-display)',
    letterSpacing: '-0.03em',
  },
  logoTextSpan: {
    color: 'hsl(var(--primary))',
  },
  nav: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.5rem',
    flexGrow: 1,
  },
  navButton: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    background: 'transparent',
    borderTop: 'none',
    borderRight: 'none',
    borderBottom: 'none',
    borderLeftWidth: '0px',
    borderLeftColor: 'transparent',
    borderLeftStyle: 'solid',
    color: 'hsl(var(--text-muted))',
    fontFamily: 'var(--font-sans)',
    fontSize: '0.95rem',
    fontWeight: '500',
    paddingTop: '0.8rem',
    paddingRight: '1rem',
    paddingBottom: '0.8rem',
    paddingLeft: '1rem',
    borderRadius: '10px',
    cursor: 'pointer',
    textAlign: 'left',
    transition: 'all 0.2s ease',
    width: '100%',
  },
  navButtonActive: {
    background: 'rgba(255, 255, 255, 0.04)',
    color: 'hsl(var(--primary))',
    borderLeftWidth: '3px',
    borderLeftColor: 'hsl(var(--primary))',
    borderLeftStyle: 'solid',
    borderRadius: '0 10px 10px 0',
    paddingLeft: '0.85rem',
  },
  icon: {
    color: 'hsl(var(--text-dim))',
    transition: 'color 0.2s ease',
  },
  iconActive: {
    color: 'hsl(var(--primary))',
  },
  footer: {
    marginTop: 'auto',
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    padding: '0.5rem',
    borderTop: '1px solid rgba(255,255,255,0.05)',
  },
  statusDot: {
    width: '8px',
    height: '8px',
    borderRadius: '50%',
    backgroundColor: 'hsl(var(--primary))',
    boxShadow: '0 0 8px hsl(var(--primary))',
  },
  statusText: {
    fontSize: '0.8rem',
    color: 'hsl(var(--text-muted))',
  },
};
