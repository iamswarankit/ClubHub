const toastContainer = document.querySelector('.toast-container');

function showToast(message, type = 'success') {
  if (!toastContainer) return;
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.textContent = message;
  toastContainer.appendChild(toast);
  setTimeout(() => {
    toast.remove();
  }, 3200);
}

function isCollegeEmail(email) {
  return /^[a-zA-Z0-9._%+-]+@iiitr\.ac\.in$/.test(String(email).toLowerCase().trim());
}

async function postForm(url, body) {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  return response.json();
}

function redirectAfterLogin(role) {
  if (role === 'admin') {
    window.location.href = '/admin-dashboard';
  } else {
    window.location.href = '/student-dashboard';
  }
}

const loginForm = document.querySelector('#login-form');
if (loginForm) {
  loginForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const email = event.target.email.value.trim();
    const password = event.target.password.value.trim();
    if (!email || !password) {
      showToast('Please enter both email and password.', 'error');
      return;
    }
    if (!isCollegeEmail(email)) {
      showToast('Email must use the iiitr.ac.in college format.', 'error');
      return;
    }
    const result = await postForm('/api/auth/login', { email, password });
    if (result.success) {
      showToast(result.message, 'success');
      setTimeout(() => redirectAfterLogin(result.user.role), 800);
    } else {
      showToast(result.message || 'Login failed.', 'error');
    }
  });
}

const registerForm = document.querySelector('#register-form');
if (registerForm) {
  registerForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const name = event.target.name.value.trim();
    const email = event.target.email.value.trim();
    const password = event.target.password.value.trim();
    if (!name || !email || !password) {
      showToast('Please fill in all fields.', 'error');
      return;
    }
    if (!isCollegeEmail(email)) {
      showToast('Email must use the iiitr.ac.in college format.', 'error');
      return;
    }
    const result = await postForm('/api/auth/register', { name, email, password });
    if (result.success) {
      showToast(result.message, 'success');
      setTimeout(() => redirectAfterLogin(result.user.role), 800);
    } else {
      showToast(result.message || 'Registration failed.', 'error');
    }
  });
}

const logoutButton = document.querySelector('#logout-button');
if (logoutButton) {
  logoutButton.addEventListener('click', async () => {
    const result = await postForm('/api/auth/logout', {});
    if (result.success) {
      showToast(result.message, 'success');
      setTimeout(() => {
        window.location.href = '/login';
      }, 700);
    }
  });
}
