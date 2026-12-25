import type { Page } from '@playwright/test'
import { expect, signInAsDemo, test } from './fixtures'

async function openCourse(page: Page, code: string, tab?: string) {
  await signInAsDemo(page, 'professor')
  await page.getByRole('main').getByRole('link', { name: new RegExp(code) }).click()
  if (tab) await page.getByRole('tab', { name: new RegExp(tab) }).click()
}

test('dashboard shows taught courses with student counts and submission status', async ({ page }) => {
  await signInAsDemo(page, 'professor')
  const main = page.getByRole('main')
  await expect(main.getByRole('link', { name: /CS301/ })).toContainText('6 students')
  await expect(main.getByRole('link', { name: /CS301/ })).toContainText('5/17')
  await expect(main.getByRole('link', { name: /CS340/ })).toContainText('3/9')
  await expect(main.getByText('Data Visualization')).toHaveCount(0)
  await expect(page.getByRole('img', { name: /^26 submissions: Submitted 8/ })).toBeVisible()
})

test('course overview shows completion and links to work that needs attention', async ({ page }) => {
  await openCourse(page, 'CS301')
  await expect(page.getByText('29%', { exact: true }).first()).toBeVisible()
  await expect(page.locator('.recharts-bar-rectangle').first()).toBeVisible()
  await page.getByRole('link', { name: 'Review Data Forge submission' }).click()
  await expect(page.getByRole('heading', { name: 'Relational Schema Design' })).toBeVisible()
})

test('professor creates group work, edits it, and tracking follows', async ({ page }) => {
  await openCourse(page, 'CS301', 'Assignments')
  await page.getByRole('button', { name: 'New assignment' }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByRole('button', { name: 'Publish assignment' }).click()
  await expect(dialog.getByText('Title must be at least 3 characters.')).toBeVisible()

  await dialog.getByLabel('Title').fill('Deployment Write-up')
  await dialog.getByLabel('Description').fill('Explain how and where your app is deployed.')
  await dialog.getByLabel('OneDrive link').fill('https://1drv.ms/f/s!deploy')
  await dialog.getByLabel('Due date').fill('2027-01-30T18:00')
  await dialog.getByLabel('Specific groups').check()
  await dialog.getByRole('button', { name: 'Publish assignment' }).click()
  await expect(dialog.getByText('Select at least one group.')).toBeVisible()
  await dialog.locator('li', { hasText: 'Data Forge' }).getByRole('checkbox').click()
  await dialog.getByRole('button', { name: 'Publish assignment' }).click()
  const card = page.getByRole('main').locator('li', { hasText: 'Deployment Write-up' })
  await expect(card.getByText('0/1')).toBeVisible()

  await page.getByRole('tab', { name: 'Tracking' }).click()
  const row = (name: string) => page.getByRole('row', { name: new RegExp(name) })
  await expect(row('Alpha Builders').getByText('2/4')).toBeVisible()
  await expect(row('Data Forge').getByText('1/4')).toBeVisible()

  await page.getByRole('tab', { name: /Assignments/ }).click()
  await card.getByRole('button', { name: 'Edit Deployment Write-up' }).click()
  await dialog.getByLabel('Individual').check()
  await expect(dialog.getByLabel('Specific groups')).toHaveCount(0)
  await dialog.getByRole('button', { name: 'Save changes' }).click()
  await expect(card.getByText('0/6')).toBeVisible()
})

test('assignment page filters submissions by status', async ({ page }) => {
  await openCourse(page, 'CS301', 'Assignments')
  await page.getByRole('link', { name: 'REST API Implementation' }).click()
  await expect(page.getByRole('heading', { name: 'REST API Implementation' })).toBeVisible()
  const main = page.getByRole('main')
  await expect(main.getByText('1/3 submitted')).toBeVisible()
  await main.getByRole('button', { name: /^Awaiting confirmation/ }).click()
  await expect(main.getByText('Cloud Nine')).toBeVisible()
  await expect(main.getByText('Alpha Builders')).toHaveCount(0)
  await expect(main.getByText(/Upload acknowledged by Kabir Singh/)).toBeVisible()
  await main.getByRole('button', { name: /^Overdue/ }).click()
  await expect(main.getByText('Nothing with this status')).toBeVisible()
  await main.getByRole('button', { name: 'Show all' }).click()
  await expect(main.getByText('Alpha Builders')).toBeVisible()
})

test('deleting an assignment asks first', async ({ page }) => {
  await openCourse(page, 'CS301', 'Assignments')
  await page.getByRole('button', { name: 'Delete REST API Implementation' }).click()
  const confirm = page.getByRole('dialog')
  await expect(confirm.getByText(/1 submission is already confirmed/)).toBeVisible()
  await confirm.getByRole('button', { name: 'Delete assignment' }).click()
  await expect(page.getByRole('link', { name: 'REST API Implementation' })).toHaveCount(0)
})

test('student tracking marks ungrouped students and combines both kinds of work', async ({ page }) => {
  await openCourse(page, 'CS301')
  await page.getByRole('link', { name: /Without a group \(1\)/ }).click()
  await expect(page.getByRole('rowheader', { name: /Ananya Rao.*No group/ })).toBeVisible()
  await expect(page.getByRole('rowheader', { name: /Diya Sharma/ })).toHaveCount(0)
  await page.getByLabel('Filter by status').selectOption('')
  await expect(page.getByRole('rowheader', { name: /Diya Sharma/ })).toContainText('3/5')
})

test('professor creates a course', async ({ page }) => {
  await signInAsDemo(page, 'professor')
  await page.getByRole('button', { name: 'New course' }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByRole('button', { name: 'Create course' }).click()
  await expect(dialog.getByText('Title must be at least 3 characters.')).toBeVisible()
  await dialog.getByLabel('Course code').fill('cs450')
  await dialog.getByLabel('Title').fill('Distributed Systems')
  await dialog.getByRole('button', { name: 'Create course' }).click()
  await expect(page.getByRole('heading', { name: 'Distributed Systems' })).toBeVisible()
  await expect(page.getByText('No assignments yet')).toBeVisible()
})
