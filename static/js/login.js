const form = document.getElementById('loginForm');
const message = document.getElementById('message');
const submitBtn = document.getElementById('submitBtn');
const passwordInput = document.getElementById('password');
const toggleBtn = document.getElementById('togglePassword');

toggleBtn.addEventListener('click', () => {
  const showing = passwordInput.type === 'text';
  passwordInput.type = showing ? 'password' : 'text';
  toggleBtn.textContent = showing ? 'Mostrar' : 'Ocultar';
  toggleBtn.setAttribute('aria-label', showing ? 'Mostrar senha' : 'Ocultar senha');
});

function setMessage(text, kind) {
  if (!text) {
    message.className = 'message';
    message.textContent = '';
    return;
  }
  message.className = `message show ${kind}`;
  message.textContent = text;
}

function hasValidToken(tokenValue) {
  if (!tokenValue || typeof tokenValue !== 'string') return false;
  const parts = tokenValue.split('.');
  return parts.length === 3 && parts.every((part) => part.length > 0);
}

const existingToken = localStorage.getItem('token');
if (existingToken && hasValidToken(existingToken)) {
  window.location.href = '/app';
} else if (existingToken) {
  localStorage.clear();
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  setMessage('');

  const email = document.getElementById('email').value.trim();
  const password = passwordInput.value;

  submitBtn.disabled = true;
  submitBtn.textContent = 'Entrando…';

  try {
    const response = await fetch('/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });

    const contentType = response.headers.get('content-type') || '';
    const data = contentType.includes('application/json') ? await response.json() : {};

    if (!response.ok) {
      throw new Error(data.detail || 'Não foi possível entrar. Verifique seu e-mail e senha.');
    }

    localStorage.setItem('token', data.access_token);
    localStorage.setItem('usuario', JSON.stringify(data.usuario));
    setMessage('Login realizado com sucesso! Entrando…', 'success');

    window.location.href = '/app';
  } catch (error) {
    setMessage(error.message || 'Não foi possível entrar.', 'error');
    submitBtn.disabled = false;
    submitBtn.textContent = 'Entrar';
  }
});
