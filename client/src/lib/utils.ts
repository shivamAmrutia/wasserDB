import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatAssetStatus(status: string): string {
  switch (status) {
    case "available":
      return "Available";
    case "checkedout":
      return "Checked Out";
    case "retired":
      return "Retired";
    case "lost":
      return "Lost";
    case "damaged":
      return "Damaged";
    case "in_repair":
      return "In Repair";
    case "broken":
      return "Broken";
    default:
      return status;
  }
}

export function formatLocation(location: string): string {
  switch (location) {
    case 'MANHATTAN':
      return 'Manhattan';
    case 'BROOKLYN':
      return 'Brooklyn';
    default:
      return location;
  }
}
