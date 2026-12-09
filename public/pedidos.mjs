export const deliveryFee = 50;

export function validateItems(items) {
    const entries = Object.entries(items ?? {});
    if (entries.length < 1 || entries.length > 10 || entries.some(([id, quantity]) =>
        !/^[A-Za-z0-9_-]{1,60}$/.test(id) || !Number.isSafeInteger(quantity) || quantity < 1 || quantity > 99
    )) {
        throw new Error('El pedido debe tener hasta 10 productos, con cantidades entre 1 y 99.');
    }
    return entries;
}

export function calculateOrder(items, catalog) {
    const detail = validateItems(items).map(([id, quantity]) => {
        const product = catalog.get(id);
        if (!product?.activo || !Number.isSafeInteger(product.precio) || product.stock < quantity) {
            throw new Error('Hay un producto agotado o con stock insuficiente.');
        }
        return { id, nombre: product.nombre, cantidad: quantity, precio: product.precio };
    });
    return { detail, total: detail.reduce((sum, item) => sum + item.precio * item.cantidad, deliveryFee) };
}
