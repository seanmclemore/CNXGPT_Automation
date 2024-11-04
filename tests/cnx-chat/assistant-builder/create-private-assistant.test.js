import { test } from '@playwright/test';
import { Assertions } from '../../../utils/assertions';
import { PageFactory } from '../../../components/pageFactory';

let randomNum = Math.floor(Math.random() * 1000);
let assistantName = "automation" + randomNum;

test.describe('Create new assistant @regression', () => {
    let loginPage;
    let page;
    let rightMenu;
    let assert;
    let factory;

    test.beforeEach(async ({ page: p }) => {
        page = p;
        factory = new PageFactory(page)
        loginPage = factory.createComponent('login');
        rightMenu = factory.createComponent('rightMenu');
        await loginPage.navigateToLogin();
        await loginPage.tryClickSignInButton();
        assert = new Assertions(page);
    });

    test.afterEach(async () => {
        if (rightMenu) {
            await rightMenu.deleteAssistant(assistantName);
        }
        await page.close();
    });

    test('Create a new private assistant', async () => {
        try {
            //Added check if rigt sidebar is closed, then open it first
            const openSidebarBtn = page.locator('div.transition-transform button[data-state="closed"]').nth(1);
            const openSidebarBtnVisible = await openSidebarBtn.isVisible({ timeout: 5000 }).catch(() => false);
            if (openSidebarBtnVisible) {
                await openSidebarBtn.click();
            }
            await rightMenu.createNewPrivateAssistant(assistantName, "test", "test", "CX", "Private");
            const isDisplayed = await rightMenu.isConfirmationBannerDisplayed(assistantName, 5000);
            assert.assertTrue(isDisplayed, 'Confirmation message was not displayed after creating assistant');
        } catch (error) {
            console.error('Error during assistant creation:', error);
            throw error; // Rethrow to indicate test failure
        }
    });
});