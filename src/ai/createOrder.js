import { orderTotal } from "./orderTotal.js";
import { validateOrder } from "./validateOrder.js";

let counter = 0;

export async function createOrder(payload, catalog) {
  // El servidor NO se fía del formulario: quien llama a la API puede no haber pasado por la pantalla.
  const errors = validateOrder(payload, catalog);
  if (errors.length > 0) throw Object.assign(new Error("Pedido inválido"), { errors });

  // Subtotal, envío y total se recalculan con el catálogo; payload.total y line.price no se usan.
  const { subtotal, shipping, total } = orderTotal(payload.lines, catalog);

  counter += 1;
  const lines = payload.lines.map((line) => {
    const product = catalog.find((p) => p.id === line.productId);
    return { productId: line.productId, name: product.name, qty: line.qty, unitPrice: product.price };
  });
  return {
    id: `PED-${String(counter).padStart(4, "0")}`,
    status: "creado",
    customer: { ...payload.customer },
    payment: { method: payload.payment.method },
    lines,
    subtotal,
    shipping,
    total,
  };
}
