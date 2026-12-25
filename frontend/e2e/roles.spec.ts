import { expect, signInAsDemo, signOut, test } from './fixtures'

test('signed-out visitors are sent to the login page', async ({ page }) => {
  await page.goto('/professor/courses/x')
  await expect(page).toHaveURL(/\/login$/)
  await page.goto('/student/courses/x')
  await expect(page).toHaveURL(/\/login$/)
})

test('a student cannot open the professor workspace', async ({ page }) => {
  await signInAsDemo(page, 'student')
  await page.goto('/professor/courses/x')
  await expect(page).toHaveURL(/\/student$/)
})

test('a professor cannot open the student workspace', async ({ page }) => {
  await signInAsDemo(page, 'professor')
  await page.goto('/student/courses/x')
  await expect(page).toHaveURL(/\/professor$/)
})

test('the API itself rejects a student calling professor endpoints', async ({ request }) => {
  const login = await request.post('/api/auth/login', { data: { email: 'aarav@joineazy.edu', password: 'Student@1234' } })
  const { token } = await login.json()
  const headers = { Authorization: `Bearer ${token}` }

  const { courses } = await (await request.get('/api/courses', { headers })).json()
  expect((await request.get(`/api/courses/${courses[0].id}/groups`, { headers })).status()).toBe(403)
  const create = await request.post('/api/assignments', {
    headers,
    data: { title: 'Sneaky', description: 'x', onedriveUrl: 'https://1drv.ms/x', dueDate: '2090-01-01T00:00:00Z', targetType: 'ALL', submissionType: 'GROUP', courseId: courses[0].id },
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

test('login validates each field and reports wrong credentials', async ({ page, allowFailedRequest }) => {
  await page.goto('/login')
  await page.getByRole('button', { name: 'Sign in' }).click()
  await expect(page.getByText('Enter a valid email address.')).toBeVisible()
  await expect(page.getByText('Enter your password.')).toBeVisible()
  allowFailedRequest('/auth/login')
  await page.getByLabel('Email').fill('aarav@joineazy.edu')
  await page.getByLabel('Password').fill('wrong-password')
  await page.getByRole('button', { name: 'Sign in' }).click()
  await expect(page.getByText('Invalid email or password.')).toBeVisible()
})

test('a course link opened while signed out is restored after signing in', async ({ page }) => {
  await signInAsDemo(page, 'student')
  await page.getByRole('main').getByRole('link', { name: /CS340.*submitted/ }).click()
  await expect(page.getByRole('heading', { name: 'Database Systems' })).toBeVisible()
  const url = page.url()
  await page.evaluate(() => localStorage.clear())
  await page.goto(url)
  await expect(page).toHaveURL(/\/login$/)
  await page.getByRole('button', { name: 'Demo student' }).click()
  await expect(page).toHaveURL(url)
})

test('a tab link opened while signed out reopens on that tab', async ({ page }) => {
  await signInAsDemo(page, 'professor')
  await page.getByRole('main').getByRole('link', { name: /CS301.*submitted/ }).click()
  await page.getByRole('tab', { name: 'Tracking' }).click()
  await expect(page).toHaveURL(/tab=tracking$/)
  const url = page.url()
  await page.evaluate(() => localStorage.clear())
  await page.goto(url)
  await expect(page).toHaveURL(/\/login$/)
  await page.getByRole('button', { name: 'Demo professor' }).click()
  await expect(page).toHaveURL(url)
  await expect(page.getByRole('tab', { name: 'Tracking' })).toHaveAttribute('aria-selected', 'true')
})

test('signing out ends the session on the server', async ({ page, request }) => {
  await signInAsDemo(page, 'student')
  const token = await page.evaluate(() => localStorage.getItem('joineazy.token'))
  const headers = { Authorization: `Bearer ${token}` }
  expect((await request.get('/api/auth/me', { headers })).status()).toBe(200)
  await signOut(page)
  await expect.poll(async () => (await request.get('/api/auth/me', { headers })).status()).toBe(401)
})

test('each page names itself in the browser tab', async ({ page }) => {
  await page.goto('/register')
  await expect(page).toHaveTitle('Create a student account · Joineazy')
  await signInAsDemo(page, 'student')
  await expect(page).toHaveTitle('My courses · Joineazy')
  await page.getByRole('main').getByRole('link', { name: /CS340.*submitted/ }).click()
  await expect(page).toHaveTitle('CS340 Database Systems · Joineazy')
  await page.goto('/nowhere')
  await expect(page).toHaveTitle('Page not found · Joineazy')
})

test('signing in as someone else in another tab moves this tab to that account', async ({ page, context }) => {
  for (const [first, second, home] of [['professor', 'student', /\/student$/], ['student', 'professor', /\/professor$/]] as const) {
    await signInAsDemo(page, first)
    const other = await context.newPage()
    await other.goto('/')
    await signOut(other)
    await expect(page).toHaveURL(/\/login$/)
    await other.getByRole('button', { name: second === 'student' ? 'Demo student' : 'Demo professor' }).click()
    await expect(other).toHaveURL(home)
    await expect(page).toHaveURL(home)
    await page.getByRole('main').getByRole('link', { name: /CS301.*submitted/ }).click()
    await expect(page.getByRole('heading', { name: 'Full-Stack Engineering' })).toBeVisible()
    await other.close()
    await signOut(page)
  }
})

test('replacing the saved session under an open page never crashes it', async ({ page, request }) => {
  await signInAsDemo(page, 'professor')
  const login = await request.post('/api/auth/login', { data: { email: 'aarav@joineazy.edu', password: 'Student@1234' } })
  const { token } = await login.json()
  const other = await page.context().newPage()
  await other.goto('/register')
  await other.evaluate((value) => localStorage.setItem('joineazy.token', value), token)
  await expect(page).toHaveURL(/\/student$/)
  await expect(page.getByText('You lead Alpha Builders')).toBeVisible()
})

test('an unexpected crash shows a friendly page with a way out', async ({ page, context }) => {
  await signInAsDemo(page, 'student')
  // A second tab, because the error this causes on purpose is logged to the console.
  const broken = await context.newPage()
  await broken.route('**/api/courses', (route) => route.fulfill({ json: { courses: [{}], available: [] } }))
  await broken.goto('/student')
  await expect(broken.getByRole('heading', { name: 'Something went wrong' })).toBeVisible()
  await expect(broken.getByText(/Unexpected Application Error|TypeError/)).toHaveCount(0)
  await broken.unroute('**/api/courses')
  await broken.getByRole('button', { name: 'Reload the page' }).click()
  await expect(broken.getByText('You lead Alpha Builders')).toBeVisible()
})
