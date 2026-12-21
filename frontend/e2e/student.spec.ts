import { expect, signInAsDemo, signOut, test } from './fixtures'

test('student invites a classmate, confirms a submission in two steps, and sees progress update', async ({ page, allowFailedRequest }) => {
  await signInAsDemo(page, 'student')
  await expect(page.getByText('2/4')).toBeVisible()
  await expect(page.getByRole('img', { name: '2 of 4 assignments submitted' })).toBeVisible()

  await page.goto('/student/group')
  const identifier = page.getByLabel('Email or student ID')
  allowFailedRequest('/members')
  await identifier.fill('ST-999')
  await page.getByRole('button', { name: 'Add member' }).click()
  await expect(page.getByText('No student found with that email or ID.')).toBeVisible()

  await identifier.fill('st-106')
  await page.getByRole('button', { name: 'Add member' }).click()
  await expect(page.getByText('Ananya Rao', { exact: true })).toBeVisible()

  await page.goto('/student/assignments')
  const card = page.locator('article', { hasText: 'React Dashboard UI' })
  await card.getByRole('button', { name: 'Confirm submission' }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog.getByText('Step 1 of 2')).toBeVisible()
  await expect(dialog.getByRole('button', { name: 'Continue' })).toBeDisabled()
  await dialog.getByRole('checkbox').click()
  await dialog.getByRole('button', { name: 'Continue' }).click()

  await expect(dialog.getByText('Step 2 of 2')).toBeVisible()
  await expect(dialog.getByText('Alpha Builders', { exact: true })).toBeVisible()
  await dialog.getByLabel(/Note for your professor/).fill('Final build is report-v3.pdf')
  await dialog.getByRole('button', { name: 'Confirm final submission' }).click()

  await expect(page.getByText('Submission confirmed for React Dashboard UI')).toBeVisible()
  await expect(page.getByRole('tab', { name: 'Submitted (3)' })).toBeVisible()
  await page.goto('/student')
  await expect(page.getByText('3/4')).toBeVisible()
})

test('a step-1 acknowledgement resumes at step 2 after the dialog is closed', async ({ page }) => {
  await signInAsDemo(page, 'student')
  await page.goto('/student/assignments')
  const card = page.locator('article', { hasText: 'System Design Report' })
  await card.getByRole('button', { name: 'Confirm submission' }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByRole('checkbox').click()
  await dialog.getByRole('button', { name: 'Continue' }).click()
  await expect(dialog.getByText('Step 2 of 2')).toBeVisible()
  await page.keyboard.press('Escape')

  await expect(card.getByText('You confirmed the upload. Final confirmation pending.')).toBeVisible()
  await card.getByRole('button', { name: 'Finish confirmation' }).click()
  await expect(dialog.getByText('Step 2 of 2')).toBeVisible()
})

test('a new student switching in without a reload sees none of the previous user’s data', async ({ page }) => {
  await signInAsDemo(page, 'student')
  await expect(page.getByText('Alpha Builders').first()).toBeVisible()
  await signOut(page)

  await page.getByRole('link', { name: 'Create an account' }).click()
  const stamp = Date.now().toString().slice(-6)
  await page.getByLabel('Full name').fill('Test Student')
  await page.getByLabel('University email').fill(`t${stamp}@joineazy.edu`)
  await page.getByLabel('Student ID').fill(`st-${stamp}`)
  await page.getByLabel('Password').fill('Secure@123')
  await page.getByRole('button', { name: 'Create account' }).click()
  await page.waitForURL('**/student')

  await expect(page.getByText('You’re not in a group yet')).toBeVisible()
  await expect(page.getByText('Alpha Builders')).toHaveCount(0)
  await page.goto('/student/assignments')
  await expect(page.getByRole('link', { name: 'Join a group to submit' }).first()).toBeVisible()
})
