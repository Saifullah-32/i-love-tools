import React, { useState, useRef, useEffect } from 'react';
import { Film, Download } from 'lucide-react';

export default function VideoToGif({ showToast }) {
  const [videoSrc, setVideoSrc] = useState('');
  const [startSec, setStartSec] = useState(0);
  const [frameCount, setFrameCount] = useState(12);
  const [zipUrl, setZipUrl] = useState(null);
  const [previewFrames, setPreviewFrames] = useState([]);
  const [processing, setProcessing] = useState(false);
  const videoRef = useRef(null);

  useEffect(() => {
    return () => {
      if (videoSrc) URL.revokeObjectURL(videoSrc);
      if (zipUrl) URL.revokeObjectURL(zipUrl);
    };
  }, [videoSrc, zipUrl]);

  const handleFile = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (videoSrc) URL.revokeObjectURL(videoSrc);
    setZipUrl(null);
    setPreviewFrames([]);
    setVideoSrc(URL.createObjectURL(file));
  };

  const handleCaptureFrames = async () => {
    const video = videoRef.current;
    if (!video) return;
    setProcessing(true);
    try {
      const JSZip = (await import('jszip')).default;
      const zip = new JSZip();
      const canvas = document.createElement('canvas');
      canvas.width = Math.min(video.videoWidth || 480, 640);
      canvas.height = Math.min(video.videoHeight || 270, 360);
      const ctx = canvas.getContext('2d');

      const total = Math.max(2, Math.min(40, Number(frameCount)));
      const step = 0.15;
      const thumbs = [];

      for (let i = 0; i < total; i++) {
        const targetTime = Math.min(video.duration || 10, Number(startSec) + i * step);
        video.currentTime = targetTime;
        await new Promise((resolve) => {
          video.onseeked = () => resolve();
        });
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/png');
        const base64 = dataUrl.split(',')[1];
        zip.file(`frame-${String(i + 1).padStart(2, '0')}.png`, base64, { base64: true });
        if (i < 4) thumbs.push(dataUrl);
      }

      setPreviewFrames(thumbs);
      const blob = await zip.generateAsync({ type: 'blob' });
      if (zipUrl) URL.revokeObjectURL(zipUrl);
      setZipUrl(URL.createObjectURL(blob));
      showToast(`Captured ${total} frames into ZIP`);
    } catch {
      showToast('Failed to extract frames', 'error');
    }
    setProcessing(false);
  };

  return (
    <div style={{ width: '100%' }}>
      <div className="form-group">
        <label>Upload Video</label>
        <input type="file" accept="video/*" onChange={handleFile} className="file-input" />
      </div>

      {videoSrc && (
        <>
          <video ref={videoRef} src={videoSrc} controls style={{ width: '100%', maxHeight: '280px', borderRadius: '12px', marginBottom: '20px' }} />

          <div className="responsive-grid" style={{ marginBottom: '20px' }}>
            <div className="form-group">
              <label>Start Time (sec)</label>
              <input type="number" min="0" step="0.1" className="form-control" value={startSec} onChange={(e) => setStartSec(e.target.value)} />
            </div>
            <div className="form-group">
              <label>Frames to Capture (2–40)</label>
              <input type="number" min="2" max="40" className="form-control" value={frameCount} onChange={(e) => setFrameCount(e.target.value)} />
            </div>
          </div>

          <button onClick={handleCaptureFrames} disabled={processing} className="btn btn-primary">
            <Film size={20} /> {processing ? 'Capturing Frames...' : 'Extract Animation Frames'}
          </button>
        </>
      )}

      {previewFrames.length > 0 && (
        <div style={{ marginTop: '25px' }}>
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginBottom: '15px' }}>
            {previewFrames.map((src, idx) => (
              <img key={idx} src={src} alt={`Frame ${idx + 1}`} style={{ width: '110px', borderRadius: '8px', border: '1px solid var(--border)' }} />
            ))}
          </div>
          {zipUrl && (
            <a href={zipUrl} download="video-frames.zip" className="btn btn-secondary">
              <Download size={20} /> Download Frames ZIP
            </a>
          )}
        </div>
      )}
    </div>
  );
}