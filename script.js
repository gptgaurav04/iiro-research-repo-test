/* ============================================================
   IIRO Research Repository — script.js
   ============================================================ */

// ── CONFIG ───────────────────────────────────────────────────
const CONFIG = {
  DB_URL: 'database.json',
  GITHUB_REPO: 'gptgaurav04/iiro-research-repo-test', // Change this
  GITHUB_ISSUES_URL: 'https://github.com/gptgaurav04/iiro-research-repo-test/issues/new', // Change this
  PAPERS_PER_PAGE: 10,
};

// ── STATE ────────────────────────────────────────────────────
const State = {
  papers: [],
  filtered: [],
  currentPage: 1,
  query: '',
  filters: { year: '', topic: '', license: '' },
};

// ── FETCH DB ─────────────────────────────────────────────────
async function fetchDatabase() {
  try {
    const res = await fetch(CONFIG.DB_URL);
    if (!res.ok) throw new Error('Failed to load database');
    const data = await res.json();
    return data.papers || [];
  } catch (err) {
    console.error('Database error:', err);
    return [];
  }
}

// ── SEARCH & FILTER ─────────────────────────────────────────
function searchAndFilter(papers, query, filters) {
  let result = [...papers];
  if (query.trim()) {
    const q = query.toLowerCase();
    result = result.filter(p =>
      p.title.toLowerCase().includes(q) ||
      p.authors.some(a => a.toLowerCase().includes(q)) ||
      (p.abstract && p.abstract.toLowerCase().includes(q)) ||
      (p.keywords && p.keywords.some(k => k.toLowerCase().includes(q))) ||
      (p.topic && p.topic.toLowerCase().includes(q))
    );
  }
  if (filters.year) result = result.filter(p => String(p.year) === filters.year);
  if (filters.topic) result = result.filter(p => p.topic === filters.topic);
  if (filters.license) result = result.filter(p => p.license === filters.license);
  return result;
}

// ── PAPER CARD HTML ──────────────────────────────────────────
function paperCardHTML(paper) {
  const authors = paper.authors.slice(0, 3).join(', ') + (paper.authors.length > 3 ? ` +${paper.authors.length - 3} more` : '');
  const keywords = (paper.keywords || []).slice(0, 4).map(k => `<span class="keyword-tag">${escHtml(k)}</span>`).join('');
  return `
    <a class="paper-card" href="paper.html?id=${escHtml(paper.id)}" aria-label="View ${escHtml(paper.title)}">
      <div class="paper-card-top">
        <div class="paper-meta-row">
          <span class="paper-year">${paper.year}</span>
          ${paper.topic ? `<span class="paper-topic">${escHtml(paper.topic)}</span>` : ''}
          ${paper.license ? `<span class="paper-license">${escHtml(paper.license)}</span>` : ''}
        </div>
      </div>
      <div class="paper-title">${escHtml(paper.title)}</div>
      <div class="paper-authors">${escHtml(authors)}</div>
      ${paper.abstract ? `<div class="paper-abstract">${escHtml(paper.abstract)}</div>` : ''}
      <div class="paper-keywords">${keywords}</div>
      <div class="paper-card-footer">
        ${paper.doi ? `<span class="paper-doi">DOI: ${escHtml(paper.doi)}</span>` : '<span></span>'}
        <div class="paper-actions">
          ${paper.pdf_link ? `<span class="btn btn-sm btn-primary" onclick="event.preventDefault(); downloadPDF('${escHtml(paper.pdf_link)}', '${escHtml(paper.id)}')">↓ PDF</span>` : ''}
          <span class="btn btn-sm btn-outline" style="color:var(--teal);border-color:var(--teal-light);">View →</span>
        </div>
      </div>
    </a>`;
}

function downloadPDF(link, id) {
  window.open(link, '_blank');
}

// ── UTILITY ──────────────────────────────────────────────────
function escHtml(str) {
  if (!str) return '';
  return String(str).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

function getUniqueValues(papers, field) {
  return [...new Set(papers.map(p => p[field]).filter(Boolean))].sort();
}

function getURLParam(name) {
  return new URLSearchParams(window.location.search).get(name);
}

function setActive(navLink) {
  document.querySelectorAll('.nav-links a').forEach(a => a.classList.remove('active'));
  if (navLink) navLink.classList.add('active');
}

// ── NAV TOGGLE (mobile) ───────────────────────────────────────
function initNavToggle() {
  const toggle = document.querySelector('.nav-toggle');
  const links = document.querySelector('.nav-links');
  if (toggle && links) {
    toggle.addEventListener('click', () => links.classList.toggle('open'));
  }
}

// ═══════════════════════════════════════════════════════════════
//  PAGE: INDEX (homepage)
// ═══════════════════════════════════════════════════════════════
async function initHomepage() {
  setActive(document.querySelector('.nav-link-home'));
  const papers = await fetchDatabase();
  State.papers = papers;

  // Stats
  const totalPapers = papers.length;
  const allAuthors = [...new Set(papers.flatMap(p => p.authors))];
  const allTopics = [...new Set(papers.map(p => p.topic).filter(Boolean))];
  const years = papers.map(p => p.year).filter(Boolean);

  setElText('stat-papers', totalPapers);
  setElText('stat-authors', allAuthors.length);
  setElText('stat-topics', allTopics.length);
  setElText('stat-years', years.length ? `${Math.min(...years)}–${Math.max(...years)}` : '—');

  // Latest papers
  const latest = [...papers].sort((a, b) => b.year - a.year).slice(0, 5);
  const grid = document.getElementById('latest-papers');
  if (grid) {
    if (latest.length === 0) {
      grid.innerHTML = '<div class="no-results">No papers yet.</div>';
    } else {
      grid.innerHTML = latest.map(paperCardHTML).join('');
    }
  }

  // Topics
  const topicsGrid = document.getElementById('topics-grid');
  if (topicsGrid) {
    const topicCounts = {};
    papers.forEach(p => { if (p.topic) topicCounts[p.topic] = (topicCounts[p.topic] || 0) + 1; });
    topicsGrid.innerHTML = Object.entries(topicCounts).map(([t, c]) =>
      `<div class="topic-card" onclick="window.location='papers.html?topic=${encodeURIComponent(t)}'">
        <div class="topic-card-name">${escHtml(t)}</div>
        <div class="topic-card-count">${c} paper${c !== 1 ? 's' : ''}</div>
      </div>`
    ).join('') || '<p style="color:var(--ink-muted);font-size:.88rem;">No topics yet.</p>';
  }
}

function setElText(id, val) {
  const el = document.getElementById(id);
  if (el) el.textContent = val;
}

// ═══════════════════════════════════════════════════════════════
//  PAGE: PAPERS (browse/search)
// ═══════════════════════════════════════════════════════════════
async function initPapersPage() {
  setActive(document.querySelector('.nav-link-papers'));
  State.papers = await fetchDatabase();

  // Pre-fill filters from URL
  const topicParam = getURLParam('topic');
  if (topicParam) {
    State.filters.topic = topicParam;
    const sel = document.getElementById('filter-topic');
    if (sel) sel.value = topicParam;
  }

  buildFilterOptions();
  applySearch();
  bindSearchEvents();
}

function buildFilterOptions() {
  const years = getUniqueValues(State.papers, 'year').sort((a, b) => b - a);
  const topics = getUniqueValues(State.papers, 'topic');
  const licenses = getUniqueValues(State.papers, 'license');

  fillSelect('filter-year', years, 'All Years');
  fillSelect('filter-topic', topics, 'All Topics');
  fillSelect('filter-license', licenses, 'All Licenses');
}

function fillSelect(id, values, placeholder) {
  const sel = document.getElementById(id);
  if (!sel) return;
  const currentVal = sel.value;
  sel.innerHTML = `<option value="">${placeholder}</option>` +
    values.map(v => `<option value="${escHtml(v)}">${escHtml(v)}</option>`).join('');
  if (currentVal) sel.value = currentVal;
}

function applySearch() {
  State.filtered = searchAndFilter(State.papers, State.query, State.filters);
  State.currentPage = 1;
  renderPapersList();
}

function renderPapersList() {
  const container = document.getElementById('papers-list');
  const countEl = document.getElementById('results-count');
  if (!container) return;

  const total = State.filtered.length;
  if (countEl) countEl.textContent = `${total} paper${total !== 1 ? 's' : ''}`;

  if (total === 0) {
    container.innerHTML = `<div class="no-results">No papers found matching your search.</div>`;
    return;
  }

  const start = (State.currentPage - 1) * CONFIG.PAPERS_PER_PAGE;
  const page = State.filtered.slice(start, start + CONFIG.PAPERS_PER_PAGE);
  container.innerHTML = `<div class="papers-grid">${page.map(paperCardHTML).join('')}</div>`;

  // Pagination
  renderPagination(total);
}

function renderPagination(total) {
  const pages = Math.ceil(total / CONFIG.PAPERS_PER_PAGE);
  const el = document.getElementById('pagination');
  if (!el) return;
  if (pages <= 1) { el.innerHTML = ''; return; }

  let html = '<div style="display:flex;gap:8px;justify-content:center;padding:24px 0;">';
  for (let i = 1; i <= pages; i++) {
    const active = i === State.currentPage;
    html += `<button onclick="goToPage(${i})" style="
      font-family:var(--font-mono);font-size:.75rem;padding:8px 14px;
      border-radius:var(--radius);border:1.5px solid ${active ? 'var(--accent)' : 'var(--border)'};
      background:${active ? 'var(--accent)' : 'transparent'};color:${active ? '#fff' : 'var(--ink-soft)'};
      cursor:pointer;transition:.2s;">${i}</button>`;
  }
  html += '</div>';
  el.innerHTML = html;
}

function goToPage(p) {
  State.currentPage = p;
  renderPapersList();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function bindSearchEvents() {
  const input = document.getElementById('search-input');
  if (input) {
    // Set from URL
    const q = getURLParam('q');
    if (q) { input.value = q; State.query = q; }
    input.addEventListener('input', debounce(e => { State.query = e.target.value; applySearch(); }, 300));
  }

  ['filter-year', 'filter-topic', 'filter-license'].forEach(id => {
    const sel = document.getElementById(id);
    if (sel) {
      sel.addEventListener('change', e => {
        const key = id.replace('filter-', '');
        State.filters[key] = e.target.value;
        applySearch();
      });
    }
  });
}

function debounce(fn, ms) {
  let t;
  return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), ms); };
}

// ═══════════════════════════════════════════════════════════════
//  PAGE: PAPER DETAIL
// ═══════════════════════════════════════════════════════════════
async function initPaperDetail() {
  const id = getURLParam('id');
  if (!id) { showDetailError('No paper ID specified.'); return; }

  const papers = await fetchDatabase();
  const paper = papers.find(p => p.id === id);

  if (!paper) { showDetailError('Paper not found.'); return; }

  document.title = `${paper.title} — IIRO Repository`;

  // Breadcrumb
  setElHtml('detail-breadcrumb', `
    <a href="index.html">Home</a>
    <span class="sep">/</span>
    <a href="papers.html">Papers</a>
    <span class="sep">/</span>
    <span>${escHtml(paper.title.substring(0, 60))}${paper.title.length > 60 ? '…' : ''}</span>
  `);

  // Title & authors
  setElHtml('detail-title', escHtml(paper.title));
  setElHtml('detail-authors', paper.authors.map((a, i) => {
    const orcid = paper.orcid && paper.orcid[i];
    return orcid
      ? `<strong><a href="https://orcid.org/${orcid}" target="_blank" rel="noopener" style="color:var(--teal)">${escHtml(a)}</a></strong>`
      : `<strong>${escHtml(a)}</strong>`;
  }).join(', '));
  if (paper.affiliations) {
    setElHtml('detail-affiliations', paper.affiliations.map(a => escHtml(a)).join(' · '));
  }

  // Badges
  const badges = document.getElementById('detail-badges');
  if (badges) {
    badges.innerHTML = `
      ${paper.year ? `<span class="paper-year">${paper.year}</span>` : ''}
      ${paper.topic ? `<span class="paper-topic">${escHtml(paper.topic)}</span>` : ''}
      ${paper.license ? `<span class="paper-license">${escHtml(paper.license)}</span>` : ''}
    `;
  }

  // Abstract
  setElHtml('detail-abstract', escHtml(paper.abstract || 'No abstract available.'));

  // Keywords
  const kwEl = document.getElementById('detail-keywords');
  if (kwEl && paper.keywords) {
    kwEl.innerHTML = paper.keywords.map(k => `<span class="keyword-tag">${escHtml(k)}</span>`).join('');
  }

  // Citation
  setElHtml('detail-citation', escHtml(paper.citation || generateCitation(paper)));

  // Sidebar metadata
  const meta = [
    ['Published', paper.year],
    ['DOI', paper.doi ? `<a href="https://doi.org/${paper.doi}" target="_blank">${escHtml(paper.doi)}</a>` : '—'],
    ['Topic', paper.topic || '—'],
    ['License', paper.license || '—'],
    ['Submitted', paper.submitted || '—'],
  ];
  const metaEl = document.getElementById('detail-meta');
  if (metaEl) {
    metaEl.innerHTML = meta.map(([k, v]) => `
      <div class="sidebar-meta-item">
        <span class="sidebar-meta-key">${k}</span>
        <span class="sidebar-meta-val">${v || '—'}</span>
      </div>`).join('');
  }

  // Download / links
  const dlBtn = document.getElementById('detail-download');
  if (dlBtn) {
    if (paper.pdf_link) {
      dlBtn.href = paper.pdf_link;
      dlBtn.target = '_blank';
    } else {
      dlBtn.style.opacity = '0.5';
      dlBtn.style.pointerEvents = 'none';
      dlBtn.textContent = '↓ PDF Not Available';
    }
  }

  const datasetBtn = document.getElementById('detail-dataset');
  if (datasetBtn) {
    if (paper.dataset_link) {
      datasetBtn.href = paper.dataset_link;
      datasetBtn.target = '_blank';
    } else {
      datasetBtn.style.display = 'none';
    }
  }

  const codeBtn = document.getElementById('detail-code');
  if (codeBtn) {
    if (paper.code_repository) {
      codeBtn.href = paper.code_repository;
      codeBtn.target = '_blank';
    } else {
      codeBtn.style.display = 'none';
    }
  }

  // BibTeX export
  const bibtexBtn = document.getElementById('copy-bibtex');
  if (bibtexBtn) {
    bibtexBtn.addEventListener('click', () => {
      const bib = generateBibTeX(paper);
      navigator.clipboard.writeText(bib).then(() => {
        bibtexBtn.textContent = '✓ Copied!';
        setTimeout(() => bibtexBtn.textContent = 'Export BibTeX', 2000);
      });
    });
  }

  // Related papers (same topic)
  const related = papers.filter(p => p.id !== paper.id && p.topic === paper.topic).slice(0, 3);
  const relEl = document.getElementById('related-papers');
  if (relEl) {
    relEl.innerHTML = related.length
      ? related.map(p => `
          <a href="paper.html?id=${p.id}" style="display:block;padding:10px 0;border-bottom:1px solid var(--border);color:inherit;text-decoration:none;">
            <div style="font-family:var(--font-serif);font-size:.88rem;font-weight:600;color:var(--ink);line-height:1.4;margin-bottom:3px;">${escHtml(p.title)}</div>
            <div style="font-family:var(--font-mono);font-size:.68rem;color:var(--ink-muted);">${p.authors[0]} · ${p.year}</div>
          </a>`).join('')
      : '<p style="font-size:.82rem;color:var(--ink-muted);">No related papers found.</p>';
  }
}

function generateCitation(paper) {
  if (paper.citation) return paper.citation;
  const authors = paper.authors.join(', ');
  const doi = paper.doi ? ` https://doi.org/${paper.doi}` : '';
  return `${authors} (${paper.year}). ${paper.title}. IIRO Research Repository.${doi}`;
}

function generateBibTeX(paper) {
  const key = (paper.authors[0] || 'unknown').split(' ').pop().toLowerCase() + paper.year;
  const authors = paper.authors.join(' and ');
  return `@article{${key},
  title     = {${paper.title}},
  author    = {${authors}},
  year      = {${paper.year}},
  journal   = {IIRO Research Repository},
  doi       = {${paper.doi || ''}},
  url       = {https://iiro.in/paper.html?id=${paper.id}},
  note      = {License: ${paper.license || 'N/A'}}
}`;
}

function showDetailError(msg) {
  const main = document.getElementById('paper-detail-main');
  if (main) main.innerHTML = `<div class="empty-state"><h3>Paper Not Found</h3><p>${msg}</p><a href="papers.html" class="btn btn-primary mt-4">Browse All Papers</a></div>`;
}

function setElHtml(id, html) {
  const el = document.getElementById(id);
  if (el) el.innerHTML = html;
}

// ═══════════════════════════════════════════════════════════════
//  PAGE: SUBMIT
// ═══════════════════════════════════════════════════════════════
function initSubmitPage() {
  setActive(document.querySelector('.nav-link-submit'));
  const form = document.getElementById('submit-form');
  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = form.querySelector('.form-submit-btn');
    btn.disabled = true;
    btn.textContent = 'Preparing submission…';

    const data = collectFormData(form);
    const issueBody = buildIssueBody(data);
    const title = `[Submission] ${data.title || 'Untitled Paper'} — ${data.year || ''}`;
    const encoded = encodeURIComponent(issueBody);
    const titleEncoded = encodeURIComponent(title);
    const issueUrl = `${CONFIG.GITHUB_ISSUES_URL}?title=${titleEncoded}&body=${encoded}&labels=submission`;

    // Open GitHub issue
    window.open(issueUrl, '_blank');

    // Show success
    form.style.display = 'none';
    const success = document.getElementById('submit-success');
    if (success) success.style.display = 'block';
  });
}

function collectFormData(form) {
  const fd = new FormData(form);
  const data = {};
  fd.forEach((v, k) => { data[k] = v; });
  return data;
}

function buildIssueBody(d) {
  return `## Paper Submission

**Title:** ${d.title || '—'}
**Year:** ${d.year || '—'}
**Topic:** ${d.topic || '—'}

### Authors
${d.authors || '—'}

### Affiliations
${d.affiliations || '—'}

### Abstract
${d.abstract || '—'}

### Keywords
${d.keywords || '—'}

### Links & Identifiers
- **DOI / Zenodo:** ${d.doi || '—'}
- **PDF Link:** ${d.pdf_link || '—'}
- **Dataset Link:** ${d.dataset_link || '—'}
- **Code Repository:** ${d.code_repository || '—'}
- **ORCID(s):** ${d.orcid || '—'}

### License
${d.license || '—'}

### Submitter Contact
${d.contact_email || '—'}

### Additional Notes
${d.notes || '—'}

---
*Submitted via iiro.in submission form*`;
}

// ═══════════════════════════════════════════════════════════════
//  ROUTER — detect which page and init
// ═══════════════════════════════════════════════════════════════
document.addEventListener('DOMContentLoaded', () => {
  initNavToggle();

  const path = window.location.pathname;
  const page = path.split('/').pop() || 'index.html';

  if (page === 'index.html' || page === '' || page === '/') {
    initHomepage();
  } else if (page === 'papers.html') {
    initPapersPage();
  } else if (page === 'paper.html') {
    initPaperDetail();
  } else if (page === 'submit.html') {
    initSubmitPage();
  }
});
