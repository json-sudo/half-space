const names = {
  'normal-mode': 'Normal mode',
  'fm-mode': 'FM mode',
  'not-found': 'Page not found',
}

export type Page = keyof typeof names

export function pageTitle(page: Page): string {
  return `${names[page]} - half-space`
}
