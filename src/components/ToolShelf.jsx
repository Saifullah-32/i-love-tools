import React from 'react';
import { Link } from 'react-router-dom';
import { Star, Clock, Search, X } from 'lucide-react';
import { useToolPreferences } from '../hooks/useToolPreferences';

export default function ToolShelf({ flatTools = [] }) {
  const { favorites, recent, toggleFavorite, clearRecent } = useToolPreferences();
  const toolMap = new Map(flatTools.map((t) => [t.id, t]));

  const favoriteTools = favorites.map((id) => toolMap.get(id)).filter(Boolean);
  const recentTools = recent.map((id) => toolMap.get(id)).filter(Boolean);

  const openQuickSearch = () => {
    window.dispatchEvent(new Event('ilovetools:open-search'));
  };

  return (
    <div style={{ marginBottom: '2.5rem' }}>
      <button
        type="button"
        onClick={openQuickSearch}
        style={{
          display: 'flex',
          width: '100%',
          alignItems: 'center',
          justifyContent: 'space-between',
          borderRadius: '16px',
          border: '1px solid var(--border)',
          background: 'var(--bg-card)',
          padding: '14px 18px',
          cursor: 'pointer',
          marginBottom: favoriteTools.length > 0 || recentTools.length > 0 ? '2rem' : '0',
        }}
      >
        <span style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.95rem', color: 'var(--text-muted)' }}>
          <Search size={18} />
          Quick-search all 102 tools...
        </span>
        <kbd
          style={{
            borderRadius: '8px',
            border: '1px solid var(--border)',
            background: 'var(--bg-base)',
            padding: '4px 10px',
            fontSize: '0.8rem',
            fontWeight: '600',
            color: 'var(--text-main)',
          }}
        >
          Ctrl + K
        </kbd>
      </button>

      {favoriteTools.length > 0 && (
        <section style={{ marginBottom: '2.5rem' }}>
          <div className="section-heading" style={{ marginTop: 0 }}>
            <Star size={22} fill="#f59e0b" color="#f59e0b" />
            Pinned Favorites ({favoriteTools.length})
          </div>
          <div className="responsive-grid">
            {favoriteTools.map((tool) => (
              <Link key={tool.id} to={`/tool/${tool.id}`} className="tool-card">
                <div className="tool-card-header" style={{ justifyContent: 'space-between' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
                    <div className="tool-card-icon"><tool.icon size={24} /></div>
                    <h3 style={{ margin: 0 }}>{tool.name}</h3>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      toggleFavorite(tool.id);
                    }}
                    title="Remove from favorites"
                    style={{
                      background: 'transparent',
                      border: 'none',
                      cursor: 'pointer',
                      padding: '6px',
                      color: '#f59e0b',
                      display: 'flex',
                    }}
                  >
                    <Star size={18} fill="#f59e0b" />
                  </button>
                </div>
                <p>{tool.description}</p>
              </Link>
            ))}
          </div>
        </section>
      )}

      {recentTools.length > 0 && (
        <section>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
            <div className="section-heading" style={{ margin: 0 }}>
              <Clock size={22} color="var(--primary)" />
              Recently Used
            </div>
            <button
              type="button"
              onClick={clearRecent}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                background: 'transparent',
                border: '1px solid var(--border)',
                borderRadius: '8px',
                padding: '4px 10px',
                fontSize: '0.8rem',
                color: 'var(--text-muted)',
                cursor: 'pointer',
              }}
            >
              <X size={14} />
              Clear
            </button>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
            {recentTools.map((tool) => (
              <Link
                key={tool.id}
                to={`/tool/${tool.id}`}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  borderRadius: '12px',
                  border: '1px solid var(--border)',
                  background: 'var(--bg-card)',
                  padding: '8px 14px',
                  fontSize: '0.88rem',
                  fontWeight: '600',
                  color: 'var(--text-main)',
                  textDecoration: 'none',
                }}
              >
                <tool.icon size={16} color="var(--primary)" />
                <span>{tool.name}</span>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}