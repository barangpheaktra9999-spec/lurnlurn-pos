// Product options (size, sugar level, extras). A product can have groups:
//   options: [{ name: 'Size', required: true, choices: [{ label: 'Large', priceCents: 50 }, ...] }]
// A cart line for a product with options is identified by the product + the chosen labels.

export const cleanOptions = (groups) =>
  (Array.isArray(groups) ? groups : [])
    .map((g) => ({
      name: String(g.name || '').trim().slice(0, 30),
      required: !!g.required,
      choices: (g.choices || [])
        .map((c) => ({ label: String(c.label || '').trim().slice(0, 30), priceCents: Number.isInteger(c.priceCents) ? c.priceCents : 0 }))
        .filter((c) => c.label),
    }))
    .filter((g) => g.name && g.choices.length)

// picked = { [groupName]: choiceLabel } -> { suffix: "Large, Less sugar", extraCents: 50, key: "Size=Large|Sugar=Less" }
export function applyChoices(groups, picked) {
  const labels = []
  const keys = []
  let extraCents = 0
  for (const g of groups) {
    const c = g.choices.find((x) => x.label === picked[g.name])
    if (!c) {
      if (g.required) throw new Error('missing ' + g.name)
      continue
    }
    labels.push(c.label)
    keys.push(`${g.name}=${c.label}`)
    extraCents += c.priceCents
  }
  return { suffix: labels.join(', '), extraCents, key: keys.join('|') }
}

// Text <-> choices for the product form. "S, M=+0.25, L=+0.50" <-> [{label,priceCents}]
export function parseChoices(text) {
  return String(text)
    .split(',')
    .map((part) => {
      const [label, extra = ''] = part.split('=')
      const n = Number(String(extra).replace('+', '').trim() || 0)
      return { label: label.trim(), priceCents: Number.isFinite(n) && n >= 0 ? Math.round(n * 100) : 0 }
    })
    .filter((c) => c.label)
}
export const choicesToText = (choices) =>
  choices.map((c) => (c.priceCents ? `${c.label}=+${(c.priceCents / 100).toFixed(2)}` : c.label)).join(', ')
