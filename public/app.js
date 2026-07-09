const API_URL = 'http://localhost:3000/api';

// Simple client-side cart initialization
let cart = JSON.parse(localStorage.getItem('cart')) || [];

// Auth UI state adjustment
const token = localStorage.getItem('token');
const email = localStorage.getItem('email');
if (token && document.getElementById('auth-link')) {
    document.getElementById('auth-link').innerText = 'Logout';
    document.getElementById('auth-link').href = '#';
    document.getElementById('auth-link').onclick = () => {
        localStorage.clear();
        window.location.reload();
    };
    document.getElementById('user-display').innerText = `Hello, ${email}`;
}

// Fetch and render index items
async function loadProducts() {
    const res = await fetch(`${API_URL}/products`);
    const products = await res.json();
    const listDiv = document.getElementById('product-list');
    if (!listDiv) return;

    listDiv.innerHTML = products.map(p => `
        <div class="card">
            <!-- Added the inline style for object-position below -->
            <img src="${p.image}" alt="${p.name}" style="object-position: ${p.objectPosition || 'center'};">
            <h3>${p.name}</h3>
            <p class="price">$${p.price}</p>
            <div style="display:flex; gap:10px; margin-top:auto;">
                <button onclick="window.location.href='product.html?id=${p.id}'" style="background:#fff; border:1px solid #ccc;">Details</button>
                <button onclick="addToCart(${p.id}, '${p.name}', ${p.price})">Add to Cart</button>
            </div>
        </div>
    `).join('');
}
// Fetch and render dynamic detailed view
async function loadProductDetails() {
    const params = new URLSearchParams(window.location.search);
    const id = params.get('id');
    if (!id) return;

    const res = await fetch(`${API_URL}/products/${id}`);
    const product = await res.json();
    const container = document.getElementById('product-detail-container');

    container.innerHTML = `
        <div class="detail-layout">
            <img src="${product.image}" alt="${product.name}">
            <div>
                <h2>${product.name}</h2>
                <p class="price">$${product.price}</p>
                <p style="margin: 20px 0; line-height: 1.6;">${product.description}</p>
                <button onclick="addToCart(${product.id}, '${product.name}', ${product.price})" style="padding: 12px 25px;">Add to Shopping Cart</button>
            </div>
        </div>
    `;
}

// Cart Core Operations
function addToCart(id, name, price) {
    const existingItem = cart.find(item => item.id === id);
    if (existingItem) {
        existingItem.quantity += 1;
    } else {
        cart.push({ id, name, price, quantity: 1 });
    }
    saveAndSyncCart();
    alert(`${name} added to cart!`);
}

function updateCartQuantity(id, amt) {
    const item = cart.find(i => i.id === id);
    if (item) {
        item.quantity += amt;
        if (item.quantity <= 0) cart = cart.filter(i => i.id !== id);
    }
    saveAndSyncCart();
}

function saveAndSyncCart() {
    localStorage.setItem('cart', JSON.stringify(cart));
    updateCartUI();
}

function updateCartUI() {
    const cartItemsDiv = document.getElementById('cart-items');
    const totalSpan = document.getElementById('cart-total');
    const countSpan = document.getElementById('cart-count');
    
    if (countSpan) countSpan.innerText = cart.reduce((acc, item) => acc + item.quantity, 0);
    if (!cartItemsDiv) return;

    if (cart.length === 0) {
        cartItemsDiv.innerHTML = '<p style="color:#777;">Your cart is empty.</p>';
        totalSpan.innerText = "0.00";
        return;
    }

    cartItemsDiv.innerHTML = cart.map(item => `
        <div class="cart-item">
            <div>
                <strong>${item.name}</strong> <br>
                <small>$${item.price} x ${item.quantity}</small>
            </div>
            <div>
                <button onclick="updateCartQuantity(${item.id}, 1)">+</button>
                <button onclick="updateCartQuantity(${item.id}, -1)">-</button>
            </div>
        </div>
    `).join('');

    const total = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    totalSpan.innerText = total.toFixed(2);
}

// Checkout Processing Entrypoint
async function checkout() {
    if (cart.length === 0) return alert("Your cart is empty!");

    const res = await fetch(`${API_URL}/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            cart: cart,
            userEmail: localStorage.getItem('email')
        })
    });

    const data = await res.json();
    if (data.success) {
        alert(`Order Placed Successfully! Your Order ID is: #${data.orderId}`);
        cart = [];
        saveAndSyncCart();
    } else {
        alert("Checkout compilation failed: " + data.error);
    }
}

// Toggle Auth Display Mode
let isLoginMode = true;
function toggleAuthMode() {
    isLoginMode = !isLoginMode;
    document.getElementById('auth-title').innerText = isLoginMode ? "Login" : "Register Account";
    document.getElementById('toggle-auth').innerText = isLoginMode ? "Don't have an account? Register here" : "Already have an account? Login here";
}

// Handle login or signup submission
async function handleAuth(e) {
    e.preventDefault();
    const email = document.getElementById('auth-email').value;
    const password = document.getElementById('auth-password').value;
    const endpoint = isLoginMode ? 'login' : 'register';

    const res = await fetch(`${API_URL}/auth/${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
    });

    const data = await res.json();
    if (res.ok) {
        if (isLoginMode) {
            localStorage.setItem('token', data.token);
            localStorage.setItem('email', data.email);
            alert("Logged in successfully!");
            window.location.href = 'index.html';
        } else {
            alert("Registration successful! Proceeding to log you in.");
            isLoginMode = true;
            handleAuth(e);
        }
    } else {
        alert(data.error || "Authentication operation failed");
    }
}