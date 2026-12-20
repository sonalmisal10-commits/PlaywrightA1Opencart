import Ajv, { AnySchema } from 'ajv';

const ajv = new Ajv({ allErrors: true, strict: false });

ajv.addFormat('email', /^[^\s@]+@[^\s@]+\.[^\s@]+$/);
ajv.addFormat('uri', (value: string) => {
    try {
        const url = new URL(value);
        return Boolean(url.protocol && url.hostname);
    } catch {
        return false;
    }
});
ajv.addFormat('date-time', (value: string) =>
    /^\d{4}-\d{2}-\d{2}T/.test(value) && !Number.isNaN(Date.parse(value)));
ajv.addFormat('date', (value: string) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
        return false;
    }
    const parsedDate = new Date(`${value}T00:00:00Z`);
    return !Number.isNaN(parsedDate.getTime()) && parsedDate.toISOString().slice(0, 10) === value;
});

export function getSchemaValidationErrors(data: unknown, schema: object): string[] {
    const validate = ajv.compile(schema as AnySchema);
    if (validate(data)) {
        return [];
    }
    return (validate.errors || []).map((error) =>
        `${error.instancePath || '/'} ${error.message || 'does not match the schema'}`);
}
