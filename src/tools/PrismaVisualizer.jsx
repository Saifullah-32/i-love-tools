import React, { useState } from 'react';
import { Database } from 'lucide-react';

const SAMPLE_SCHEMA = `model User {
  id        Int      @id @default(autoincrement())
  email     String   @unique
  name      String?
  posts     Post[]
  profile   Profile?
}

model Profile {
  id     Int    @id @default(autoincrement())
  bio    String
  userId Int    @unique
  user   User   @relation(fields: [userId], references: [id])
}

model Post {
  id        Int      @id @default(autoincrement())
  title     String
  published Boolean  @default(false)
  authorId  Int
  author    User     @relation(fields: [authorId], references: [id])
}`;

function parsePrismaSchema(schemaText) {
  const models = [];
  const modelRegex = /model\s+([A-Za-z0-9_]+)\s*\{([^}]*)\}/g;
  let match;

  while ((match = modelRegex.exec(schemaText)) !== null) {
    const modelName = match[1];
    const body = match[2];
    const fields = [];

    body.split('\n').forEach((rawLine) => {
      const line = rawLine.replace(/\/\/.*$/, '').trim();
      if (!line || line.startsWith('@@')) return;
      const parts = line.split(/\s+/);
      if (parts.length < 2) return;

      const [name, rawType, ...rest] = parts;
      const attrs = rest.join(' ');
      const baseType = rawType.replace(/[?[\]]/g, '');
      const isList = rawType.endsWith('[]');
      const isOptional = rawType.endsWith('?');
      const isPk = attrs.includes('@id');
      const isUnique = attrs.includes('@unique');

      fields.push({
        name,
        rawType,
        baseType,
        isList,
        isOptional,
        isPk,
        isUnique,
        attrs,
      });
    });

    models.push({ name: modelName, fields });
  }

  const modelNames = new Set(models.map((m) => m.name));
  const relations = [];
  models.forEach((m) => {
    m.fields.forEach((f) => {
      if (modelNames.has(f.baseType) && f.baseType !== m.name) {
        const key = [m.name, f.baseType].sort().join('->');
        if (!relations.some((r) => r.key === key)) {
          relations.push({
            key,
            from: m.name,
            to: f.baseType,
            label: f.isList ? '1 : N' : '1 : 1',
          });
        }
      }
    });
  });

  return { models, relations, modelNames };
}

export default function PrismaVisualizer({ showToast }) {
  const [schema, setSchema] = useState(SAMPLE_SCHEMA);
  const [parsed, setParsed] = useState(() => parsePrismaSchema(SAMPLE_SCHEMA));

  const handleVisualize = () => {
    const res = parsePrismaSchema(schema);
    if (res.models.length === 0) {
      showToast('No Prisma model blocks found', 'error');
      return;
    }
    setParsed(res);
    showToast(`Rendered ${res.models.length} model(s)`);
  };

  return (
    <div style={{ width: '100%' }}>
      <div className="form-group">
        <label>Paste schema.prisma Content</label>
        <textarea
          rows="10"
          className="form-control"
          style={{ fontFamily: 'monospace' }}
          value={schema}
          onChange={(e) => setSchema(e.target.value)}
        />
      </div>

      <button onClick={handleVisualize} className="btn btn-primary" style={{ marginBottom: '26px' }}>
        <Database size={18} /> Visualize ER Diagram
      </button>

      {parsed.relations.length > 0 && (
        <div style={{ marginBottom: '20px', display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          {parsed.relations.map((rel) => (
            <span
              key={rel.key}
              style={{
                padding: '6px 12px',
                borderRadius: '999px',
                background: 'var(--bg-card)',
                border: '1px solid var(--border)',
                fontSize: '0.88rem',
                fontFamily: 'monospace',
              }}
            >
              <strong>{rel.from}</strong> ↔ <strong>{rel.to}</strong> ({rel.label})
            </span>
          ))}
        </div>
      )}

      <div className="responsive-grid">
        {parsed.models.map((model) => (
          <div
            key={model.name}
            style={{
              background: 'var(--bg-card)',
              border: '1px solid var(--border)',
              borderRadius: '14px',
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                padding: '12px 16px',
                background: '#4f46e5',
                color: '#ffffff',
                fontWeight: '700',
                fontFamily: 'monospace',
                fontSize: '1.05rem',
              }}
            >
              {model.name}
            </div>
            <div>
              {model.fields.map((field, idx) => {
                const isRelation = parsed.modelNames.has(field.baseType);
                return (
                  <div
                    key={field.name}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '9px 14px',
                      borderBottom: idx < model.fields.length - 1 ? '1px solid var(--border)' : 'none',
                      fontFamily: 'monospace',
                      fontSize: '0.88rem',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      {field.isPk && (
                        <span style={{ background: '#f59e0b', color: '#000', padding: '1px 5px', borderRadius: '4px', fontSize: '0.72rem', fontWeight: 'bold' }}>
                          PK
                        </span>
                      )}
                      {isRelation && (
                        <span style={{ background: '#10b981', color: '#fff', padding: '1px 5px', borderRadius: '4px', fontSize: '0.72rem', fontWeight: 'bold' }}>
                          REL
                        </span>
                      )}
                      <span style={{ fontWeight: field.isPk ? '700' : '500' }}>{field.name}</span>
                    </div>
                    <span style={{ color: isRelation ? '#10b981' : 'var(--text-muted)' }}>
                      {field.rawType}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}