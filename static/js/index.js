function clearSessionAndRedirect() {
  localStorage.clear();
  window.location.href = '/login';
}

function hasValidToken(tokenValue) {
  if (!tokenValue || typeof tokenValue !== 'string') return false;
  const parts = tokenValue.split('.');
  return parts.length === 3 && parts.every((part) => part.length > 0);
}

const token = localStorage.getItem('token');
const storedUser = JSON.parse(localStorage.getItem('usuario') || '{}');
let editingSalaId = null;
let editingProfessorId = null;

if (!token || !hasValidToken(token)) {
  clearSessionAndRedirect();
}

const isAdmin = ['ADM', 'ADMIN'].includes(String(storedUser.tipo_usuario || '').toUpperCase());

function showToast(msg, type = 'success', timeout = 4200) {
  const region = document.getElementById('toastRegion');
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.innerHTML = `<span></span><button type="button" class="toast-close" aria-label="Fechar aviso">×</button>`;
  el.querySelector('span').textContent = msg;
  region.appendChild(el);
  requestAnimationFrame(() => el.classList.add('show'));

  const remove = () => {
    el.classList.remove('show');
    setTimeout(() => el.remove(), 200);
  };
  const timer = setTimeout(remove, timeout);
  el.querySelector('.toast-close').addEventListener('click', () => {
    clearTimeout(timer);
    remove();
  });
}

function confirmAction(message, { confirmText = 'Excluir' } = {}) {
  return new Promise((resolve) => {
    const dialog = document.getElementById('confirmDialog');
    document.getElementById('confirmMessage').textContent = message;
    const okBtn = document.getElementById('confirmOk');
    const cancelBtn = document.getElementById('confirmCancel');
    okBtn.textContent = confirmText;

    function cleanup(result) {
      dialog.close();
      okBtn.removeEventListener('click', onOk);
      cancelBtn.removeEventListener('click', onCancel);
      dialog.removeEventListener('cancel', onCancel);
      resolve(result);
    }
    function onOk(event) { event.preventDefault(); cleanup(true); }
    function onCancel(event) { if (event) event.preventDefault(); cleanup(false); }

    okBtn.addEventListener('click', onOk);
    cancelBtn.addEventListener('click', onCancel);
    dialog.addEventListener('cancel', onCancel);
    dialog.showModal();
  });
}

function capitalizeWords(value) {
  return String(value || '').replace(/(^|[\s-])(\p{L})/gu, (_, prefix, letter) => `${prefix}${letter.toLocaleUpperCase('pt-BR')}`);
}

function formatDateBR(iso) {
  if (!iso) return '';
  try {
    const date = new Date(`${iso}T00:00:00`);
    const formatted = new Intl.DateTimeFormat('pt-BR', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' }).format(date);
    return formatted.replace('.', '').replace(/^(\w)/, (c) => c.toUpperCase());
  } catch (error) {
    return iso;
  }
}

function daysUntilLabel(iso) {
  if (!iso) return '';
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(`${iso}T00:00:00`);
  const diff = Math.round((target - today) / 86400000);
  if (diff < 0) return 'Data já passou';
  if (diff === 0) return 'É hoje';
  if (diff === 1) return 'Amanhã';
  if (diff <= 7) return `Em ${diff} dias`;
  return `Em ${Math.round(diff / 7)} semanas`;
}

const sections = {
  dashboard: document.getElementById('dashboard'),
  salas: document.getElementById('salas'),
  professores: document.getElementById('professores'),
  equipes: document.getElementById('equipes'),
  escalas: document.getElementById('escalas'),
  meuPerfil: document.getElementById('meuPerfil')
};

const titleMap = {
  dashboard: ['Painel', 'Resumo do sistema'],
  salas: ['Salas', 'Cada sala tem seu próprio livro e sequência de lições.'],
  professores: ['Professores', 'Cadastre quem ensina, em qual sala e equipe.'],
  equipes: ['Equipes', 'Organize os revezamentos por sala.'],
  escalas: ['Escalas', 'Planeje escalas semanais e mensais.'],
  meuPerfil: ['Minha escala', 'Seu próximo compromisso no ministério infantil.']
};

const pageActionButtons = document.querySelectorAll('[data-page-action]');

document.getElementById('userName').textContent = storedUser.nome || 'Usuário';
document.getElementById('userRole').textContent = isAdmin ? 'Administrador' : 'Professor(a)';
document.getElementById('userInitials').textContent = (storedUser.nome || 'U').split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase();

const sidebarEl = document.getElementById('sidebar');
const scrimEl = document.getElementById('scrim');
const menuToggle = document.getElementById('menuToggle');

let defaultSection = 'dashboard';

if (!isAdmin) {
  ['dashboard', 'salas', 'professores', 'equipes', 'escalas'].forEach((key) => {
    const btn = document.querySelector(`[data-section="${key}"]`);
    if (btn) btn.style.display = 'none';
  });
  document.getElementById('meuPerfilNavLabel').textContent = 'Minha escala';
  defaultSection = 'meuPerfil';
}

function activateSection(section) {
  Object.entries(sections).forEach(([key, el]) => el && el.classList.toggle('active', key === section));
  document.querySelectorAll('.nav-btn').forEach((nav) => nav.classList.toggle('active', nav.dataset.section === section));
  if (titleMap[section]) {
    document.getElementById('pageTitle').textContent = titleMap[section][0];
    document.getElementById('pageSubtitle').textContent = titleMap[section][1];
  }
  pageActionButtons.forEach((button) => {
    button.hidden = button.dataset.pageAction !== section;
  });
  if (typeof closeSidebar === 'function') {
    closeSidebar();
  }
}

activateSection(defaultSection);

document.querySelectorAll('.nav-btn').forEach((button) => {
  button.addEventListener('click', function () {
    if (this.id === 'logoutBtn') {
      localStorage.clear();
      window.location.href = '/login';
      return;
    }
    activateSection(this.dataset.section);
  });
});

function openSidebar() {
  if (!sidebarEl || !scrimEl || !menuToggle) return;
  sidebarEl.classList.add('open');
  scrimEl.classList.add('show');
  menuToggle.setAttribute('aria-expanded', 'true');
}
function closeSidebar() {
  if (!sidebarEl || !scrimEl || !menuToggle) return;
  sidebarEl.classList.remove('open');
  scrimEl.classList.remove('show');
  menuToggle.setAttribute('aria-expanded', 'false');
}
if (menuToggle) {
  menuToggle.addEventListener('click', () => {
    sidebarEl.classList.contains('open') ? closeSidebar() : openSidebar();
  });
}
if (scrimEl) {
  scrimEl.addEventListener('click', closeSidebar);
}

async function apiFetch(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: {
      ...(options.headers || {}),
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json'
    }
  });

  const contentType = response.headers.get('content-type') || '';
  const body = contentType.includes('application/json') ? await response.json() : await response.text();

  if (!response.ok) {
    const message = typeof body === 'string' ? body : (body.detail || 'Erro na requisição.');
    if (response.status === 401) {
      clearSessionAndRedirect();
    }
    throw new Error(message);
  }

  return body;
}

function emptyState(title, description, ctaId, ctaLabel) {
  return `
    <div class="empty-state">
      <strong>${title}</strong>
      <p>${description}</p>
      ${ctaId ? `<button type="button" class="btn-success" data-empty-cta="${ctaId}">${ctaLabel}</button>` : ''}
    </div>
  `;
}

function bindEmptyCta(container) {
  container.querySelectorAll('[data-empty-cta]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = document.getElementById(btn.dataset.emptyCta);
      if (target) target.click();
    });
  });
}

async function loadDashboard() {
  if (!isAdmin) return;
  try {
    const [salas, professores, equipes, escalas] = await Promise.all([
      apiFetch('/salas'),
      apiFetch('/professores'),
      apiFetch('/equipes'),
      apiFetch('/escalas')
    ]);

    const equipeMap = Object.fromEntries(equipes.map((equipe) => [equipe.id, equipe]));
    const salaMap = Object.fromEntries(salas.map((sala) => [sala.id, sala]));
    const professorMap = Object.fromEntries(professores.map((prof) => [prof.id, prof]));

    document.getElementById('totalSalas').textContent = salas.length;
    document.getElementById('totalProfessores').textContent = professores.length;
    document.getElementById('totalEquipes').textContent = equipes.length;
    document.getElementById('totalEscalas').textContent = escalas.length;

    const hoje = new Date();
    hoje.setHours(0, 0, 0, 0);
    const futuras = escalas
      .filter((item) => new Date(`${item.data_domingo}T00:00:00`) >= hoje)
      .slice(0, 5);

    const container = document.getElementById('dashboardEscalas');
    if (!futuras.length) {
      container.innerHTML = emptyState(
        'Nenhum domingo à frente na escala',
        'Cadastre uma escala ou gere o mês inteiro na aba Escalas.',
        'newEscalaBtnLink',
        'Ir para Escalas'
      );
      return;
    }

    const membrosPorEquipe = {};
    await Promise.all(
      [...new Set(futuras.map((item) => item.equipe_id).filter(Boolean))].map(async (equipeId) => {
        membrosPorEquipe[equipeId] = await apiFetch(`/equipes/${equipeId}/membros`);
      })
    );

    container.innerHTML = futuras.map((item) => {
      const equipe = equipeMap[item.equipe_id] || null;
      const sala = salaMap[item.sala_id];
      const membros = equipe ? (membrosPorEquipe[equipe.id] || []) : [];
      const responsaveis = membros.length
        ? membros.map((m) => professorMap[m.professor_id]?.nome || 'Professor').join(' e ')
        : 'Sem responsável definido';

      return `
        <div class="card">
          <div><strong>${formatDateBR(item.data_domingo)}</strong> · <span class="muted">${daysUntilLabel(item.data_domingo)}</span></div>
          <div class="muted">Sala: <span class="proper-name">${sala?.nome || item.sala_id}</span> · Lição ${item.numero_licao}</div>
          <div class="muted">Equipe: <span class="proper-name">${equipe?.nome || 'Equipe'}</span> — <span class="proper-name">${responsaveis}</span></div>
        </div>
      `;
    }).join('');
  } catch (error) {
    document.getElementById('dashboardEscalas').innerHTML = `<p class="muted">${error.message}</p>`;
  }
}

document.addEventListener('click', (event) => {
  if (event.target.closest('[data-empty-cta="newEscalaBtnLink"]')) {
    activateSection('escalas');
  }
});

function setSalaFormMode(isEditing) {
  const form = document.getElementById('salaForm');
  const submitButton = form.querySelector('button[type="submit"]');
  if (!form || !submitButton) return;
  submitButton.textContent = isEditing ? 'Salvar alterações' : 'Salvar sala';
}

function openSalaFormForEdit(sala) {
  editingSalaId = sala.id;
  const form = document.getElementById('salaForm');
  if (!form) return;

  setSalaFormMode(true);
  form.classList.remove('hidden');
  const fieldMap = {
    nome: sala.nome,
    livro_nome: sala.livro_nome,
    licao_inicial: sala.licao_inicial,
    licao_limit: sala.licao_limit,
    licao_atual: sala.licao_atual
  };

  Object.entries(fieldMap).forEach(([name, value]) => {
    const input = form.querySelector(`[name="${name}"]`);
    if (input) input.value = value ?? '';
  });

  form.querySelector('[name="nome"]').focus();
}

async function loadSalas() {
  try {
    const salas = await apiFetch('/salas');
    const table = document.getElementById('salasTable');
    table.innerHTML = salas.length
      ? `
        <div class="sala-grid">
          ${salas.map((sala) => `
            <article class="sala-card">
              <div class="sala-card-header">
                <h4 class="proper-name">${sala.nome}</h4>
                <span class="sala-badge">${sala.licao_atual}/${sala.licao_limit}</span>
              </div>

              <div class="sala-meta">
                <div>
                  <span class="meta-label">Livro</span>
                  <strong class="proper-name">${sala.livro_nome}</strong>
                </div>
                <div>
                  <span class="meta-label">Lição</span>
                  <strong>${sala.licao_atual}/${sala.licao_limit}</strong>
                </div>
              </div>

              <div class="actions">
                <button class="btn" data-edit-sala="${sala.id}">Editar</button>
                <button class="btn-danger" data-delete-sala="${sala.id}">Excluir</button>
              </div>
            </article>
          `).join('')}
        </div>
      `
      : emptyState('Nenhuma sala cadastrada', 'Crie a primeira sala para começar a organizar o ministério.', 'newSalaBtn', 'Criar sala');

    bindEmptyCta(table);

    table.querySelectorAll('[data-edit-sala]').forEach((button) => {
      button.addEventListener('click', () => {
        const sala = salas.find((item) => String(item.id) === String(button.dataset.editSala));
        if (sala) openSalaFormForEdit(sala);
      });
    });

    table.querySelectorAll('[data-delete-sala]').forEach((button) => {
      button.addEventListener('click', async () => {
        const ok = await confirmAction('Excluir esta sala? Professores e equipes vinculados podem ser afetados.');
        if (!ok) return;
        try {
          await apiFetch(`/salas/${button.dataset.deleteSala}`, { method: 'DELETE' });
          showToast('Sala excluída.', 'success');
          loadSalas();
          loadDashboard();
        } catch (error) {
          showToast(error.message, 'error');
        }
      });
    });
  } catch (error) {
    document.getElementById('salasTable').innerHTML = `<p class="muted">${error.message}</p>`;
  }
}

document.getElementById('newSalaBtn').addEventListener('click', () => {
  editingSalaId = null;
  const form = document.getElementById('salaForm');
  form.reset();
  setSalaFormMode(false);
  form.classList.remove('hidden');
  form.querySelector('[name="nome"]').focus();
});

document.getElementById('cancelSalaBtn').addEventListener('click', () => {
  editingSalaId = null;
  const form = document.getElementById('salaForm');
  form.reset();
  setSalaFormMode(false);
  form.classList.add('hidden');
});

document.getElementById('salaForm').addEventListener('submit', async (event) => {
  event.preventDefault();
  const formData = Object.fromEntries(new FormData(event.target).entries());
  const submitButton = event.target.querySelector('button[type="submit"]');
  submitButton.disabled = true;

  try {
    const payload = {
      nome: formData.nome,
      livro_nome: formData.livro_nome,
      licao_inicial: Number(formData.licao_inicial),
      licao_limit: Number(formData.licao_limit),
      licao_atual: Number(formData.licao_atual)
    };

    if (editingSalaId) {
      await apiFetch(`/salas/${editingSalaId}`, { method: 'PUT', body: JSON.stringify(payload) });
      showToast('Sala atualizada com sucesso.', 'success');
    } else {
      await apiFetch('/salas', { method: 'POST', body: JSON.stringify(payload) });
      showToast('Sala criada com sucesso.', 'success');
    }

    event.target.reset();
    event.target.classList.add('hidden');
    editingSalaId = null;
    setSalaFormMode(false);
    loadSalas();
    loadDashboard();
    populateSelects();
  } catch (error) {
    showToast(error.message, 'error');
  } finally {
    submitButton.disabled = false;
  }
});

async function getProfessorEquipeIds(professorId) {
  const equipes = await apiFetch('/equipes');
  const ids = [];
  for (const equipe of equipes) {
    const membros = await apiFetch(`/equipes/${equipe.id}/membros`);
    if (membros.some((membro) => Number(membro.professor_id) === Number(professorId))) {
      ids.push(equipe.id);
    }
  }
  return ids;
}

function setProfessorFormMode(isEditing) {
  const form = document.getElementById('professorForm');
  const submitButton = form.querySelector('button[type="submit"]');
  const passwordField = form.querySelector('[data-password-field]');
  if (!form || !submitButton) return;

  submitButton.textContent = isEditing ? 'Salvar alterações' : 'Salvar professor';
  if (passwordField) {
    const passwordInput = passwordField.querySelector('input');
    const hint = passwordField.querySelector('[data-password-hint]');
    if (isEditing) {
      passwordInput.required = false;
      passwordInput.placeholder = 'Deixe em branco para manter';
      if (hint) hint.textContent = 'Preencha só se quiser trocar a senha atual.';
    } else {
      passwordInput.required = true;
      passwordInput.placeholder = 'Senha';
      if (hint) hint.textContent = '';
    }
  }
}

function openProfessorFormForEdit(professor) {
  editingProfessorId = professor.id;
  const form = document.getElementById('professorForm');
  if (!form) return;

  setProfessorFormMode(true);
  form.classList.remove('hidden');
  form.querySelector('[name="nome"]').value = professor.nome || '';
  form.querySelector('[name="email"]').value = professor.email || '';
  form.querySelector('[name="telefone"]').value = professor.telefone || '';
  form.querySelector('[name="sala_id"]').value = professor.sala_id || '';
  form.querySelector('[name="ativo"]').value = String(Boolean(professor.ativo));
  form.querySelector('[name="password"]').value = '';

  const equipeSelect = form.querySelector('[name="equipe_id"]');
  const equipes = window.allEquipes || [];
  equipeSelect.innerHTML = '<option value="">Sem equipe</option>' + equipes.map((equipe) => `<option value="${equipe.id}">${equipe.nome}</option>`).join('');

  getProfessorEquipeIds(professor.id).then((ids) => {
    equipeSelect.value = ids.length ? String(ids[0]) : '';
  }).catch(() => {
    equipeSelect.value = '';
  });

  form.querySelector('[name="nome"]').focus();
}

async function loadProfessores() {
  try {
    const professores = await apiFetch('/professores');
    const table = document.getElementById('professoresTable');
    table.innerHTML = professores.length
      ? `
        <table>
          <thead>
            <tr><th>Nome</th><th>E-mail</th><th>Telefone</th><th>Status</th><th>Ações</th></tr>
          </thead>
          <tbody>
            ${professores.map((prof) => `
              <tr>
                <td data-label="Nome" class="proper-name">${prof.nome}</td>
                <td data-label="E-mail">${prof.email}</td>
                <td data-label="Telefone">${prof.telefone || '—'}</td>
                <td data-label="Status"><span class="chip ${prof.ativo ? 'on' : 'off'}">${prof.ativo ? 'Ativo' : 'Inativo'}</span></td>
                <td data-label="Ações" class="actions action-cell">
                  <details class="row-action-menu">
                    <summary aria-label="Ações do professor">
                      <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="19" cy="12" r="1.7"/></svg>
                    </summary>
                    <div class="row-action-options">
                      <button type="button" class="row-menu-item" data-edit-professor="${prof.id}">Editar</button>
                      <button type="button" class="row-menu-item" data-toggle-professor="${prof.id}" data-active="${prof.ativo}">${prof.ativo ? 'Inativar' : 'Ativar'}</button>
                      <button type="button" class="row-menu-item danger" data-delete-professor="${prof.id}">Excluir</button>
                    </div>
                  </details>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      `
      : emptyState('Nenhum professor cadastrado', 'Cadastre o primeiro professor para começar a montar as equipes.', 'newProfessorBtn', 'Cadastrar professor');

    bindEmptyCta(table);

    table.querySelectorAll('[data-edit-professor]').forEach((button) => {
      button.addEventListener('click', () => {
        const professor = professores.find((item) => String(item.id) === String(button.dataset.editProfessor));
        button.closest('details')?.removeAttribute('open');
        if (professor) openProfessorFormForEdit(professor);
      });
    });

    table.querySelectorAll('[data-toggle-professor]').forEach((button) => {
      button.addEventListener('click', async () => {
        const id = button.dataset.toggleProfessor;
        const active = button.dataset.active === 'true';
        try {
          await apiFetch(`/professores/${id}/${active ? 'inativar' : 'ativar'}`, { method: 'PATCH' });
          showToast(active ? 'Professor inativado.' : 'Professor ativado.', 'success');
          loadProfessores();
        } catch (error) {
          showToast(error.message, 'error');
        }
      });
    });

    table.querySelectorAll('[data-delete-professor]').forEach((button) => {
      button.addEventListener('click', async () => {
        const ok = await confirmAction('Excluir este professor? Ele também será removido de qualquer equipe.');
        if (!ok) return;
        try {
          await apiFetch(`/professores/${button.dataset.deleteProfessor}`, { method: 'DELETE' });
          showToast('Professor excluído.', 'success');
          loadProfessores();
          loadDashboard();
        } catch (error) {
          showToast(error.message, 'error');
        }
      });
    });
  } catch (error) {
    document.getElementById('professoresTable').innerHTML = `<p class="muted">${error.message}</p>`;
  }
}

document.getElementById('newProfessorBtn').addEventListener('click', () => {
  editingProfessorId = null;
  const form = document.getElementById('professorForm');
  form.reset();
  setProfessorFormMode(false);
  form.classList.remove('hidden');
  form.querySelector('[name="nome"]').focus();
});

document.getElementById('cancelProfessorBtn').addEventListener('click', () => {
  editingProfessorId = null;
  const form = document.getElementById('professorForm');
  form.reset();
  setProfessorFormMode(false);
  form.classList.add('hidden');
});

async function syncProfessorEquipeAssignment(professorId, selectedEquipeId) {
  const equipes = await apiFetch('/equipes');
  const professorEquipes = [];

  for (const equipe of equipes) {
    const membros = await apiFetch(`/equipes/${equipe.id}/membros`);
    if (membros.some((membro) => Number(membro.professor_id) === Number(professorId))) {
      professorEquipes.push(equipe.id);
    }
  }

  const targetEquipeId = selectedEquipeId ? Number(selectedEquipeId) : null;

  for (const equipeId of professorEquipes) {
    if (targetEquipeId !== null && Number(equipeId) === targetEquipeId) continue;
    await apiFetch(`/equipes/${equipeId}/membros/${professorId}`, { method: 'DELETE' });
  }

  if (targetEquipeId !== null && !professorEquipes.includes(targetEquipeId)) {
    await apiFetch(`/equipes/${targetEquipeId}/membros`, {
      method: 'POST',
      body: JSON.stringify({ professor_id: Number(professorId) })
    });
  }
}

document.getElementById('professorForm').addEventListener('submit', async (event) => {
  event.preventDefault();
  const formData = Object.fromEntries(new FormData(event.target).entries());
  const submitButton = event.target.querySelector('button[type="submit"]');
  submitButton.disabled = true;

  const payload = {
    nome: formData.nome,
    email: formData.email,
    telefone: formData.telefone || null,
    sala_id: Number(formData.sala_id),
    ativo: formData.ativo === 'true'
  };

  try {
    if (!editingProfessorId) {
      payload.tipo_usuario = 'PROFESSOR';
      payload.password = formData.password;
      await apiFetch('/professores', { method: 'POST', body: JSON.stringify(payload) });
      showToast('Professor cadastrado com sucesso.', 'success');
    } else {
      const professorPayload = { ...payload };
      if (formData.password && formData.password.trim()) {
        professorPayload.password = formData.password;
      }

      await apiFetch(`/professores/${editingProfessorId}`, { method: 'PUT', body: JSON.stringify(professorPayload) });
      await syncProfessorEquipeAssignment(editingProfessorId, formData.equipe_id || null);
      showToast('Professor atualizado com sucesso.', 'success');
    }

    event.target.reset();
    event.target.classList.add('hidden');
    editingProfessorId = null;
    setProfessorFormMode(false);
    loadProfessores();
    loadDashboard();
    populateSelects();
  } catch (error) {
    showToast(error.message, 'error');
  } finally {
    submitButton.disabled = false;
  }
});

function openEquipeForm() {
  const form = document.getElementById('equipeForm');
  if (!form) return;
  form.classList.remove('hidden');
  const input = form.querySelector('[name="nome"]');
  if (input) input.focus();
}

document.getElementById('newEquipeBtn').addEventListener('click', openEquipeForm);
document.getElementById('cancelEquipeBtn').addEventListener('click', () => document.getElementById('equipeForm').classList.add('hidden'));
document.getElementById('closeEquipeMembroPanel').addEventListener('click', closeEquipeAssignmentPanel);

document.getElementById('equipeMembroPanel').addEventListener('click', (event) => {
  if (event.target === event.currentTarget) closeEquipeAssignmentPanel();
});

document.getElementById('equipeForm').addEventListener('submit', async (event) => {
  event.preventDefault();
  const formData = Object.fromEntries(new FormData(event.target).entries());
  const submitButton = event.target.querySelector('button[type="submit"]');
  submitButton.disabled = true;

  try {
    await apiFetch('/equipes', { method: 'POST', body: JSON.stringify({ nome: formData.nome, sala_id: Number(formData.sala_id) }) });
    showToast('Equipe criada com sucesso.', 'success');
    event.target.reset();
    event.target.classList.add('hidden');
    loadEquipes();
    populateSelects();
  } catch (error) {
    showToast(error.message, 'error');
  } finally {
    submitButton.disabled = false;
  }
});

function openEquipeAssignmentPanel(equipeId = null) {
  const panel = document.getElementById('equipeMembroPanel');
  if (!panel) return;
  panel.classList.remove('hidden');
  panel.setAttribute('aria-hidden', 'false');

  const title = document.getElementById('equipeMembroTitle');
  const subtitle = document.getElementById('equipeMembroSubtitle');
  const equipeSelect = document.querySelector('select[name="equipe_id_membro"]');
  const selectedEquipe = equipeId ? (window.allEquipes || []).find((equipe) => String(equipe.id) === String(equipeId)) : null;

  if (title) {
    title.textContent = selectedEquipe ? `Adicionar professor à equipe ${capitalizeWords(selectedEquipe.nome)}` : 'Adicionar professor a uma equipe';
  }

  if (subtitle) {
    subtitle.textContent = selectedEquipe
      ? `O professor precisa pertencer à mesma sala da equipe ${capitalizeWords(selectedEquipe.nome)}.`
      : 'O professor precisa pertencer à mesma sala da equipe.';
  }

  if (equipeSelect) {
    equipeSelect.value = equipeId ? String(equipeId) : '';
  }
}

function closeEquipeAssignmentPanel() {
  const panel = document.getElementById('equipeMembroPanel');
  if (!panel) return;
  panel.classList.add('hidden');
  panel.setAttribute('aria-hidden', 'true');
}

function syncEquipeMembroFormState() {
  const form = document.getElementById('equipeMembroForm');
  if (!form) return;

  const equipeSelect = form.querySelector('select[name="equipe_id_membro"]');
  const professorSelect = form.querySelector('select[name="professor_id_membro"]');
  const submitButton = form.querySelector('button[type="submit"]');
  const hasEquipes = (window.allEquipes || []).length > 0;

  if (!hasEquipes) {
    equipeSelect.innerHTML = '<option value="">Cadastre uma equipe primeiro</option>';
    professorSelect.innerHTML = '<option value="">Selecione</option>' + (window.allProfessores || []).map((prof) => `<option value="${prof.id}">${prof.nome}</option>`).join('');
    form.style.display = 'none';
    if (submitButton) submitButton.disabled = true;
    return;
  }

  equipeSelect.innerHTML = '<option value="">Selecione</option>' + (window.allEquipes || []).map((equipe) => `<option value="${equipe.id}">${equipe.nome}</option>`).join('');
  professorSelect.innerHTML = '<option value="">Selecione</option>' + (window.allProfessores || []).map((prof) => `<option value="${prof.id}">${prof.nome}</option>`).join('');
  form.style.display = 'block';
  if (submitButton) submitButton.disabled = false;
}

async function loadEquipes() {
  try {
    const [equipes, salas] = await Promise.all([apiFetch('/equipes'), apiFetch('/salas')]);
    window.allEquipes = equipes;
    const table = document.getElementById('equipesTable');

    if (!equipes.length) {
      table.innerHTML = emptyState('Nenhuma equipe cadastrada', 'Crie sua primeira equipe usando o botão no cabeçalho.', 'newEquipeBtn', 'Criar equipe');
      bindEmptyCta(table);
      syncEquipeMembroFormState();
      return;
    }

    const cards = await Promise.all(equipes.map(async (equipe) => {
      const membros = await apiFetch(`/equipes/${equipe.id}/membros`);
      const chips = membros.length
        ? membros.map((membro) => `
            <span class="member-chip">
              <span class="proper-name">${membro.usuarios?.nome || 'Professor'}</span>
              <button type="button" data-remove-membro="${membro.professor_id}" data-equipe-id="${equipe.id}" aria-label="Remover ${capitalizeWords(membro.usuarios?.nome || 'professor')} da equipe">×</button>
            </span>
          `).join('')
        : '<span class="muted">Nenhum membro</span>';

      return `
        <article class="equipe-card" data-equipe-card="${equipe.id}">
          <div class="equipe-card-header">
            <h4 class="proper-name">${equipe.nome}</h4>
            <span class="equipe-room proper-name">${salas.find((s) => s.id === equipe.sala_id)?.nome || equipe.sala_id}</span>
          </div>

          <div class="equipe-members">${chips}</div>

          <div class="equipe-card-actions">
            <button class="btn-danger" data-delete-equipe="${equipe.id}">Excluir</button>
          </div>
        </article>
      `;
    }));

    table.innerHTML = `<div class="equipe-grid">${cards.join('')}</div>`;

    table.querySelectorAll('[data-equipe-card]').forEach((card) => {
      card.addEventListener('click', (event) => {
        if (event.target.closest('[data-delete-equipe]') || event.target.closest('[data-remove-membro]')) {
          return;
        }
        openEquipeAssignmentPanel(card.dataset.equipeCard);
      });
    });

    table.querySelectorAll('[data-delete-equipe]').forEach((button) => {
      button.addEventListener('click', async () => {
        const ok = await confirmAction('Excluir esta equipe? Os membros serão desvinculados dela.');
        if (!ok) return;
        try {
          await apiFetch(`/equipes/${button.dataset.deleteEquipe}`, { method: 'DELETE' });
          showToast('Equipe excluída.', 'success');
          loadEquipes();
          loadDashboard();
        } catch (error) {
          showToast(error.message, 'error');
        }
      });
    });

    table.querySelectorAll('[data-remove-membro]').forEach((button) => {
      button.addEventListener('click', async () => {
        const equipeId = button.dataset.equipeId;
        const professorId = button.dataset.removeMembro;
        const ok = await confirmAction('Remover este professor da equipe?');
        if (!ok) return;
        try {
          await apiFetch(`/equipes/${equipeId}/membros/${professorId}`, { method: 'DELETE' });
          showToast('Professor removido da equipe.', 'success');
          loadEquipes();
          loadEscalas();
          loadDashboard();
        } catch (error) {
          showToast(error.message, 'error');
        }
      });
    });

    syncEquipeMembroFormState();
  } catch (error) {
    document.getElementById('equipesTable').innerHTML = `<p class="muted">${error.message}</p>`;
  }
}

document.getElementById('equipeMembroForm').addEventListener('submit', async (event) => {
  event.preventDefault();
  const formData = Object.fromEntries(new FormData(event.target).entries());
  const statusBox = document.getElementById('equipeMembroStatus');
  const submitButton = event.target.querySelector('button[type="submit"]');
  submitButton.disabled = true;

  try {
    await apiFetch(`/equipes/${Number(formData.equipe_id_membro)}/membros`, {
      method: 'POST',
      body: JSON.stringify({ professor_id: Number(formData.professor_id_membro) })
    });
    statusBox.innerHTML = '';
    showToast('Professor adicionado à equipe.', 'success');
    event.target.reset();
    loadEquipes();
    loadDashboard();
    loadEscalas();
  } catch (error) {
    showToast(error.message, 'error');
  } finally {
    submitButton.disabled = false;
  }
});

document.getElementById('newEscalaBtn').addEventListener('click', () => document.getElementById('escalaForm').classList.toggle('hidden'));
document.getElementById('cancelEscalaBtn').addEventListener('click', () => document.getElementById('escalaForm').classList.add('hidden'));

document.getElementById('escalaForm').addEventListener('submit', async (event) => {
  event.preventDefault();
  const formData = Object.fromEntries(new FormData(event.target).entries());
  const submitButton = event.target.querySelector('button[type="submit"]');
  submitButton.disabled = true;

  try {
    await apiFetch('/escalas', {
      method: 'POST',
      body: JSON.stringify({
        data_domingo: formData.data_domingo,
        semana_numero: formData.semana_numero ? Number(formData.semana_numero) : null,
        sala_id: Number(formData.sala_id),
        equipe_id: Number(formData.equipe_id),
        numero_licao: Number(formData.numero_licao),
        observacao: formData.observacao || null
      })
    });
    showToast('Escala criada com sucesso.', 'success');
    event.target.reset();
    event.target.classList.add('hidden');
    loadEscalas();
    loadDashboard();
  } catch (error) {
    showToast(error.message, 'error');
  } finally {
    submitButton.disabled = false;
  }
});

document.getElementById('gerarEscalaMensalForm').addEventListener('submit', async (event) => {
  event.preventDefault();
  const formData = Object.fromEntries(new FormData(event.target).entries());
  const statusBox = document.getElementById('gerarEscalaMensalStatus');
  const submitButton = event.target.querySelector('button[type="submit"]');
  submitButton.disabled = true;

  const anoAtual = new Date().getFullYear();

  try {
    const result = await apiFetch('/escalas/gerar-mensal', {
      method: 'POST',
      body: JSON.stringify({ mes: Number(formData.mes), ano: anoAtual, sala_id: Number(formData.sala_id_mensal) })
    });

    statusBox.innerHTML = `<div class="card"><strong>${result.geradas} escala(s) geradas</strong><div class="muted">Referentes ao mês ${result.mes}/${result.ano}.</div></div>`;
    showToast(`${result.geradas} escala(s) gerada(s) para ${result.mes}/${result.ano}.`, 'success');

    event.target.reset();
    populateMonthSelect();
    loadEscalas();
    loadDashboard();
  } catch (error) {
    statusBox.innerHTML = '';
    showToast(error.message, 'error');
  } finally {
    submitButton.disabled = false;
  }
});

async function loadEscalas() {
  try {
    const [escalas, salas, equipes, professores] = await Promise.all([
      apiFetch('/escalas'),
      apiFetch('/salas'),
      apiFetch('/equipes'),
      apiFetch('/professores')
    ]);
    const professorMap = Object.fromEntries(professores.map((prof) => [prof.id, prof]));
    const table = document.getElementById('escalasTable');

    if (!escalas.length) {
      table.innerHTML = emptyState('Nenhuma escala cadastrada', 'Adicione uma escala manualmente ou gere o mês inteiro acima.', 'newEscalaBtn', 'Criar escala');
      bindEmptyCta(table);
      return;
    }

    const rows = await Promise.all(escalas.map(async (escala) => {
      const equipe = equipes.find((e) => e.id === (escala.equipe_id || escala.dupla_id));
      const membros = equipe ? await apiFetch(`/equipes/${equipe.id}/membros`) : [];
      const responsaveis = membros.map((m) => professorMap[m.professor_id]?.nome || 'Professor').join(' e ') || 'Sem membros';
      return `
        <tr>
          <td data-label="Domingo">${formatDateBR(escala.data_domingo)}</td>
          <td data-label="Sala" class="proper-name">${salas.find((s) => s.id === escala.sala_id)?.nome || escala.sala_id}</td>
          <td data-label="Equipe"><span class="proper-name">${equipe?.nome || escala.equipe_id || 'Equipe'}</span> (<span class="proper-name">${responsaveis}</span>)</td>
          <td data-label="Lição">${escala.numero_licao}</td>
          <td data-label="Ações" class="actions"><button class="btn-danger" data-delete-escala="${escala.id}">Excluir</button></td>
        </tr>
      `;
    }));

    table.innerHTML = `
      <table>
        <thead>
          <tr><th>Domingo</th><th>Sala</th><th>Equipe</th><th>Lição</th><th>Ações</th></tr>
        </thead>
        <tbody>${rows.join('')}</tbody>
      </table>
    `;

    table.querySelectorAll('[data-delete-escala]').forEach((button) => {
      button.addEventListener('click', async () => {
        const ok = await confirmAction('Excluir esta escala?');
        if (!ok) return;
        try {
          await apiFetch(`/escalas/${button.dataset.deleteEscala}`, { method: 'DELETE' });
          showToast('Escala excluída.', 'success');
          loadEscalas();
          loadDashboard();
        } catch (error) {
          showToast(error.message, 'error');
        }
      });
    });
  } catch (error) {
    document.getElementById('escalasTable').innerHTML = `<p class="muted">${error.message}</p>`;
  }
}

async function loadMinhaEscala() {
  if (isAdmin) {
    const content = document.getElementById('minhaEscalaCard');
    if (content) {
      content.innerHTML = '<div class="empty-state"><strong>Área do professor</strong><p>Esta visão é exibida somente para professores do ministério.</p></div>';
    }
    return;
  }

  const content = document.getElementById('minhaEscalaCard');
  try {
    const data = await apiFetch('/professor/minha-proxima-escala');

    if (!data.data_domingo) {
      content.innerHTML = emptyState('Nenhuma escala à frente', data.mensagem || 'Você não possui uma próxima escala cadastrada no momento.', null, '');
      return;
    }

    const date = new Date(`${data.data_domingo}T00:00:00`);
    const weekday = new Intl.DateTimeFormat('pt-BR', { weekday: 'short' }).format(date).replace('.', '');
    const day = new Intl.DateTimeFormat('pt-BR', { day: '2-digit' }).format(date);
    const month = new Intl.DateTimeFormat('pt-BR', { month: 'long' }).format(date);

    content.innerHTML = `
      <div class="ticket">
        <div class="ticket-date">
          <span class="weekday">${weekday}</span>
          <span class="ticket-day">${day}</span>
          <span class="month">${month}</span>
        </div>
        <div class="ticket-body">
          <span class="ticket-badge">${daysUntilLabel(data.data_domingo)}</span>
          <div class="ticket-grid">
            <div><span>Sala</span><strong>${data.sala || '—'}</strong></div>
            <div><span>Livro</span><strong>${data.livro || '—'}</strong></div>
            <div><span>Lição</span><strong>${data.numero_licao ?? '—'}</strong></div>
            <div><span>Equipe</span><strong>${data.equipe || '—'}</strong></div>
            <div><span>Com você</span><strong>${data.parceiro || 'Ninguém mais nesta equipe'}</strong></div>
          </div>
        </div>
      </div>
    `;
  } catch (error) {
    content.innerHTML = `<p class="muted">${error.message}</p>`;
  }
}

function populateMonthSelect() {
  const monthSelect = document.querySelector('select[name="mes"]');
  if (!monthSelect) return;

  const meses = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
  monthSelect.innerHTML = meses.map((nome, index) => `<option value="${index + 1}">${index + 1} - ${nome}</option>`).join('');
  monthSelect.value = new Date().getMonth() + 1;
}

async function populateSelects() {
  const [salas, professores, equipes] = await Promise.all([apiFetch('/salas'), apiFetch('/professores'), apiFetch('/equipes')]);
  window.allProfessores = professores;
  window.allEquipes = equipes;

  document.querySelectorAll('select[name="sala_id"]').forEach((select) => {
    select.innerHTML = '<option value="">Selecione</option>' + salas.map((sala) => `<option value="${sala.id}">${sala.nome}</option>`).join('');
  });

  const salaMensalSelect = document.querySelector('select[name="sala_id_mensal"]');
  if (salaMensalSelect) {
    salaMensalSelect.innerHTML = '<option value="">Selecione</option>' + salas.map((sala) => `<option value="${sala.id}">${sala.nome}</option>`).join('');
  }

  const equipeSelect = document.querySelector('#escalaForm select[name="equipe_id"]');
  if (equipeSelect) {
    equipeSelect.innerHTML = '<option value="">Selecione</option>' + equipes.map((equipe) => `<option value="${equipe.id}">${equipe.nome}</option>`).join('');
  }

  syncEquipeMembroFormState();

  const professorSalaSelect = document.querySelector('#professorForm select[name="sala_id"]');
  if (professorSalaSelect) {
    professorSalaSelect.innerHTML = '<option value="">Selecione</option>' + salas.map((sala) => `<option value="${sala.id}">${sala.nome}</option>`).join('');
  }

  const equipeSalaSelect = document.querySelector('#equipeForm select[name="sala_id"]');
  if (equipeSalaSelect) {
    equipeSalaSelect.innerHTML = '<option value="">Selecione</option>' + salas.map((sala) => `<option value="${sala.id}">${sala.nome}</option>`).join('');
  }

  populateMonthSelect();
}

async function init() {
  if (isAdmin) {
    await Promise.all([loadDashboard(), loadSalas(), loadProfessores(), loadEquipes(), loadEscalas(), populateSelects()]);
  }
  if (!isAdmin) {
    await loadMinhaEscala();
  }
}

init();
