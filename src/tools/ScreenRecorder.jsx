import React, { useState, useRef, useEffect } from 'react';
import { Video, Square, Download } from 'lucide-react';

export default function ScreenRecorder({ showToast }) {
  const [recording, setRecording] = useState(false);
  const [recordedUrl, setRecordedUrl] = useState(null);
  const recorderRef = useRef(null);
  const streamRef = useRef(null);

  useEffect(() => {
    return () => {
      if (recordedUrl) URL.revokeObjectURL(recordedUrl);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, [recordedUrl]);

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: true,
        audio: true,
      });
      streamRef.current = stream;

      const chunks = [];
      const recorder = new MediaRecorder(stream);
      recorderRef.current = recorder;

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunks.push(ev.data);
      };

      recorder.onstop = () => {
        const blob = new Blob(chunks, { type: 'video/webm' });
        if (recordedUrl) URL.revokeObjectURL(recordedUrl);
        setRecordedUrl(URL.createObjectURL(blob));
        stream.getTracks().forEach((t) => t.stop());
        setRecording(false);
        showToast('Screen recording saved');
      };

      stream.getVideoTracks()[0].onended = () => {
        if (recorder.state === 'recording') recorder.stop();
      };

      recorder.start();
      setRecording(true);
      showToast('Recording started');
    } catch {
      showToast('Screen capture cancelled or blocked', 'error');
    }
  };

  const stopRecording = () => {
    if (recorderRef.current && recorderRef.current.state === 'recording') {
      recorderRef.current.stop();
    }
  };

  return (
    <div style={{ width: '100%' }}>
      <p style={{ color: 'var(--text-muted)', marginBottom: '20px' }}>
        Select a browser tab, application window, or screen when prompted to record locally.
      </p>

      {!recording ? (
        <button onClick={startRecording} className="btn btn-primary">
          <Video size={20} /> Start Recording
        </button>
      ) : (
        <button onClick={stopRecording} className="btn btn-secondary">
          <Square size={20} /> Stop Recording
        </button>
      )}

      {recordedUrl && (
        <div style={{ marginTop: '30px' }}>
          <video src={recordedUrl} controls style={{ width: '100%', maxHeight: '320px', borderRadius: '12px', marginBottom: '15px' }} />
          <a href={recordedUrl} download="screen-recording.webm" className="btn btn-secondary">
            <Download size={20} /> Download Recording
          </a>
        </div>
      )}
    </div>
  );
}