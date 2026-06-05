const state = {
  votingActive: true,
  candidates: [],
  hasVoted: {},
  voterChoice: {},
  totalVotes: 0,
  startTime: Date.now()
};

const ACCOUNTS = [
  { label: "0xAlice…(voter)", addr: "0xAlice" },
  { label: "0xBob…(voter)", addr: "0xBob" },
  { label: "0xCarol…(voter)", addr: "0xCarol" },
  { label: "0xDave…(voter)", addr: "0xDave" },
  { label: "0xEve…(voter)", addr: "0xEve" },
  { label: "0xFrank…(voter)", addr: "0xFrank" },
];

function ts() { return ((Date.now() - state.startTime) / 1000).toFixed(1) + 's'; }

function log(msg, type='ok') {
  const el = document.getElementById('event-log');
  const d = document.createElement('div');
  d.className = 'log-entry';
  d.innerHTML = `<span class="log-time">${ts()}</span><span class="log-${type}">${msg}</span>`;
  el.prepend(d);
}

function showMsg(id, msg, type) {
  const el = document.getElementById(id);
  if (!msg) { el.innerHTML = ''; return; }
  el.innerHTML = `<div class="msg msg-${type}">${msg}</div>`;
  setTimeout(() => { if (el) el.innerHTML = ''; }, 3500);
}

function updateStats() {
  document.getElementById('stat-candidates').textContent = state.candidates.length;
  document.getElementById('stat-votes').textContent = state.totalVotes;
  document.getElementById('stat-status').textContent = state.votingActive ? 'Active' : 'Ended';
  const badge = document.getElementById('status-badge');
  badge.className = 'badge ' + (state.votingActive ? 'badge-active' : 'badge-ended');
  badge.innerHTML = state.votingActive
    ? '<i class="ti ti-circle-filled" style="font-size:8px;"></i> Active'
    : '<i class="ti ti-circle" style="font-size:8px;"></i> Ended';
}

function renderCandidates() {
  const el = document.getElementById('candidate-list');
  if (state.candidates.length === 0) {
    el.innerHTML = '<div class="empty">No candidates yet. Add some above.</div>';
    return;
  }
  const max = Math.max(...state.candidates.map(c => c.voteCount), 1);
  el.innerHTML = state.candidates.map(c => {
    const pct = Math.round((c.voteCount / Math.max(state.totalVotes, 1)) * 100);
    const w = Math.round((c.voteCount / max) * 100);
    const voted = Object.values(state.voterChoice).includes(c.id);
    return `<div class="candidate-card">
      <div class="cid">${c.id}</div>
      <div class="cname">${escHtml(c.name)}</div>
      <div class="bar-wrap"><div class="bar-fill" style="width:${w}%"></div></div>
      <div class="ccount">${c.voteCount} vote${c.voteCount !== 1 ? 's' : ''} (${pct}%)</div>
      ${state.votingActive ? `<button class="vote-btn" onclick="vote(${c.id})"><i class="ti ti-check" aria-hidden="true"></i> Vote</button>` : ''}
    </div>`;
  }).join('');
}

function escHtml(s) {
  return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

function initVoterSelect() {
  const sel = document.getElementById('voter-select');
  sel.innerHTML = ACCOUNTS.map(a => `<option value="${a.addr}">${a.label}</option>`).join('');
}

function addCandidate() {
  const inp = document.getElementById('candidate-input');
  const name = inp.value.trim();
  if (!name) { showMsg('admin-msg', 'Candidate name cannot be empty.', 'err'); return; }
  if (!state.votingActive) { showMsg('admin-msg', 'Revert: voting is not active.', 'err'); log('addCandidate() reverted: voting not active', 'err'); return; }
  const id = state.candidates.length;
  state.candidates.push({ id, name, voteCount: 0 });
  log(`event CandidateAdded(id=${id}, name="${name}")`, 'ok');
  showMsg('admin-msg', `Candidate "${name}" added (id ${id}).`, 'ok');
  inp.value = '';
  updateStats();
  renderCandidates();
}

function endVoting() {
  if (!state.votingActive) { showMsg('admin-msg', 'Revert: voting already ended.', 'err'); return; }
  state.votingActive = false;
  document.getElementById('btn-end').disabled = true;
  document.getElementById('btn-start').disabled = false;
  document.getElementById('btn-winner').disabled = false;
  log('event VotingEnded()', 'ok');
  showMsg('admin-msg', 'Voting ended.', 'ok');
  updateStats();
  renderCandidates();
}

function startVoting() {
  if (state.votingActive) { showMsg('admin-msg', 'Revert: voting already active.', 'err'); return; }
  state.votingActive = true;
  document.getElementById('btn-end').disabled = false;
  document.getElementById('btn-start').disabled = true;
  document.getElementById('btn-winner').disabled = true;
  document.getElementById('winner-box').style.display = 'none';
  log('event VotingStarted()', 'ok');
  showMsg('admin-msg', 'Voting restarted.', 'ok');
  updateStats();
  renderCandidates();
}

function vote(candidateId) {
  const voter = document.getElementById('voter-select').value;
  if (!state.votingActive) { showMsg('vote-msg', 'Revert: voting is not active.', 'err'); log(`vote() from ${voter} reverted: voting not active`, 'err'); return; }
  if (state.hasVoted[voter]) { showMsg('vote-msg', `Revert: "${voter}" has already voted.`, 'err'); log(`vote() from ${voter} reverted: already voted`, 'err'); return; }
  if (candidateId >= state.candidates.length) { showMsg('vote-msg', 'Revert: invalid candidate.', 'err'); return; }
  state.hasVoted[voter] = true;
  state.voterChoice[voter] = candidateId;
  state.candidates[candidateId].voteCount++;
  state.totalVotes++;
  log(`event Voted(voter=${voter}, candidateId=${candidateId})`, 'ok');
  showMsg('vote-msg', `✓ ${voter} voted for "${state.candidates[candidateId].name}".`, 'ok');
  updateStats();
  renderCandidates();
}

function getWinner() {
  if (state.votingActive) { showMsg('admin-msg', 'Revert: voting still active.', 'err'); return; }
  if (state.candidates.length === 0) { showMsg('admin-msg', 'Revert: no candidates.', 'err'); return; }
  let max = 0, winnerId = 0;
  for (let i = 0; i < state.candidates.length; i++) {
    if (state.candidates[i].voteCount > max) { max = state.candidates[i].voteCount; winnerId = i; }
  }
  const w = state.candidates[winnerId];
  const box = document.getElementById('winner-box');
  document.getElementById('winner-name').textContent = w.name;
  document.getElementById('winner-votes').textContent = `${w.voteCount} vote${w.voteCount !== 1 ? 's' : ''}`;
  box.style.display = 'block';
  log(`getWinner() → "${w.name}" with ${w.voteCount} votes`, 'ok');
}

initVoterSelect();
updateStats();

document.getElementById('candidate-input').addEventListener('keydown', e => {
  if (e.key === 'Enter') addCandidate();
});