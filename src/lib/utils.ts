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

export const PERMISSION_ORDER: PermissionLevel[] = ['none', 'read', 'edit', 'full'];
