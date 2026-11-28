// TODO (parte 4): la lógica del SERVIDOR al recibir un pedido (en el curso sería la vista de Django REST Framework).
//
//   payload  { customer, lines, payment, total? }   `total` es el que calculó el navegador: NO se usa
//   catalog  el catálogo del servidor
//
// 1. Valida el pedido COMPLETO con validateOrder. Si hay errores, lanza un Error("Pedido inválido") con una propiedad
//    `errors` (el arreglo de validateOrder): Object.assign(new Error("Pedido inválido"), { errors }).
// 2. Calcula subtotal, envío y total con orderTotal y el catálogo.
// 3. Devuelve el pedido creado: { id, status: "creado", customer, payment, lines, subtotal, shipping, total }
//    - id con la forma "PED-0001", "PED-0002"... (un contador del módulo)
//    - lines: [{ productId, name, qty, unitPrice }] con el nombre y el precio del CATÁLOGO (el precio de ese momento)
//
// Es una función async: devuelve una promesa. Pista: src/test/createOrder.test.js.
import { validateOrder } from "./validateOrder.js";
import { orderTotal } from "./orderTotal.js";

let counter = 0;

export async function createOrder(payload, catalog) {
  // 1. El servidor vuelve a validar TODO, aunque el formulario ya lo haya hecho: quien llama puede no usar la pantalla.
  const errors = validateOrder(payload, catalog);
  if (errors.length > 0) throw Object.assign(new Error("Pedido inválido"), { errors });

  // 2. El total se recalcula con el catálogo; payload.total y line.price no se leen en ningún momento.
  const { subtotal, shipping, total } = orderTotal(payload.lines, catalog);

  // 3. Cada línea guarda el nombre y el precio del catálogo de este momento. Se copian solo los campos conocidos,
  //    así el pedido no arrastra nada extra que haya mandado el navegador ni comparte objetos con el payload.
  const lines = payload.lines.map(({ productId, qty }) => {
    const product = catalog.find((p) => p.id === productId);
    return { productId, name: product.name, qty, unitPrice: product.price };
  });
  const { name, email, phone, address } = payload.customer;

  counter += 1;
  return {
    id: `PED-${String(counter).padStart(4, "0")}`,
    status: "creado",
    customer: { name, email, phone, address },
    payment: { method: payload.payment.method },
    lines,
    subtotal,
    shipping,
    total,
  };
}
