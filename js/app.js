const API_ENDPOINT = "/api/create-order"; // Routes through Vercel Serverless -> Google Apps Script -> GDrive JSON

// State
let cart = JSON.parse(localStorage.getItem("panadero_cart")) || [];

// Format PHP Currency
function formatPHP(amount) {
  return "₱" + Number(amount).toLocaleString("en-PH", { minimumFractionDigits: 2 });
}

// Inject Global Cart Drawer & GCash Checkout Modal
function injectGlobalModals() {
  const container = document.getElementById("global-modals");
  if (!container) return;

  container.innerHTML = `
    <div id="cart-modal" class="modal-backdrop">
      <div class="cart-drawer">
        <div class="cart-header">
          <h3>Your Bakery Cart</h3>
          <button id="close-cart" class="btn btn-secondary">✕</button>
        </div>
        <div id="cart-items-container"></div>
        
        <div id="checkout-section" style="margin-top:auto; padding-top:16px;">
          <div style="display:flex; justify-content:space-between; font-weight:700; font-size:1.15rem; margin-bottom:12px;">
            <span>Total Amount:</span>
            <span id="cart-total">₱0.00</span>
          </div>

          <div class="gcash-box">
            <div class="gcash-header">💙 Pay Securely via GCash</div>
            <p style="font-size:0.85rem;">Send exact total to our verified GCash merchant account:</p>
            <div class="gcash-account">
              <strong>Account Name:</strong> J... Ch.... T.....o<br/>
              <strong>GCash Number:</strong> 0917-XXX-XXXX
            </div>
            <p style="font-size:0.8rem; color:#1e40af;">Enter your details & 13-digit GCash Reference No. below to confirm your order.</p>
          </div>

          <form id="gcash-checkout-form">
            <div class="form-group">
              <input type="text" id="cust-name" required placeholder="Full Name" />
            </div>
            <div class="form-group">
              <input type="tel" id="cust-phone" required placeholder="Mobile Number (09XX...)" />
            </div>
            <div class="form-group">
              <input type="text" id="cust-address" required placeholder="Complete Delivery Address" />
            </div>
            <div class="form-group">
              <input type="text" id="gcash-ref" required placeholder="GCash Reference No. (e.g., 8012345678901)" minlength="8" />
            </div>
            <button type="submit" id="submit-order-btn" class="btn btn-gcash">Confirm GCash Order</button>
          </form>
          <p id="order-feedback" style="margin-top:10px; font-size:0.9rem; font-weight:600;"></p>
        </div>
      </div>
    </div>
  `;

  document.getElementById("cart-btn")?.addEventListener("click", () => {
    document.getElementById("cart-modal").classList.add("open");
    renderCart();
  });

  document.getElementById("close-cart")?.addEventListener("click", () => {
    document.getElementById("cart-modal").classList.remove("open");
  });

  document.getElementById("gcash-checkout-form")?.addEventListener("submit", handleOrderSubmit);
}

// Render Products on Home or Products Page
function renderProducts(products, targetId) {
  const grid = document.getElementById(targetId);
  if (!grid) return;

  grid.innerHTML = products.map(item => `
    <article class="product-card">
      <img src="${item.image}" alt="${item.name}" loading="lazy" />
      <div class="product-body">
        <span class="product-cat">${item.category}</span>
        <h3 class="product-title">${item.name}</h3>
        <p class="product-desc">${item.description}</p>
        <div class="product-footer">
          <span class="price">${formatPHP(item.price)}</span>
          <button class="btn btn-primary" onclick="addToCart('${item.id}')">Add to Cart</button>
        </div>
      </div>
    </article>
  `).join("");
}

// Cart Actions
function addToCart(productId) {
  const product = BAKERY_PRODUCTS.find(p => p.id === productId);
  if (!product) return;

  const existing = cart.find(item => item.id === productId);
  if (existing) {
    existing.qty += 1;
  } else {
    cart.push({ id: product.id, name: product.name, price: product.price, qty: 1 });
  }
  saveCart();
  updateCartBadge();
}

function removeFromCart(productId) {
  cart = cart.filter(item => item.id !== productId);
  saveCart();
  updateCartBadge();
  renderCart();
}

function saveCart() {
  localStorage.setItem("panadero_cart", JSON.stringify(cart));
}

function updateCartBadge() {
  const count = cart.reduce((sum, item) => sum + item.qty, 0);
  document.querySelectorAll("#cart-count").forEach(el => el.textContent = count);
}

function renderCart() {
  const container = document.getElementById("cart-items-container");
  const totalEl = document.getElementById("cart-total");
  if (!container) return;

  if (cart.length === 0) {
    container.innerHTML = `<p style="padding:20px 0; color:#6b7280;">Your cart is empty. Add bakery tools to begin.</p>`;
    totalEl.textContent = "₱0.00";
    return;
  }

  let total = 0;
  container.innerHTML = cart.map(item => {
    const subtotal = item.price * item.qty;
    total += subtotal;
    return `
      <div class="cart-item">
        <div>
          <strong>${item.name}</strong><br/>
          <small>${item.qty} × ${formatPHP(item.price)}</small>
        </div>
        <div style="text-align:right;">
          <div>${formatPHP(subtotal)}</div>
          <button onclick="removeFromCart('${item.id}')" style="color:#dc2626; background:none; border:none; cursor:pointer; font-size:0.8rem;">Remove</button>
        </div>
      </div>
    `;
  }).join("");

  totalEl.textContent = formatPHP(total);
}

// Submit Order to Vercel Serverless -> Google Apps Script -> Google Drive JSON
async function handleOrderSubmit(e) {
  e.preventDefault();
  if (cart.length === 0) {
    alert("Your cart is empty.");
    return;
  }

  const btn = document.getElementById("submit-order-btn");
  const feedback = document.getElementById("order-feedback");
  btn.disabled = true;
  btn.textContent = "Verifying & Saving Order...";

  const totalAmount = cart.reduce((sum, i) => sum + i.price * i.qty, 0);
  const payload = {
    action: "CREATE_ORDER",
    orderId: "ORD-" + Date.now(),
    timestamp: new Date().toISOString(),
    customer: {
      name: document.getElementById("cust-name").value.trim(),
      phone: document.getElementById("cust-phone").value.trim(),
      address: document.getElementById("cust-address").value.trim()
    },
    payment: {
      method: "GCash",
      recipientAccount: "J... Ch.... T.....o",
      referenceNumber: document.getElementById("gcash-ref").value.trim(),
      status: "Pending Verification"
    },
    items: cart,
    totalPHP: totalAmount
  };

  try {
    const res = await fetch(API_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    const data = await res.json();

    if (data.success) {
      feedback.style.color = "#15803d";
      feedback.textContent = `✅ Order ${payload.orderId} recorded! We are verifying your GCash Ref #${payload.payment.referenceNumber}.`;
      cart = [];
      saveCart();
      updateCartBadge();
      renderCart();
      e.target.reset();
    } else {
      throw new Error(data.error || "Order submission failed.");
    }
  } catch (err) {
    feedback.style.color = "#b91c1c";
    feedback.textContent = "⚠️ " + err.message;
  } finally {
    btn.disabled = false;
    btn.textContent = "Confirm GCash Order";
  }
}

// Contact Form Submission to Google Drive JSON
function initContactForm() {
  const form = document.getElementById("contact-form");
  if (!form) return;

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const status = document.getElementById("contact-status");
    status.textContent = "Sending inquiry...";

    const payload = {
      action: "CREATE_INQUIRY",
      inquiryId: "INQ-" + Date.now(),
      timestamp: new Date().toISOString(),
      name: document.getElementById("c-name").value.trim(),
      email: document.getElementById("c-email").value.trim(),
      subject: document.getElementById("c-subject").value,
      message: document.getElementById("c-message").value.trim()
    };

    try {
      const res = await fetch(API_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (data.success) {
        status.style.color = "#15803d";
        status.textContent = "✅ Message received! Our team will reply shortly.";
        form.reset();
      } else {
        throw new Error(data.error);
      }
    } catch (err) {
      status.style.color = "#b91c1c";
      status.textContent = "⚠️ Could not send message. Please try again.";
    }
  });
}

// Search & Filter on Products Page
function initCatalogFilters() {
  const searchInput = document.getElementById("search-input");
  const catFilter = document.getElementById("category-filter");
  if (!searchInput || !catFilter) return;

  function filter() {
    const q = searchInput.value.toLowerCase();
    const cat = catFilter.value;
    const filtered = BAKERY_PRODUCTS.filter(p => {
      const matchesQuery = p.name.toLowerCase().includes(q) || p.description.toLowerCase().includes(q);
      const matchesCat = cat === "all" || p.category === cat;
      return matchesQuery && matchesCat;
    });
    renderProducts(filtered, "products-grid");
  }

  searchInput.addEventListener("input", filter);
  catFilter.addEventListener("change", filter);
}

// Initialize App
document.addEventListener("DOMContentLoaded", () => {
  injectGlobalModals();
  updateCartBadge();
  renderProducts(BAKERY_PRODUCTS.slice(0, 4), "featured-grid");
  renderProducts(BAKERY_PRODUCTS, "products-grid");
  initCatalogFilters();
  initContactForm();
});
