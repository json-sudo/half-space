import { screen } from '@testing-library/react'

export function listAnnouncements(): (string | null)[] {
  return [...screen.getByRole('log').children].map((entry) => entry.textContent)
}
