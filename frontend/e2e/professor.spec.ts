import { expect, signInAsDemo, test } from './fixtures'

test('overview shows the seeded analytics with both charts', async ({ page }) => {
  await signInAsDemo(page, 'professor')
  await expect(page.locator('p.text-5xl')).toHaveText('36%')
  await expect(page.getByText('4/11', { exact: true })).toBeVisible()
  await expect(page.locator('.recharts-bar-rectangle').first()).toBeVisible()
  await expect(page.getByRole('img', { name: /^11 group submissions: Submitted 4/ })).toBeVisible()
})

test('professor creates a group-specific assignment, edits it, and the tracking matrix follows', async ({ page }) => {
  await signInAsDemo(page, 'professor')
  await page.goto('/professor/assignments')
  await page.getByRole('button', { name: 'New assignment' }).click()
  const dialog = page.getByRole('dialog')

  await dialog.getByRole('button', { name: 'Publish assignment' }).click()
  await expect(dialog.getByText('Title must be at least 3 characters.')).toBeVisible()

  await dialog.getByLabel('Title').fill('Deployment Write-up')
  await dialog.getByLabel('Description').fill('Explain how and where your app is deployed.')
  await dialog.getByLabel('OneDrive link').fill('https://1drv.ms/f/s!deploy')
  await dialog.getByLabel('Due date').fill('2027-01-15T18:00')
  await dialog.getByLabel('Specific groups').check()
  await dialog.getByRole('button', { name: 'Publish assignment' }).click()
  await expect(dialog.getByText('Select at least one group.')).toBeVisible()
  await dialog.locator('li', { hasText: 'Data Forge' }).getByRole('checkbox').click()
  await dialog.getByRole('button', { name: 'Publish assignment' }).click()

  await expect(page.getByText('Published Deployment Write-up')).toBeVisible()
  const row = page.locator('li', { hasText: 'Deployment Write-up' })
  await expect(row.getByText('0/1')).toBeVisible()

  // Only Data Forge is targeted: the other groups show "not assigned" in the new column.
  await page.goto('/professor/tracking')
  const groupRow = (name: string) => page.getByRole('row', { name: new RegExp(name) })
  await expect(groupRow('Data Forge').getByText('Pending').last()).toBeVisible()
  await expect(groupRow('Alpha Builders').getByText('Not assigned').last()).toBeAttached()
  await expect(groupRow('Alpha Builders').getByText('2/4')).toBeVisible()

  await page.goto('/professor/assignments')
  await row.getByRole('button', { name: 'Edit Deployment Write-up' }).click()
  await dialog.getByLabel('All students').check()
  await dialog.getByRole('button', { name: 'Save changes' }).click()
  await expect(page.getByText('Saved changes to Deployment Write-up')).toBeVisible()
  await expect(row.getByText('0/3')).toBeVisible()

  await page.goto('/professor/tracking')
  await expect(groupRow('Alpha Builders').getByText('2/5')).toBeVisible()
})

test('assignment detail lists each group, and delete asks for confirmation', async ({ page }) => {
  await signInAsDemo(page, 'professor')
  await page.goto('/professor/assignments')
  await page.getByRole('link', { name: 'REST API Implementation' }).click()
  await expect(page.getByRole('heading', { name: 'REST API Implementation' })).toBeVisible()
  await expect(page.getByText('1/3 submitted')).toBeVisible()
  await expect(page.getByText(/Kabir .* confirmed the upload/)).toBeVisible()

  await page.goto('/professor/assignments')
  await page.getByRole('button', { name: 'Delete REST API Implementation' }).click()
  const confirm = page.getByRole('dialog')
  await expect(confirm.getByText(/1 group has already confirmed/)).toBeVisible()
  await confirm.getByRole('button', { name: 'Delete assignment' }).click()
  await expect(page.getByText('Deleted REST API Implementation')).toBeVisible()
  await expect(page.getByRole('link', { name: 'REST API Implementation' })).toHaveCount(0)
})

test('student-wise tracking marks ungrouped students', async ({ page }) => {
  await signInAsDemo(page, 'professor')
  await page.goto('/professor/tracking')
  await page.getByRole('tab', { name: /By student/ }).click()
  await expect(page.getByRole('rowheader', { name: /Ananya Rao.*No group/ })).toBeVisible()
})
