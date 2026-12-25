
import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"
import { PermissionLevel } from "./types"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * Calculates the Indian Financial Year string (FY26-27)
 * April 1st to March 31st
 */
export function getFinancialYear(date: Date = new Date()): string {
  const month = date.getMonth(); // 0-11
  const year = date.getFullYear();
  const startYear = month >= 3 ? year : year - 1; // April is index 3
  const endYear = startYear + 1;
  return `FY${startYear.toString().slice(-2)}-${endYear.toString().slice(-2)}`;
}

/**
 * Formats a document number based on prefix, serial, and financial year
 */
export function formatDocNumber(prefix: string, serial: number, length: number, fy: string): string {
  const serialStr = serial.toString().padStart(length, '0');
  return `${fy}-${prefix}-${serialStr}`;
}

/**
 * Generates a proposed 3-letter short code from a business name
 */
export function generateShortCode(name: string): string {
  if (!name) return '';
  
  // Remove special chars and extra spaces
  const cleanName = name.replace(/[^a-zA-Z0-9\s]/g, '').trim();
  const words = cleanName.split(/\s+/);
  
  let code = '';
  if (words.length >= 3) {
    // Take first letter of first 3 words
    code = (words[0][0] + words[1][0] + words[2][0]).toUpperCase();
  } else if (words.length === 2) {
    // Take first 2 of first word, first of second
    code = (words[0].substring(0, 2) + words[1][0]).toUpperCase();
  } else {
    // Take first 3 letters
    code = words[0].substring(0, 3).toUpperCase();
  }
  
  return code.padEnd(3, 'X').substring(0, 3);
}

/**
 * ERp Recovery Protocol: Forces the restoration of body pointer events and overflow.
 * Used to fix "freezing" UI caused by Radix UI/Shadcn dialogs unmounting abruptly.
 */
export function erpRecoveryProtocol() {
  if (typeof document === 'undefined') return;
  
  document.body.style.pointerEvents = 'auto';
  document.body.style.overflow = 'auto';
  document.body.style.paddingRight = '0px';
  
  const html = document.documentElement;
  html.style.pointerEvents = 'auto';
  html.style.overflow = 'auto';
  
  // Force clean any global scroll-locks
  document.body.removeAttribute('data-scroll-locked');
}

export const PERMISSION_ORDER: PermissionLevel[] = ['none', 'read', 'edit', 'full'];
