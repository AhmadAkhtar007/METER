// The whole price list. Every number on the page comes from here.
const PRICING = {
  min: 100_000, // where the slider starts, in calls per month
  max: 50_000_000, // where it ends
  start: { calls: 2_400_000, seats: 10, annual: true }, // what a visitor sees first
  seat: 18, // dollars per seat, per month
  annualDiscount: 0.15,

  // Each band of calls is billed at its own rate, in dollars per 1,000 calls.
  // Rates should fall from one band to the next.
  bands: [
    { from: 0, rate: 0.8 },
    { from: 250_000, rate: 0.6 },
    { from: 1_000_000, rate: 0.45 },
    { from: 5_000_000, rate: 0.3 },
    { from: 20_000_000, rate: 0.18 },
  ],

  // Flat monthly fees. `icon` is an SVG path on a 30 by 30 grid.
  addons: [
    {
      id: 'stripe',
      name: 'Stripe invoicing',
      note: 'Usage posts to each customer’s invoice',
      fee: 49,
      on: true,
      bg: 'linear-gradient(#6f6bff,#5a55ee)',
      icon: 'M10 7.5h10v15l-2.5-1.6-2.5 1.6-2.5-1.6-2.5 1.6zM13 12h4M13 15.5h4',
    },
    {
      id: 'slack',
      name: 'Slack spend alerts',
      note: 'Pings the channel at 80% of budget',
      fee: 19,
      on: true,
      bg: 'linear-gradient(#54235a,#42194a)',
      icon: 'M9 19.5c1.5-1.5 1.5-3 1.5-5.5a4.5 4.5 0 0 1 9 0c0 2.5 0 4 1.5 5.5zM13.5 22.3h3',
    },
    {
      id: 'cloudflare',
      name: 'Cloudflare metering',
      note: 'Counts requests at the edge, no SDK',
      fee: 79,
      on: true,
      bg: 'linear-gradient(#f6902c,#e67a17)',
      icon: 'M8.5 20a7.5 7.5 0 1 1 13 0M15 17l3.5-4',
    },
  ],
};

// Graduated billing: only the calls above a price break get the lower rate.
const usageCost = (calls) =>
  PRICING.bands.reduce((sum, band, i) => {
    const to = PRICING.bands[i + 1]?.from ?? Infinity;
    return sum + (Math.max(0, Math.min(calls, to) - band.from) / 1000) * band.rate;
  }, 0);
