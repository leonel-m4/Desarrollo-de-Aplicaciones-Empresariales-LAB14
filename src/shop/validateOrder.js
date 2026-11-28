export const PAYMENT_METHODS = ["card", "yape"];

// TODO (parte 2): validar un pedido COMPLETO y devolver TODOS los errores, cada uno como { field, code }.
// Es la validación del SERVIDOR: el formulario puede repetirla para ayudar, pero esta es la que cuenta.
//
//   order = { customer: { name, email, phone, address }, lines: [{ productId, qty, price }], payment: { method } }
//
//   field "name"        code "nombre"     el nombre, recortado, tiene al menos 3 letras
//   field "email"       code "email"      forma usuario@dominio.ext, sin espacios
//   field "phone"       code "telefono"   9 dígitos y empieza con 9
//   field "address"     code "direccion"  al menos 5 caracteres
//   field "lines"       code "vacio"      el pedido tiene al menos una línea
//   field "lines[i]"    code "producto"   el producto existe en el catálogo
//                       code "cantidad"   qty es un ENTERO mayor o igual que 1
//                       code "stock"      qty no pasa de las existencias del producto
//   field "payment"     code "pago"       el medio es uno de PAYMENT_METHODS
//
// Un pedido sin errores devuelve []. Un dato que no es texto (null, número) cuenta como inválido, no revienta.
// Pista: las pruebas están en src/test/validateOrder.test.js.
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE = /^9\d{8}$/;
const LETTER = /\p{L}/gu;

// Un dato que no es texto se trata como "" (inválido), así nunca se llama a .trim() sobre null o un número.
const text = (value) => (typeof value === "string" ? value : "");

export function validateOrder(order, catalog) {
  const errors = [];
  const customer = order?.customer ?? {};

  const name = text(customer.name).trim();
  if ((name.match(LETTER) ?? []).length < 3) errors.push({ field: "name", code: "nombre" });
  if (!EMAIL.test(text(customer.email))) errors.push({ field: "email", code: "email" });
  if (!PHONE.test(text(customer.phone))) errors.push({ field: "phone", code: "telefono" });
  if (text(customer.address).trim().length < 5) errors.push({ field: "address", code: "direccion" });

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

  if (!PAYMENT_METHODS.includes(order?.payment?.method)) errors.push({ field: "payment", code: "pago" });

  return errors;
}
