// Talks to the Shopify Storefront API. No other file makes network calls to Shopify.
(function () {
  var C = window.VA_CONFIG;
  var endpoint = C.API_URL || ("https://" + C.SHOP_DOMAIN + "/api/" + C.API_VERSION + "/graphql.json");

  function gql(query, variables) {
    return fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Shopify-Storefront-Access-Token": C.STOREFRONT_TOKEN
      },
      body: JSON.stringify({ query: query, variables: variables || {} })
    }).then(function (r) {
      if (!r.ok) throw new Error("Shopify answered with status " + r.status);
      return r.json();
    }).then(function (j) {
      if (j.errors && j.errors.length) throw new Error(j.errors[0].message);
      return j.data;
    });
  }

  var PRODUCT = "fragment P on Product{id title handle description availableForSale tags productType " +
    "featuredImage{url altText} images(first:6){nodes{url altText}} " +
    "priceRange{minVariantPrice{amount currencyCode} maxVariantPrice{amount currencyCode}} " +
    "variants(first:30){nodes{id title availableForSale price{amount currencyCode}}}}";

  var CART = "fragment C on Cart{id checkoutUrl totalQuantity cost{subtotalAmount{amount currencyCode}} " +
    "lines(first:100){nodes{id quantity cost{totalAmount{amount currencyCode}} " +
    "merchandise{... on ProductVariant{id title price{amount currencyCode} " +
    "product{title handle featuredImage{url altText}}}}}}}";

  function flat(data) { return data.nodes || []; }

  function allProducts() {
    var out = [];
    function page(after) {
      return gql("query($after:String){products(first:100,after:$after){nodes{...P} pageInfo{hasNextPage endCursor}}}" + PRODUCT,
        { after: after }).then(function (d) {
        out = out.concat(flat(d.products));
        if (d.products.pageInfo.hasNextPage && out.length < 1000) return page(d.products.pageInfo.endCursor);
        return out;
      });
    }
    return page(null);
  }

  function collection(handle) {
    return gql("query($h:String!){collection(handle:$h){products(first:100){nodes{...P}}}}" + PRODUCT, { h: handle })
      .then(function (d) { return d.collection ? flat(d.collection.products) : null; });
  }

  function product(handle) {
    return gql("query($h:String!){product(handle:$h){...P}}" + PRODUCT, { h: handle })
      .then(function (d) { return d.product; });
  }

  function cartResult(key) {
    return function (d) {
      var p = d[key];
      if (p.userErrors && p.userErrors.length) throw new Error(p.userErrors[0].message);
      return p.cart;
    };
  }

  window.Shop = {
    allProducts: allProducts,
    collection: collection,
    product: product,
    getCart: function (id) {
      return gql("query($id:ID!){cart(id:$id){...C}}" + CART, { id: id }).then(function (d) { return d.cart; });
    },
    createCart: function (variantId, qty) {
      return gql("mutation($lines:[CartLineInput!]!){cartCreate(input:{lines:$lines}){cart{...C} userErrors{field message}}}" + CART,
        { lines: [{ merchandiseId: variantId, quantity: qty }] }).then(cartResult("cartCreate"));
    },
    addLine: function (cartId, variantId, qty) {
      return gql("mutation($id:ID!,$lines:[CartLineInput!]!){cartLinesAdd(cartId:$id,lines:$lines){cart{...C} userErrors{field message}}}" + CART,
        { id: cartId, lines: [{ merchandiseId: variantId, quantity: qty }] }).then(cartResult("cartLinesAdd"));
    },
    updateLine: function (cartId, lineId, qty) {
      return gql("mutation($id:ID!,$lines:[CartLineUpdateInput!]!){cartLinesUpdate(cartId:$id,lines:$lines){cart{...C} userErrors{field message}}}" + CART,
        { id: cartId, lines: [{ id: lineId, quantity: qty }] }).then(cartResult("cartLinesUpdate"));
    },
    removeLine: function (cartId, lineId) {
      return gql("mutation($id:ID!,$ids:[ID!]!){cartLinesRemove(cartId:$id,lineIds:$ids){cart{...C} userErrors{field message}}}" + CART,
        { id: cartId, ids: [lineId] }).then(cartResult("cartLinesRemove"));
    }
  };
})();
