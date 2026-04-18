/**
 * NOVA CITIZEN — app.js
 * Handles: navigation routing, assistant chat, permit actions,
 * quick actions, notifications, and misc UI interactions.
 */

/* ============================================================
   1. PAGE ROUTING — Wire all nav links to their pages
   ============================================================ */

const PAGES = {
  dashboard: 'index.html',
  assistant: 'assistance.html',
  permits:   'permit.html',
  profile:   'profile.html',
};

/**
 * Reads the current filename and marks the matching nav item active.
 * Call once on DOMContentLoaded on every page.
 */
function initNavigation() {
  const current = window.location.pathname.split('/').pop() || 'dashboard.html';

  // Map filenames → nav keys
  const fileMap = {
    'dashboard.html':  'dashboard',
    'assistance.html': 'assistant',
    'permit.html':     'permits',
    'profile.html':    'profile',
  };

  const activeKey = fileMap[current] ?? 'dashboard';

  // ── Bottom nav links (mobile) ──────────────────────────────
  document.querySelectorAll('nav a, header nav a').forEach(link => {
    const text = link.querySelector('span:last-child')?.textContent.trim().toLowerCase();
    if (!text) return;

    const isActive = text === activeKey || text.startsWith(activeKey);

    if (isActive) {
      link.classList.add(
        'text-lime-400', 'bg-lime-400/10', 'rounded-lg',
        'shadow-[inset_0_0_8px_rgba(163,255,0,0.2)]'
      );
      link.classList.remove('text-stone-500', 'text-zinc-500', 'text-gray-500');
      const icon = link.querySelector('.material-symbols-outlined');
      if (icon) icon.style.fontVariationSettings = "'FILL' 1, 'wght' 400, 'GRAD' 0, 'opsz' 24";
    }

    // Attach navigation click
    const dest = PAGES[text?.split(' ')[0]];
    if (dest) {
      link.addEventListener('click', (e) => {
        e.preventDefault();
        navigateTo(dest);
      });
    }
  });

  // Desktop header nav links
  document.querySelectorAll('header nav a').forEach(link => {
    const text = link.textContent.trim().toLowerCase();
    const dest = PAGES[text];
    if (dest) {
      link.addEventListener('click', (e) => { e.preventDefault(); navigateTo(dest); });
    }
  });
}

function navigateTo(page) {
  window.location.href = page;
}


/* ============================================================
   2. ASSISTANT PAGE — Chat functionality
   ============================================================ */

function initAssistant() {
  if (!document.querySelector('input[placeholder="QUERY NOVA CORE..."]')) return;

  const input    = document.querySelector('input[placeholder="QUERY NOVA CORE..."]');
  const sendBtn  = document.querySelector('button .material-symbols-outlined[style*="FILL"]')?.closest('button');
  const chatArea = document.querySelector('main.pt-20');

  // Pre-canned AI responses
  const autoReplies = [
    "Accessing planetary records… Your request has been logged under Citizen X-042.",
    "Scanning administrative database. Please stand by while Nova Core processes your query.",
    "I have located the relevant protocol. Shall I initiate the standard verification sequence?",
    "Request acknowledged. Priority queue position: 3. Estimated processing time: 2 standard rotations.",
    "Cross-referencing with Sector 7 registry… No outstanding violations detected.",
  ];

  function sendMessage() {
    const text = input.value.trim();
    if (!text) return;

    appendUserMessage(text);
    input.value = '';

    // Simulate AI typing delay
    setTimeout(() => {
      const reply = autoReplies[Math.floor(Math.random() * autoReplies.length)];
      appendAIMessage(reply);
    }, 900);
  }

  function appendUserMessage(text) {
    const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const el = document.createElement('div');
    el.className = 'flex flex-col items-end gap-2 max-w-[85%] self-end';
    el.innerHTML = `
      <div class="bg-surface-container-highest px-6 py-4 rounded-xl rounded-tr-none border-r-2 border-primary/20">
        <p class="text-on-surface font-body">${escapeHTML(text)}</p>
      </div>
      <span class="font-label text-[9px] text-stone-600 tracking-widest uppercase">SENT • ${now}</span>`;
    chatArea.appendChild(el);
    el.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }

  function appendAIMessage(text) {
    const el = document.createElement('div');
    el.className = 'flex flex-col items-start gap-2 max-w-[85%]';
    el.innerHTML = `
      <div class="glass-panel px-6 py-4 rounded-xl rounded-tl-none border-l-2 border-primary message-glow">
        <div class="flex items-center gap-2 mb-3">
          <span class="material-symbols-outlined text-primary text-sm" style="font-variation-settings:'FILL' 1;">verified</span>
          <span class="font-label text-[10px] text-primary font-bold tracking-widest uppercase">Verified Response</span>
        </div>
        <p class="text-on-surface font-body leading-relaxed">${escapeHTML(text)}</p>
      </div>
      <span class="font-label text-[9px] text-stone-600 tracking-widest uppercase">NOVA CORE • JUST NOW</span>`;
    chatArea.appendChild(el);
    el.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }

  // Send on button click
  sendBtn?.addEventListener('click', sendMessage);

  // Send on Enter key
  input?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') sendMessage();
  });

  // Quick-action chips
  document.querySelectorAll('.flex.gap-2.overflow-x-auto button').forEach(chip => {
    chip.addEventListener('click', () => {
      input.value = chip.textContent.trim();
      input.focus();
    });
  });

  // Conversation action chips ("Pay Priority Fee", "Upload Documents")
  document.querySelectorAll('button.rounded-full').forEach(chip => {
    chip.addEventListener('click', () => {
      const action = chip.textContent.trim();
      appendUserMessage(action);
      setTimeout(() => {
        appendAIMessage(`Processing: "${action}". Initiating secure transaction sequence. You will be redirected to the verification portal shortly.`);
      }, 800);
    });
  });

  // Mic button — visual feedback only (no Web Speech API required)
  const micBtn = document.querySelector('button .material-symbols-outlined[textContent="mic"]')?.closest('button')
    ?? [...document.querySelectorAll('button')].find(b => b.querySelector('.material-symbols-outlined')?.textContent.trim() === 'mic');
  micBtn?.addEventListener('click', () => {
    showToast('Voice input is not available in this environment.');
  });
}


/* ============================================================
   3. PERMITS PAGE — Resolve, filter, new application
   ============================================================ */

function initPermits() {
  if (!document.querySelector('main .grid')) return;

  // "RESOLVE NOW" button
  const resolveBtn = document.querySelector('button.bg-primary-container');
  resolveBtn?.addEventListener('click', () => {
    showModal(
      'Resolve Permit NV-992-ALPHA',
      'Please upload your revised environmental impact report to proceed with the Atmospheric Extraction Permit.',
      [
        { label: 'Upload Document', primary: true, action: () => simulateUpload() },
        { label: 'Cancel', primary: false, action: () => closeModal() },
      ]
    );
  });

  // Active / Archive toggle
  const [activeBtn, archiveBtn] = document.querySelectorAll('header .flex.gap-2 button');
  activeBtn?.addEventListener('click', () => {
    setPermitFilter('active', activeBtn, archiveBtn);
  });
  archiveBtn?.addEventListener('click', () => {
    setPermitFilter('archive', archiveBtn, activeBtn);
  });

  // FAB — new application
  const fab = document.querySelector('button.fixed.bottom-28');
  fab?.addEventListener('click', () => {
    showModal(
      'New Permit Application',
      'Select the type of permit you wish to apply for.',
      [
        { label: 'Residential', primary: false, action: () => { closeModal(); showToast('Residential permit application started.'); } },
        { label: 'Research',    primary: false, action: () => { closeModal(); showToast('Research permit application started.'); } },
        { label: 'Transit',     primary: true,  action: () => { closeModal(); showToast('Transit permit application started.'); } },
      ]
    );
  });
}

function setPermitFilter(filter, activeEl, inactiveEl) {
  activeEl.classList.add('bg-surface-container-high', 'text-on-surface-variant');
  inactiveEl.classList.remove('bg-surface-container-high', 'text-on-surface-variant');
  showToast(`Showing ${filter} permits.`);
}

function simulateUpload() {
  closeModal();
  showToast('Upload portal opening… (demo mode)');
  // In production: trigger a real <input type="file"> or route to upload page
}


/* ============================================================
   4. DASHBOARD PAGE — Quick actions, bulletin cards
   ============================================================ */

function initDashboard() {
  // Only run on dashboard
  if (!document.querySelector('section .grid.grid-cols-2')) return;

  const quickActions = {
    'RENEW ID':     () => showToast('Redirecting to ID renewal portal…'),
    'APPLY PERMIT': () => navigateTo(PAGES.permits),
    'PAY LEVIES':   () => showToast('Opening secure payment gateway…'),
    'ASSISTANCE':   () => navigateTo(PAGES.assistant),
  };

  document.querySelectorAll('section .grid.grid-cols-2 button').forEach(btn => {
    const label = btn.querySelector('span.font-label')?.textContent.trim().toUpperCase();
    const handler = quickActions[label];
    if (handler) btn.addEventListener('click', handler);
  });

  // Bulletin cards — open a detail modal
  document.querySelectorAll('.group.cursor-pointer').forEach(card => {
    card.addEventListener('click', () => {
      const title = card.querySelector('h4')?.textContent.trim() ?? 'Bulletin';
      const cat   = card.querySelector('p.font-label')?.textContent.trim() ?? '';
      showModal(title, `Category: ${cat}\n\nFull bulletin details would be loaded from the planetary registry.`, [
        { label: 'Close', primary: false, action: closeModal },
      ]);
    });
  });

  // Compliance warning dismiss
  const warning = document.querySelector('.bg-error\\/10');
  if (warning) {
    const closeX = document.createElement('button');
    closeX.className = 'ml-auto text-error hover:text-on-surface transition-colors';
    closeX.innerHTML = '<span class="material-symbols-outlined text-sm">close</span>';
    closeX.addEventListener('click', () => warning.remove());
    warning.appendChild(closeX);
  }
}


/* ============================================================
   5. PROFILE PAGE — Settings links, logout
   ============================================================ */

function initProfile() {
  if (!document.querySelector('button .material-symbols-outlined[textContent="logout"]')
    && ![...document.querySelectorAll('button')].some(b => b.textContent.includes('TERMINATE SESSION'))) return;

  // Terminate session button
  const logoutBtn = [...document.querySelectorAll('button')].find(b =>
    b.textContent.trim().includes('TERMINATE SESSION')
  );
  logoutBtn?.addEventListener('click', () => {
    showModal(
      'Terminate Session',
      'Are you sure you want to de-authenticate? All active processes will be suspended.',
      [
        { label: 'Confirm', primary: true, action: () => { closeModal(); showToast('Session terminated. Redirecting…'); setTimeout(() => navigateTo(PAGES.dashboard), 1500); } },
        { label: 'Cancel',  primary: false, action: closeModal },
      ]
    );
  });

  // Protocol nav links — stub handlers
  document.querySelectorAll('aside nav a').forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const label = link.querySelector('span.text-sm')?.textContent.trim();
      showToast(`Opening: ${label}`);
    });
  });

  // Transaction logs button
  const txBtn = [...document.querySelectorAll('button')].find(b =>
    b.textContent.trim() === 'TRANSACTION LOGS'
  );
  txBtn?.addEventListener('click', () => showToast('Loading transaction history…'));
}


/* ============================================================
   6. SETTINGS BUTTON — All pages
   ============================================================ */

function initSettings() {
  document.querySelectorAll('button .material-symbols-outlined').forEach(icon => {
    if (icon.textContent.trim() === 'settings') {
      icon.closest('button').addEventListener('click', () => {
        showModal(
          'System Settings',
          'Notification preferences, display calibration, and privacy protocols can be configured here.',
          [
            { label: 'Close', primary: false, action: closeModal },
          ]
        );
      });
    }
  });
}


/* ============================================================
   7. SHARED UI UTILITIES — Toast & Modal
   ============================================================ */

/** Lightweight toast notification */
function showToast(message, duration = 3000) {
  let container = document.getElementById('nova-toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'nova-toast-container';
    container.style.cssText = `
      position: fixed; bottom: 90px; left: 50%; transform: translateX(-50%);
      z-index: 9999; display: flex; flex-direction: column; align-items: center; gap: 8px;
      pointer-events: none;`;
    document.body.appendChild(container);
  }

  const toast = document.createElement('div');
  toast.style.cssText = `
    background: #1f1f22; color: #f9f5f8; font-family: 'Space Grotesk', sans-serif;
    font-size: 11px; letter-spacing: 0.12em; text-transform: uppercase;
    border: 1px solid rgba(162,254,0,0.2); border-radius: 6px;
    padding: 10px 20px; box-shadow: 0 0 16px rgba(162,254,0,0.15);
    opacity: 0; transition: opacity 0.3s ease; pointer-events: none;`;
  toast.textContent = message;
  container.appendChild(toast);

  requestAnimationFrame(() => { toast.style.opacity = '1'; });
  setTimeout(() => {
    toast.style.opacity = '0';
    setTimeout(() => toast.remove(), 300);
  }, duration);
}

/** Simple modal dialog */
let _modalEl = null;

function showModal(title, body, buttons = []) {
  closeModal(); // close any existing

  const overlay = document.createElement('div');
  overlay.id = 'nova-modal';
  overlay.style.cssText = `
    position: fixed; inset: 0; background: rgba(0,0,0,0.7); backdrop-filter: blur(6px);
    z-index: 10000; display: flex; align-items: center; justify-content: center; padding: 24px;`;

  const panel = document.createElement('div');
  panel.style.cssText = `
    background: #1f1f22; border: 1px solid rgba(162,254,0,0.15); border-radius: 8px;
    padding: 32px; max-width: 480px; width: 100%;
    box-shadow: 0 0 40px rgba(162,254,0,0.1); font-family: 'Manrope', sans-serif;`;

  const h = document.createElement('h2');
  h.style.cssText = `font-family: 'Space Grotesk', sans-serif; font-size: 20px; font-weight: 700;
    color: #f9f5f8; margin-bottom: 12px; letter-spacing: -0.02em;`;
  h.textContent = title;

  const p = document.createElement('p');
  p.style.cssText = `font-size: 13px; color: #adaaad; line-height: 1.7; white-space: pre-line; margin-bottom: 24px;`;
  p.textContent = body;

  const btnRow = document.createElement('div');
  btnRow.style.cssText = `display: flex; gap: 12px; flex-wrap: wrap; justify-content: flex-end;`;

  buttons.forEach(({ label, primary, action }) => {
    const btn = document.createElement('button');
    btn.textContent = label;
    btn.style.cssText = primary
      ? `background: #a2fe00; color: #395d00; border: none; border-radius: 4px;
         padding: 10px 20px; font-family: 'Space Grotesk', sans-serif; font-size: 11px;
         font-weight: 700; letter-spacing: 0.12em; text-transform: uppercase; cursor: pointer;`
      : `background: transparent; color: #adaaad; border: 1px solid #48474a; border-radius: 4px;
         padding: 10px 20px; font-family: 'Space Grotesk', sans-serif; font-size: 11px;
         font-weight: 700; letter-spacing: 0.12em; text-transform: uppercase; cursor: pointer;`;
    btn.addEventListener('click', action);
    btnRow.appendChild(btn);
  });

  panel.append(h, p, btnRow);
  overlay.appendChild(panel);

  // Click outside to close
  overlay.addEventListener('click', (e) => { if (e.target === overlay) closeModal(); });

  document.body.appendChild(overlay);
  _modalEl = overlay;
}

function closeModal() {
  _modalEl?.remove();
  _modalEl = null;
}


/* ============================================================
   8. HELPERS
   ============================================================ */

function escapeHTML(str) {
  return str.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
            .replace(/"/g,'&quot;').replace(/'/g,'&#039;');
}


/* ============================================================
   9. BOOT — Run everything on DOM ready
   ============================================================ */

document.addEventListener('DOMContentLoaded', () => {
  initNavigation();
  initSettings();
  initDashboard();
  initAssistant();
  initPermits();
  initProfile();
});