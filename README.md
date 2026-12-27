<img src="docs/images/hero.webp" width="100%" alt="METER on a desktop and a phone. Headline: Know the bill before you build.">

# METER

**Modern Estimation Tool for Endpoint Rates**

METER is a price calculator for an API that bills by use. Move one slider and it shows the rate, the next price break and the full monthly bill.

No framework, no libraries, no build step. Clone it and open `index.html`.

> This is a working front-end demo. The product and its prices are made up, and the trial button doesn't sign anyone up.

[See it move](#see-it-move) · [What it does](#what-it-does) · [Use your own prices](#use-your-own-prices) · [Run it](#run-it) · [How it's built](#how-its-built) · [What's next](#whats-next)

## See it move

<img src="docs/images/demo.webp" width="100%" alt="Screen recording: dragging the slider from 160 thousand to 24 million calls while the bill updates, adding seats, switching add-ons off, then comparing monthly and annual billing.">

## What it does

### Shows how the price is worked out

Each band of calls has its own rate. Only the calls above a price break get the lower one, so nobody's bill jumps when they cross a line.

<img src="docs/images/bands.webp" width="100%" alt="2.4 million calls split into three bands: 250 thousand at 80 cents, 750 thousand at 60 cents and 1.4 million at 45 cents per 1,000. The total is 1,280 dollars.">

| Calls per month | Price per 1,000 |
| --- | --- |
| First 250K | $0.80 |
| 250K to 1M | $0.60 |
| 1M to 5M | $0.45 |
| 5M to 20M | $0.30 |
| Above 20M | $0.18 |

### Fits a side project and a big company

The slider runs from 100,000 to 50 million calls. It moves in larger steps as the numbers grow, so both ends are easy to set.

<img src="docs/images/sizes.webp" width="100%" alt="Three bills side by side, for a small, a growing and a large customer.">

The bill is always worked out from the number on screen, so anyone can check it by hand.

### Works on a phone

<img src="docs/images/phone.webp" width="100%" alt="Two phones showing the slider with the price per 1,000 calls, and the finished bill.">

### Small things that matter

- <kbd>←</kbd> and <kbd>→</kbd> move the slider. Hold <kbd>Shift</kbd> for bigger steps.
- <kbd>A</kbd> switches between monthly and annual billing.
- Screen readers hear the new total after each change.
- Animations switch off for people who ask their device for less motion.

## Use your own prices

Every number comes from one file, [`src/pricing.js`](src/pricing.js). Change the bands, the seat price, the discount or the add-ons, and the chart, the labels and the bill follow.

<img src="docs/images/config.webp" width="100%" alt="A different price list in pricing.js on the left, and the calculator showing those prices on the right.">

## Run it

```bash
git clone https://github.com/AhmadAkhtar007/METER.git
cd METER
python3 -m http.server 8000
```

Then open <http://localhost:8000>. Any static file server works, and so does opening `index.html` directly.

## How it's built

The app is plain HTML, CSS and JavaScript. The chart is drawn on a canvas, one small square at a time, and its height at any point is the average price per 1,000 calls. The slider uses a logarithmic scale, which is why 100K and 50M fit on the same line.

```text
index.html      the page
src/pricing.js  the price list and the billing rule
src/app.js      slider, chart, bill and keyboard
src/style.css   desktop and phone layouts
fonts/          Host Grotesk
docs/images/    pictures in this README
```

## What's next

- [ ] Put the chosen plan in the web address, so a quote can be shared
- [ ] Show prices in other currencies
- [ ] Compare two plans side by side
- [ ] Export the bill as a PDF

## Credits

- **Design:** based closely on an existing pricing calculator design. The code, logo, icons and avatars here were made for this project.
- **Font:** Host Grotesk, under the SIL Open Font License 1.1. See [`fonts/LICENSE.txt`](fonts/LICENSE.txt).
- **Names:** Stripe, Slack and Cloudflare appear only as example add-ons. This project has no connection to them.
