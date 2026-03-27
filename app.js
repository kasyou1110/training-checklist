'use strict';

const STORAGE_KEY = 'training-checklist';

const DEFAULT_ITEMS = [
  { id: 1, text: 'ウォームアップ（10分）', done: false },
  { id: 2, text: 'ストレッチ', done: false },
  { id: 3, text: '有酸素運動（30分）', done: false },
  { id: 4, text: '筋力トレーニング', done: false },
  { id: 5, text: 'クールダウン（10分）', done: false },
  { id: 6, text: '水分補給', done: false },
];

let items = [];
let nextId = 100;
let deferredPrompt = null;

function loadItems() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const data = JSON.parse(saved);
      items = data.items || [];
      nextId = data.nextId || 100;
    } else {
      items = DEFAULT_ITEMS.map(i => ({ ...i }));
      nextId = 100;
    }
  } catch {
    items = DEFAULT_ITEMS.map(i => ({ ...i }));
    nextId = 100;
  }
}

function saveItems() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify({ items, nextId }));
}

function render() {
  const list = document.getElementById('checklist');
  const emptyState = document.getElementById('empty-state');
  const progressBar = document.getElementById('progress-bar');
  const progressText = document.getElementById('progress-text');

  list.innerHTML = '';

  if (items.length === 0) {
    emptyState.classList.add('visible');
  } else {
    emptyState.classList.remove('visible');
  }

  const done = items.filter(i => i.done).length;
  const total = items.length;
  const pct = total === 0 ? 0 : Math.round((done / total) * 100);

  progressBar.style.width = pct + '%';
  progressText.textContent = `${done} / ${total}`;

  items.forEach(item => {
    const li = document.createElement('li');
    li.className = 'checklist-item' + (item.done ? ' done' : '');
    li.dataset.id = item.id;

    const cb = document.createElement('input');
    cb.type = 'checkbox';
    cb.id = 'item-' + item.id;
    cb.checked = item.done;
    cb.addEventListener('change', () => toggleItem(item.id));

    const label = document.createElement('label');
    label.htmlFor = 'item-' + item.id;
    label.textContent = item.text;

    const delBtn = document.createElement('button');
    delBtn.className = 'delete-btn';
    delBtn.textContent = '✕';
    delBtn.title = '削除';
    delBtn.addEventListener('click', () => deleteItem(item.id));

    li.appendChild(cb);
    li.appendChild(label);
    li.appendChild(delBtn);
    list.appendChild(li);
  });
}

function toggleItem(id) {
  items = items.map(i => i.id === id ? { ...i, done: !i.done } : i);
  saveItems();
  render();
}

function deleteItem(id) {
  items = items.filter(i => i.id !== id);
  saveItems();
  render();
}

function addItem(text) {
  text = text.trim();
  if (!text) return;
  items.push({ id: nextId++, text, done: false });
  saveItems();
  render();
}

function resetAll() {
  if (!confirm('全てのチェックをリセットしますか？')) return;
  items = items.map(i => ({ ...i, done: false }));
  saveItems();
  render();
}

// Add form
document.getElementById('add-btn').addEventListener('click', () => {
  const input = document.getElementById('new-item-input');
  addItem(input.value);
  input.value = '';
  input.focus();
});

document.getElementById('new-item-input').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    const input = e.target;
    addItem(input.value);
    input.value = '';
  }
});

document.getElementById('reset-btn').addEventListener('click', resetAll);

// PWA install prompt
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredPrompt = e;
  document.getElementById('install-banner').classList.remove('hidden');
});

document.getElementById('install-btn').addEventListener('click', async () => {
  if (!deferredPrompt) return;
  deferredPrompt.prompt();
  const { outcome } = await deferredPrompt.userChoice;
  deferredPrompt = null;
  document.getElementById('install-banner').classList.add('hidden');
});

document.getElementById('dismiss-btn').addEventListener('click', () => {
  document.getElementById('install-banner').classList.add('hidden');
});

// Service Worker
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js').catch(console.error);
}

// Init
loadItems();
render();
