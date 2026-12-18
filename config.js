// Edit this file before you deploy. Nothing else needs to change.
// The Storefront access token is meant to be public: it only lets visitors
// read your product listings and build a cart. It cannot read orders or customers.
window.VA_CONFIG = {
  STORE_NAME: "Village Artisan Yarns",

  // Your store's .myshopify.com address (Shopify admin > Settings > Domains).
  SHOP_DOMAIN: "p090uk-0z.myshopify.com",

  // From the Headless channel in Shopify admin. See README.md, step 1.
  STOREFRONT_TOKEN: "c439565427abadb62e41a59072f11d33",

  // Shopify releases a new API version every quarter and supports each for about a year.
  API_VERSION: "2026-07",

  // The handle of the Shopify collection that holds your digital patterns.
  PATTERNS_COLLECTION: "patterns",

  // Leave empty to use https://<SHOP_DOMAIN>/account
  ACCOUNT_URL: "",

  // For testing only: send API requests somewhere else.
  API_URL: ""
};
