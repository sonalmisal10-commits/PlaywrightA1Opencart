import { Locator, Page } from '@playwright/test';

export class ProductPage {
    private readonly page: Page;

    // Locators
    private readonly productHeading: Locator;
    private readonly productPrice: Locator;
    private readonly quantityField: Locator;
    private readonly addToCartButton: Locator;
    private readonly addToCartConfirmation: Locator;

    constructor(page: Page) {
        this.page = page;

        // Initialize locators with CSS selectors
        this.productHeading = page.locator('h1');
        this.productPrice = page.getByRole('heading', { level: 2 });
        this.quantityField = page.locator('#input-quantity');
        this.addToCartButton = page.getByRole('button', { name: 'Add to Cart', exact: true });
        this.addToCartConfirmation = page.locator('.alert-success');
    }

    /**
     * Opens a matching product from the search results.
     * @param productName - Product name to open
     */
    async openProductFromSearch(productName: string): Promise<void> {
        await this.page.getByRole('heading', { name: productName, exact: true })
            .getByRole('link', { name: productName, exact: true }).click();
        await this.page.waitForURL(/route=product\/product/);
    }

    /**
     * Verifies that the requested product details page is displayed.
     * @param productName - Expected product name
     * @returns Promise<boolean> - true when the product heading is visible
     */
    async isProductDisplayed(productName: string): Promise<boolean> {
        return this.productHeading.getByText(productName, { exact: true }).isVisible();
    }

    /**
     * Reads the displayed product price.
     * @returns Promise<string> - Product price as displayed
     */
    async getDisplayedPrice(): Promise<string> {
        return this.productPrice.innerText();
    }

    /**
     * Adds the product to the cart with the requested quantity.
     * @param quantity - Number of products to add
     */
    async addToCart(quantity: number): Promise<void> {
        await this.quantityField.fill(String(quantity));
        await this.addToCartButton.click();
        await this.addToCartConfirmation.waitFor({ state: 'visible' });
    }

    /**
     * Verifies the add-to-cart confirmation.
     * @returns Promise<boolean> - true when the success alert is visible
     */
    async isAddToCartConfirmationDisplayed(): Promise<boolean> {
        return this.addToCartConfirmation.isVisible();
    }

    /**
     * Reads the add-to-cart confirmation message.
     * @returns Promise<string> - Confirmation message
     */
    async getAddToCartConfirmation(): Promise<string> {
        return this.addToCartConfirmation.innerText();
    }
}
