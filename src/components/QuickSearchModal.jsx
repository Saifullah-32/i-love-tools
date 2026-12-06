import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Star, Clock, ArrowRight, X } from 'lucide-react';
import { useToolPreferences } from '../hooks/useToolPreferences';

export default function QuickSearchModal({ flatTools = [] }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef(null);
  const navigate = useNavigate();
  const { favorites, recent, toggleFavorite, isFavorite } = useToolPreferences();

  useEffect(() => {
    const handleGlobalKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen((prev) => !prev);
        return;
      }

      const tag = document.activeElement?.tagName?.toLowerCase();
      const isTyping =
        tag === 'input' ||
        tag === 'textarea' ||
        tag === 'select' ||
        document.activeElement?.isContentEditable;

      if (!open && !isTyping && e.key === '/') {
        e.preventDefault();
        setOpen(true);
      } else if (open && e.key === 'Escape') {
        e.preventDefault();
        setOpen(false);
      }
    };

    const handleOpenTrigger = () => setOpen(true);

    window.addEventListener('keydown', handleGlobalKey);
    window.addEventListener('ilovetools:open-search', handleOpenTrigger);
    return () => {
      window.removeEventListener('keydown', handleGlobalKey);
      window.removeEventListener('ilovetools:open-search', handleOpenTrigger);
    };
  }, [open]);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIndex(0);
      setTimeout(() => inputRef.current?.focus(), 10);
    }
  }, [open]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) {
      const toolMap = new Map(flatTools.map((t) => [t.id, t]));
      const pinned = favorites.map((id) => toolMap.get(id)).filter(Boolean);
      const recents = recent
        .filter((id) => !favorites.includes(id))
        .map((id) => toolMap.get(id))
        .filter(Boolean);
      const combined = [...pinned, ...recents];
      return combined.length > 0 ? combined.slice(0, 10) : flatTools.slice(0, 10);
    }

    return flatTools
      .filter((t) => {
        const name = (t.name || '').toLowerCase();
        const desc = (t.description || '').toLowerCase();
        const id = (t.id || '').toLowerCase();
        return name.includes(q) || desc.includes(q) || id.includes(q);
      })
      .slice(0, 12);
  }, [query, flatTools, favorites, recent]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  const launchTool = (tool) => {
    if (!tool) return;
    setOpen(false);
    navigate(`/tool/${tool.id}`);
  };

  const handleInputKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (results.length ? (prev + 1) % results.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) =>
        results.length ? (prev - 1 + results.length) % results.length : 0
      );
    } else if (e.key === 'Enter' && results[activeIndex]) {
      e.preventDefault();
      launchTool(results[activeIndex]);
    }
  };

  if (!open) return null;

  return (
    <div
      onClick={() => setOpen(false)}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9999,
        display: 'flex',
        alignItems: 'flex-start',
        justifyContent: 'center',
        background: 'rgba(15, 23, 42, 0.55)',
        backdropFilter: 'blur(4px)',
        padding: '80px 16px 16px',
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: '640px',
          overflow: 'hidden',
          borderRadius: '18px',
          border: '1px solid var(--border)',
          background: 'var(--bg-card)',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            borderBottom: '1px solid var(--border)',
            padding: '14px 16px',
            gap: '10px',
          }}
        >
          <Search size={18} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleInputKeyDown}
            placeholder="Search 102 tools by name, task, or format..."
            style={{
              width: '100%',
              background: 'transparent',
              border: 'none',
              outline: 'none',
              fontSize: '1rem',
              color: 'var(--text-main)',
            }}
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search"
              style={{
                background: 'transparent',
                border: 'none',
                color: 'var(--text-muted)',
                cursor: 'pointer',
                padding: '4px',
                display: 'flex',
              }}
            >
              <X size={16} />
            </button>
          )}
          <kbd
            style={{
              borderRadius: '6px',
              border: '1px solid var(--border)',
              background: 'var(--bg-base)',
              padding: '2px 8px',
              fontSize: '0.75rem',
              fontWeight: '600',
              color: 'var(--text-muted)',
            }}
          >
            ESC
          </kbd>
        </div>

        <div style={{ maxHeight: '380px', overflowY: 'auto', padding: '8px' }}>
          <div
            style={{
              padding: '6px 12px',
              fontSize: '0.75rem',
              fontWeight: '700',
              letterSpacing: '0.05em',
              textTransform: 'uppercase',
              color: 'var(--text-muted)',
            }}
          >
            {query.trim()
              ? `Matching Tools (${results.length})`
              : favorites.length > 0 || recent.length > 0
              ? 'Pinned & Recently Used'
              : 'Popular Tools'}
          </div>

          {results.length === 0 ? (
            <div style={{ padding: '40px 16px', textAlign: 'center', fontSize: '0.9rem', color: 'var(--text-muted)' }}>
              No tools matched "{query}".
            </div>
          ) : (
            results.map((tool, index) => {
              const pinned = isFavorite(tool.id);
              const isRecent = recent.includes(tool.id);
              const isSelected = index === activeIndex;
              const Icon = tool.icon;

              return (
                <div
                  key={tool.id}
                  onMouseEnter={() => setActiveIndex(index)}
                  onClick={() => launchTool(tool)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    borderRadius: '12px',
                    padding: '10px 12px',
                    cursor: 'pointer',
                    background: isSelected ? 'var(--bg-base)' : 'transparent',
                    transition: 'background 0.15s',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0, paddingRight: '12px' }}>
                    {Icon && (
                      <div style={{ color: 'var(--primary)', display: 'flex', flexShrink: 0 }}>
                        <Icon size={18} />
                      </div>
                    )}
                    <div style={{ minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <span style={{ fontWeight: '600', fontSize: '0.95rem', color: 'var(--text-main)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {tool.name}
                        </span>
                        {pinned && <Star size={14} fill="#f59e0b" color="#f59e0b" />}
                        {!pinned && isRecent && !query.trim() && (
                          <Clock size={14} color="var(--text-muted)" />
                        )}
                      </div>
                      <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {tool.description}
                      </p>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleFavorite(tool.id);
                      }}
                      title={pinned ? 'Unpin tool' : 'Pin to favorites'}
                      style={{
                        background: 'transparent',
                        border: 'none',
                        cursor: 'pointer',
                        padding: '6px',
                        borderRadius: '8px',
                        color: pinned ? '#f59e0b' : 'var(--text-muted)',
                        display: 'flex',
                      }}
                    >
                      <Star size={16} fill={pinned ? '#f59e0b' : 'none'} />
                    </button>
                    <ArrowRight size={16} color="var(--text-muted)" />
                  </div>
                </div>
              );
            })
          )}
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderTop: '1px solid var(--border)',
            background: 'var(--bg-base)',
            padding: '8px 16px',
            fontSize: '0.75rem',
            color: 'var(--text-muted)',
          }}
        >
          <span>Use &uarr;&darr; to navigate, Enter to open</span>
          <span>Shortcut: Ctrl + K</span>
        </div>
      </div>
    </div>
  );
}