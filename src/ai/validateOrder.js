const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE = /^9\d{8}$/;

export const PAYMENT_METHODS = ["card", "yape"];

export function validateOrder(order, catalog) {
  const errors = [];
  const customer = order?.customer ?? {};

  if (typeof customer.name !== "string" || customer.name.trim().length < 3) {
    errors.push({ field: "name", code: "nombre" });
  }
  if (typeof customer.email !== "string" || !EMAIL.test(customer.email.trim())) {
    errors.push({ field: "email", code: "email" });
  }
  if (typeof customer.phone !== "string" || !PHONE.test(customer.phone.trim())) {
    errors.push({ field: "phone", code: "telefono" });
  }
  if (typeof customer.address !== "string" || customer.address.trim().length < 5) {
    errors.push({ field: "address", code: "direccion" });
  }

  // Las líneas del pedido: que haya alguna, que cada producto exista, que la cantidad sea un entero >= 1 y que alcance
  // el stock del catálogo. Sin esto, el servidor no puede revalidar lo que manda el navegador.
  const lines = Array.isArray(order?.lines) ? order.lines : [];
  if (lines.length === 0) errors.push({ field: "lines", code: "vacio" });
  lines.forEach((line, i) => {
    const field = `lines[${i}]`;
    const product = catalog.find((p) => p.id === line?.productId);
    const qty = line?.qty;
    if (!product) errors.push({ field, code: "producto" });
    if (!Number.isInteger(qty) || qty < 1) errors.push({ field, code: "cantidad" });
    else if (product && qty > product.stock) errors.push({ field, code: "stock" });
  });

  if (!PAYMENT_METHODS.includes(order?.payment?.method)) {
    errors.push({ field: "payment", code: "pago" });
  }
  return errors;
}
