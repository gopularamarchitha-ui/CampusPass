/**
 * Module Owner: Jayavarapu Navya Sree (Event Query API, CSV Export & Integration)
 * Streaming CSV export using Readable stream, Transform stream, and Writable HTTP response via pipeline().
 */
const { Readable, Transform } = require('stream');
const { pipeline } = require('stream/promises');

const CSV_COLUMNS = [
  'Registration ID',
  'Attendee Name',
  'Email',
  'Student ID',
  'Department',
  'Ticket Code',
  'Ticket Type',
  'Registration Status',
  'Check-in Status',
  'Registered At',
];

function escapeCsvCell(value) {
  if (value === null || value === undefined) return '';
  let str = String(value);
  if (/^[=+\-@]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Custom Readable stream that fetches attendee records in small batches (chunkSize)
 * so large attendee lists are never loaded completely into memory.
 */
class AttendeeBatchReadable extends Readable {
  constructor(fetchBatchFn, batchSize = 50) {
    super({ objectMode: true });
    this.fetchBatchFn = fetchBatchFn;
    this.batchSize = batchSize;
    this.offset = 0;
    this.bufferQueue = [];
    this.exhausted = false;
    this.reading = false;
  }

  async _read() {
    if (this.reading) return;
    this.reading = true;
    try {
      while (true) {
        if (this.bufferQueue.length > 0) {
          const record = this.bufferQueue.shift();
          const canContinue = this.push(record);
          if (!canContinue) break;
          continue;
        }

        if (this.exhausted) {
          this.push(null);
          break;
        }

        const batch = await this.fetchBatchFn(this.batchSize, this.offset);
        this.offset += batch.length;
        if (batch.length < this.batchSize) {
          this.exhausted = true;
        }
        if (batch.length === 0) {
          this.push(null);
          break;
        }
        this.bufferQueue.push(...batch);
      }
    } catch (err) {
      this.destroy(err);
    } finally {
      this.reading = false;
    }
  }
}

/**
 * Transform stream converting attendee objects into RFC-4180 CSV lines,
 * emitting the CSV header row first (even if the attendee list is empty).
 */
class CsvRowTransform extends Transform {
  constructor() {
    super({ writableObjectMode: true, readableObjectMode: false });
    this.headerSent = false;
  }

  _emitHeaderIfNeeded() {
    if (!this.headerSent) {
      this.headerSent = true;
      this.push(`${CSV_COLUMNS.map(escapeCsvCell).join(',')}\r\n`);
    }
  }

  _transform(row, encoding, callback) {
    try {
      this._emitHeaderIfNeeded();
      const cells = [
        row.registration_id,
        row.attendee_name,
        row.attendee_email,
        row.student_id,
        row.department,
        row.ticket_code,
        row.ticket_type,
        row.registration_status,
        row.check_in_status,
        row.registered_at,
      ];
      callback(null, `${cells.map(escapeCsvCell).join(',')}\r\n`);
    } catch (err) {
      callback(err);
    }
  }

  _flush(callback) {
    this._emitHeaderIfNeeded();
    callback();
  }
}

/**
 * Stream attendees from Readable -> CsvRowTransform -> Writable destination via pipeline().
 */
async function streamAttendeesToCsv(fetchBatchFn, writableDestination, batchSize = 50) {
  const readable = new AttendeeBatchReadable(fetchBatchFn, batchSize);
  const transformer = new CsvRowTransform();
  await pipeline(readable, transformer, writableDestination);
}

module.exports = {
  AttendeeBatchReadable,
  CsvRowTransform,
  streamAttendeesToCsv,
  escapeCsvCell,
};
