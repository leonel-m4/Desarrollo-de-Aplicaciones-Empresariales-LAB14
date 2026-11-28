export function filterProducts(products, { query = "", category = "all", maxPrice = null } = {}) {
  const q = query.trim().toLowerCase();
  return products.filter((p) => {
    const byQuery = q === "" || p.name.toLowerCase().includes(q);
    const byCategory = category === "all" || category === "" || p.category === category;
    const byPrice = maxPrice === null || p.price <= maxPrice;
    // Los tres filtros se combinan SIEMPRE con &&: el producto tiene que cumplir todos los que están activos.
    return byQuery && byCategory && byPrice;
  });
}
