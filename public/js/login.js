// Module 5: Interactions & Admin (frontend)
// Login and registration page.

document.getElementById('loginForm').addEventListener('submit', (event) => {
  event.preventDefault();
  run(async () => {
    saveLogin(await api('POST', '/auth/login', formData(event.target)));
    location.href = 'customers.html';
  });
});

document.getElementById('registerForm').addEventListener('submit', (event) => {
  event.preventDefault();
  run(async () => {
    saveLogin(await api('POST', '/auth/register', formData(event.target)));
    location.href = 'customers.html';
  });
});
