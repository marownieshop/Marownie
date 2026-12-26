
/* MAROWNIE SHOPPING CART */

(() => {
  "use strict";

  const STORAGE_KEY = "marownie_cart";
  let addToCartDialog = null;
  const buttonResetTimers = new WeakMap();

  function getItems() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
      return Array.isArray(saved) ? saved : [];
    } catch {
      return [];
    }
  }

  function saveItems(items) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    updateCartCount();
    window.dispatchEvent(new Event("marownie:cart-updated"));
  }

  function updateCartCount() {
    const items = getItems();
    const count = items.reduce(
      (sum, item) => sum + (Number(item.quantity) || 0),
      0
    );

    document.querySelectorAll("[data-cart-count]").forEach(element => {
      element.textContent = count;
      element.hidden = count === 0;
    });
  }

  function addItem(product) {
    if (
      !product.id ||
      !product.name ||
      !Number.isFinite(product.price) ||
      product.price <= 0
    ) {
      console.error("Invalid Marownie product:", product);
      return false;
    }

    const items = getItems();
    const existing = items.find(item => item.id === product.id);

    if (existing) {
      existing.quantity += 1;

      if (product.productUrl) {
        existing.productUrl = product.productUrl;
      }

      if (product.image) {
        existing.image = product.image;
      }
    } else {
      items.push({
        id: product.id,
        name: product.name,
        price: product.price,
        image: product.image || "",
        unit: product.unit || "",
        productUrl: product.productUrl || "",
        quantity: 1
      });
    }

    saveItems(items);
    return true;
  }

  function updateQuantity(id, quantity) {
    const items = getItems();
    const item = items.find(product => product.id === id);

    if (!item) return;

    const newQuantity = Math.floor(Number(quantity));

    if (!Number.isFinite(newQuantity) || newQuantity <= 0) {
      removeItem(id);
      return;
    }

    item.quantity = newQuantity;
    saveItems(items);
  }

  function removeItem(id) {
    saveItems(getItems().filter(item => item.id !== id));
  }

  function clearCart() {
    saveItems([]);
  }

  function getSubtotal() {
    return getItems().reduce(
      (sum, item) => sum + item.price * item.quantity,
      0
    );
  }

  function formatPrice(amount) {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD"
    }).format(amount);
  }

  function createAddToCartDialog() {
    if (addToCartDialog) return addToCartDialog;

    const style = document.createElement("style");

    style.textContent = `
      .marownie-cart-prompt-backdrop {
        position: fixed;
        inset: 0;
        z-index: 9999;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 18px;
        background: rgba(57, 49, 44, .38);
      }

      .marownie-cart-prompt-backdrop[hidden] {
        display: none;
      }

      .marownie-cart-prompt {
        width: min(100%, 390px);
        padding: 25px 22px 22px;
        border: 1px solid #E8DED1;
        background: #FFFCF5;
        color: #39312C;
        text-align: center;
        box-shadow: 0 12px 35px rgba(57, 49, 44, .16);
        font-family: "DM Sans", sans-serif;
      }

      .marownie-cart-prompt h2 {
        margin: 0 0 7px;
        color: #654332;
        font-family: "Playfair Display", Georgia, serif;
        font-size: 25px;
        font-weight: 400;
        line-height: 1.25;
      }

      .marownie-cart-prompt p {
        margin: 0 0 19px;
        color: #82766D;
        font-size: 13px;
      }

      .marownie-cart-prompt-actions {
        display: flex;
        flex-wrap: wrap;
        justify-content: center;
        gap: 9px;
      }

      .marownie-cart-prompt-actions button {
        min-height: 42px;
        padding: 10px 15px;
        border: 1px solid #654332;
        background: #654332;
        color: #fff;
        font-family: "DM Sans", sans-serif;
        font-size: 11px;
        font-weight: 600;
        letter-spacing: .04em;
        cursor: pointer;
      }

      .marownie-cart-prompt-actions button.secondary {
        background: transparent;
        color: #654332;
      }

      .marownie-cart-prompt-actions button:hover {
        background: #E99A7E;
        border-color: #E99A7E;
        color: #fff;
      }

      @media (max-width: 360px) {
        .marownie-cart-prompt {
          padding: 22px 16px 18px;
        }

        .marownie-cart-prompt-actions {
          flex-direction: column;
        }

        .marownie-cart-prompt-actions button {
          width: 100%;
        }
      }
    `;

    document.head.appendChild(style);

    const backdrop = document.createElement("div");
    backdrop.className = "marownie-cart-prompt-backdrop";
    backdrop.hidden = true;

    backdrop.innerHTML = `
      <section
        class="marownie-cart-prompt"
        role="dialog"
        aria-modal="true"
        aria-labelledby="marownie-cart-prompt-title"
        aria-describedby="marownie-cart-prompt-description"
      >
        <h2 id="marownie-cart-prompt-title">Added to Cart!</h2>

        <p id="marownie-cart-prompt-description">
          Your item has been added to your shopping cart.
        </p>

        <div class="marownie-cart-prompt-actions">
          <button type="button" class="secondary"
            data-cart-prompt-continue>
            CONTINUE SHOPPING
          </button>

          <button type="button" data-cart-prompt-open>
            GO TO CART
          </button>
        </div>
      </section>
    `;

    document.body.appendChild(backdrop);

    function closePrompt() {
      backdrop.hidden = true;
    }

    backdrop.querySelector("[data-cart-prompt-continue]")
      .addEventListener("click", closePrompt);

    backdrop.querySelector("[data-cart-prompt-open]")
      .addEventListener("click", () => {
        window.location.href = "cart.html";
      });

    backdrop.addEventListener("click", event => {
      if (event.target === backdrop) {
        closePrompt();
      }
    });

    document.addEventListener("keydown", event => {
      if (event.key === "Escape" && !backdrop.hidden) {
        closePrompt();
      }
    });

    addToCartDialog = {
      show() {
        backdrop.hidden = false;
      }
    };

    return addToCartDialog;
  }

  document.addEventListener("click", event => {
    const button = event.target.closest("[data-cart-add]");
    if (!button) return;

    const added = addItem({
      id: button.dataset.productId,
      name: button.dataset.productName,
      price: Number(button.dataset.productPrice),
      image: button.dataset.productImage,
      unit: button.dataset.productUnit,

      // Save the product page address.
      // Use data-product-url when provided.
      productUrl:
        button.dataset.productUrl ||
        window.location.pathname +
        window.location.search +
        window.location.hash
    });

    if (!added) return;

    const originalText =
      button.dataset.originalCartText || button.textContent;

    button.dataset.originalCartText = originalText;
    button.textContent = "ADDED TO CART";

    const previousTimer = buttonResetTimers.get(button);

    if (previousTimer) {
      window.clearTimeout(previousTimer);
    }

    const resetTimer = window.setTimeout(() => {
      button.textContent = originalText;
      buttonResetTimers.delete(button);
    }, 1400);

    buttonResetTimers.set(button, resetTimer);

    createAddToCartDialog().show();
  });

  window.MarownieCart = {
    getItems,
    addItem,
    updateQuantity,
    removeItem,
    clearCart,
    getSubtotal,
    formatPrice,
    updateCartCount
  };

  document.addEventListener("DOMContentLoaded", updateCartCount);
  updateCartCount();

})();
