import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

// Merge Tailwind class names, resolving conflicts (later wins).
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

// Normalize a company name into a stable slug used as the GSI1 partition key.
// "OpenAI, Inc." -> "openai-inc"
export function slugifyCompany(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
