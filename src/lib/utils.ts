import { clsx, type ClassValue } from "clsx"

export function cn(...inputs: ClassValue[]) {
  return clsx(inputs)
}

// Minimal design utility classes
// Note: CSS class names use 'japanese-' prefix for historical reasons,
// but the variable is named for clarity in TypeScript usage
export const minimalDesignClasses = {
  container: 'japanese-container',
  card: 'japanese-card',
  button: 'japanese-button',
  buttonSecondary: 'japanese-button-secondary',
  input: 'japanese-input',
  textarea: 'japanese-textarea',
  heading: 'japanese-heading',
  subheading: 'japanese-subheading',
  body: 'japanese-body',
  caption: 'japanese-caption',
  divider: 'japanese-divider',
  section: 'japanese-section',
  focus: 'japanese-focus',
  fadeIn: 'fade-in'
}

// Alias for backward compatibility
export const koreanClasses = minimalDesignClasses