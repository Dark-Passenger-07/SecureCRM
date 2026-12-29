// Module 4: Customer Management
// Sends all customers as a CSV file, using streams.
const { Transform } = require('stream');
const { pipeline } = require('stream/promises');
const Customer = require('../models/Customer');

const COLUMNS = ['name', 'phone', 'email', 'company', 'address', 'status'];

// Turns one value into a safe CSV cell.
function toCell(value) {
  let text = value || ''; // optional fields may be empty
  // Excel runs cells that start with = + - or @ as formulas. A leading ' stops that.
  if (/^[=+\-@]/.test(text)) text = `'${text}`;
  // Quotes keep commas inside the cell. A quote in the text is written twice.
  return `"${text.replaceAll('"', '""')}"`;
}

// GET /api/customers/export (admin only)
async function exportCustomers(req, res) {
  res.attachment('customers.csv'); // tells the browser to download a file
  res.write(COLUMNS.join(',') + '\n');

  // 1. Readable stream: gives one customer at a time from MongoDB.
  const customers = Customer.find().sort({ _id: 1 }).lean().cursor();

  // 2. Transform stream: receives a customer object and gives back one line of text.
  const toCsvLine = new Transform({
    writableObjectMode: true, // the input is an object, not text
    transform(customer, encoding, callback) {
      const line = COLUMNS.map((column) => toCell(customer[column])).join(',');
      callback(null, line + '\n');
    },
  });

  // 3. Writable stream: res. pipeline connects all three and reports any error.
  await pipeline(customers, toCsvLine, res);
}

module.exports = { exportCustomers };
