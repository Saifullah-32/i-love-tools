import React, { useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Layers, Sparkles, Star } from 'lucide-react';
import { popularToolIds, flatTools } from '../data/categories';
import ToolShelf from '../components/ToolShelf';
import { useToolPreferences } from '../hooks/useToolPreferences';

const ToolCard = ({ tool, pinned, onToggleFavorite }) => (
  <Link to={`/tool/${tool.id}`} className="tool-card" style={{ position: 'relative' }}>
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
          onToggleFavorite(tool.id);
        }}
        title={pinned ? 'Unpin from favorites' : 'Pin to favorites'}
        aria-label={pinned ? 'Unpin from favorites' : 'Pin to favorites'}
        style={{
          background: 'transparent',
          border: 'none',
          cursor: 'pointer',
          padding: '6px',
          borderRadius: '8px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: pinned ? '#f59e0b' : 'var(--text-muted)',
          flexShrink: 0,
        }}
      >
        <Star size={18} fill={pinned ? '#f59e0b' : 'none'} />
      </button>
    </div>
    <p>{tool.description}</p>
  </Link>
);

export default function ToolsPage({ searchQuery, categories }) {
  const { isFavorite, toggleFavorite } = useToolPreferences();

  useEffect(() => {
    window.scrollTo(0, 0);
    document.title = 'All Tools | I Love Tools';
  }, []);

  const visibleCategories = useMemo(() => {
    return Object.keys(categories).filter(cat =>
      !searchQuery || categories[cat].some(t =>
        t.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        t.description.toLowerCase().includes(searchQuery.toLowerCase())
      )
    );
  }, [searchQuery, categories]);

  return (
    <motion.div key="tools" initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -15 }} transition={{ duration: 0.3 }} className="home-dashboard">
      
      {!searchQuery && (
        <>
          <ToolShelf flatTools={flatTools} />

          <div className="section-heading" style={{ marginTop: '1rem' }}>
            <Sparkles size={24} color="var(--primary)" /> 
            Popular Tools
          </div>
          <div className="responsive-grid" style={{ marginBottom: '3rem' }}>
            {popularToolIds.map(id => {
              const t = flatTools.find(tool => tool.id === id);
              return t ? (
                <ToolCard
                  key={t.id}
                  tool={t}
                  pinned={isFavorite(t.id)}
                  onToggleFavorite={toggleFavorite}
                />
              ) : null;
            })}
          </div>
        </>
      )}

      <div className="section-heading" style={{ marginTop: '1rem' }}>
        <Layers size={24} color="var(--primary)" /> 
        {searchQuery ? 'Search Results' : 'All Web Utilities'}
      </div>
      
      {visibleCategories.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>No tools found for "{searchQuery}".</div>
      ) : (
        visibleCategories.map(cat => {
          const toolsToShow = categories[cat].filter(t =>
            !searchQuery ||
            t.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
            t.description.toLowerCase().includes(searchQuery.toLowerCase())
          );
          if (toolsToShow.length === 0) return null;
          return (
            <div key={cat} style={{ marginBottom: '40px' }}>
              <h3 style={{ marginBottom: '15px', color: 'var(--text-main)' }}>{cat}</h3>
              <div className="responsive-grid">
                {toolsToShow.map(tool => (
                  <ToolCard
                    key={tool.id}
                    tool={tool}
                    pinned={isFavorite(tool.id)}
                    onToggleFavorite={toggleFavorite}
                  />
                ))}
              </div>
            </div>
          );
        })
      )}
    </motion.div>
  );
}