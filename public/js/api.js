// Module 5: Interactions & Admin (frontend)
// Helpers shared by every page.

// The token is kept in sessionStorage, so it is gone when the tab is closed.
function saveLogin(data) {
  sessionStorage.setItem('token', data.token);
  sessionStorage.setItem('user', JSON.stringify(data.user));
}

function currentUser() {
  return JSON.parse(sessionStorage.getItem('user'));
}

function logOut() {
  sessionStorage.clear();
  location.href = 'index.html';
}

// Sends a request to the API with the token attached and returns the JSON reply.
async function api(method, url, body) {
  const headers = { 'Content-Type': 'application/json' };
  const token = sessionStorage.getItem('token');
  if (token) headers.Authorization = `Bearer ${token}`;

  const response = await fetch(`/api${url}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await response.json();

  // The token expired or the account was disabled: go back to the login page.
  if (response.status === 401 && token) {
    logOut();
  }

  if (!response.ok) {
    // Show the field errors when there are any, otherwise the main message.
    const details = data.errors ? data.errors.map((e) => e.message).join('. ') : data.message;
    throw new Error(details);
  }
  return data;
}

function showMessage(text, isError = false) {
  const box = document.getElementById('message');
  box.textContent = text;
  box.classList.toggle('error', isError);
}

// Runs an action and shows the error message if it fails.
async function run(action) {
  try {
    await action();
  } catch (err) {
    showMessage(err.message, true);
  }
}

// Turns a form into an object such as { name: "...", phone: "..." }.
function formData(form) {
  return Object.fromEntries(new FormData(form));
}

// Adds one table cell. textContent never runs HTML, which prevents script injection (XSS).
function addCell(row, text) {
  const cell = row.insertCell();
  cell.textContent = text || '-';
  return cell;
}

function addButton(cell, text, onClick, className = '') {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = text;
  button.className = className;
  button.addEventListener('click', onClick);
  cell.append(button);
}

// Draws the top menu. Sends visitors who are not logged in to the login page.
function showHeader() {
  const user = currentUser();
  if (!user) return logOut();

  const nav = document.createElement('nav');
  nav.innerHTML = '<strong>SecureCRM</strong><a href="customers.html">Customers</a>';
  // Hiding this link is only for convenience. The API itself enforces the role.
  if (user.role === 'admin') nav.innerHTML += '<a href="staff.html">Staff</a>';

  const who = document.createElement('span');
  who.textContent = `${user.name} (${user.role})`;
  nav.append(who);
  addButton(nav, 'Log out', logOut);
  document.getElementById('header').append(nav);
}
