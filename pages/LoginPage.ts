import { Locator, Page } from '@playwright/test';

export class LoginPage {
    private readonly page: Page;

    // Locators
    private readonly emailField: Locator;
    private readonly passwordField: Locator;
    private readonly loginButton: Locator;

    constructor(page: Page) {
        this.page = page;

        // Initialize locators with CSS selectors
        this.emailField = page.getByRole('textbox', { name: 'E-Mail Address' });
        this.passwordField = page.getByRole('textbox', { name: 'Password' });
        this.loginButton = page.getByRole('button', { name: 'Login', exact: true });
    }

    /**
     * Verifies that the login form is displayed.
     * @returns Promise<boolean> - true when the returning-customer heading is visible
     */
    async isLoginPageDisplayed(): Promise<boolean> {
        return this.page.getByRole('heading', { name: 'Returning Customer', exact: true }).isVisible();
    }

    /**
     * Authenticates a customer.
     * @param email - Customer email address
     * @param password - Customer password
     */
    async login(email: string, password: string): Promise<void> {
        await this.emailField.fill(email);
        await this.passwordField.fill(password);
        await this.loginButton.click();
        await this.page.waitForURL(/route=account\/account/);
    }
}
