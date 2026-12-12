// A few sample products so a new shop can try selling right away (names follow the app language).
export function sampleProducts(lang) {
  const km = lang === 'km'
  return [
    { name: km ? 'កាហ្វេ' : 'Coffee', priceCents: 150, costCents: 60, category: km ? 'ភេសជ្ជៈ' : 'Drinks', stock: 50,
      options: [{ name: km ? 'ទំហំ' : 'Size', required: true, choices: [{ label: 'S', priceCents: 0 }, { label: 'M', priceCents: 50 }, { label: 'L', priceCents: 100 }] }] },
    { name: km ? 'តែទឹកកក' : 'Iced tea', priceCents: 100, costCents: 35, category: km ? 'ភេសជ្ជៈ' : 'Drinks', stock: 40 },
    { name: km ? 'ទឹកសុទ្ធ' : 'Water', priceCents: 50, costCents: 20, category: km ? 'ភេសជ្ជៈ' : 'Drinks', stock: 100 },
    { name: km ? 'នំប៉័ង' : 'Bread', priceCents: 75, costCents: 30, category: km ? 'អាហារ' : 'Food', stock: 30 },
    { name: km ? 'នំខេក' : 'Cake', priceCents: 250, costCents: 110, category: km ? 'អាហារ' : 'Food', stock: 12 },
  ]
}
