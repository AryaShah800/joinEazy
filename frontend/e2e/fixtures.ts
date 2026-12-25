import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { test as base, expect, type Page } from '@playwright/test'

const backendDir = fileURLToPath(new URL('../../backend', import.meta.url))

// Resets the database the app under test uses (Docker publishes it on 5433) to the demo seed.
export function reseed() {
  execFileSync(process.execPath, ['src/db/seed.js', '--reset'], {
    cwd: backendDir,
    env: { ...process.env, DATABASE_URL: process.env.E2E_DATABASE_URL ?? 'postgres://postgres:postgres@localhost:5433/joineazy' },
    stdio: 'ignore',
  })
}

interface Fixtures {
  failureAllowlist: string[]
  /** Call with a URL fragment before deliberately triggering a failing request (a negative test). */
  allowFailedRequest: (urlPart: string) => void
  consoleGuard: void
}

export const test = base.extend<Fixtures>({
  // Playwright requires the destructuring pattern even when a fixture has no dependencies.
  // oxlint-disable-next-line no-empty-pattern
  failureAllowlist: async ({}, provide) => provide([]),
  allowFailedRequest: async ({ failureAllowlist }, provide) => provide((urlPart) => void failureAllowlist.push(urlPart)),
  // Every test starts from the demo seed and fails if the page logs an error it didn't explicitly expect.
  consoleGuard: [
    async ({ page, failureAllowlist }, provide) => {
      reseed()
      const problems: string[] = []
      page.on('pageerror', (err) => problems.push(`page error: ${err.message}`))
      page.on('console', (msg) => {
        if (msg.type() !== 'error') return
        const url = msg.location().url
        const expected = msg.text().startsWith('Failed to load resource') && failureAllowlist.some((part) => url.includes(part))
        if (!expected) problems.push(`console error: ${msg.text()} (${url})`)
      })
      await provide()
      expect(problems, 'the page logged errors').toEqual([])
    },
    { auto: true },
  ],
})

export { expect }

export async function signInAsDemo(page: Page, role: 'student' | 'professor') {
  await page.goto('/login')
  await page.getByRole('button', { name: role === 'student' ? 'Demo student' : 'Demo professor' }).click()
  await page.waitForURL(role === 'student' ? '**/student' : '**/professor')
}

export async function signIn(page: Page, email: string, password = 'Student@1234') {
  await page.goto('/login')
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Password').fill(password)
  await page.getByRole('button', { name: 'Sign in' }).click()
  await page.waitForURL(/\/(student|professor)$/)
}

export async function signOut(page: Page) {
  // The address changes before the page draws, and isVisible doesn't wait.
  await page.getByRole('main').getByRole('heading', { level: 1 }).waitFor()
  const menu = page.getByRole('button', { name: 'Open navigation' })
  if (await menu.isVisible()) await menu.click()
  await page.getByRole('button', { name: 'Sign out' }).click()
  await page.waitForURL((url) => url.pathname === '/')
}
