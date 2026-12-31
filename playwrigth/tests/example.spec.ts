import {test, expect} from '@playwright/test';

test("verify conect on page", async ({page}) =>{
  await page.goto("https://example.com/");
  await expect(page.getByText("This domain is for use in documentation examples without needing permission. This is not a service; avoid relying on it for testing and monitoring purposes.")).toBeVisible();
})

test("popup", async({page})=>{
  
})
