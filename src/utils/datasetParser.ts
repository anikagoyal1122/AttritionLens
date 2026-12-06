import * as XLSX from 'xlsx';
import { EmployeeRecord, REQUIRED_COLUMNS } from '../types/hr';

export const DEFAULT_CSV_PATH = '/assets/aistudio/HR_Attrition_Employee_Data_2847eac5.csv';

export interface ParsedDatasetResult {
  records: EmployeeRecord[];
  columns: string[];
  warnings: string[];
}

function cleanString(value: unknown): string {
  if (value === null || value === undefined) return '';
  const str = String(value).trim();
  if (str === 'undefined' || str === 'null') return '';
  return str;
}

function parseNumeric(value: unknown): number | null {
  if (value === null || value === undefined) return null;
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : null;
  }
  const str = String(value).trim();
  if (!str) return null;
  const cleaned = str.replace(/,/g, '');
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : null;
}

function normalizeYesNo(value: unknown): 'Yes' | 'No' {
  const str = cleanString(value).toLowerCase();
  if (str === 'yes' || str === 'true' || str === '1' || str === 'y') return 'Yes';
  return 'No';
}

function normalizeExitDate(value: unknown): string {
  if (value === null || value === undefined) return '';

  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    const year = value.getUTCFullYear();
    const month = String(value.getUTCMonth() + 1).padStart(2, '0');
    const day = String(value.getUTCDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  if (typeof value === 'number' && Number.isFinite(value) && value > 20000) {
    const parsed = XLSX.SSF.parse_date_code(value);
    if (parsed && parsed.y && parsed.m && parsed.d) {
      return `${parsed.y}-${String(parsed.m).padStart(2, '0')}-${String(parsed.d).padStart(2, '0')}`;
    }
  }

  const str = cleanString(value);
  if (!str) return '';

  // Direct ISO date YYYY-MM-DD or YYYY/MM/DD
  const isoMatch = str.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
  if (isoMatch) {
    const [, y, m, d] = isoMatch;
    return `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
  }

  // DD-MM-YYYY or DD/MM/YYYY
  const dmyMatch = str.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/);
  if (dmyMatch) {
    const [, first, second, year] = dmyMatch;
    const f = Number(first);
    const s = Number(second);
    // If first > 12 it is definitely DD-MM-YYYY
    if (f > 12) {
      return `${year}-${second.padStart(2, '0')}-${first.padStart(2, '0')}`;
    }
    // Otherwise parse conservatively
    return `${year}-${second.padStart(2, '0')}-${first.padStart(2, '0')}`;
  }

  const dateObj = new Date(str);
  if (!Number.isNaN(dateObj.getTime())) {
    const year = dateObj.getFullYear();
    const month = String(dateObj.getMonth() + 1).padStart(2, '0');
    const day = String(dateObj.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  return str;
}

/**
 * RFC-4180 compliant CSV parser handling quoted fields, embedded commas, and CRLF/LF line endings.
 */
export function parseCsvMatrix(rawText: string): string[][] {
  const text = rawText.replace(/^\uFEFF/, '');
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentField = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    const nextChar = text[i + 1];

    if (inQuotes) {
      if (char === '"' && nextChar === '"') {
        currentField += '"';
        i++;
      } else if (char === '"') {
        inQuotes = false;
      } else {
        currentField += char;
      }
    } else {
      if (char === '"') {
        inQuotes = true;
      } else if (char === ',') {
        currentRow.push(currentField);
        currentField = '';
      } else if (char === '\r' && nextChar === '\n') {
        currentRow.push(currentField);
        if (currentRow.some((cell) => cell.trim() !== '')) {
          rows.push(currentRow);
        }
        currentRow = [];
        currentField = '';
        i++;
      } else if (char === '\n' || char === '\r') {
        currentRow.push(currentField);
        if (currentRow.some((cell) => cell.trim() !== '')) {
          rows.push(currentRow);
        }
        currentRow = [];
        currentField = '';
      } else {
        currentField += char;
      }
    }
  }

  if (currentField.length > 0 || currentRow.length > 0) {
    currentRow.push(currentField);
    if (currentRow.some((cell) => cell.trim() !== '')) {
      rows.push(currentRow);
    }
  }

  return rows;
}

function validateAndNormalizeRows(rawObjects: Record<string, unknown>[], headers: string[]): ParsedDatasetResult {
  const cleanHeaders = headers.map((h) => cleanString(h)).filter(Boolean);

  if (cleanHeaders.length === 0) {
    throw new Error('The file does not contain a valid header row.');
  }

  const headerLookup = new Map<string, string>();
  cleanHeaders.forEach((h) => {
    headerLookup.set(h, h);
    headerLookup.set(h.toLowerCase(), h);
  });

  const missingColumns = REQUIRED_COLUMNS.filter(
    (col) => !headerLookup.has(col) && !headerLookup.has(col.toLowerCase())
  );

  if (missingColumns.length > 0) {
    throw new Error(
      `Missing required column${missingColumns.length > 1 ? 's' : ''}: ${missingColumns.join(', ')}. Please ensure the dataset matches the 21-column HR Attrition schema.`
    );
  }

  const getField = (row: Record<string, unknown>, colName: string): unknown => {
    if (colName in row) return row[colName];
    const matched = headerLookup.get(colName.toLowerCase());
    if (matched && matched in row) return row[matched];
    return '';
  };

  const records: EmployeeRecord[] = [];
  const warnings: string[] = [];

  for (let idx = 0; idx < rawObjects.length; idx++) {
    const raw = rawObjects[idx];
    const empId = cleanString(getField(raw, 'Employee_ID'));
    const dept = cleanString(getField(raw, 'Department'));
    const jobLevel = cleanString(getField(raw, 'Job_Level'));
    const location = cleanString(getField(raw, 'Location'));

    // Skip completely empty trailing objects
    if (!empId && !dept && !jobLevel && !location) {
      continue;
    }

    const attrition = normalizeYesNo(getField(raw, 'Attrition'));
    const exitDate = attrition === 'Yes' ? normalizeExitDate(getField(raw, 'Exit_Date')) : normalizeExitDate(getField(raw, 'Exit_Date'));
    const exitType = cleanString(getField(raw, 'Exit_Type'));
    const exitReason = cleanString(getField(raw, 'Exit_Reason'));

    const record: EmployeeRecord = {
      Employee_ID: empId || `ROW-${idx + 1}`,
      Department: dept || 'Unspecified',
      Job_Level: jobLevel || 'Unspecified',
      Location: location || 'Unspecified',
      Gender: cleanString(getField(raw, 'Gender')) || 'Unspecified',
      Age: parseNumeric(getField(raw, 'Age')),
      Tenure_Years: parseNumeric(getField(raw, 'Tenure_Years')),
      Annual_CTC_Lakh: parseNumeric(getField(raw, 'Annual_CTC_Lakh')),
      Work_Mode: cleanString(getField(raw, 'Work_Mode')) || 'Unspecified',
      Commute_Minutes: parseNumeric(getField(raw, 'Commute_Minutes')),
      Overtime: normalizeYesNo(getField(raw, 'Overtime')),
      Job_Satisfaction: parseNumeric(getField(raw, 'Job_Satisfaction')),
      Work_Life_Balance: parseNumeric(getField(raw, 'Work_Life_Balance')),
      Manager_Rating: parseNumeric(getField(raw, 'Manager_Rating')),
      Performance_Rating: parseNumeric(getField(raw, 'Performance_Rating')),
      Years_Since_Promotion: parseNumeric(getField(raw, 'Years_Since_Promotion')),
      Training_Hours: parseNumeric(getField(raw, 'Training_Hours')),
      Attrition: attrition,
      Exit_Date: exitDate,
      Exit_Type: exitType,
      Exit_Reason: exitReason,
    };

    records.push(record);
  }

  if (records.length === 0) {
    throw new Error('The uploaded file contains column headers but zero employee records.');
  }

  return {
    records,
    columns: cleanHeaders,
    warnings,
  };
}

export function parseCsvText(csvText: string): ParsedDatasetResult {
  const matrix = parseCsvMatrix(csvText);
  if (matrix.length < 2) {
    throw new Error('The CSV file must include a header row and at least one employee record.');
  }

  const headers = matrix[0].map((h) => cleanString(h));
  const rawObjects: Record<string, unknown>[] = [];

  for (let r = 1; r < matrix.length; r++) {
    const rowCells = matrix[r];
    const obj: Record<string, unknown> = {};
    headers.forEach((h, colIdx) => {
      if (h) {
        obj[h] = rowCells[colIdx] ?? '';
      }
    });
    rawObjects.push(obj);
  }

  return validateAndNormalizeRows(rawObjects, headers);
}

export async function parseUploadedFile(file: File): Promise<ParsedDatasetResult> {
  const lowerName = file.name.toLowerCase();
  const isCsv = lowerName.endsWith('.csv');
  const isExcel = lowerName.endsWith('.xlsx') || lowerName.endsWith('.xls');

  if (!isCsv && !isExcel) {
    throw new Error('Unsupported file format. Please upload a valid .xlsx, .xls, or .csv file.');
  }

  if (file.size === 0) {
    throw new Error('The selected file is empty.');
  }

  if (isCsv) {
    const text = await file.text();
    return parseCsvText(text);
  }

  const buffer = await file.arrayBuffer();
  let workbook: XLSX.WorkBook;
  try {
    workbook = XLSX.read(buffer, { type: 'array', cellDates: true });
  } catch {
    throw new Error('Could not read the Excel workbook. Ensure the file is not password-protected or corrupted.');
  }

  if (!workbook.SheetNames || workbook.SheetNames.length === 0) {
    throw new Error('The Excel workbook contains no worksheets.');
  }

  const preferredSheetName =
    workbook.SheetNames.find((name) => name.toLowerCase() === 'employee_data') ||
    workbook.SheetNames[0];

  const worksheet = workbook.Sheets[preferredSheetName];
  if (!worksheet) {
    throw new Error(`Unable to read worksheet "${preferredSheetName}".`);
  }

  const matrix = XLSX.utils.sheet_to_json<unknown[]>(worksheet, {
    header: 1,
    defval: '',
    raw: true,
  });

  if (matrix.length < 2) {
    throw new Error(`Worksheet "${preferredSheetName}" does not contain enough rows.`);
  }

  const headers = (matrix[0] || []).map((cell) => cleanString(cell));
  const rawObjects: Record<string, unknown>[] = [];

  for (let r = 1; r < matrix.length; r++) {
    const rowCells = matrix[r] || [];
    if (rowCells.every((c) => cleanString(c) === '')) continue;
    const obj: Record<string, unknown> = {};
    headers.forEach((h, colIdx) => {
      if (h) {
        obj[h] = rowCells[colIdx] ?? '';
      }
    });
    rawObjects.push(obj);
  }

  return validateAndNormalizeRows(rawObjects, headers);
}

export async function loadDefaultDataset(): Promise<ParsedDatasetResult> {
  const response = await fetch(DEFAULT_CSV_PATH);
  if (!response.ok) {
    throw new Error(`Failed to load default HR dataset (${response.status} ${response.statusText}).`);
  }
  const text = await response.text();
  return parseCsvText(text);
}
