// Module 5: Interactions & Admin (frontend)
// Staff accounts page (admin only).
showHeader();

async function loadUsers() {
  const { users } = await api('GET', '/users');
  const rows = document.getElementById('rows');
  rows.replaceChildren();
  for (const user of users) {
    const row = rows.insertRow();
    addCell(row, user.name);
    addCell(row, user.email);
    addCell(row, user.role);
    addCell(row, user.isActive ? 'Active' : 'Disabled');
    const actions = row.insertCell();

    // Admins cannot change their own account. The API blocks it as well.
    if (user._id === currentUser()?.id) {
      actions.textContent = 'You';
      continue;
    }

    const newRole = user.role === 'admin' ? 'staff' : 'admin';
    addButton(actions, `Make ${newRole}`, () =>
      change('PATCH', `/users/${user._id}/role`, { role: newRole }));
    addButton(actions, user.isActive ? 'Disable' : 'Enable', () =>
      change('PATCH', `/users/${user._id}/status`, { isActive: !user.isActive }));
    addButton(actions, 'Delete', () => {
      if (confirm(`Delete the account of ${user.name}?`)) change('DELETE', `/users/${user._id}`);
    }, 'danger');
  }
}

function change(method, url, body) {
  run(async () => {
    await api(method, url, body);
    showMessage('Account updated.');
    await loadUsers();
  });
}

run(loadUsers);
