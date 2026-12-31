import {test, expect} from '@playwright/test';
import { Helpers } from '../utils/helpers';

test("open page", async({page}) =>{
    await page.goto("https://www.w3schools.com/js/tryit.asp?filename=tryjs_openwindow");
    const newPagePromise = page.waitForEvent("popup");
    await page.frameLocator('iframe[name="iframeResult"]').getByRole('button', { name: 'Open Window' }).click();
    const newPage = await newPagePromise;
    await newPage.waitForLoadState();
    await expect(newPage.getByText('Learn to Code')).toBeVisible();
    await expect(newPage).toHaveURL(/w3schools\.com/);

    // await page.goto('https://www.w3schools.com/js/tryit.asp?filename=tryjs_openwindow');
    // const page1Promise = page.waitForEvent('popup');
    // await page.locator('iframe[name="iframeResult"]').contentFrame().getByRole('button', { name: 'Open Window' }).click();
    // const page1 = await page1Promise;
    // await expect(page1.getByText('Learn to Code')).toBeVisible();
    // await expect(page1).toHaveURL(/w3schools\.com/);
})

test("use utilis", async({page}) =>{
    const helper = new Helpers();
    const number = helper.radomNumbers();
    console.log("this is number",number);
})