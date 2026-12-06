import React, { useState, useEffect, Suspense, lazy } from 'react';
import { useParams, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, CheckCircle2, AlertCircle, Star } from 'lucide-react';
import { useToolPreferences } from '../hooks/useToolPreferences';

// === UI COMPONENTS ===
const Toast = ({ message, type }) => (
  <motion.div layout initial={{ opacity: 0, y: 50, scale: 0.3 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, scale: 0.5, transition: { duration: 0.2 } }} className={`toast ${type}`}>
    {type === 'success' ? <CheckCircle2 size={20} /> : <AlertCircle size={20} />} <span>{message}</span>
  </motion.div>
);

const ToolCard = ({ tool }) => (
  <Link className="tool-card" to={`/tool/${tool.id}`}>
    <div className="tool-card-header"><div className="tool-card-icon"><tool.icon size={24} /></div><h3>{tool.name}</h3></div>
    <p>{tool.description}</p>
  </Link>
);

const RelatedTools = ({ currentTool, categories }) => {
  let catName = Object.keys(categories).find(cat => categories[cat].some(t => t.id === currentTool.id));
  if (!catName) return null;
  const related = categories[catName].filter(t => t.id !== currentTool.id).slice(0, 3);
  if (related.length === 0) return null;
  return (
    <motion.div initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }} style={{ marginTop: '3rem', paddingTop: '2rem', borderTop: '1px solid var(--border)', width: '100%', maxWidth: '1200px' }}>
      <h3 style={{ marginBottom: '1rem', fontSize: '1.2rem', textAlign: 'left' }}>Related Tools</h3>
      <div className="responsive-grid" style={{ textAlign: 'left' }}> {related.map(t => <ToolCard key={t.id} tool={t} />)} </div>
    </motion.div>
  );
};

// === TOOL REGISTRY ===
const toolComponents = {
  // Batch 1: Popular & Initial Tools
  'html-to-jsx': lazy(() => import('../tools/HtmlToJsx')),
  'img-to-base64': lazy(() => import('../tools/ImageToBase64')),
  'svg-to-jsx': lazy(() => import('../tools/SvgToJsx')),
  'css-to-tailwind': lazy(() => import('../tools/CssToTailwind')),
  'csv-to-sql': lazy(() => import('../tools/CsvToSql')),
  'pdf-merge': lazy(() => import('../tools/PdfMerge')),
  'pdf-extract': lazy(() => import('../tools/PdfExtract')),
  'bg-remover': lazy(() => import('../tools/BgRemover')),
  'pass-strength': lazy(() => import('../tools/PassStrength')),
  'id3-editor': lazy(() => import('../tools/Id3Editor')),

  // Batch 2: Security & Privacy
  'aes-encrypt': lazy(() => import('../tools/AesEncrypt')),
  'rsa-gen': lazy(() => import('../tools/RsaGen')),
  'pgp-tool': lazy(() => import('../tools/PgpTool')),
  'steganography': lazy(() => import('../tools/Steganography')),
  'file-hash': lazy(() => import('../tools/FileHash')),
  'hash': lazy(() => import('../tools/ShaHash')),
  'bcrypt': lazy(() => import('../tools/BcryptHash')),
  'base64': lazy(() => import('../tools/Base64Encode')),
  'password': lazy(() => import('../tools/PasswordGen')),
  'exif-strip': lazy(() => import('../tools/ExifStrip')),
  'storage-debug': lazy(() => import('../tools/StorageDebug')),

  // Batch 3: Media & Graphics (Part 1)
  'img-crop': lazy(() => import('../tools/ImgCrop')),
  'img-rotate': lazy(() => import('../tools/ImgRotate')),
  'img-watermark-overlay': lazy(() => import('../tools/ImgWatermark')),
  'meme-gen': lazy(() => import('../tools/MemeGen')),
  'photo-filters': lazy(() => import('../tools/PhotoFilters')),
  'ocr': lazy(() => import('../tools/Ocr')),
  'mockup-gen': lazy(() => import('../tools/MockupGen')),
  'mesh-grad': lazy(() => import('../tools/MeshGrad')),
  'color-blind': lazy(() => import('../tools/ColorBlind')),
  'image': lazy(() => import('../tools/CompressImage')),
  'img-converter': lazy(() => import('../tools/ImgConverter')),
  'favicon-gen': lazy(() => import('../tools/FaviconGen')),

  // Batch 3: Media & Graphics (Part 2)
  'videditor': lazy(() => import('../tools/VideoEditor')),
  'audioedit': lazy(() => import('../tools/AudioTrimmer')),
  'pdfgen': lazy(() => import('../tools/PhotosToPdf')),
  'audio': lazy(() => import('../tools/ExtractAudio')),
  'screen': lazy(() => import('../tools/ScreenRecorder')),
  'vid2gif': lazy(() => import('../tools/VideoToGif')),
  'palette-extract': lazy(() => import('../tools/PaletteExtractor')),

  // Batch 3: Media & Graphics (Part 3)
  'svg': lazy(() => import('../tools/SvgToPng')),
  'dummyimg': lazy(() => import('../tools/DummyImageGen')),
  'pod-safe-zone': lazy(() => import('../tools/PodSafeZone')),
  'batch-watermark': lazy(() => import('../tools/BatchWatermark')),
  'avif-converter': lazy(() => import('../tools/AvifConverter')),
  'video-transcoder': lazy(() => import('../tools/VideoTranscoder')),
  'audio-converter': lazy(() => import('../tools/AudioFormatter')),

  // Batch 4: Developer & Code (Part 1)
  'chmod-calc': lazy(() => import('../tools/ChmodCalc')),
  'jsonpath-eval': lazy(() => import('../tools/JsonPathEval')),
  'git-builder': lazy(() => import('../tools/GitBuilder')),
  'code-minify': lazy(() => import('../tools/CodeMinifier')),
  'xml-yaml-json': lazy(() => import('../tools/XmlYamlJson')),
  'api-tester': lazy(() => import('../tools/ApiTester')),
  'json-ts': lazy(() => import('../tools/JsonToTs')),
  'json': lazy(() => import('../tools/JsonFormat')),

  // Batch 4: Developer & Code (Part 2)
  'json-csv': lazy(() => import('../tools/JsonCsv')),
  'sql-format': lazy(() => import('../tools/SqlFormat')),
  'beautify': lazy(() => import('../tools/CodeBeautifier')),
  'diff-check': lazy(() => import('../tools/DiffChecker')),
  'url-encode': lazy(() => import('../tools/UrlEncoder')),
  'uuid-gen': lazy(() => import('../tools/UuidGen')),
  'mongo': lazy(() => import('../tools/MongoIdParser')),
  'jwt': lazy(() => import('../tools/JwtDecoder')),

  // Batch 4: Developer & Code (Part 3)
  'box-shadow': lazy(() => import('../tools/CssBoxShadow')),
  'glass': lazy(() => import('../tools/GlassmorphismCss')),
  'regex': lazy(() => import('../tools/RegexTester')),
  'keys': lazy(() => import('../tools/JsKeycodeEvent')),
  'code-to-img': lazy(() => import('../tools/CodeToImage')),
  'prisma-vis': lazy(() => import('../tools/PrismaVisualizer')),
  'sql-generator': lazy(() => import('../tools/MassiveSqlDump')),
  'sprite-generator': lazy(() => import('../tools/SpriteSheetGen')),
  'font-converter': lazy(() => import('../tools/FontToBase64')),

  // Batch 5: Text & Data (Part 1)
  'tts-reader': lazy(() => import('../tools/TtsReader')),
  'excel-json': lazy(() => import('../tools/ExcelToJson')),
  'counter': lazy(() => import('../tools/WordCounter')),
  'case': lazy(() => import('../tools/CaseConverter')),
  'spell': lazy(() => import('../tools/TextCleaner')),
  'lorem': lazy(() => import('../tools/LoremIpsum')),

  // Batch 5: Text & Data (Part 2)
  'md': lazy(() => import('../tools/MarkdownViewer')),
  'cgpa-calc': lazy(() => import('../tools/CgpaForecaster')),
  'md-email': lazy(() => import('../tools/MdToHtmlEmail')),
  'pdf-to-text': lazy(() => import('../tools/PdfToText')),
  'csv-to-excel': lazy(() => import('../tools/CsvToExcel')),
  'text-to-epub': lazy(() => import('../tools/TextToEpub')),

  // Batch 6: Business & Utilities (Part 1)
  'bpm-tapper': lazy(() => import('../tools/BpmTapper')),
  'pdf-rotate': lazy(() => import('../tools/PdfRotate')),
  'pdf-remove': lazy(() => import('../tools/PdfRemove')),
  'pdf-watermark': lazy(() => import('../tools/PdfWatermark')),
  'pdf-page-numbers': lazy(() => import('../tools/PdfPageNumbers')),
  'freelance': lazy(() => import('../tools/FreelanceCalc')),

  // Batch 6: Business & Utilities (Part 2)
  'dummy-data': lazy(() => import('../tools/MockDataGen')),
  'seo': lazy(() => import('../tools/SeoMeta')),
  'contrast-checker': lazy(() => import('../tools/ContrastChecker')),
  'utm': lazy(() => import('../tools/UtmBuilder')),
  'qr': lazy(() => import('../tools/QrCodeGen')),
  'zip': lazy(() => import('../tools/ZipDocs')),

  // Batch 6: Business & Utilities (Part 3 - Complete)
  'timer': lazy(() => import('../tools/Stopwatch')),
  'pomo': lazy(() => import('../tools/PomodoroTimer')),
  'invoice': lazy(() => import('../tools/PdfInvoice')),
  'gamepad-mapper': lazy(() => import('../tools/GamepadMapper')),
  'og-preview': lazy(() => import('../tools/OpenGraphPreview')),
  'archive-extractor': lazy(() => import('../tools/ArchiveExtractor')),
};

export default function ToolPageWrapper({ flatTools, categories }) {
  const { id } = useParams();
  const tool = flatTools.find((t) => t.id === id);
  const [toasts, setToasts] = useState([]);
  const { isFavorite, toggleFavorite, recordRecent } = useToolPreferences();

  useEffect(() => {
    if (tool) {
      window.scrollTo(0, 0);
      document.title = `Free ${tool.name} Tool | Secure & Private - I Love Tools`;
      recordRecent(tool.id);
    }
  }, [tool, recordRecent]);

  if (!tool) {
    return (
      <div style={{ textAlign: 'center', padding: '4rem 1rem' }}>
        <h2>Tool Not Found</h2>
        <p style={{ color: 'var(--text-muted)', margin: '1rem 0 2rem' }}>The utility you are looking for does not exist.</p>
        <Link className="btn btn-primary" to="/tools">Browse All Tools</Link>
      </div>
    );
  }

  const showToast = (message, type = 'success') => {
    const toastId = Date.now();
    setToasts(prev => [...prev, { id: toastId, message, type }]);
    setTimeout(() => { setToasts(prev => prev.filter(t => t.id !== toastId)); }, 3500);
  };

  const pinned = isFavorite(tool.id);

  const handlePinToggle = () => {
    toggleFavorite(tool.id);
    showToast(pinned ? `Removed ${tool.name} from favorites` : `Pinned ${tool.name} to favorites`);
  };

  const ActiveToolComponent = toolComponents[tool.id];

  return (
    <motion.div key="tool" initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -15 }} transition={{ duration: 0.3 }} className="tool-workspace">
      <div className="toast-container">
        <AnimatePresence>{toasts.map(toast => <Toast key={toast.id} message={toast.message} type={toast.type} />)}</AnimatePresence>
      </div>

      <div className="tool-header">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '12px', flexWrap: 'wrap', marginBottom: '8px' }}>
          <Link className="back-btn" to="/tools" style={{ margin: 0 }}><ArrowLeft size={16} /> Browse all tools</Link>
          <button
            type="button"
            onClick={handlePinToggle}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '6px 12px',
              borderRadius: '10px',
              border: '1px solid var(--border)',
              background: 'var(--bg-card)',
              color: pinned ? '#f59e0b' : 'var(--text-muted)',
              fontSize: '0.85rem',
              fontWeight: '600',
              cursor: 'pointer',
            }}
          >
            <Star size={15} fill={pinned ? '#f59e0b' : 'none'} />
            {pinned ? 'Pinned' : 'Pin Tool'}
          </button>
        </div>
        <h1>{tool.name}</h1>
        <p>{tool.description}</p>
      </div>

      <div className="tool-body">
        <Suspense fallback={<div style={{ padding: '40px', color: 'var(--text-muted)' }}>Loading tool engine...</div>}>
          {ActiveToolComponent ? (
            <ActiveToolComponent showToast={showToast} />
          ) : (
            <div style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '40px' }}>
              <p style={{ fontSize: '1.2rem', marginBottom: '10px' }}>This tool is currently being optimized into its own isolated component.</p>
              <p>Create <code>src/tools/{tool.id}.jsx</code> and add it to the registry to activate it.</p>
            </div>
          )}
        </Suspense>
      </div>

      <RelatedTools categories={categories} currentTool={tool} />

      <div style={{ marginTop: '60px', padding: '50px 40px', borderTop: '1px solid var(--border)', color: 'var(--text-main)', background: 'var(--bg-card)', borderRadius: '24px', width: '100%', maxWidth: '1000px', textAlign: 'left', boxShadow: '0 10px 30px rgba(0,0,0,0.05)' }}>
        <h2 style={{ fontSize: '2rem', marginBottom: '20px', fontWeight: '800' }}>Free Client-Side {tool.name} Utility</h2>
        <p style={{ marginBottom: '30px', color: 'var(--text-muted)', lineHeight: '1.8', fontSize: '1.1rem' }}>
          Are you looking for a secure, fast, and reliable solution for <strong>{tool.name.toLowerCase()}</strong>? 
          Our free client-side tool is designed to solve your problems instantly. 
          {tool.description}
        </p>
        <h3 style={{ fontSize: '1.5rem', marginBottom: '20px', fontWeight: '700' }}>Why Choose I Love Tools?</h3>
        <ul style={{ marginBottom: '20px', color: 'var(--text-muted)', paddingLeft: '25px', lineHeight: '1.8', fontSize: '1.1rem' }}>
          <li style={{ marginBottom: '15px' }}><strong>Zero-Trust Security Architecture:</strong> Your files never leave your immediate device storage. Because this utility processes data 100% client-side via JavaScript, there are absolutely no server uploads, meaning zero risk of accidental data breaches or intercept leaks.</li>
          <li style={{ marginBottom: '15px' }}><strong>Instantaneous Execution Speed:</strong> Say goodbye to waiting for massive files to upload across slow networks.</li>
          <li style={{ marginBottom: '10px' }}><strong>Unlimited Access:</strong> We never restrict your file sizes or limit how many times you can run scripts daily.</li>
        </ul>
      </div>
    </motion.div>
  );
}