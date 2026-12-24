// Module 5: Interactions & Admin (frontend)
// Customer detail page: edit the customer and log interactions.
showHeader();

const id = new URLSearchParams(location.search).get('id');
const isAdmin = currentUser()?.role === 'admin';
const editForm = document.getElementById('editForm');
const interactionForm = document.getElementById('interactionForm');
const deleteButton = document.getElementById('deleteCustomer');
deleteButton.hidden = !isAdmin;

async function loadCustomer() {
  const { customer } = await api('GET', `/customers/${id}`);
  document.getElementById('title').textContent = customer.name;
  for (const field of ['name', 'phone', 'email', 'company', 'address', 'status', 'notes']) {
    editForm.elements[field].value = customer[field] || '';
  }
}

async function loadInteractions() {
  const { interactions } = await api('GET', `/customers/${id}/interactions`);
  const rows = document.getElementById('rows');
  rows.replaceChildren();
  for (const item of interactions) {
    const row = rows.insertRow();
    addCell(row, new Date(item.createdAt).toLocaleString());
    addCell(row, item.type);
    addCell(row, item.description);
    addCell(row, item.amount?.toString());
    addCell(row, item.followUpDate?.slice(0, 10));
    addCell(row, item.createdBy?.name);
    const actions = row.insertCell();
    if (isAdmin) addButton(actions, 'Delete', () => deleteInteraction(item._id), 'danger');
  }
  if (interactions.length === 0) {
    const cell = rows.insertRow().insertCell();
    cell.colSpan = 7;
    cell.textContent = 'No interactions yet.';
  }
}

function deleteInteraction(interactionId) {
  if (!confirm('Delete this interaction?')) return;
  run(async () => {
    await api('DELETE', `/interactions/${interactionId}`);
    showMessage('Interaction deleted.');
    await loadInteractions();
  });
}

editForm.addEventListener('submit', (event) => {
  event.preventDefault();
  run(async () => {
    await api('PUT', `/customers/${id}`, formData(editForm));
    showMessage('Changes saved.');
    await loadCustomer();
  });
});

interactionForm.addEventListener('submit', (event) => {
  event.preventDefault();
  run(async () => {
    const data = formData(interactionForm);
    // Leave out the optional fields when they are empty.
    if (!data.amount) delete data.amount;
    if (!data.followUpDate) delete data.followUpDate;
    await api('POST', `/customers/${id}/interactions`, data);
    interactionForm.reset();
    showMessage('Interaction added.');
    await loadInteractions();
  });
});

deleteButton.addEventListener('click', () => {
  if (!confirm('Delete this customer and all their interactions?')) return;
  run(async () => {
    await api('DELETE', `/customers/${id}`);
    location.href = 'customers.html';
  });
});

run(async () => {
  await loadCustomer();
  await loadInteractions();
});
