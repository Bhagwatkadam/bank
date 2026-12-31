import { test, expect, chromium } from '@playwright/test';

test('Mock API example', async ({ page }) => {
  await page.route('**/users/1', async(route)=>{
    await route.fulfill({
      status:200,
      contentType:'application/json',
      body:JSON.stringify([{name: 'India'}])
    })
  })
  await page.goto('https://example.com/users/1');
  await expect.soft(page.getByText('India')).toBeVisible();
})
test('Mock API example 1', async ({ page }) => {
  await page.route('**/users', async (route) => {

    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify([
        {
          id: 1,
          name: 'Bhagwat',
          email: 'bhagwat@gmail.com'
        },
        {
          id: 2,
          name: 'Rahul',
          email: 'rahul@gmail.com'
        }
      ])
    });
  });
  await page.goto('https://example.com/users');
  await expect(page.getByText('Bhagwat')).toBeVisible();
});

test('new page', async ({page}) =>{
  // const browser = await chromium.launch();
  // const context = await browser.newContext();
  // const page1 = await context.newPage();
  await page.goto('https://example.com/users'),
  await page.getByText('Learn more').click();
  await page.getByRole('heading', { level: 1 }).isVisible();
	await expect(page).toHaveTitle('Example Domain');
})