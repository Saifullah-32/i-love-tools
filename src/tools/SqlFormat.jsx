import React, { useState } from 'react';
import { Code, Copy } from 'lucide-react';

const MAJOR_CLAUSES = [
  'SELECT',
  'FROM',
  'WHERE',
  'INNER JOIN',
  'LEFT OUTER JOIN',
  'RIGHT OUTER JOIN',
  'FULL OUTER JOIN',
  'LEFT JOIN',
  'RIGHT JOIN',
  'FULL JOIN',
  'CROSS JOIN',
  'JOIN',
  'GROUP BY',
  'ORDER BY',
  'HAVING',
  'LIMIT',
  'OFFSET',
  'UNION ALL',
  'UNION',
  'INSERT INTO',
  'VALUES',
  'UPDATE',
  'SET',
  'DELETE FROM',
  'CREATE TABLE',
  'ALTER TABLE',
  'DROP TABLE',
];

const SUB_CLAUSES = ['AND', 'OR', 'ON'];

function formatSqlQuery(rawSql, uppercaseKeywords = true, indentSize = 2) {
  const indent = ' '.repeat(indentSize);
  const strings = [];
  const tokenized = rawSql.replace(/('(?:''|[^'])*'|"(?:""|[^"])*"|`[^`]*`)/g, (match) => {
    const idx = strings.push(match) - 1;
    return `__SQL_STR_${idx}__`;
  });

  let normalized = tokenized.replace(/\s+/g, ' ').trim();

  if (uppercaseKeywords) {
    const allKeywords = [...MAJOR_CLAUSES, ...SUB_CLAUSES, 'AS', 'IN', 'IS', 'NOT', 'NULL', 'ASC', 'DESC', 'DISTINCT', 'CASE', 'WHEN', 'THEN', 'ELSE', 'END'];
    allKeywords.forEach((kw) => {
      const rx = new RegExp(`\\b${kw.replace(/\s+/g, '\\s+')}\\b`, 'gi');
      normalized = normalized.replace(rx, kw);
    });
  }

  MAJOR_CLAUSES.forEach((clause) => {
    const rx = new RegExp(`\\s*\\b(${clause.replace(/\s+/g, '\\s+')})\\b\\s*`, 'gi');
    normalized = normalized.replace(rx, (_, matched) => `\n${uppercaseKeywords ? clause : matched}\n${indent}`);
  });

  SUB_CLAUSES.forEach((sub) => {
    const rx = new RegExp(`\\s+\\b(${sub})\\b\\s+`, 'gi');
    normalized = normalized.replace(rx, (_, matched) => `\n${indent}${uppercaseKeywords ? sub : matched} `);
  });

  normalized = normalized.replace(/,\s*/g, `,\n${indent}`);
  normalized = normalized.replace(/;\s*/g, ';\n\n');

  const lines = normalized
    .split('\n')
    .map((line) => line.replace(/\s+$/g, ''))
    .filter((line, idx, arr) => !(line === '' && arr[idx - 1] === ''));

  const joined = lines.join('\n').trim();
  return joined.replace(/__SQL_STR_(\d+)__/g, (_, i) => strings[Number(i)]);
}

export default function SqlFormat({ showToast }) {
  const [sql, setSql] = useState(
    "select u.id, u.full_name, u.email, count(o.id) as total_orders from users u left join orders o on u.id = o.user_id where u.status = 'active' and o.created_at >= '2026-01-01' group by u.id, u.full_name, u.email order by total_orders desc limit 25;"
  );
  const [uppercase, setUppercase] = useState(true);
  const [indentSize, setIndentSize] = useState(2);

  const handleFormat = () => {
    if (!sql.trim()) return;
    setSql(formatSqlQuery(sql, uppercase, Number(indentSize)));
    showToast('SQL query formatted');
  };

  return (
    <div style={{ width: '100%' }}>
      <div className="responsive-grid" style={{ marginBottom: '15px' }}>
        <div className="form-group">
          <label>Indentation</label>
          <select className="form-control" value={indentSize} onChange={(e) => setIndentSize(e.target.value)}>
            <option value="2">2 Spaces</option>
            <option value="4">4 Spaces</option>
          </select>
        </div>
        <div className="form-group" style={{ display: 'flex', alignItems: 'center', paddingTop: '24px' }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={uppercase}
              onChange={(e) => setUppercase(e.target.checked)}
              style={{ width: '18px', height: '18px' }}
            />
            <span>Uppercase SQL Keywords</span>
          </label>
        </div>
      </div>

      <div className="form-group">
        <label>SQL Query</label>
        <textarea
          rows="13"
          className="form-control"
          style={{ fontFamily: 'monospace' }}
          value={sql}
          onChange={(e) => setSql(e.target.value)}
        />
      </div>

      <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
        <button onClick={handleFormat} className="btn btn-primary">
          <Code size={18} /> Format SQL
        </button>
        <button
          onClick={() => {
            navigator.clipboard?.writeText(sql);
            showToast('SQL copied');
          }}
          className="btn btn-secondary"
        >
          <Copy size={18} /> Copy SQL
        </button>
      </div>
    </div>
  );
}