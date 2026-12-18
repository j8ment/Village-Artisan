// The storefront UI. All text from Shopify is added with textContent, never as HTML.
(function () {
  var C = window.VA_CONFIG, S = window.Shop, L = window.VA_CONTENT;
  var main = document.getElementById("main");
  var CATS = ["All", "Wool", "Alpaca", "Cashmere", "Tools & kits", "Gifts"];
  var state = { products: null, patterns: null, patternsMissing: false, cart: null, q: "", cat: "All" };

  /* ---------- helpers ---------- */
  function h(tag, attrs) {
    var e = document.createElement(tag);
    for (var k in (attrs || {})) {
      var v = attrs[k];
      if (v == null || v === false) continue;
      if (k === "class") e.className = v;
      else if (k.indexOf("on") === 0) e.addEventListener(k.slice(2), v);
      else e.setAttribute(k, v === true ? "" : v);
    }
    for (var i = 2; i < arguments.length; i++) append(e, arguments[i]);
    return e;
  }
  function append(e, kid) {
    if (kid == null || kid === false) return;
    if (Array.isArray(kid)) { kid.forEach(function (x) { append(e, x); }); return; }
    e.appendChild(kid.nodeType ? kid : document.createTextNode(String(kid)));
  }
  function money(m) {
    try { return new Intl.NumberFormat("en-US", { style: "currency", currency: m.currencyCode }).format(Number(m.amount)); }
    catch (e) { return "$" + Number(m.amount).toFixed(2); }
  }
  function priceText(p) {
    var a = p.priceRange.minVariantPrice, b = p.priceRange.maxVariantPrice;
    return Number(a.amount) === Number(b.amount) ? money(a) : "From " + money(a);
  }
  function img(image, title, width) {
    if (!image || !/^https:\/\//.test(image.url)) return h("div", { class: "ph", "aria-hidden": "true" });
    var u = image.url + (image.url.indexOf("?") > -1 ? "&" : "?") + "width=" + width;
    return h("img", { src: u, alt: image.altText || title, loading: "lazy", decoding: "async" });
  }
  function store(key, val) {
    try { if (val === undefined) return localStorage.getItem(key); localStorage.setItem(key, val); } catch (e) {}
    return null;
  }
  function toast(msg) {
    var t = document.getElementById("toast");
    t.textContent = msg; t.className = "show";
    clearTimeout(toast.t); toast.t = setTimeout(function () { t.className = ""; }, 2200);
  }
  function categorize(p) {
    var t = p.title;
    if (/coaster|\bring\b/i.test(t)) return "Gifts";
    if (/hook|needle|\bkit\b|\bbag\b|\btool/i.test(t)) return "Tools & kits";
    if (/alpaca/i.test(t)) return "Alpaca";
    if (/cashmere/i.test(t) && !/wool yarn/i.test(t)) return "Cashmere";
    return "Wool";
  }
  function setTitle(t) { document.title = (t ? t + " | " : "") + C.STORE_NAME; }
  function notReady() { return !C.STOREFRONT_TOKEN || /^PASTE_/.test(C.STOREFRONT_TOKEN); }

  function loading() { main.replaceChildren(h("p", { class: "note" }, "Loading...")); }
  function failed(err, retry) {
    main.replaceChildren(h("div", { class: "note" },
      h("p", null, notReady()
        ? "This site is not connected to Shopify yet. Add your Storefront access token in js/config.js."
        : "We could not load the shop. Check your connection and try again."),
      h("button", { class: "btn", type: "button", onclick: retry }, "Try again")));
    if (window.console) console.error(err);
  }

  /* ---------- data ---------- */
  function loadCatalog() {
    if (state.products) return Promise.resolve();
    if (notReady()) return Promise.reject(new Error("no token"));
    return Promise.all([
      S.allProducts(),
      S.collection(C.PATTERNS_COLLECTION).catch(function () { return null; })
    ]).then(function (r) {
      state.patterns = r[1] || [];
      state.patternsMissing = r[1] === null;
      var pat = {}; state.patterns.forEach(function (p) { pat[p.id] = 1; });
      state.products = r[0].filter(function (p) { return !pat[p.id]; });
      state.all = r[0];
    });
  }
  function findProduct(handle) {
    var list = state.all || [];
    for (var i = 0; i < list.length; i++) if (list[i].handle === handle) return list[i];
    return null;
  }

  /* ---------- cart ---------- */
  function setCart(cart) {
    state.cart = cart;
    if (cart) store("va_cart", cart.id);
    document.getElementById("bag-count").textContent = cart ? cart.totalQuantity : 0;
    renderDrawer();
  }
  function restoreCart() {
    var id = store("va_cart");
    if (!id || notReady()) return;
    S.getCart(id).then(function (c) { if (c) setCart(c); }).catch(function () {});
  }
  function addToBag(variantId, btn) {
    if (btn) btn.disabled = true;
    var op = state.cart ? S.addLine(state.cart.id, variantId, 1) : S.createCart(variantId, 1);
    return op.catch(function () {
      // The saved cart may have expired. Start a new one.
      return S.createCart(variantId, 1);
    }).then(function (c) { setCart(c); openDrawer(); })
      .catch(function () { toast("Could not add that to your bag. Try again."); })
      .then(function () { if (btn) btn.disabled = false; });
  }
  function changeLine(line, qty) {
    var op = qty < 1 ? S.removeLine(state.cart.id, line.id) : S.updateLine(state.cart.id, line.id, qty);
    op.then(setCart).catch(function () { toast("Could not update your bag. Try again."); });
  }

  var drawer = document.getElementById("drawer"), back = document.getElementById("back");
  function openDrawer() {
    drawer.hidden = false; back.hidden = false;
    document.getElementById("drawer-close").focus();
  }
  function closeDrawer() { drawer.hidden = true; back.hidden = true; document.getElementById("bag-btn").focus(); }
  document.getElementById("bag-btn").addEventListener("click", openDrawer);
  document.getElementById("drawer-close").addEventListener("click", closeDrawer);
  back.addEventListener("click", closeDrawer);
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !drawer.hidden) closeDrawer(); });

  function renderDrawer() {
    var body = document.getElementById("drawer-body"), foot = document.getElementById("drawer-foot");
    var lines = state.cart ? state.cart.lines.nodes : [];
    if (!lines.length) {
      body.replaceChildren(h("p", { class: "note" }, "Your bag is empty."));
      foot.replaceChildren(h("a", { class: "btn", href: "#/", onclick: closeDrawer }, "Shop yarn"));
      return;
    }
    body.replaceChildren.apply(body, lines.map(function (line) {
      var m = line.merchandise, p = m.product;
      return h("div", { class: "line" },
        h("div", { class: "thumb" }, img(p.featuredImage, p.title, 160)),
        h("div", { class: "line-info" },
          h("a", { href: "#/product/" + encodeURIComponent(p.handle), onclick: closeDrawer }, p.title),
          m.title !== "Default Title" ? h("div", { class: "mute" }, m.title) : null,
          h("div", { class: "qty" },
            h("button", { type: "button", "aria-label": "Decrease quantity", onclick: function () { changeLine(line, line.quantity - 1); } }, "\u2212"),
            h("span", null, String(line.quantity)),
            h("button", { type: "button", "aria-label": "Increase quantity", onclick: function () { changeLine(line, line.quantity + 1); } }, "+"),
            h("button", { type: "button", class: "link", onclick: function () { changeLine(line, 0); } }, "Remove"))),
        h("div", { class: "line-price" }, money(line.cost.totalAmount)));
    }));
    foot.replaceChildren(
      h("div", { class: "subtotal" }, h("span", null, "Subtotal"), h("b", null, money(state.cart.cost.subtotalAmount))),
      h("p", { class: "mute" }, "Shipping and taxes are calculated at checkout."),
      h("a", { class: "btn wide", href: /^https:\/\//.test(state.cart.checkoutUrl) ? state.cart.checkoutUrl : "#" }, "Check out"));
  }

  /* ---------- views ---------- */
  function card(p) {
    var v = p.variants.nodes;
    var one = v.length === 1 && v[0].availableForSale;
    return h("article", { class: "card" },
      h("a", { class: "card-img", href: "#/product/" + encodeURIComponent(p.handle), "aria-label": p.title }, img(p.featuredImage, p.title, 480)),
      h("div", { class: "card-body" },
        h("a", { class: "ttl", href: "#/product/" + encodeURIComponent(p.handle) }, p.title),
        h("div", { class: "row" },
          h("b", null, p.availableForSale ? priceText(p) : "Sold out"),
          one ? h("button", { class: "btn small", type: "button", onclick: function (e) { addToBag(v[0].id, e.currentTarget); } }, "Add") : null)));
  }

  function viewShop() {
    setTitle("");
    loading();
    loadCatalog().then(function () {
      var grid = h("div", { class: "grid" });
      var count = h("p", { class: "mute", "aria-live": "polite" });
      function paint() {
        var q = state.q.trim().toLowerCase();
        var list = state.products.filter(function (p) {
          return (state.cat === "All" || categorize(p) === state.cat) && (!q || p.title.toLowerCase().indexOf(q) > -1);
        });
        grid.replaceChildren.apply(grid, list.map(card));
        count.textContent = list.length ? list.length + (list.length === 1 ? " product" : " products") : "No products match. Try another search or filter.";
        chips.querySelectorAll("button").forEach(function (b) { b.setAttribute("aria-pressed", b.textContent === state.cat ? "true" : "false"); });
      }
      var chips = h("div", { class: "chips" }, CATS.map(function (c) {
        return h("button", { type: "button", class: "chip", onclick: function () { state.cat = c; paint(); } }, c);
      }));
      var search = h("input", { type: "search", class: "search", placeholder: "Search yarn and supplies", "aria-label": "Search products", value: state.q,
        oninput: function (e) { state.q = e.target.value; paint(); } });
      main.replaceChildren(h("h1", null, "Shop"), search, chips, count, grid);
      paint();
    }).catch(function (e) { failed(e, viewShop); });
  }

  function viewProduct(handle) {
    loading();
    loadCatalog().then(function () {
      var p = findProduct(handle);
      return p ? p : S.product(handle);
    }).then(function (p) {
      if (!p) { main.replaceChildren(h("div", { class: "note" }, h("p", null, "We could not find that product."), h("a", { class: "btn", href: "#/" }, "Back to shop"))); return; }
      setTitle(p.title);
      var images = p.images.nodes.length ? p.images.nodes : (p.featuredImage ? [p.featuredImage] : []);
      var stage = h("div", { class: "stage" }, img(images[0], p.title, 900));
      var thumbs = images.length > 1 ? h("div", { class: "thumbs" }, images.map(function (im, i) {
        return h("button", { type: "button", "aria-label": "Show photo " + (i + 1), onclick: function () { stage.replaceChildren(img(im, p.title, 900)); } }, img(im, p.title, 120));
      })) : null;
      var variants = p.variants.nodes;
      var select = variants.length > 1 ? h("select", { id: "variant", "aria-label": "Option" }, variants.map(function (v) {
        return h("option", { value: v.id, disabled: !v.availableForSale }, v.title + " - " + money(v.price) + (v.availableForSale ? "" : " (sold out)"));
      })) : null;
      var firstOk = variants.filter(function (v) { return v.availableForSale; })[0];
      if (select && firstOk) select.value = firstOk.id;
      var desc = h("div", { class: "desc" + (p.description.length > 420 ? " clamp" : "") }, p.description);
      var more = p.description.length > 420 ? h("button", { type: "button", class: "link", onclick: function (e) {
        var open = desc.classList.toggle("clamp"); e.currentTarget.textContent = open ? "Read more" : "Read less";
      } }, "Read more") : null;
      var add = h("button", { class: "btn wide", type: "button", disabled: !firstOk, onclick: function (e) {
        addToBag(select ? select.value : variants[0].id, e.currentTarget);
      } }, firstOk ? "Add to bag" : "Sold out");
      main.replaceChildren(
        h("a", { class: "back-link", href: "#/" }, "\u2039 All products"),
        h("article", { class: "pdp" },
          h("div", { class: "gallery" }, stage, thumbs),
          h("div", { class: "info" }, h("h1", null, p.title), h("p", { class: "price" }, priceText(p)), select, add, desc, more)));
    }).catch(function (e) { failed(e, function () { viewProduct(handle); }); });
  }

  function viewPatterns() {
    setTitle("Patterns");
    loading();
    loadCatalog().then(function () {
      var intro = h("p", { class: "mute" }, "Digital patterns arrive by email after checkout, and you can find them in your account too.");
      if (!state.patterns.length) {
        main.replaceChildren(h("h1", null, "Patterns"), intro,
          h("div", { class: "note" }, h("p", null, "Our pattern library is opening soon."), h("a", { class: "btn", href: "#/" }, "Shop yarn")));
        return;
      }
      var grid = h("div", { class: "grid" }, state.patterns.map(card));
      main.replaceChildren(h("h1", null, "Patterns"), intro, grid);
    }).catch(function (e) { failed(e, viewPatterns); });
  }

  function progress() { try { return JSON.parse(store("va_progress") || "{}"); } catch (e) { return {}; } }
  function viewLearn() {
    setTitle("Learn");
    var saved = progress();
    main.replaceChildren(h("h1", null, "Learn"), h("p", { class: "mute" }, "Step-by-step lessons. Tick each step as you go."),
      h("div", null, L.lessons.map(function (lesson) {
        var done = h("span", { class: "mute" });
        function count() { var n = lesson.steps.filter(function (s, i) { return saved[lesson.id + ":" + i]; }).length; done.textContent = n + " of " + lesson.steps.length + " steps"; }
        var box = h("details", { class: "lesson" },
          h("summary", null, h("b", null, lesson.title), h("span", { class: "mute" }, lesson.level + " \u00b7 " + lesson.time), done),
          h("p", { class: "mute" }, "You need: " + lesson.needs),
          h("ol", { class: "steps" }, lesson.steps.map(function (s, i) {
            var key = lesson.id + ":" + i;
            var cb = h("input", { type: "checkbox", checked: !!saved[key], onchange: function (e) {
              if (e.target.checked) saved[key] = 1; else delete saved[key];
              store("va_progress", JSON.stringify(saved)); count();
            } });
            return h("li", null, h("label", null, cb, h("span", null, s)));
          })));
        count();
        return box;
      })));
  }

  function viewJournal(id) {
    var list = L.articles, post = null;
    for (var i = 0; i < list.length; i++) if (list[i].id === id) post = list[i];
    if (id && post) {
      setTitle(post.title);
      main.replaceChildren(h("a", { class: "back-link", href: "#/journal" }, "\u2039 Journal"), h("article", { class: "post" },
        h("h1", null, post.title), post.body.map(function (t) { return h("p", null, t); }),
        h("a", { class: "btn", href: "#/" }, "Shop yarn")));
      return;
    }
    setTitle("Journal");
    main.replaceChildren(h("h1", null, "Journal"), h("div", { class: "posts" }, list.map(function (a) {
      return h("a", { class: "post-link", href: "#/journal/" + encodeURIComponent(a.id) }, h("b", null, a.title), h("span", { class: "mute" }, a.body[0].slice(0, 110) + "..."));
    })));
  }

  /* ---------- router ---------- */
  function route() {
    var parts = (location.hash || "#/").replace(/^#\/?/, "").split("/");
    var name = parts[0] || "shop", arg = parts[1] ? decodeURIComponent(parts[1]) : "";
    document.querySelectorAll(".tabs a").forEach(function (a) {
      var r = a.getAttribute("data-route");
      var on = r === name || (r === "shop" && name === "product");
      if (on) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    });
    if (name === "product" && arg) viewProduct(arg);
    else if (name === "patterns") viewPatterns();
    else if (name === "learn") viewLearn();
    else if (name === "journal") viewJournal(arg);
    else viewShop();
    window.scrollTo(0, 0);
  }
  window.addEventListener("hashchange", route);

  document.getElementById("account-link").href = C.ACCOUNT_URL || ("https://" + C.SHOP_DOMAIN + "/account");
  renderDrawer();
  restoreCart();
  route();
})();
