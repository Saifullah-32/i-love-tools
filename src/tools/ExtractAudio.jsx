import React, { useState, useEffect } from 'react';
import { Music, Download } from 'lucide-react';

function encodeWav(buffer) {
  const numChannels = buffer.numberOfChannels;
  const sampleRate = buffer.sampleRate;
  const length = buffer.length * numChannels * 2;
  const out = new ArrayBuffer(44 + length);
  const view = new DataView(out);

  const writeStr = (off, str) => {
    for (let i = 0; i < str.length; i++) view.setUint8(off + i, str.charCodeAt(i));
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + length, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * numChannels * 2, true);
  view.setUint16(32, numChannels * 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, length, true);

  let pos = 44;
  for (let i = 0; i < buffer.length; i++) {
    for (let ch = 0; ch < numChannels; ch++) {
      const s = Math.max(-1, Math.min(1, buffer.getChannelData(ch)[i]));
      view.setInt16(pos, s < 0 ? s * 0x8000 : s * 0x7fff, true);
      pos += 2;
    }
  }
  return new Blob([out], { type: 'audio/wav' });
}

export default function ExtractAudio({ showToast }) {
  const [videoFile, setVideoFile] = useState(null);
  const [audioUrl, setAudioUrl] = useState(null);
  const [extracting, setExtracting] = useState(false);

  useEffect(() => {
    return () => {
      if (audioUrl) URL.revokeObjectURL(audioUrl);
    };
  }, [audioUrl]);

  const handleExtract = async () => {
    if (!videoFile) return;
    setExtracting(true);
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      const audioCtx = new AudioCtx();
      const buffer = await videoFile.arrayBuffer();
      const decoded = await audioCtx.decodeAudioData(buffer);
      const wavBlob = encodeWav(decoded);
      if (audioUrl) URL.revokeObjectURL(audioUrl);
      setAudioUrl(URL.createObjectURL(wavBlob));
      await audioCtx.close();
      showToast('Audio extracted');
    } catch {
      showToast('Could not extract audio from this video', 'error');
    }
    setExtracting(false);
  };

  return (
    <div style={{ width: '100%' }}>
      <div className="form-group">
        <label>Upload Video File</label>
        <input type="file" accept="video/*" onChange={(e) => setVideoFile(e.target.files[0])} className="file-input" />
      </div>

      <button onClick={handleExtract} disabled={!videoFile || extracting} className="btn btn-primary">
        <Music size={20} /> {extracting ? 'Extracting...' : 'Extract Audio'}
      </button>

      {audioUrl && (
        <div style={{ marginTop: '30px' }}>
          <audio src={audioUrl} controls style={{ width: '100%', marginBottom: '15px' }} />
          <a href={audioUrl} download="extracted-audio.wav" className="btn btn-secondary">
            <Download size={20} /> Download Audio (WAV)
          </a>
        </div>
      )}
    </div>
  );
}