import type { Page } from '@playwright/test'
import { expect, signIn, signInAsDemo, signOut, test } from './fixtures'

const courseCard = (code: string) => new RegExp(`${code}.*submitted`)

// The dashboard links to assignments too, so wait for the course page before clicking one.
async function openCourse(page: Page, code: string) {
  await page.getByRole('main').getByRole('link', { name: courseCard(code) }).click()
  await page.waitForURL('**/student/courses/*')
  await expect(page.getByRole('tab', { name: /Assignments/ })).toBeVisible()
}

test('dashboard shows enrolled courses, and a course opens its assignments', async ({ page }) => {
  await signInAsDemo(page, 'student')
  const main = page.getByRole('main')
  await expect(main.getByRole('link', { name: courseCard('CS301') })).toContainText('You lead Alpha Builders')
  await expect(main.getByRole('link', { name: courseCard('CS340') })).toContainText('Member of Query Crew')
  await openCourse(page, 'CS301')
  await expect(page.getByRole('heading', { name: 'Full-Stack Engineering' })).toBeVisible()
  await expect(page.getByRole('img', { name: '2 of 5 assignments submitted' })).toBeVisible()
  await expect(main.getByRole('link', { name: /Git Workflow Reflection.*Individual/ })).toBeVisible()
  await expect(main.getByRole('link', { name: /React Dashboard UI.*Group/ })).toBeVisible()
})

test('a leader signs off group work in two steps, and members see it', async ({ page }) => {
  await signInAsDemo(page, 'student')
  await openCourse(page, 'CS301')
  await page.getByRole('link', { name: /React Dashboard UI/ }).click()
  const progress = page.getByRole('progressbar', { name: 'Submission progress' })
  await expect(progress).toHaveAttribute('aria-valuenow', '0')

  const stepOne = page.getByRole('listitem').filter({ has: page.getByRole('button', { name: 'Acknowledge upload' }) })
  await expect(stepOne.getByRole('link', { name: 'Open OneDrive folder' })).toBeVisible()
  await expect(page.getByText('Only the group leader can do this. It updates everyone in the group.')).toBeVisible()
  await page.getByRole('button', { name: 'Acknowledge upload' }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog.getByRole('button', { name: 'Continue' })).toBeDisabled()
  await dialog.getByRole('checkbox').click()
  await dialog.getByRole('button', { name: 'Continue' }).click()
  await expect(dialog.getByText('Step 2 of 2')).toBeVisible()

  // Closing part-way keeps step 1.
  await page.keyboard.press('Escape')
  await expect(progress).toHaveAttribute('aria-valuenow', '50')
  await page.getByRole('button', { name: 'Confirm submission' }).click()
  await dialog.getByLabel(/Note for your professor/).fill('Final build is report-v3.pdf')
  await dialog.getByRole('button', { name: 'Confirm submission' }).click()

  await expect(page.getByRole('heading', { name: 'Your group has submitted' })).toBeVisible()
  await expect(progress).toHaveAttribute('aria-valuenow', '100')
  const url = page.url()

  await signOut(page)
  await signIn(page, 'diya@joineazy.edu')
  await page.goto(url)
  await expect(page.getByRole('heading', { name: 'Your group has submitted' })).toBeVisible()
  await expect(page.getByText('Final build is report-v3.pdf')).toBeVisible()
})

test('a member can’t sign off, and their open page updates when the leader does', async ({ page, request }) => {
  await signInAsDemo(page, 'student')
  await openCourse(page, 'CS340')
  await page.getByRole('link', { name: /Query Optimization Lab/ }).click()
  await expect(page.getByText('Only Diya Sharma, the group leader, can do this. It updates everyone in the group.')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Confirm submission' })).toHaveCount(0)

  const login = await request.post('/api/auth/login', { data: { email: 'diya@joineazy.edu', password: 'Student@1234' } })
  const { token } = await login.json()
  const id = page.url().split('/').at(-1)
  const res = await request.post(`/api/assignments/${id}/submission/confirm`, { headers: { Authorization: `Bearer ${token}` }, data: {} })
  expect(res.status()).toBe(200)
  await expect(page.getByRole('heading', { name: 'Your group has submitted' })).toBeVisible({ timeout: 15_000 })
  await expect(page.getByText('Diya Sharma submitted Query Optimization Lab for your group.')).toBeVisible()
})

test('a student signs off individual work for themselves', async ({ page }) => {
  await signInAsDemo(page, 'student')
  await openCourse(page, 'DS210')
  await page.getByRole('link', { name: /Chart Critique/ }).click()
  await page.getByRole('button', { name: 'Acknowledge upload' }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByRole('checkbox', { name: 'Yes, I have submitted my work to OneDrive' }).click()
  await dialog.getByRole('button', { name: 'Continue' }).click()
  await expect(dialog.getByText('Aarav Mehta')).toBeVisible()
  await dialog.getByRole('button', { name: 'Confirm submission' }).click()
  await expect(page.getByRole('heading', { name: 'You’ve submitted' })).toBeVisible()
})

test('group page adds an enrolled classmate and explains failures', async ({ page, allowFailedRequest }) => {
  await signInAsDemo(page, 'student')
  await openCourse(page, 'CS301')
  await page.getByRole('tab', { name: 'My group' }).click()
  const identifier = page.getByLabel('Email or student ID')
  allowFailedRequest('/members')
  await identifier.fill('ST-999')
  await page.getByRole('button', { name: 'Add member' }).click()
  await expect(page.getByText('No student found with that email or ID.')).toBeVisible()
  await identifier.fill('st-106')
  await page.getByRole('button', { name: 'Add member' }).click()
  await expect(page.getByText('Ananya Rao', { exact: true })).toBeVisible()
})

test('a new student starts clean, enrols, forms a group and can then submit', async ({ page }) => {
  await signInAsDemo(page, 'student')
  await expect(page.getByText('You lead Alpha Builders')).toBeVisible()
  await signOut(page)

  await page.getByRole('link', { name: 'Create an account' }).click()
  await page.getByRole('button', { name: 'Create account' }).click()
  await expect(page.getByText('Enter your full name.')).toBeVisible()
  const stamp = Date.now().toString().slice(-6)
  await page.getByLabel('Full name').fill('Test Student')
  await page.getByLabel('Email').fill(`t${stamp}@joineazy.edu`)
  await page.getByLabel('Student ID').fill(`st-${stamp}`)
  await page.getByLabel('Password').fill('Secure@123')
  await page.getByRole('button', { name: 'Create account' }).click()
  await page.waitForURL('**/student')

  await expect(page.getByText('Enrol in your first course')).toBeVisible()
  await expect(page.getByText('Alpha Builders')).toHaveCount(0)
  await page.getByRole('button', { name: 'Enrol in Database Systems' }).click()
  await openCourse(page, 'CS340')
  await page.getByRole('link', { name: 'Set up your group' }).click()
  await page.getByLabel('Group name').fill('Solo Squad')
  await page.getByRole('button', { name: 'Create group' }).click()
  await expect(page.getByRole('heading', { name: 'Solo Squad' })).toBeVisible()
  await page.getByRole('tab', { name: /Assignments/ }).click()
  await page.getByRole('link', { name: /Query Optimization Lab/ }).click()
  await expect(page.getByRole('button', { name: 'Acknowledge upload' })).toBeVisible()
})

test('double-clicking a sign-off button doesn’t carry into the dialog', async ({ page }) => {
  await signInAsDemo(page, 'student')
  await openCourse(page, 'CS301')
  await page.getByRole('link', { name: /React Dashboard UI/ }).click()
  const opener = page.getByRole('button', { name: 'Acknowledge upload' })
  const checkbox = page.getByRole('dialog').getByRole('checkbox')

  // Find where the checkbox appears, then double-click exactly there by moving the button under it.
  await opener.click()
  const target = (await checkbox.boundingBox())!
  await page.keyboard.press('Escape')
  await opener.evaluate((el, { x, y }) => Object.assign(el.style, { position: 'fixed', left: `${x - 20}px`, top: `${y - 10}px`, zIndex: 40 }), target)
  await page.mouse.dblclick(target.x + 5, target.y + 5)
  await expect(checkbox).toBeVisible()
  await expect(checkbox).not.toBeChecked()
  await checkbox.click()
  await expect(checkbox).toBeChecked()
})

test('leaving a group warns about the credit it costs', async ({ page }) => {
  await signInAsDemo(page, 'student')
  await openCourse(page, 'CS301')
  await page.getByRole('tab', { name: 'My group' }).click()
  await page.getByRole('button', { name: 'Leave group' }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog.getByText(/You’ll lose credit for 2 submitted assignments/)).toBeVisible()
  // The safe choice has focus, and closing gives it back to the button that opened the dialog.
  await expect(dialog.getByRole('button', { name: 'Cancel' })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(dialog).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Leave group' })).toBeFocused()
})

test('a student who joins later sees earlier group work without credit', async ({ page, request }) => {
  const login = await request.post('/api/auth/login', { data: { email: 'aarav@joineazy.edu', password: 'Student@1234' } })
  const headers = { Authorization: `Bearer ${(await login.json()).token}` }
  const { courses } = await (await request.get('/api/courses', { headers })).json()
  const { group } = courses.find((c: { code: string }) => c.code === 'CS301')
  expect((await request.post(`/api/groups/${group.id}/members`, { headers, data: { identifier: 'ST-106' } })).status()).toBe(201)

  await signIn(page, 'ananya@joineazy.edu')
  await openCourse(page, 'CS301')
  await expect(page.getByRole('heading', { name: 'Submitted before you joined (2)' })).toBeVisible()
  await page.getByRole('link', { name: /REST API Implementation/ }).click()
  await expect(page.getByRole('heading', { name: 'Submitted before you joined' })).toBeVisible()
  const row = (name: string) => page.getByRole('main').getByRole('listitem').filter({ hasText: name })
  await expect(row('Ananya Rao')).toContainText('Not assigned')
  await expect(row('Diya Sharma')).toContainText('Submitted')
})

test('work reassigned while the dialog is open is explained', async ({ page, request, allowFailedRequest }) => {
  await signInAsDemo(page, 'student')
  await openCourse(page, 'CS301')
  await page.getByRole('link', { name: /React Dashboard UI/ }).click()
  await page.getByRole('button', { name: 'Acknowledge upload' }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByRole('checkbox').click()

  const login = await request.post('/api/auth/login', { data: { email: 'prof@joineazy.edu', password: 'Prof@1234' } })
  const headers = { Authorization: `Bearer ${(await login.json()).token}` }
  const { courses } = await (await request.get('/api/courses', { headers })).json()
  const { groups } = await (await request.get(`/api/courses/${courses[0].id}/groups`, { headers })).json()
  const groupIds = [groups.find((g: { name: string }) => g.name === 'Cloud Nine').id]
  const id = page.url().split('/').at(-1)
  expect((await request.patch(`/api/assignments/${id}`, { headers, data: { targetType: 'SPECIFIC_GROUPS', groupIds } })).status()).toBe(200)

  allowFailedRequest(`/assignments/${id}`)
  await dialog.getByRole('button', { name: 'Continue' }).click()
  await expect(page.getByText('Your professor changed or removed this assignment, so you can’t submit it.')).toBeVisible()
  await expect(dialog).toHaveCount(0)
  await expect(page.getByRole('heading', { name: 'This assignment isn’t available' })).toBeVisible()
})
