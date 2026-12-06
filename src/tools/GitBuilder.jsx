import React, { useState } from 'react';
import { Copy, GitBranch } from 'lucide-react';

const GIT_SCENARIOS = [
  {
    id: 'new-branch',
    title: 'Create and switch to a new branch',
    paramLabel: 'New branch name',
    placeholder: 'feature/auth-flow',
    defaultParam: 'feature/new-module',
    build: (p) => `git checkout -b ${p}`,
    note: 'Creates a new local branch from your current HEAD and switches to it immediately.',
  },
  {
    id: 'undo-soft',
    title: 'Undo last commit (keep changes staged)',
    paramLabel: 'Number of commits to undo',
    placeholder: '1',
    defaultParam: '1',
    build: (p) => `git reset --soft HEAD~${p || 1}`,
    note: 'Moves HEAD back without touching your working directory or staging area.',
  },
  {
    id: 'amend-msg',
    title: 'Change the last commit message',
    paramLabel: 'Updated commit message',
    placeholder: 'fix: handle empty payload edge case',
    defaultParam: 'fix: update validation logic',
    build: (p) => `git commit --amend -m "${p.replace(/"/g, '\\"')}"`,
    note: 'Rewrites the most recent commit message. Avoid amending commits already pushed to shared branches.',
  },
  {
    id: 'delete-branch',
    title: 'Delete a branch locally and on origin',
    paramLabel: 'Branch name to delete',
    placeholder: 'feature/old-experiment',
    defaultParam: 'feature/temp',
    build: (p) => `git branch -d ${p} && git push origin --delete ${p}`,
    note: 'Deletes the local branch (use -D if unmerged) and removes it from the remote repository.',
  },
  {
    id: 'stash-named',
    title: 'Stash uncommitted work with a label',
    paramLabel: 'Stash description',
    placeholder: 'wip-payment-webhook',
    defaultParam: 'wip-refactor',
    build: (p) => `git stash push -u -m "${p.replace(/"/g, '\\"')}"`,
    note: 'Saves tracked and untracked (-u) changes cleanly so you can switch branches.',
  },
  {
    id: 'sync-upstream',
    title: 'Fetch and rebase current branch onto main',
    paramLabel: 'Base branch name',
    placeholder: 'main',
    defaultParam: 'main',
    build: (p) => `git fetch origin && git rebase origin/${p || 'main'}`,
    note: 'Replays your local commits cleanly on top of the latest remote base branch.',
  },
  {
    id: 'cherry-pick',
    title: 'Apply a specific commit from another branch',
    paramLabel: 'Commit SHA hash',
    placeholder: 'a1b2c3d',
    defaultParam: 'a1b2c3d',
    build: (p) => `git cherry-pick ${p}`,
    note: 'Copies the changes from the target commit onto your active branch.',
  },
  {
    id: 'hard-reset',
    title: 'Discard all local changes and match remote branch',
    paramLabel: 'Remote branch name',
    placeholder: 'main',
    defaultParam: 'main',
    build: (p) => `git fetch origin && git reset --hard origin/${p || 'main'}`,
    note: 'Warning: Permanently overwrites uncommitted local modifications to match origin.',
  },
];

export default function GitBuilder({ showToast }) {
  const [selectedId, setSelectedId] = useState(GIT_SCENARIOS[0].id);
  const [param, setParam] = useState(GIT_SCENARIOS[0].defaultParam);

  const scenario = GIT_SCENARIOS.find((s) => s.id === selectedId) || GIT_SCENARIOS[0];

  const handleSelect = (id) => {
    setSelectedId(id);
    const next = GIT_SCENARIOS.find((s) => s.id === id);
    if (next) setParam(next.defaultParam);
  };

  const command = scenario.build(param.trim() || scenario.defaultParam);

  const copyCommand = () => {
    navigator.clipboard?.writeText(command);
    showToast('Git command copied');
  };

  return (
    <div style={{ width: '100%' }}>
      <div className="form-group">
        <label>What do you want to do?</label>
        <select className="form-control" value={selectedId} onChange={(e) => handleSelect(e.target.value)}>
          {GIT_SCENARIOS.map((item) => (
            <option key={item.id} value={item.id}>
              {item.title}
            </option>
          ))}
        </select>
      </div>

      <div className="form-group">
        <label>{scenario.paramLabel}</label>
        <input
          type="text"
          className="form-control"
          style={{ fontFamily: 'monospace' }}
          placeholder={scenario.placeholder}
          value={param}
          onChange={(e) => setParam(e.target.value)}
        />
      </div>

      <div
        style={{
          background: 'var(--bg-card)',
          border: '1px solid var(--border)',
          borderRadius: '14px',
          padding: '20px',
          marginBottom: '20px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px', color: 'var(--text-muted)' }}>
          <GitBranch size={16} />
          <span>Generated Command</span>
        </div>
        <pre
          style={{
            fontFamily: 'monospace',
            fontSize: '1.05rem',
            whiteSpace: 'pre-wrap',
            wordBreak: 'break-all',
            margin: '0 0 12px 0',
          }}
        >
          {command}
        </pre>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem', margin: 0 }}>{scenario.note}</p>
      </div>

      <button onClick={copyCommand} className="btn btn-primary">
        <Copy size={18} /> Copy Terminal Command
      </button>
    </div>
  );
}