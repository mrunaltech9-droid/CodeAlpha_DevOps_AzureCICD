'use strict';

async function loadTelemetry() {
  const pill = document.getElementById('health-pill');
  try {
    const [healthRes, infoRes] = await Promise.all([
      fetch('/health'),
      fetch('/api/info')
    ]);
    const health = await healthRes.json();
    const info = await infoRes.json();

    pill.textContent = `Status: ${health.status.toUpperCase()}`;
    pill.classList.add('healthy');

    document.getElementById('meta-env').textContent = info.environment;
    document.getElementById('meta-version').textContent = info.version;
    document.getElementById('meta-build').textContent = info.buildId;
    document.getElementById('meta-uptime').textContent = `${health.uptimeSeconds}s`;
  } catch (err) {
    pill.textContent = 'Status: UNREACHABLE';
    pill.classList.remove('healthy');
    console.error('Telemetry load failed:', err);
  }
}

async function loadTasks() {
  const list = document.getElementById('task-list');
  const countEl = document.getElementById('task-count');
  const res = await fetch('/api/tasks');
  const data = await res.json();

  countEl.textContent = `${data.count} items`;
  list.innerHTML = '';

  data.items.forEach((item) => {
    const li = document.createElement('li');
    li.className = 'task-item';

    const infoDiv = document.createElement('div');
    const title = document.createElement('div');
    title.textContent = item.title;
    const meta = document.createElement('div');
    meta.className = 'task-meta';
    meta.textContent = `ID: ${item.id} • Owner: ${item.owner}`;
    infoDiv.append(title, meta);

    const select = document.createElement('select');
    select.className = 'status-select';
    select.setAttribute('aria-label', `Status for ${item.title}`);
    ['pending', 'in-progress', 'completed'].forEach((st) => {
      const opt = document.createElement('option');
      opt.value = st;
      opt.textContent = st;
      if (item.status === st) opt.selected = true;
      select.appendChild(opt);
    });

    select.addEventListener('change', async () => {
      await fetch(`/api/tasks/${encodeURIComponent(item.id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: select.value })
      });
      await loadTasks();
    });

    li.append(infoDiv, select);
    list.appendChild(li);
  });
}

document.getElementById('refresh-btn').addEventListener('click', loadTelemetry);

document.getElementById('task-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const titleEl = document.getElementById('task-title');
  const ownerEl = document.getElementById('task-owner');
  const feedbackEl = document.getElementById('form-feedback');

  const res = await fetch('/api/tasks', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      title: titleEl.value,
      owner: ownerEl.value || 'DevOps Engineer',
      status: 'pending'
    })
  });

  const payload = await res.json();
  if (!res.ok) {
    feedbackEl.textContent = payload.error || 'Failed to add checklist item.';
    return;
  }

  feedbackEl.textContent = `Added release gate "${payload.title}" (${payload.id}).`;
  titleEl.value = '';
  ownerEl.value = '';
  await loadTasks();
});

loadTelemetry();
loadTasks();
