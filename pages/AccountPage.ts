import { Locator, Page } from '@playwright/test';

export class AccountPage {
    private readonly page: Page;

    // Locators
    private readonly accountMenu: Locator;
    private readonly logoutLink: Locator;

    constructor(page: Page) {
        this.page = page;

        // Initialize locators with CSS selectors
        const accountButton = page.locator('#top').getByRole('button', { name: 'My Account' });
        const accountLink = page.locator('#top').getByRole('link', { name: 'My Account' });
        this.accountMenu = accountButton.or(accountLink);
        this.logoutLink = page.locator('#top').getByRole('link', { name: 'Logout', exact: true });
    }

    /**
     * Verifies that the customer account page is displayed.
     * @returns Promise<boolean> - true when the account heading is visible
     */
    async isMyAccountPageDisplayed(): Promise<boolean> {
        return this.page.getByRole('heading', { name: 'My Account', exact: true })
            .first().isVisible();
    }

    /**
     * Logs out through the account menu.
     */
    async logout(): Promise<void> {
        await this.accountMenu.click();
        await this.logoutLink.click();
        await this.page.waitForURL(/route=account\/logout/);
    }

    /**
     * Verifies that the logout confirmation is displayed.
     * @returns Promise<boolean> - true when the logout heading is visible
     */
    async isLogoutConfirmationDisplayed(): Promise<boolean> {
        return this.page.getByRole('heading', { name: 'Account Logout', exact: true }).isVisible();
    }
}
