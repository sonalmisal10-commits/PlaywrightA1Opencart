import { Locator, Page } from '@playwright/test';

export class CartPage {
    private readonly page: Page;

    // Locators
    private readonly shoppingCartHeading: Locator;
    private readonly cartSummaryButton: Locator;
    private readonly productRows: Locator;

    constructor(page: Page) {
        this.page = page;

        // Initialize locators with CSS selectors
        this.shoppingCartHeading = page.getByRole('heading', { name: /^Shopping Cart/ });
        this.cartSummaryButton = page.getByRole('button', { name: /item\(s\)/ });
        this.productRows = page.getByRole('row');
    }

    /**
     * Opens the shopping cart.
     */
    async openShoppingCart(): Promise<void> {
        const shoppingCartLink = this.page.getByRole('link', { name: 'Shopping Cart', exact: true });
        if (await shoppingCartLink.isVisible()) {
            await shoppingCartLink.click();
        } else {
            await this.cartSummaryButton.click();
            await this.page.getByText('View Cart', { exact: true }).click();
        }
        await this.page.waitForURL(/route=checkout\/cart/);
    }

    /**
     * Verifies that the shopping cart is displayed.
     * @returns Promise<boolean> - true when the cart heading is visible
     */
    async isShoppingCartDisplayed(): Promise<boolean> {
        return this.shoppingCartHeading.isVisible();
    }

    /**
     * Verifies that the named product is present in the cart.
     * @param productName - Expected product name
     * @returns Promise<boolean> - true when the product row is visible
     */
    async isProductInCart(productName: string): Promise<boolean> {
        return this.productRows.filter({ hasText: productName }).first().isVisible();
    }

    /**
     * Reads a product's cart quantity.
     * @param productName - Product row to inspect
     * @returns Promise<string> - Quantity shown in the cart
     */
    async getProductQuantity(productName: string): Promise<string> {
        return this.productRows.filter({ hasText: productName }).first()
            .getByRole('textbox').inputValue();
    }

    /**
     * Reads the displayed unit price for a product.
     * @param productName - Product row to inspect
     * @returns Promise<string> - Unit price shown in the cart
     */
    async getProductUnitPrice(productName: string): Promise<string> {
        return this.productRows.filter({ hasText: productName }).first()
            .getByRole('cell').nth(await this.getColumnIndex('Unit Price')).innerText();
    }

    /**
     * Reads the displayed line total for a product.
     * @param productName - Product row to inspect
     * @returns Promise<string> - Line total shown in the cart
     */
    async getProductLineTotal(productName: string): Promise<string> {
        return this.productRows.filter({ hasText: productName }).first()
            .getByRole('cell').nth(await this.getColumnIndex('Total')).innerText();
    }

    /**
     * Reads the cart's grand total.
     * @returns Promise<string> - Grand total shown in the cart
     */
    async getCartTotal(): Promise<string> {
        const summaryText = await this.cartSummaryButton.innerText();
        const total = summaryText.match(/\$[\d,]+\.\d{2}/);
        if (!total) {
            throw new Error('Cart summary did not contain a total price.');
        }
        return total[0];
    }

    private async getColumnIndex(columnName: string): Promise<number> {
        const headerRow = this.page.getByRole('row').first();
        let headers = headerRow.getByRole('columnheader');
        if (!(await headers.count())) {
            headers = headerRow.getByRole('cell');
        }
        const headerCount = await headers.count();
        for (let index = 0; index < headerCount; index += 1) {
            if ((await headers.nth(index).innerText()).trim() === columnName) {
                return index;
            }
        }
        throw new Error(`Shopping cart column "${columnName}" was not found.`);
    }
}
