// Module 5: Interactions & Admin (frontend)
// Customer list page.
showHeader();

let page = 1;
const searchForm = document.getElementById('searchForm');
const addForm = document.getElementById('addForm');
const previous = document.getElementById('previous');
const next = document.getElementById('next');

async function loadCustomers() {
  const { search, status } = formData(searchForm);
  const params = new URLSearchParams({ search, status, page });
  const data = await api('GET', `/customers?${params}`);

  const rows = document.getElementById('rows');
  rows.replaceChildren(); // clear the old rows
  for (const customer of data.customers) {
    const row = rows.insertRow();
    const link = document.createElement('a');
    link.href = `customer.html?id=${customer._id}`;
    link.textContent = customer.name;
    row.insertCell().append(link);
    addCell(row, customer.phone);
    addCell(row, customer.company);
    addCell(row, customer.status);
    addCell(row, customer.createdBy?.name);
  }
  if (data.total === 0) {
    const cell = rows.insertRow().insertCell();
    cell.colSpan = 5;
    cell.textContent = 'No customers found.';
  }

  document.getElementById('pageInfo').textContent =
    `Page ${data.page} of ${data.pages || 1} (${data.total} customers)`;
  previous.disabled = page <= 1;
  next.disabled = page >= data.pages;
}

searchForm.addEventListener('submit', (event) => {
  event.preventDefault();
  page = 1;
  run(loadCustomers);
});

previous.addEventListener('click', () => {
  page -= 1;
  run(loadCustomers);
});

next.addEventListener('click', () => {
  page += 1;
  run(loadCustomers);
});

addForm.addEventListener('submit', (event) => {
  event.preventDefault();
  run(async () => {
    await api('POST', '/customers', formData(addForm));
    addForm.reset();
    showMessage('Customer added.');
    page = 1;
    await loadCustomers();
  });
});

run(loadCustomers);
