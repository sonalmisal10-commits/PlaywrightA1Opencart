import { APIRequestContext, test, expect } from '@playwright/test';
import dotenv from 'dotenv';
import path from 'path';
import { Routes } from '../../api/endpoints/routes';
import { DataProvider } from '../../utils/DataReader';
import { RandomDataUtil } from '../../utils/dataGenerator';
import { getSchemaValidationErrors } from '../../utils/apiSchemaValidator';

dotenv.config();

type Product = {
    id: number;
    title: string;
    price: number;
    description: string;
    category: string;
    image: string;
    rating?: {
        rate: number;
        count: number;
    };
};

type ProductPayload = ReturnType<typeof RandomDataUtil.generateProductPayload>;

type User = {
    id: number;
    email: string;
    username: string;
    password: string;
    name: {
        firstname: string;
        lastname: string;
    };
    address: {
        city: string;
        street: string;
        number: number;
        zipcode: string;
        geolocation: {
            lat: string;
            long: string;
        };
    };
    phone: string;
    __v?: number;
};

type UserPayload = ReturnType<typeof RandomDataUtil.generateUserPayload>;

type Cart = {
    id: number;
    userId: number;
    date: string;
    products: Array<{
        productId: number;
        quantity: number;
    }>;
    __v?: number;
};

type CartPayload = ReturnType<typeof RandomDataUtil.generateCartPayload>;

type SchemaDocument = {
    definitions: Record<string, object>;
};

const BASE_URL = (process.env.API_BASE_URL || Routes.BASE_URL).replace(/\/+$/, '');
const PRODUCT_ID = getRequiredPositiveInteger('PRODUCT_ID');
const USER_ID = getRequiredPositiveInteger('USER_ID');
const CART_ID = getRequiredPositiveInteger('CART_ID');
const LIMIT = getRequiredPositiveInteger('LIMIT');
const START_DATE = getRequiredEnvironmentValue('START_DATE');
const END_DATE = getRequiredEnvironmentValue('END_DATE');
const PRODUCT_CATEGORY = 'electronics';

const productSchema = readSchema('product_api_schema.json');
const userSchema = readSchema('user_api_schema.json');
const cartSchema = readSchema('cart_api_schema.json');

function getRequiredEnvironmentValue(name: string): string {
    const value = process.env[name];
    if (!value) {
        throw new Error(`Missing required API test environment variable: ${name}`);
    }
    return value;
}

function getRequiredPositiveInteger(name: string): number {
    const value = Number(getRequiredEnvironmentValue(name));
    if (!Number.isInteger(value) || value < 1) {
        throw new Error(`API test environment variable ${name} must be a positive integer.`);
    }
    return value;
}

function readSchema(fileName: string): SchemaDocument {
    const schemaPath = path.resolve(__dirname, '../../api/schemas', fileName);
    return DataProvider.readJson(schemaPath) as SchemaDocument;
}

function buildRoute(
    routeTemplate: string,
    parameters: Record<string, string | number>,
): string {
    return Object.entries(parameters).reduce(
        (route, [name, value]) => route.replace(`{${name}}`, encodeURIComponent(String(value))),
        routeTemplate,
    );
}

function endpoint(route: string): string {
    return `${BASE_URL}${route}`;
}

function makeProductPayload(): ProductPayload {
    return {
        ...RandomDataUtil.generateProductPayload(),
        category: PRODUCT_CATEGORY,
    };
}

function makeUserPayload(): UserPayload {
    return RandomDataUtil.generateUserPayload();
}

function makeCartPayload(userId = USER_ID): CartPayload {
    const payload = RandomDataUtil.generateCartPayload(userId);
    return {
        ...payload,
        products: [{ productId: PRODUCT_ID, quantity: 1 }],
    };
}

function verifyProductFields(product: Product): void {
    expect(product.id, 'Product ID should be a positive integer.').toEqual(expect.any(Number));
    expect(product.id).toBeGreaterThan(0);
    expect(product.title, 'Product title should not be empty.').toEqual(expect.any(String));
    expect(product.title.length).toBeGreaterThan(0);
    expect(product.price, 'Product price should be numeric.').toEqual(expect.any(Number));
    expect(product.price).toBeGreaterThanOrEqual(0);
    expect(product.category, 'Product category should be present.').toEqual(expect.any(String));
    expect(product.image, 'Product image URL should be present.').toEqual(expect.any(String));
}

function verifyUserFields(user: User): void {
    expect(user.id, 'User ID should be a positive integer.').toEqual(expect.any(Number));
    expect(user.id).toBeGreaterThan(0);
    expect(user.email).toContain('@');
    expect(user.username.length).toBeGreaterThan(0);
    expect(user.name.firstname.length).toBeGreaterThan(0);
    expect(user.name.lastname.length).toBeGreaterThan(0);
    expect(user.address.city.length).toBeGreaterThan(0);
    expect(user.address.geolocation.lat).toEqual(expect.any(String));
    expect(user.address.geolocation.long).toEqual(expect.any(String));
    expect(user.phone).toEqual(expect.any(String));
}

function verifyCartFields(cart: Cart): void {
    expect(cart.id, 'Cart ID should be a positive integer.').toEqual(expect.any(Number));
    expect(cart.id).toBeGreaterThan(0);
    expect(cart.userId).toBeGreaterThan(0);
    expect(Number.isNaN(Date.parse(cart.date)), 'Cart date should be a valid date.').toBe(false);
    expect(Array.isArray(cart.products)).toBe(true);
    for (const product of cart.products) {
        expect(product.productId).toBeGreaterThan(0);
        expect(product.quantity).toBeGreaterThan(0);
    }
}

function verifyIdsSorted(ids: number[], order: 'asc' | 'desc', resource: string): void {
    const sortedIds = [...ids].sort((first, second) =>
        order === 'asc' ? first - second : second - first);
    expect(ids, `${resource} IDs should be sorted ${order}ending.`).toEqual(sortedIds);
}

async function createProduct(request: APIRequestContext): Promise<{ payload: ProductPayload; product: Product }> {
    const payload = makeProductPayload();
    const response = await request.post(endpoint(Routes.CREATE_PRODUCT), { data: payload });
    expect(response.status(), 'Creating a product should return HTTP 201.').toBe(201);
    const product = await response.json() as Product;
    expect(Number.isInteger(product.id), 'Created product response should include an integer ID.').toBe(true);
    return { payload, product };
}

async function deleteProduct(request: APIRequestContext, productId: number): Promise<void> {
    const response = await request.delete(endpoint(
        buildRoute(Routes.DELETE_PRODUCT, { id: productId }),
    ));
    expect(response.status(), 'Deleting a product should return HTTP 200.').toBe(200);
}

async function createUser(request: APIRequestContext): Promise<{ payload: UserPayload; userId: number }> {
    const payload = makeUserPayload();
    const response = await request.post(endpoint(Routes.CREATE_USER), { data: payload });
    expect(response.status(), 'Creating a user should return HTTP 201.').toBe(201);
    const created = await response.json() as { id: number };
    expect(Number.isInteger(created.id), 'Created user response should include an integer ID.').toBe(true);
    expect(created.id).toBeGreaterThan(0);
    return { payload, userId: created.id };
}

async function deleteUser(request: APIRequestContext, userId: number): Promise<void> {
    const response = await request.delete(endpoint(
        buildRoute(Routes.DELETE_USER, { id: userId }),
    ));
    expect(response.status(), 'Deleting a user should return HTTP 200.').toBe(200);
}

async function createCart(request: APIRequestContext): Promise<{ payload: CartPayload; cart: Cart }> {
    const payload = makeCartPayload();
    const response = await request.post(endpoint(Routes.CREATE_CART), { data: payload });
    expect(response.status(), 'Creating a cart should return HTTP 201.').toBe(201);
    const cart = await response.json() as Cart;
    expect(Number.isInteger(cart.id), 'Created cart response should include an integer ID.').toBe(true);
    return { payload, cart };
}

async function deleteCart(request: APIRequestContext, cartId: number): Promise<void> {
    const response = await request.delete(endpoint(
        buildRoute(Routes.DELETE_CART, { id: cartId }),
    ));
    expect(response.status(), 'Deleting a cart should return HTTP 200.').toBe(200);
}

function makeCartUpdatePayload(cart: Cart): CartPayload {
    const originalProducts = cart.products;
    let updateProducts = originalProducts;

    if (originalProducts.length > 0) {
        updateProducts = originalProducts.map((product, index) =>
            index === 0 ? { ...product, quantity: product.quantity + 1 } : product);
    } else {
        updateProducts = [{ productId: PRODUCT_ID, quantity: 2 }];
    }

    expect(
        updateProducts.some((product, index) =>
            product.quantity !== originalProducts[index]?.quantity),
        'Cart update should change at least one product quantity.',
    ).toBe(true);

    return {
        ...RandomDataUtil.generateUpdatedCartPayload(cart.userId),
        userId: cart.userId,
        products: updateProducts,
    };
}

test.describe('Fake Store Authentication API', () => {
    test('POST - Successful login returns a non-empty token @master @sanity @api', async ({ request }) => {
        const userResponse = await request.get(endpoint(
            buildRoute(Routes.GET_USER_BY_ID, { id: USER_ID }),
        ));
        expect(userResponse.status(), 'The configured seed user should be retrievable.').toBe(200);
        const user = await userResponse.json() as User;

        const response = await request.post(endpoint(Routes.AUTH_LOGIN), {
            data: {
                username: user.username,
                password: user.password,
            },
        });
        expect(response.status(), 'Valid seeded credentials should return HTTP 201.').toBe(201);
        const body = await response.json() as { token?: unknown };
        expect(typeof body.token, 'Login response token should be a string.').toBe('string');
        expect((body.token as string).length, 'Login response token should not be empty.').toBeGreaterThan(0);
    });

    test('POST - Invalid login returns the expected error @master @regression @api', async ({ request }) => {
        const response = await request.post(endpoint(Routes.AUTH_LOGIN), {
            data: RandomDataUtil.generateInvalidLoginPayload(),
        });
        expect(response.status(), 'Invalid credentials should return HTTP 401.').toBe(401);
        expect((await response.text()).trim()).toBe('username or password is incorrect');
    });
});

test.describe('Fake Store Products API', () => {
    test('GET - All products @master @sanity @api', async ({ request }) => {
        const response = await request.get(endpoint(Routes.GET_ALL_PRODUCTS));
        expect(response.status(), 'Fetching all products should return HTTP 200.').toBe(200);
        const body = await response.json() as Product[];
        expect(Array.isArray(body)).toBe(true);
        expect(body.length, 'At least one product should be returned.').toBeGreaterThan(0);
        for (const product of body) {
            verifyProductFields(product);
        }
    });

    test('GET - Product by ID @master @sanity @api', async ({ request }) => {
        const response = await request.get(endpoint(
            buildRoute(Routes.GET_PRODUCT_BY_ID, { id: PRODUCT_ID }),
        ));
        expect(response.status(), 'Fetching a known product should return HTTP 200.').toBe(200);
        const product = await response.json() as Product;
        expect(product.id).toBe(PRODUCT_ID);
        verifyProductFields(product);
    });

    test('GET - Products with limit @master @regression @api', async ({ request }) => {
        const response = await request.get(endpoint(
            buildRoute(Routes.GET_PRODUCTS_WITH_LIMIT, { limit: LIMIT }),
        ));
        expect(response.status()).toBe(200);
        const products = await response.json() as Product[];
        expect(Array.isArray(products)).toBe(true);
        expect(products.length, 'Product count should match the requested limit.').toBe(LIMIT);
    });

    test('GET - Products sorted ascending @master @regression @api', async ({ request }) => {
        const response = await request.get(endpoint(
            buildRoute(Routes.GET_PRODUCTS_SORTED, { order: 'asc' }),
        ));
        expect(response.status()).toBe(200);
        const products = await response.json() as Product[];
        verifyIdsSorted(products.map((product) => product.id), 'asc', 'Product');
    });

    test('GET - Products sorted descending @master @regression @api', async ({ request }) => {
        const response = await request.get(endpoint(
            buildRoute(Routes.GET_PRODUCTS_SORTED, { order: 'desc' }),
        ));
        expect(response.status()).toBe(200);
        const products = await response.json() as Product[];
        verifyIdsSorted(products.map((product) => product.id), 'desc', 'Product');
    });

    test('GET - All product categories @master @sanity @api', async ({ request }) => {
        const response = await request.get(endpoint(Routes.GET_ALL_CATEGORIES));
        expect(response.status()).toBe(200);
        const categories = await response.json() as string[];
        expect(Array.isArray(categories)).toBe(true);
        expect(categories.length, 'Category list should not be empty.').toBeGreaterThan(0);
        for (const category of categories) {
            expect(category.length).toBeGreaterThan(0);
        }
    });

    test('GET - Products by category @master @regression @api', async ({ request }) => {
        const response = await request.get(endpoint(
            buildRoute(Routes.GET_PRODUCTS_BY_CATEGORY, { category: PRODUCT_CATEGORY }),
        ));
        expect(response.status()).toBe(200);
        const products = await response.json() as Product[];
        expect(Array.isArray(products)).toBe(true);
        expect(products.length, 'The selected category should contain products.').toBeGreaterThan(0);
        for (const product of products) {
            expect(product.category).toBe(PRODUCT_CATEGORY);
        }
    });

    test('POST - Create product @master @regression @api', async ({ request }) => {
        const { payload, product } = await createProduct(request);
        try {
            expect(product.title).toBe(payload.title);
            expect(product.price).toBe(payload.price);
            expect(product.category).toBe(payload.category);
            expect(product.image).toBe(payload.image);
        } finally {
            await deleteProduct(request, product.id);
        }
    });

    test('PUT - Update product @master @regression @api', async ({ request }) => {
        const { product } = await createProduct(request);
        const payload = {
            ...RandomDataUtil.generateUpdatedProductPayload(),
            category: PRODUCT_CATEGORY,
        };
        try {
            const response = await request.put(endpoint(
                buildRoute(Routes.UPDATE_PRODUCT, { id: product.id }),
            ), { data: payload });
            expect(response.status(), 'Updating a product should return HTTP 200.').toBe(200);
            const updated = await response.json() as Product;
            expect(updated.id).toBe(product.id);
            expect(updated.title).toBe(payload.title);
            expect(updated.price).toBe(payload.price);
            expect(updated.category).toBe(payload.category);
            expect(updated.image).toBe(payload.image);
        } finally {
            await deleteProduct(request, product.id);
        }
    });

    test('DELETE - Product @master @regression @api', async ({ request }) => {
        const { product } = await createProduct(request);
        await deleteProduct(request, product.id);
    });

    test('GET - Product response schema @master @regression @api', async ({ request }) => {
        const response = await request.get(endpoint(
            buildRoute(Routes.GET_PRODUCT_BY_ID, { id: PRODUCT_ID }),
        ));
        expect(response.status()).toBe(200);
        const product = await response.json();
        const errors = getSchemaValidationErrors(product, productSchema);
        expect(errors, `Product schema validation errors: ${errors.join('; ')}`).toEqual([]);
    });
});

test.describe('Fake Store Users API', () => {
    test('GET - All users @master @sanity @api', async ({ request }) => {
        const response = await request.get(endpoint(Routes.GET_ALL_USERS));
        expect(response.status()).toBe(200);
        const users = await response.json() as User[];
        expect(Array.isArray(users)).toBe(true);
        expect(users.length, 'At least one user should be returned.').toBeGreaterThan(0);
        for (const user of users) {
            verifyUserFields(user);
        }
    });

    test('GET - User by ID @master @sanity @api', async ({ request }) => {
        const response = await request.get(endpoint(
            buildRoute(Routes.GET_USER_BY_ID, { id: USER_ID }),
        ));
        expect(response.status()).toBe(200);
        const user = await response.json() as User;
        expect(user.id).toBe(USER_ID);
        verifyUserFields(user);
    });

    test('GET - Users with limit @master @regression @api', async ({ request }) => {
        const response = await request.get(endpoint(
            buildRoute(Routes.GET_USERS_WITH_LIMIT, { limit: LIMIT }),
        ));
        expect(response.status()).toBe(200);
        const users = await response.json() as User[];
        expect(Array.isArray(users)).toBe(true);
        expect(users.length, 'User count should match the requested limit.').toBe(LIMIT);
    });

    test('GET - Users sorted ascending @master @regression @api', async ({ request }) => {
        const response = await request.get(endpoint(
            buildRoute(Routes.GET_USERS_SORTED, { order: 'asc' }),
        ));
        expect(response.status()).toBe(200);
        const users = await response.json() as User[];
        verifyIdsSorted(users.map((user) => user.id), 'asc', 'User');
    });

    test('GET - Users sorted descending @master @regression @api', async ({ request }) => {
        const response = await request.get(endpoint(
            buildRoute(Routes.GET_USERS_SORTED, { order: 'desc' }),
        ));
        expect(response.status()).toBe(200);
        const users = await response.json() as User[];
        verifyIdsSorted(users.map((user) => user.id), 'desc', 'User');
    });

    test('POST - Create user @master @regression @api', async ({ request }) => {
        const { userId } = await createUser(request);
        await deleteUser(request, userId);
    });

    test('PUT - Update user @master @regression @api', async ({ request }) => {
        const { userId } = await createUser(request);
        const payload = RandomDataUtil.generateUserUpdatePayload();
        try {
            const response = await request.put(endpoint(
                buildRoute(Routes.UPDATE_USER, { id: userId }),
            ), { data: payload });
            expect(response.status(), 'Updating a user should return HTTP 200.').toBe(200);
            const updated = await response.json() as Omit<User, 'id'> & { id?: number };
            if (updated.id !== undefined) {
                expect(updated.id).toBe(userId);
            }
            expect(updated.email).toBe(payload.email);
            expect(updated.username).toBe(payload.username);
            expect(updated.name.firstname).toBe(payload.name.firstname);
            expect(updated.name.lastname).toBe(payload.name.lastname);
        } finally {
            await deleteUser(request, userId);
        }
    });

    test('DELETE - User @master @regression @api', async ({ request }) => {
        const { userId } = await createUser(request);
        await deleteUser(request, userId);
    });

    test('GET - User response schema @master @regression @api', async ({ request }) => {
        const response = await request.get(endpoint(
            buildRoute(Routes.GET_USER_BY_ID, { id: USER_ID }),
        ));
        expect(response.status()).toBe(200);
        const user = await response.json();
        const errors = getSchemaValidationErrors(user, userSchema);
        expect(errors, `User schema validation errors: ${errors.join('; ')}`).toEqual([]);
    });
});

test.describe('Fake Store Carts API', () => {
    test('GET - All carts @master @sanity @api', async ({ request }) => {
        const response = await request.get(endpoint(Routes.GET_ALL_CARTS));
        expect(response.status()).toBe(200);
        const carts = await response.json() as Cart[];
        expect(Array.isArray(carts)).toBe(true);
        expect(carts.length, 'At least one cart should be returned.').toBeGreaterThan(0);
    });

    test('GET - Cart by ID @master @sanity @api', async ({ request }) => {
        const response = await request.get(endpoint(
            buildRoute(Routes.GET_CART_BY_ID, { id: CART_ID }),
        ));
        expect(response.status()).toBe(200);
        const cart = await response.json() as Cart;
        expect(cart.id).toBe(CART_ID);
        verifyCartFields(cart);
    });

    test('GET - Carts by date range @master @regression @api', async ({ request }) => {
        const response = await request.get(endpoint(buildRoute(Routes.GET_CARTS_BY_DATE_RANGE, {
            startdate: START_DATE,
            enddate: END_DATE,
        })));
        expect(response.status()).toBe(200);
        const carts = await response.json() as Cart[];
        expect(Array.isArray(carts)).toBe(true);
        for (const cart of carts) {
            const cartDate = new Date(cart.date).toISOString().slice(0, 10);
            expect(cartDate >= START_DATE && cartDate <= END_DATE,
                `Cart date ${cartDate} should fall within the requested range.`).toBe(true);
        }
    });

    test('GET - Carts for a user @master @regression @api', async ({ request }) => {
        const response = await request.get(endpoint(
            buildRoute(Routes.GET_USER_CART, { userId: USER_ID }),
        ));
        expect(response.status()).toBe(200);
        const carts = await response.json() as Cart[];
        expect(Array.isArray(carts)).toBe(true);
        expect(carts.length, 'The configured user should have carts.').toBeGreaterThan(0);
        for (const cart of carts) {
            expect(cart.userId).toBe(USER_ID);
        }
    });

    test('GET - Carts with limit @master @regression @api', async ({ request }) => {
        const response = await request.get(endpoint(
            buildRoute(Routes.GET_CARTS_WITH_LIMIT, { limit: LIMIT }),
        ));
        expect(response.status()).toBe(200);
        const carts = await response.json() as Cart[];
        expect(Array.isArray(carts)).toBe(true);
        expect(carts.length, 'Cart count should match the requested limit.').toBe(LIMIT);
    });

    test('GET - Carts sorted ascending @master @regression @api', async ({ request }) => {
        const response = await request.get(endpoint(
            buildRoute(Routes.GET_CARTS_SORTED, { order: 'asc' }),
        ));
        expect(response.status()).toBe(200);
        const carts = await response.json() as Cart[];
        verifyIdsSorted(carts.map((cart) => cart.id), 'asc', 'Cart');
    });

    test('GET - Carts sorted descending @master @regression @api', async ({ request }) => {
        const response = await request.get(endpoint(
            buildRoute(Routes.GET_CARTS_SORTED, { order: 'desc' }),
        ));
        expect(response.status()).toBe(200);
        const carts = await response.json() as Cart[];
        verifyIdsSorted(carts.map((cart) => cart.id), 'desc', 'Cart');
    });

    test('POST - Create cart @master @regression @api', async ({ request }) => {
        const { payload, cart } = await createCart(request);
        try {
            expect(cart.userId).toBe(payload.userId);
            expect(cart.products).toEqual(payload.products);
        } finally {
            await deleteCart(request, cart.id);
        }
    });

    test('PUT - Update cart @master @regression @api', async ({ request }) => {
        const { cart } = await createCart(request);
        const payload = makeCartUpdatePayload(cart);
        try {
            const response = await request.put(endpoint(
                buildRoute(Routes.UPDATE_CART, { id: cart.id }),
            ), { data: payload });
            expect(response.status(), 'Updating a cart should return HTTP 200.').toBe(200);
            const updated = await response.json() as Cart;
            expect(updated.id).toBe(cart.id);
            expect(updated.userId).toBe(cart.userId);
            expect(updated.products[0].quantity).toBe(payload.products[0].quantity);
            expect(updated.products[0].quantity).not.toBe(cart.products[0].quantity);
        } finally {
            await deleteCart(request, cart.id);
        }
    });

    test('DELETE - Cart @master @regression @api', async ({ request }) => {
        const { cart } = await createCart(request);
        await deleteCart(request, cart.id);
    });

    test('GET - Cart response schema @master @regression @api', async ({ request }) => {
        const response = await request.get(endpoint(
            buildRoute(Routes.GET_CART_BY_ID, { id: CART_ID }),
        ));
        expect(response.status()).toBe(200);
        const cart = await response.json();
        const errors = getSchemaValidationErrors(cart, cartSchema);
        expect(errors, `Cart schema validation errors: ${errors.join('; ')}`).toEqual([]);
    });
});

test.describe('Fake Store CRUD Workflows', () => {
    test('Workflow - Create, update, and delete product @master @regression @api', async ({ request }) => {
        const { product } = await createProduct(request);
        const updatedPayload = {
            ...RandomDataUtil.generateUpdatedProductPayload(),
            category: PRODUCT_CATEGORY,
        };

        await test.step('Create a product and capture its returned ID', async () => {
            expect(product.id).toBeGreaterThan(0);
        });
        await test.step('Update the created product', async () => {
            const response = await request.put(endpoint(
                buildRoute(Routes.UPDATE_PRODUCT, { id: product.id }),
            ), { data: updatedPayload });
            expect(response.status()).toBe(200);
            const updated = await response.json() as Product;
            expect(updated.id).toBe(product.id);
            expect(updated.title).toBe(updatedPayload.title);
            expect(updated.price).toBe(updatedPayload.price);
        });
        await test.step('Delete the same product', async () => {
            await deleteProduct(request, product.id);
        });
    });

    test('Workflow - Create, update, and delete user @master @regression @api', async ({ request }) => {
        const { userId } = await createUser(request);
        const updatedPayload = RandomDataUtil.generateUserUpdatePayload();

        await test.step('Create a user and capture its returned ID', async () => {
            expect(userId).toBeGreaterThan(0);
        });
        await test.step('Update the created user', async () => {
            const response = await request.put(endpoint(
                buildRoute(Routes.UPDATE_USER, { id: userId }),
            ), { data: updatedPayload });
            expect(response.status()).toBe(200);
            const updated = await response.json() as Omit<User, 'id'> & { id?: number };
            expect(updated.email).toBe(updatedPayload.email);
            expect(updated.username).toBe(updatedPayload.username);
            expect(updated.name.firstname).toBe(updatedPayload.name.firstname);
            if (updated.id !== undefined) {
                expect(updated.id).toBe(userId);
            }
        });
        await test.step('Delete the same user', async () => {
            await deleteUser(request, userId);
        });
    });

    test('Workflow - Create, update, and delete cart @master @regression @api', async ({ request }) => {
        const { payload, cart } = await createCart(request);
        const updatedPayload = makeCartUpdatePayload(cart);

        await test.step('Create a cart and verify its returned user and products', async () => {
            expect(cart.id).toBeGreaterThan(0);
            expect(cart.userId).toBe(payload.userId);
            expect(cart.products).toEqual(payload.products);
        });
        await test.step('Update the same cart quantity', async () => {
            const response = await request.put(endpoint(
                buildRoute(Routes.UPDATE_CART, { id: cart.id }),
            ), { data: updatedPayload });
            expect(response.status()).toBe(200);
            const updated = await response.json() as Cart;
            expect(updated.id).toBe(cart.id);
            expect(updated.products[0].quantity).toBe(updatedPayload.products[0].quantity);
            expect(updated.products[0].quantity).not.toBe(cart.products[0].quantity);
        });
        await test.step('Delete the same cart', async () => {
            await deleteCart(request, cart.id);
        });
    });
});
