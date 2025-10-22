import { parse, format, isValid } from "date-fns";

export const DATE_FORMAT = 'MM-dd-yyyy';

export function formatDate(date: Date | string): string {
  const dateObj = date instanceof Date ? date : new Date(date);
  return format(dateObj, DATE_FORMAT);
}

export function parseDate(dateString: string): Date {
  return parse(dateString, DATE_FORMAT, new Date());
}

export function isValidDate(dateString: string): boolean {
  if (!dateString) return false;
  
  const normalized = normalizeDateInput(dateString);
  try {
    const parsedDate = parse(normalized, DATE_FORMAT, new Date());
    return isValid(parsedDate);
  } catch {
    return false;
  }
}

export function formatDateTime(date: Date | string): string {
  let dateObj: Date;
  
  if (typeof date === "string") {
    // Check if it's an ISO timestamp
    if (date.includes('T')) {
      dateObj = new Date(date);
    } else {
      // Handle our custom date format
      date = normalizeDateInput(date);
      dateObj = new Date(date);
    }
  } else {
    dateObj = date;
  }

  // Validate the date
  if (!isValid(dateObj)) {
    console.error('Invalid date:', date);
    return 'Invalid date';
  }

  return format(dateObj, `${DATE_FORMAT} HH:mm`);
}

export function normalizeDateInput(dateString: string): string {
  // Remove any non-numeric characters except dashes and slashes
  let cleaned = dateString.replace(/[^\d/-]/g, '');
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentDay = String(now.getDate()).padStart(2, '0');

  // Handle partial dates
  const parts = cleaned.split(/[-\/]/);
  if (parts.length === 1 && parts[0].length > 0) {
    // If only month is entered
    if (parts[0].length <= 2) {
      return `${parts[0].padStart(2, '0')}-${currentDay}-${currentYear}`;
    }
    // If month and day are entered
    if (parts[0].length <= 4) {
      return `${parts[0].slice(0, 2)}-${parts[0].slice(2).padStart(2, '0')}-${currentYear}`;
    }
    // If full date is entered without separators
    if (parts[0].length === 8) {
      return `${parts[0].slice(0, 2)}-${parts[0].slice(2, 4)}-${parts[0].slice(4)}`;
    }
  }
  
  // Handle dates with separators
  if (parts.length === 2) {
    return `${parts[0].padStart(2, '0')}-${parts[1].padStart(2, '0')}-${currentYear}`;
  }
  
  // Convert slashes to dashes
  return cleaned.replace(/\//g, "-");
}

export function formatDateSlash(date: Date | string): string {
  const dateObj = date instanceof Date ? date : new Date(date);
  try{
    return format(dateObj, 'MM/dd/yyyy');
  }catch(error){
    console.error('Invalid date:', date);
    return 'Invalid date';
  }
}

export function formatDateOnly(date: Date | string): string {
  let dateObj: Date;
  
  if (typeof date === "string") {
    // Check if it's an ISO timestamp
    if (date.includes('T')) {
      dateObj = new Date(date);
    } else {
      // Handle our custom date format
      date = normalizeDateInput(date);
      dateObj = new Date(date);
    }
  } else {
    dateObj = date;
  }

  // Validate the date
  if (!isValid(dateObj)) {
    console.error('Invalid date:', date);
    return 'Invalid date';
  }

  return format(dateObj, DATE_FORMAT);
} 