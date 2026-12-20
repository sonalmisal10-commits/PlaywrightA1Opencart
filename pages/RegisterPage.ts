import { Locator, Page } from '@playwright/test';

export type CustomerRegistrationData = {
    firstName: string;
    lastName: string;
    email: string;
    telephone: string;
    password: string;
    passwordConfirmation: string;
};

export class RegisterPage {
    private readonly page: Page;

    // Locators
    private readonly firstNameField: Locator;
    private readonly lastNameField: Locator;
    private readonly emailField: Locator;
    private readonly telephoneField: Locator;
    private readonly passwordField: Locator;
    private readonly passwordConfirmationField: Locator;
    private readonly privacyPolicyCheckbox: Locator;
    private readonly continueButton: Locator;
    private readonly confirmationHeading: Locator;

    constructor(page: Page) {
        this.page = page;

        // Initialize locators with CSS selectors
        this.firstNameField = page.getByPlaceholder('First Name');
        this.lastNameField = page.getByPlaceholder('Last Name');
        this.emailField = page.getByPlaceholder('E-Mail');
        this.telephoneField = page.getByPlaceholder('Telephone');
        this.passwordField = page.getByPlaceholder('Password', { exact: true });
        this.passwordConfirmationField = page.getByPlaceholder('Password Confirm');
        this.privacyPolicyCheckbox = page.locator('input[name="agree"]');
        this.continueButton = page.getByRole('button', { name: 'Continue', exact: true });
        this.confirmationHeading = page.getByRole('heading', { name: 'Your Account Has Been Created!', exact: true });
    }

    /**
     * Verifies that the registration form is displayed.
     * @returns Promise<boolean> - true when the registration heading is visible
     */
    async isRegistrationPageDisplayed(): Promise<boolean> {
        return this.page.getByRole('heading', { name: 'Register Account', exact: true }).isVisible();
    }

    /**
     * Creates a customer account using the displayed registration form.
     * @param customer - Customer registration details
     */
    async registerCustomer(customer: CustomerRegistrationData): Promise<void> {
        await this.firstNameField.fill(customer.firstName);
        await this.lastNameField.fill(customer.lastName);
        await this.emailField.fill(customer.email);
        if (await this.telephoneField.count()) {
            await this.telephoneField.fill(customer.telephone);
        }
        await this.passwordField.fill(customer.password);
        if (await this.passwordConfirmationField.count()) {
            await this.passwordConfirmationField.fill(customer.passwordConfirmation);
        }
        await this.privacyPolicyCheckbox.check();
        await this.continueButton.click();
        await this.page.waitForURL(/route=account\/success/);
    }

    /**
     * Verifies that the account-created confirmation is displayed.
     * @returns Promise<boolean> - true when the confirmation heading is visible
     */
    async isAccountCreatedConfirmationDisplayed(): Promise<boolean> {
        return this.confirmationHeading.isVisible();
    }
}
