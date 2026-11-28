import { useRef, useState } from "react";
import { validateOrder } from "./validateOrder.js";
import { orderTotal } from "./orderTotal.js";

export const STEPS = ["datos", "pago", "resumen"];
export const EMPTY_FORM = { name: "", email: "", phone: "", address: "", method: "card" };

// TODO (parte 5): el hook del checkout por pasos. Los pasos son "datos" -> "pago" -> "resumen" y, al crearse el
// pedido, "confirmado". Recibe { lines, catalog, createOrder }: createOrder es la función que habla con el servidor
// (se inyecta, como fetchPlans en la S11: así la prueba controla cuándo y cómo responde).
//
// Devuelve { step, form, errors, submitting, order, error, setField, next, back, submit, reset }:
//
//   step, form   el paso actual y todo lo escrito (name, email, phone, address, method). Empieza en "datos" con EMPTY_FORM.
//   setField(name, value)  actualiza un campo del formulario sin tocar los demás.
//   next()       valida SOLO los campos del paso actual con validateOrder (datos: name, email, phone, address; pago: payment).
//                Si hay errores: `errors` queda como { campo: código } (por ejemplo { email: "email" }), no avanza y
//                devuelve false. Si no: borra los errores, avanza un paso y devuelve true. Desde "resumen" no hace nada.
//   back()       vuelve un paso (no baja de "datos"), borra errores y CONSERVA todo lo escrito.
//   submit()     solo en "resumen". Llama UNA vez a createOrder({ customer, lines, payment, total }) donde lines son
//                { productId, qty, price } de las líneas del carrito y total es orderTotal(...).total (provisional).
//                Mientras espera, submitting es true. Si responde: guarda `order` y pasa a "confirmado". Si falla:
//                guarda el error en `error`, vuelve a submitting false y se queda en "resumen" para reintentar.
//                Una segunda llamada mientras hay una en vuelo NO envía otro pedido, ni siquiera si ocurre en el mismo
//                instante (antes de que React dibuje de nuevo).
//   reset()      vuelve a empezar.
//
// Importa validateOrder y orderTotal de "./validateOrder.js" y "./orderTotal.js". Pista: src/test/useCheckout.test.jsx.
// Qué campos de validateOrder se revisan en cada paso.
const STEP_FIELDS = { datos: ["name", "email", "phone", "address"], pago: ["payment"] };

// El pedido tal como lo mandaría el navegador, armado a partir de lo escrito y del carrito.
function buildPayload(form, lines, catalog) {
  const { name, email, phone, address, method } = form;
  return {
    customer: { name, email, phone, address },
    lines: lines.map(({ productId, qty, price }) => ({ productId, qty, price })),
    payment: { method },
    total: orderTotal(lines, catalog).total, // provisional: el servidor lo vuelve a calcular y no lo usa
  };
}

export function useCheckout({ lines, catalog, createOrder }) {
  // Todo lo escrito vive en UN solo estado, aquí: cambiar de paso solo cambia `step`, nunca reinicia `form`.
  const [step, setStep] = useState("datos");
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [order, setOrder] = useState(null);
  const [error, setError] = useState(null);
  // La guardia del doble envío. Un ref cambia en el acto (sin esperar a que React dibuje), así que el segundo clic
  // del mismo instante ya lo ve en true. `submitting` es solo para la pantalla.
  const inFlight = useRef(false);

  const setField = (name, value) => setForm((current) => ({ ...current, [name]: value }));

  const next = () => {
    const fields = STEP_FIELDS[step];
    if (!fields) return false; // desde "resumen" (o "confirmado") no hace nada
    const found = {};
    for (const e of validateOrder({ customer: form, lines, payment: { method: form.method } }, catalog)) {
      if (fields.includes(e.field)) found[e.field] = e.code;
    }
    if (Object.keys(found).length > 0) {
      setErrors(found);
      return false;
    }
    setErrors({});
    setStep(STEPS[STEPS.indexOf(step) + 1]);
    return true;
  };

  const back = () => {
    const i = STEPS.indexOf(step);
    if (i > 0) setStep(STEPS[i - 1]);
    setErrors({});
  };

  const submit = async () => {
    if (step !== "resumen" || inFlight.current) return null;
    inFlight.current = true;
    setSubmitting(true);
    setError(null);
    try {
      const created = await createOrder(buildPayload(form, lines, catalog));
      setOrder(created);
      setStep("confirmado");
      return created;
    } catch (err) {
      setError(err);
      inFlight.current = false; // se puede reintentar
      return null;
    } finally {
      setSubmitting(false);
    }
  };

  const reset = () => {
    inFlight.current = false;
    setStep("datos");
    setForm(EMPTY_FORM);
    setErrors({});
    setSubmitting(false);
    setOrder(null);
    setError(null);
  };

  return { step, form, errors, submitting, order, error, setField, next, back, submit, reset };
}
