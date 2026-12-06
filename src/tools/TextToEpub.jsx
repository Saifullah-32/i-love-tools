import React, { useState, useEffect } from 'react';
import { BookOpen, Download } from 'lucide-react';

function xmlEscape(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function splitIntoChapters(rawText, fallbackTitle) {
  const lines = rawText.replace(/\r\n/g, '\n').split('\n');
  const chapters = [];
  let currentTitle = fallbackTitle || 'Chapter 1';
  let currentBody = [];

  for (const line of lines) {
    const heading = line.match(/^#\s+(.+)$/);
    if (heading) {
      if (currentBody.join('').trim() || chapters.length > 0) {
        chapters.push({ title: currentTitle, paragraphs: [...currentBody] });
      }
      currentTitle = heading[1].trim();
      currentBody = [];
    } else {
      currentBody.push(line);
    }
  }

  chapters.push({ title: currentTitle, paragraphs: currentBody });
  return chapters.filter((c) => c.paragraphs.join('').trim().length > 0 || chapters.length === 1);
}

const SAMPLE_BOOK = `# Chapter 1: The Offline Web

Modern web browsers are capable of running full cryptographic engines, image processors, and document compilers without sending a single byte to a remote server.

When user files remain on the local device, privacy is guaranteed by architecture rather than policy.

# Chapter 2: Building Modular Tools

Splitting monolithic applications into lazy-loaded modules keeps initial page loads fast while scaling cleanly to dozens of specialized utilities.`;

export default function TextToEpub({ showToast }) {
  const [title, setTitle] = useState('Client-Side Engineering Handbook');
  const [author, setAuthor] = useState('Saifullah Abid');
  const [language, setLanguage] = useState('en');
  const [content, setContent] = useState(SAMPLE_BOOK);
  const [epubUrl, setEpubUrl] = useState(null);
  const [building, setBuilding] = useState(false);

  useEffect(() => {
    return () => {
      if (epubUrl) URL.revokeObjectURL(epubUrl);
    };
  }, [epubUrl]);

  const generateEpub = async () => {
    if (!content.trim()) return;
    setBuilding(true);
    try {
      const JSZip = (await import('jszip')).default;
      const zip = new JSZip();

      const bookTitle = title.trim() || 'Untitled E-Book';
      const bookAuthor = author.trim() || 'Unknown Author';
      const bookId = `urn:uuid:${crypto.randomUUID ? crypto.randomUUID() : Date.now()}`;
      const chapters = splitIntoChapters(content, bookTitle);

      // EPUB OCF requirement: mimetype must be first and uncompressed (STORE)
      zip.file('mimetype', 'application/epub+zip', { compression: 'STORE' });

      zip.folder('META-INF').file(
        'container.xml',
        `<?xml version="1.0" encoding="UTF-8"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
  <rootfiles>
    <rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/>
  </rootfiles>
</container>`
      );

      const oebps = zip.folder('OEBPS');
      oebps.file(
        'style.css',
        `body { font-family: Georgia, serif; line-height: 1.65; margin: 5%; color: #111; }
h1 { font-size: 1.6em; margin-bottom: 0.8em; page-break-before: always; }
p { margin: 0 0 1em 0; text-indent: 1.2em; }`
      );

      const manifestItems = [
        `<item id="ncx" href="toc.ncx" media-type="application/x-dtbncx+xml"/>`,
        `<item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>`,
        `<item id="css" href="style.css" media-type="text/css"/>`,
      ];
      const spineItems = [];
      const navLinks = [];
      const ncxNavPoints = [];

      chapters.forEach((chap, idx) => {
        const num = idx + 1;
        const fileName = `chapter-${num}.xhtml`;
        const itemId = `chap${num}`;
        const safeChapTitle = xmlEscape(chap.title);

        const paraHtml = chap.paragraphs
          .join('\n')
          .split(/\n\s*\n/)
          .map((p) => p.trim())
          .filter(Boolean)
          .map((p) => `<p>${xmlEscape(p).replace(/\n/g, '<br/>')}</p>`)
          .join('\n');

        oebps.file(
          fileName,
          `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE html>
<html xmlns="[http://www.w3.org/1999/xhtml](http://www.w3.org/1999/xhtml)" xml:lang="${xmlEscape(language)}">
<head>
  <title>${safeChapTitle}</title>
  <link rel="stylesheet" type="text/css" href="style.css"/>
</head>
<body>
  <h1>${safeChapTitle}</h1>
  ${paraHtml || '<p></p>'}
</body>
</html>`
        );

        manifestItems.push(`<item id="${itemId}" href="${fileName}" media-type="application/xhtml+xml"/>`);
        spineItems.push(`<itemref idref="${itemId}"/>`);
        navLinks.push(`<li><a href="${fileName}">${safeChapTitle}</a></li>`);
        ncxNavPoints.push(
          `<navPoint id="navPoint-${num}" playOrder="${num}">
      <navLabel><text>${safeChapTitle}</text></navLabel>
      <content src="${fileName}"/>
    </navPoint>`
        );
      });

      oebps.file(
        'nav.xhtml',
        `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE html>
<html xmlns="[http://www.w3.org/1999/xhtml](http://www.w3.org/1999/xhtml)" xmlns:epub="[http://www.idpf.org/2007/ops](http://www.idpf.org/2007/ops)">
<head><title>Table of Contents</title></head>
<body>
  <nav epub:type="toc">
    <h1>Table of Contents</h1>
    <ol>${navLinks.join('\n')}</ol>
  </nav>
</body>
</html>`
      );

      oebps.file(
        'toc.ncx',
        `<?xml version="1.0" encoding="UTF-8"?>
<ncx xmlns="[http://www.daisy.org/z3986/2005/ncx/](http://www.daisy.org/z3986/2005/ncx/)" version="2005-1">
  <head>
    <meta name="dtb:uid" content="${xmlEscape(bookId)}"/>
  </head>
  <docTitle><text>${xmlEscape(bookTitle)}</text></docTitle>
  <navMap>
    ${ncxNavPoints.join('\n    ')}
  </navMap>
</ncx>`
      );

      oebps.file(
        'content.opf',
        `<?xml version="1.0" encoding="UTF-8"?>
<package xmlns="[http://www.idpf.org/2007/opf](http://www.idpf.org/2007/opf)" version="3.0" unique-identifier="BookId">
  <metadata xmlns:dc="[http://purl.org/dc/elements/1.1/](http://purl.org/dc/elements/1.1/)">
    <dc:identifier id="BookId">${xmlEscape(bookId)}</dc:identifier>
    <dc:title>${xmlEscape(bookTitle)}</dc:title>
    <dc:creator>${xmlEscape(bookAuthor)}</dc:creator>
    <dc:language>${xmlEscape(language)}</dc:language>
    <meta property="dcterms:modified">${new Date().toISOString().replace(/\.\d+Z$/, 'Z')}</meta>
  </metadata>
  <manifest>
    ${manifestItems.join('\n    ')}
  </manifest>
  <spine toc="ncx">
    ${spineItems.join('\n    ')}
  </spine>
</package>`
      );

      const epubBlob = await zip.generateAsync({
        type: 'blob',
        mimeType: 'application/epub+zip',
      });

      if (epubUrl) URL.revokeObjectURL(epubUrl);
      setEpubUrl(URL.createObjectURL(epubBlob));
      showToast(`Built EPUB with ${chapters.length} chapter(s)`);
    } catch {
      showToast('Failed to build EPUB file', 'error');
    }
    setBuilding(false);
  };

  const slugName = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'ebook';

  return (
    <div style={{ width: '100%' }}>
      <div className="responsive-grid" style={{ marginBottom: '15px' }}>
        <div className="form-group">
          <label>Book Title</label>
          <input type="text" className="form-control" value={title} onChange={(e) => setTitle(e.target.value)} />
        </div>
        <div className="form-group">
          <label>Author Name</label>
          <input type="text" className="form-control" value={author} onChange={(e) => setAuthor(e.target.value)} />
        </div>
        <div className="form-group">
          <label>Language Code</label>
          <input type="text" className="form-control" value={language} onChange={(e) => setLanguage(e.target.value)} />
        </div>
      </div>

      <div className="form-group">
        <label>Manuscript Content (Start lines with <code># Chapter Title</code> to split chapters)</label>
        <textarea
          rows="13"
          className="form-control"
          value={content}
          onChange={(e) => setContent(e.target.value)}
        />
      </div>

      <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
        <button onClick={generateEpub} disabled={building} className="btn btn-primary">
          <BookOpen size="{18}"/> {building ? 'Packaging EPUB...' : 'Build EPUB E-Book'}
        </button>
        {epubUrl && (
          <a href={epubUrl} download={`${slugName}.epub`} className="btn btn-secondary">
            <Download size="{18}"/> Download .EPUB
          </a>
        )}
      </div>
    </div>
  );
}