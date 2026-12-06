import React, { useState, useEffect } from 'react';
import { Play, Pause, Square, Volume2 } from 'lucide-react';

export default function TtsReader({ showToast }) {
  const [text, setText] = useState(
    'Welcome to I Love Tools. Every utility runs directly inside your browser so your text and files remain completely private.'
  );
  const [voices, setVoices] = useState([]);
  const [selectedVoiceURI, setSelectedVoiceURI] = useState('');
  const [rate, setRate] = useState(1);
  const [pitch, setPitch] = useState(1);
  const [speaking, setSpeaking] = useState(false);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;

    const loadVoices = () => {
      const available = window.speechSynthesis.getVoices();
      setVoices(available);
      if (available.length > 0 && !selectedVoiceURI) {
        const preferred = available.find((v) => v.default) || available[0];
        setSelectedVoiceURI(preferred.voiceURI);
      }
    };

    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;

    return () => {
      window.speechSynthesis.cancel();
    };
  }, [selectedVoiceURI]);

  const handleSpeak = () => {
    if (!('speechSynthesis' in window)) {
      showToast('Text-to-Speech is not supported in this browser', 'error');
      return;
    }
    if (!text.trim()) return;

    if (paused) {
      window.speechSynthesis.resume();
      setPaused(false);
      setSpeaking(true);
      return;
    }

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    const chosen = voices.find((v) => v.voiceURI === selectedVoiceURI);
    if (chosen) utterance.voice = chosen;
    utterance.rate = Number(rate);
    utterance.pitch = Number(pitch);

    utterance.onstart = () => {
      setSpeaking(true);
      setPaused(false);
    };
    utterance.onend = () => {
      setSpeaking(false);
      setPaused(false);
    };
    utterance.onerror = () => {
      setSpeaking(false);
      setPaused(false);
    };

    window.speechSynthesis.speak(utterance);
  };

  const handlePause = () => {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.pause();
    setPaused(true);
    setSpeaking(false);
  };

  const handleStop = () => {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    setSpeaking(false);
    setPaused(false);
  };

  return (
    <div style={{ width: '100%' }}>
      <div className="form-group">
        <label>Voice</label>
        <select
          className="form-control"
          value={selectedVoiceURI}
          onChange={(e) => setSelectedVoiceURI(e.target.value)}
        >
          {voices.length === 0 && <option value="">Default System Voice</option>}
          {voices.map((v) => (
            <option key={v.voiceURI} value={v.voiceURI}>
              {v.name} ({v.lang})
            </option>
          ))}
        </select>
      </div>

      <div className="responsive-grid" style={{ marginBottom: '15px' }}>
        <div className="form-group">
          <label>Speaking Speed ({rate}x)</label>
          <input
            type="range"
            min="0.5"
            max="2"
            step="0.1"
            className="form-control"
            value={rate}
            onChange={(e) => setRate(e.target.value)}
          />
        </div>
        <div className="form-group">
          <label>Pitch ({pitch})</label>
          <input
            type="range"
            min="0.5"
            max="1.8"
            step="0.1"
            className="form-control"
            value={pitch}
            onChange={(e) => setPitch(e.target.value)}
          />
        </div>
      </div>

      <div className="form-group">
        <label>Text to Read Aloud</label>
        <textarea
          rows="8"
          className="form-control"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Paste an article, notes, or script to listen..."
        />
      </div>

      <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
        <button onClick={handleSpeak} disabled={speaking} className="btn btn-primary">
          {paused ? <Play size="{18}"/> : <Volume2 size="{18}"/>}
          {paused ? 'Resume' : 'Speak Text'}
        </button>
        {speaking && (
          <button onClick={handlePause} className="btn btn-secondary">
            <Pause size="{18}"/> Pause
          </button>
        )}
        {(speaking || paused) && (
          <button onClick={handleStop} className="btn btn-secondary">
            <Square size="{18}"/> Stop
          </button>
        )}
      </div>
    </div>
  );
}