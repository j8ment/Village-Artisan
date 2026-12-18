# Village Artisan Yarns: website and web app

A fast, mobile-first storefront that reads your products live from Shopify and sends buyers to Shopify's own checkout. Shopify handles payments, taxes, shipping, orders, and customer accounts. On an iPhone, visitors can tap Share > Add to Home Screen to install it like an app.

There is no build step. The site is plain HTML, CSS, and JavaScript, so any static host can serve it.

## What is in it

- **Shop:** every active product, with search, filters, photos, options, and a bag.
- **Patterns:** products from a Shopify collection named `patterns`.
- **Learn:** two step-by-step lessons with tick boxes (edit them in `js/content.js`).
- **Journal:** three starter articles (replace them in `js/content.js`).
- **Checkout and account:** Shopify's hosted checkout, and a link to the customer account.

Not in this version: Community posts, comments, and sign-in inside the site. Those need their own backend (see "Next phases").

## 1. Get your Storefront access token

1. In Shopify admin, open the [App Store](https://apps.shopify.com/search?q=headless) and install the **Headless** channel.
2. In the Headless channel, create a storefront.
3. Under the Storefront API permissions, allow reading product listings and reading and writing checkouts and carts.
4. Copy the **public** access token.
5. Open `js/config.js` and paste it as `STOREFRONT_TOKEN`. Check that `SHOP_DOMAIN` is your `.myshopify.com` address.

The Storefront token is designed to be public. It cannot read orders or customers.

## 2. Make products visible

A product shows up on the site only if it is available to the Headless channel. In Shopify admin, open a product and check that its sales channels include your Headless storefront. You can change many products at once from the Products list.

## 3. Set up payments and test

1. Set up [Payments, Shipping, and Taxes](https://admin.shopify.com/store/p090uk-0z/settings/payments) in Shopify admin.
2. Put the site live (step 4), add something to the bag, and tap Check out. You should land on your Shopify checkout.
3. Place a test order with Shopify's test mode before you tell customers.

## 4. Deploy

Pick one. All are free for a site this size, and all give you HTTPS, which is required.

- **Netlify:** drag the whole folder onto app.netlify.com/drop.
- **Cloudflare Pages:** create a project, choose direct upload, and upload the folder.
- **Vercel:** run `npx vercel` inside the folder.
- **GitHub Pages:** push the folder to a repository and turn on Pages.

To use your own address, such as `shop.villageartisanyarns.com`, add it as a custom domain in your host and point a DNS record at it, following the host's instructions.

## 5. Sell digital patterns

1. Create a collection in Shopify named **Patterns**. Its handle must be `patterns` (or change `PATTERNS_COLLECTION` in `js/config.js`).
2. Create each pattern as a product and set it up for digital delivery with a digital downloads app from the Shopify App Store. Buyers get the file by email after checkout and can find it again through their account.
3. Add the products to the Patterns collection. They then appear on the Patterns page and are hidden from the Shop page.

Because this is a website and not an App Store app, Apple's in-app purchase rules do not apply to these sales. If you later publish an iPhone app, check Apple's rules for digital content before selling patterns inside it.

## Changing things

- **Categories on the Shop page** are worked out from product titles in `categorize()` in `js/app.js`. Once your products have tidy tags or collections, switch to those.
- **Colors and fonts:** `css/style.css`.
- **API version:** `API_VERSION` in `js/config.js`. Shopify supports each quarterly version for about a year, so update it once a year.
- **Photos:** loaded straight from Shopify, so update them in Shopify admin.

## Next phases

1. **Community:** a place for questions and answers. The quickest options are a hosted community tool linked from the site, or your own database with sign-in (Supabase and Firebase are common) behind a new Community page.
2. **Customer accounts inside the site:** Shopify offers a Customer Account API for a signed-in pattern library.
3. **Native iPhone app:** reuse the same Shopify setup with Shopify's mobile tools.
