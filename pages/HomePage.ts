import { Page, Locator } from '@playwright/test';

export class HomePage {
    private readonly page: Page;

    // Locators
    private readonly accountMenu: Locator;
    private readonly searchField: Locator;

    constructor(page: Page) {
        this.page = page;

        // Initialize locators with CSS selectors
        const accountButton = page.locator('#top').getByRole('button', { name: 'My Account' });
        const accountLink = page.locator('#top').getByRole('link', { name: 'My Account' });
        this.accountMenu = accountButton.or(accountLink);
        this.searchField = page.getByRole('textbox', { name: 'Search' });
    }

    /**
     * Opens the registration page from the account menu.
     */
    async navigateToRegistration(): Promise<void> {
        await this.accountMenu.click();
        await this.page.locator('#top').getByRole('link', { name: 'Register', exact: true }).click();
        await this.page.waitForURL(/route=account\/register/);
    }

    /**
     * Opens the login page from the account menu.
     */
    async navigateToLogin(): Promise<void> {
        await this.accountMenu.click();
        await this.page.locator('#top').getByRole('link', { name: 'Login', exact: true }).click();
        await this.page.waitForURL(/route=account\/login/);
    }

    /**
     * Searches the product catalog.
     * @param productName - Product name to search for
     */
    async searchForProduct(productName: string): Promise<void> {
        await this.searchField.fill(productName);
        await this.searchField.press('Enter');
        await this.page.waitForURL(/route=product\/search/);
    }
}
