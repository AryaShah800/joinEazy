import { expect, signInAsDemo, test } from './fixtures'

test('signed-out visitors are sent to the login page', async ({ page }) => {
  await page.goto('/professor/tracking')
  await expect(page).toHaveURL(/\/login$/)
  await page.goto('/student/group')
  await expect(page).toHaveURL(/\/login$/)
})

test('a student cannot open the professor workspace', async ({ page }) => {
  await signInAsDemo(page, 'student')
  await page.goto('/professor/assignments')
  await expect(page).toHaveURL(/\/student$/)
})

test('a professor cannot open the student workspace', async ({ page }) => {
  await signInAsDemo(page, 'professor')
  await page.goto('/student/group')
  await expect(page).toHaveURL(/\/professor$/)
})

test('the API itself rejects a student calling professor endpoints', async ({ request }) => {
  const login = await request.post('/api/auth/login', { data: { email: 'aarav@joineazy.edu', password: 'Student@1234' } })
  const { token } = await login.json()
  const headers = { Authorization: `Bearer ${token}` }

  expect((await request.get('/api/analytics/admin-overview', { headers })).status()).toBe(403)
  const create = await request.post('/api/assignments', {
    headers,
    data: { title: 'Sneaky', description: 'x', onedriveUrl: 'https://1drv.ms/x', dueDate: '2027-01-01T00:00:00Z', targetType: 'ALL' },
  })
  expect(create.status()).toBe(403)
})

test('an invalid stored token signs the user out', async ({ page, allowFailedRequest }) => {
  allowFailedRequest('/auth/me')
  await page.goto('/login')
  await page.evaluate(() => localStorage.setItem('joineazy.token', 'not-a-real-token'))
  await page.goto('/student')
  await expect(page).toHaveURL(/\/login$/)
})
