import { test, expect } from '../../fixtures/pageFixtures';
import { RandomDataUtil } from '../../utils/dataGenerator';
import { Helper } from '../../utils/helper';

test('End-to-end customer shopping flow @master @regression @web', async ({
    homePage,
    registerPage,
    loginPage,
    accountPage,
    productPage,
    cartPage,
    page,
}) => {
    const product = Helper.getProductDetails();
    const password = RandomDataUtil.getPassword(12);
    const customer = {
        firstName: RandomDataUtil.getFirstName(),
        lastName: RandomDataUtil.getLastName(),
        email: RandomDataUtil.getUniqueEmail(),
        telephone: RandomDataUtil.getPhoneNumber(),
        password,
        passwordConfirmation: password,
    };
    const pageErrors: string[] = [];
    page.on('pageerror', (error) => pageErrors.push(error.message));

    await test.step('1) Open the application and register a unique customer', async () => {
        expect(await registerPage.isRegistrationPageDisplayed()).toBe(false);
        await homePage.navigateToRegistration();
        expect(await registerPage.isRegistrationPageDisplayed()).toBe(true);
        await registerPage.registerCustomer(customer);
        expect(await registerPage.isAccountCreatedConfirmationDisplayed()).toBe(true);
    });

    await test.step('2) Log out of the newly created account', async () => {
        await accountPage.logout();
        expect(await accountPage.isLogoutConfirmationDisplayed()).toBe(true);
    });

    await test.step('3) Log in with the newly created credentials', async () => {
        await homePage.navigateToLogin();
        expect(await loginPage.isLoginPageDisplayed()).toBe(true);
        await loginPage.login(customer.email, customer.password);
        expect(await accountPage.isMyAccountPageDisplayed()).toBe(true);
    });

    await test.step('4) Search for the known product and open its details', async () => {
        await homePage.searchForProduct(product.productName);
        await productPage.openProductFromSearch(product.productName);
        expect(await productPage.isProductDisplayed(product.productName)).toBe(true);
        expect(await productPage.getDisplayedPrice()).toBe(product.totalPrice);
    });

    await test.step('5) Add the product to the cart', async () => {
        await productPage.addToCart(Number(product.productQuantity));
        expect(await productPage.isAddToCartConfirmationDisplayed()).toBe(true);
        expect(await productPage.getAddToCartConfirmation()).toContain(
            `Success: You have added ${product.productName} to your shopping cart!`,
        );
    });

    await test.step('6) Verify the product, quantity, price, and cart total', async () => {
        await cartPage.openShoppingCart();
        expect(await cartPage.isShoppingCartDisplayed()).toBe(true);
        expect(await cartPage.isProductInCart(product.productName)).toBe(true);
        expect(await cartPage.getProductQuantity(product.productName)).toBe(product.productQuantity);
        expect(await cartPage.getProductUnitPrice(product.productName)).toBe(product.totalPrice);
        expect(await cartPage.getProductLineTotal(product.productName)).toBe(product.totalPrice);
        expect(await cartPage.getCartTotal()).toBe(product.totalPrice);
    });

    await test.step('7) Confirm the journey completed without browser errors', async () => {
        expect(pageErrors).toEqual([]);
    });

    console.log('✅ End-to-end customer shopping flow completed successfully.');
});
