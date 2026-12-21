import { useEffect, useMemo, useRef, useState } from 'react';
import { Activity, ArrowDown, ArrowUpRight, Check, ChevronDown, CircleHelp, FileCode2, GitBranch, GitPullRequest, Moon, Shield, Sparkles, Sun, TestTube2, Workflow, X } from 'lucide-react';
import Login from './Login.jsx';
import { getCurrentUser, register, signIn as authenticateUser, signOut as endUserSession } from './auth.js';

const sampleDiff = `diff --git a/app.py b/app.py
--- a/app.py
+++ b/app.py
@@ -1,2 +1,5 @@
 def fetch_user(user_id):
+    password = "hard-coded-example"
+    if user_id:
+        return db.get(user_id)
     return None`;

const workflowSteps = {
  request: { title: 'Review request', file: 'api/routes.py', summary: 'The API receives the repository, pull request number, and diff, then starts a new graph run.' },
  supervisor: { title: 'Supervisor', file: 'graph/nodes/supervisor.py', summary: 'Chooses the reviewers. Style and test review always run; security review is added when the diff matches sensitive terms or paths.' },
  security: { title: 'Security reviewer', file: 'graph/nodes/security.py', summary: 'Checks changed code for security risks and returns findings with file, line, severity, and suggestions.' },
  style: { title: 'Style reviewer', file: 'graph/nodes/style.py', summary: 'Looks for maintainability and style issues in the diff.' },
  tests: { title: 'Test reviewer', file: 'graph/nodes/tests.py', summary: 'Checks whether the changes have appropriate tests and flags likely gaps.' },
  aggregate: { title: 'Aggregate findings', file: 'graph/nodes/aggregator.py', summary: 'Combines parallel reviewer output, removes duplicates, applies a severity floor, and sorts findings.' },
  approval: { title: 'Human approval', file: 'graph/nodes/human_approval.py', summary: 'Sets the review to pending approval. The graph ends here until a person approves or rejects it.' },
  publisher: { title: 'Publisher', file: 'graph/nodes/publisher.py', summary: 'Runs after approval and marks the review as published.' },
};

function App() {
  const [signedInAs, setSignedInAs] = useState('');
  const [authChecking, setAuthChecking] = useState(true);
  const [theme, setTheme] = useState(() => localStorage.getItem('reviewpilot-theme') || 'light');
  const [owner, setOwner] = useState('acme');
  const [repo, setRepo] = useState('payments-api');
  const [pullNumber, setPullNumber] = useState('42');
  const [diff, setDiff] = useState(sampleDiff);
  const [runs, setRuns] = useState([]);
  const [active, setActive] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [connected, setConnected] = useState(false);
  const [filter, setFilter] = useState('All findings');
  const [activeView, setActiveView] = useState('reviews');
  const [workspaceOpen, setWorkspaceOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [selectedStep, setSelectedStep] = useState('request');
  const formRef = useRef(null);

  function toggleTheme() {
    setTheme((current) => {
      const next = current === 'light' ? 'dark' : 'light';
      localStorage.setItem('reviewpilot-theme', next);
      return next;
    });
  }

  async function signIn(email, password, mode) {
    const user = mode === 'register'
      ? await register(email, password)
      : await authenticateUser(email, password);
    setSignedInAs(user.name);
  }

  async function signOut() {
    try { await endUserSession(); }
    finally {
      setSignedInAs('');
      setProfileOpen(false);
    }
  }

  useEffect(() => {
    fetch('/health').then((r) => setConnected(r.ok)).catch(() => setConnected(false));
    fetch('/api/reviews').then((r) => r.json()).then(setRuns).catch(() => {});
    getCurrentUser()
      .then((user) => setSignedInAs(user?.name || ''))
      .catch(() => setSignedInAs(''))
      .finally(() => setAuthChecking(false));
  }, []);

  useEffect(() => {
    function handleShortcut(event) {
      if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
        event.preventDefault();
        formRef.current?.requestSubmit();
      }
    }
    window.addEventListener('keydown', handleShortcut);
    return () => window.removeEventListener('keydown', handleShortcut);
  }, []);

  const findings = active?.findings || [];
  const visibleFindings = useMemo(() => filter === 'All findings' ? findings : findings.filter((f) => f.severity === filter.toLowerCase()), [findings, filter]);

  async function startReview(event) {
    event.preventDefault();
    setBusy(true); setError('');
    try {
      const response = await fetch('/api/reviews', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ owner, repo, pull_number: Number(pullNumber), diff }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || 'Review request failed');
      setActive(data); setRuns((old) => [{ run_id: data.run_id, status: data.status }, ...old]);
    } catch (err) { setError(`${err.message}. Is the Python API running?`); }
    finally { setBusy(false); }
  }

  async function decide(action) {
    if (!active?.run_id) return;
    setBusy(true); setError('');
    try {
      const response = await fetch(`/api/reviews/${active.run_id}/${action}`, { method: 'POST' });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || 'Could not update review');
      setActive((old) => ({ ...old, status: data.status }));
      setRuns((old) => old.map((run) => run.run_id === active.run_id ? { ...run, status: data.status } : run));
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }

  async function openRun(runId) {
    setError('');
    try {
      const response = await fetch(`/api/reviews/${runId}`);
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || 'Could not load review');
      setActive(data);
      setActiveView('reviews');
    } catch (err) { setError(err.message); }
  }

  function chooseRepository(nextOwner, nextRepo) {
    setOwner(nextOwner);
    setRepo(nextRepo);
    setWorkspaceOpen(false);
  }

  if (authChecking) return <div className={`app-shell auth-shell ${theme}`}><p className="auth-loading">Checking your session…</p></div>;
  if (!signedInAs) return <Login theme={theme} onToggleTheme={toggleTheme} onSignIn={signIn} />;

  return <div className={`app-shell ${theme}`}>
    <aside className="sidebar">
      <a className="brand" href="#top"><span className="brand-icon"><Sparkles size={18} /></span><span>reviewpilot<small>AI CODE REVIEW</small></span></a>
      <div className="workspace-label">WORKSPACE <ChevronDown size={13} /></div>
      <button className="repo-switch" onClick={() => setWorkspaceOpen((open) => !open)} aria-expanded={workspaceOpen}><span className="repo-avatar">A</span><span>Acme Engineering<small>{owner}-org · {repo}</small></span><ChevronDown size={15} /></button>
      {workspaceOpen && <div className="menu workspace-menu"><button onClick={() => chooseRepository('acme', 'payments-api')}>acme / payments-api</button><button onClick={() => chooseRepository('acme', 'web-dashboard')}>acme / web-dashboard</button><button onClick={() => chooseRepository('acme', 'platform')}>acme / platform</button></div>}
      <div className="side-section">REVIEW <span>⌘ 1</span></div>
      <button className={`side-link ${activeView === 'reviews' ? 'active' : ''}`} onClick={() => setActiveView('reviews')}><GitPullRequest size={16} /> Pull requests <span className="count">{runs.length}</span></button>
      <button className={`side-link ${activeView === 'activity' ? 'active' : ''}`} onClick={() => setActiveView('activity')}><Activity size={16} /> Activity</button>
      <button className={`side-link ${activeView === 'workflow' ? 'active' : ''}`} onClick={() => setActiveView('workflow')}><Workflow size={16} /> How it works</button>
      <div className="side-section recent-title">RECENT REVIEWS</div>
      <div className="recent-list">{runs.length ? runs.slice(0, 6).map((run, i) => <button key={run.run_id} className={`recent-item ${active?.run_id === run.run_id ? 'selected' : ''}`} onClick={() => openRun(run.run_id)}><span className="recent-dot" /> <span>Review run #{runs.length - i}</span></button>) : <p className="empty-recent">Your reviews will show up here.</p>}</div>
      <div className="sidebar-bottom"><div className={`api-status ${connected ? 'online' : ''}`}><span /> API {connected ? 'connected' : 'offline'}</div><a className="help-link" href="http://127.0.0.1:8000/docs" target="_blank" rel="noreferrer"><CircleHelp size={15} /> Help & docs <ArrowUpRight size={13} /></a><button className="profile profile-button" onClick={() => setProfileOpen((open) => !open)} aria-expanded={profileOpen}><span className="profile-avatar">{signedInAs.slice(0, 2).toUpperCase()}</span><span>{signedInAs}<small>Authenticated account</small></span><ChevronDown size={14} /></button>{profileOpen && <div className="menu profile-menu"><strong>{signedInAs}</strong><span>ReviewPilot account</span><button onClick={() => { setProfileOpen(false); setActiveView('activity'); }}>View activity</button><button onClick={signOut}>Sign out</button></div>}</div>
    </aside>

    <main className="main" id="top">
      <header className="topbar"><div className="breadcrumbs">Review <span>/</span> <b>{activeView === 'activity' ? 'Activity' : activeView === 'workflow' ? 'How it works' : 'Pull requests'}</b></div><div className="top-actions"><a className="github-link" href={`https://github.com/${owner}/${repo}`} target="_blank" rel="noreferrer"><GitBranch size={15} /> GitHub <ArrowUpRight size={13} /></a><button className="theme-toggle" onClick={toggleTheme} aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}>{theme === 'light' ? <Moon size={15} /> : <Sun size={15} />}<span>{theme === 'light' ? 'Dark' : 'Light'}</span></button><button className="avatar-mini" onClick={() => setProfileOpen((open) => !open)} aria-label="Open profile menu">{signedInAs.slice(0, 1).toUpperCase()}</button></div></header>
      <div className="content">
        <div className="page-heading"><div><div className="eyebrow"><span className="eyebrow-line" /> PULL REQUEST REVIEW</div><h1>Review with confidence.</h1><p>Focused agents inspect your changes. You make the final call.</p></div><div className="heading-mark"><Sparkles size={21} /><span>LANGGRAPH<br />ORCHESTRATED</span></div></div>
        {activeView === 'workflow' ? <section className="workflow-panel panel"><div className="panel-heading"><div className="heading-icon"><Workflow size={17} /></div><div><h2>How a code review works</h2><p>Follow the path from a submitted diff to an approved review. Select a step to see its job.</p></div></div><div className="flow-line"><button className={`flow-node ${selectedStep === 'request' ? 'selected' : ''}`} onClick={() => setSelectedStep('request')}><span className="flow-number">1</span><b>Submit diff</b><small>POST /api/reviews</small></button><ArrowDown className="flow-arrow" size={18} /><button className={`flow-node ${selectedStep === 'supervisor' ? 'selected' : ''}`} onClick={() => setSelectedStep('supervisor')}><span className="flow-number">2</span><b>Choose reviewers</b><small>Supervisor routes the work</small></button><ArrowDown className="flow-arrow" size={18} /><div className="flow-branches"><button className={`flow-node branch security-branch ${selectedStep === 'security' ? 'selected' : ''}`} onClick={() => setSelectedStep('security')}><Shield size={16} /><b>Security</b><small>Conditional</small></button><button className={`flow-node branch ${selectedStep === 'style' ? 'selected' : ''}`} onClick={() => setSelectedStep('style')}><span className="flow-number">S</span><b>Style</b><small>Always runs</small></button><button className={`flow-node branch ${selectedStep === 'tests' ? 'selected' : ''}`} onClick={() => setSelectedStep('tests')}><TestTube2 size={16} /><b>Tests</b><small>Always runs</small></button></div><ArrowDown className="flow-arrow" size={18} /><button className={`flow-node ${selectedStep === 'aggregate' ? 'selected' : ''}`} onClick={() => setSelectedStep('aggregate')}><span className="flow-number">3</span><b>Combine findings</b><small>Deduplicate and sort</small></button><ArrowDown className="flow-arrow" size={18} /><button className={`flow-node ${selectedStep === 'approval' ? 'selected' : ''}`} onClick={() => setSelectedStep('approval')}><span className="flow-number">4</span><b>Your decision</b><small>Approve or reject</small></button><div className="flow-outcomes"><button className={`flow-node outcome ${selectedStep === 'publisher' ? 'selected' : ''}`} onClick={() => setSelectedStep('publisher')}><Check size={15} /><b>Approve → publish</b></button><span className="outcome-stop">Reject → finish run</span></div></div><aside className="workflow-detail"><div><span className="detail-label">SELECTED STEP</span><h3>{workflowSteps[selectedStep].title}</h3><p>{workflowSteps[selectedStep].summary}</p></div><code>src/reviewpilot/{workflowSteps[selectedStep].file}</code></aside></section> : activeView === 'activity' ? <section className="panel activity-panel"><div className="panel-heading"><div className="heading-icon muted"><Activity size={17} /></div><div><h2>Review activity</h2><p>Your latest review runs and their status.</p></div></div>{runs.length ? <div className="activity-list">{runs.map((run, i) => <button key={run.run_id} className="activity-row" onClick={() => openRun(run.run_id)}><span><b>Review run #{runs.length - i}</b><small>{run.run_id}</small></span><span className={`status-pill ${run.status}`}>{run.status?.replaceAll('_', ' ')}</span><ArrowUpRight size={15} /></button>)}</div> : <p className="activity-empty">No review activity yet. Start a review to see it here.</p>}</section> : <section className="review-grid">
          <div className="panel request-panel"><div className="panel-heading"><div className="heading-icon"><GitPullRequest size={17} /></div><div><h2>Start a review</h2><p>Connect a pull request or paste a diff to begin.</p></div></div>
            <form ref={formRef} onSubmit={startReview}>
              <label>REPOSITORY</label><div className="repo-fields"><input aria-label="Owner" value={owner} onChange={(e) => setOwner(e.target.value)} placeholder="owner" required /><span>/</span><input aria-label="Repository" value={repo} onChange={(e) => setRepo(e.target.value)} placeholder="repository" required /><span className="repo-github"><GitBranch size={15} /></span></div>
              <label className="pr-label">PULL REQUEST NUMBER</label><div className="input-with-icon"><span>#</span><input value={pullNumber} onChange={(e) => setPullNumber(e.target.value)} type="number" min="1" required /></div>
              <div className="diff-head"><label>DIFF CONTENT</label><button type="button" onClick={() => setDiff('')} className="clear-button">Clear</button></div><textarea value={diff} onChange={(e) => setDiff(e.target.value)} spellCheck="false" placeholder="Paste a unified diff here…" />
              <div className="reviewer-strip"><div className="reviewer-stack"><span className="agent security"><Shield size={13} /></span><span className="agent style">S</span><span className="agent tests"><TestTube2 size={13} /></span></div><span><b>3 specialist agents</b> ready to review</span><span className="ready-dot" /></div>
              {error && <div className="error-box">{error}</div>}
              <button className="primary-button" type="submit" disabled={busy || !diff.trim()}><Sparkles size={16} /> {busy ? 'Reviewing…' : 'Start AI review'} <span>⌘ ↵</span></button>
            </form>
          </div>

          <div className="panel result-panel"><div className="result-top"><div className="panel-heading result-heading"><div className="heading-icon muted"><FileCode2 size={17} /></div><div><h2>Review findings</h2><p>{active ? `PR #${pullNumber} · ${owner}/${repo}` : 'Your review results will appear here.'}</p></div></div>{active && <span className={`status-pill ${active.status}`}>{active.status?.replaceAll('_', ' ')}</span>}</div>
            {active ? <><div className="summary-row"><div className="summary-stat"><strong>{findings.length}</strong><span>findings</span></div><div className="summary-stat"><strong>{findings.filter((f) => ['high', 'critical'].includes(f.severity)).length}</strong><span>high priority</span></div><div className="summary-stat"><strong>3</strong><span>agents ran</span></div></div><div className="filter-row">{['All findings', 'Critical', 'High', 'Medium', 'Low'].map((item) => <button key={item} className={filter === item ? 'filter active-filter' : 'filter'} onClick={() => setFilter(item)}>{item}</button>)}</div>
              <div className="findings-list">{visibleFindings.length ? visibleFindings.map((finding, i) => <article className="finding" key={`${finding.file}-${finding.line}-${i}`}><div className="finding-title"><span className={`severity ${finding.severity}`}>{finding.severity}</span><span className="finding-category">{finding.category || finding.reviewer || 'review'}</span></div><p>{finding.message}</p><div className="finding-location"><FileCode2 size={13} /> {finding.file} <span>:</span>{finding.line}</div>{finding.suggestion && <div className="suggestion">Suggestion: {finding.suggestion}</div>}</article>) : <div className="no-findings"><span className="success-icon"><Check size={18} /></span><h3>No findings in this filter</h3><p>Try another severity or review a larger diff.</p></div>}</div>
              {active.status === 'pending_approval' && <div className="decision-bar"><span>Ready for your decision</span><div><button className="reject-button" onClick={() => decide('reject')} disabled={busy}><X size={14} /> Reject</button><button className="approve-button" onClick={() => decide('approve')} disabled={busy}><Check size={14} /> Approve review</button></div></div>}
            </> : <div className="empty-results"><div className="empty-illustration"><div className="empty-orbit orbit-one" /><div className="empty-orbit orbit-two" /><FileCode2 size={31} /><span className="orbit-spark">✦</span></div><h3>Nothing to review yet</h3><p>Start a review to see findings from each<br />specialist agent in one place.</p><div className="agent-legend"><span><i className="legend-dot sec" /> Security</span><span><i className="legend-dot sty" /> Style</span><span><i className="legend-dot tst" /> Tests</span></div></div>}
          </div>
        </section>}
        <footer className="page-footer"><span>REVIEWPILOT <b>·</b> BUILT FOR BETTER CODE</span><span>Reviews are suggestions. You’re always in control.</span></footer>
      </div>
    </main>
  </div>;
}

export default App;
