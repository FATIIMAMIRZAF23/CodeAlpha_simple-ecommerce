const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const path = require('path');

const app = express();
const PORT = 3000;
const JWT_SECRET = 'your_super_secret_jwt_key_here';

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Mock Database arrays
const users = [];
const orders = [];
const products = [
    { id: 1, name: "maula mere jhumkas", price: 500, description: "these are the same pretty blue jhumkas that the heroine wore in the song maula mere they will feel like you are also in some bollywood movie.", image: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTf-d5ZRDFobahBx38DibVvvHGEUyMWnaQIQC0N3sG2HwUyNySQgyK_Fwh0&s=10" , objectPosition: "center 40%" },
    { id: 2, name: "aishwerya rai lehanga", price: 5000, description: "Wear this magical fairy like sparkly blueish lehanga and feel really pretty in this.", image: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRNUoDDgaG3Gz0zWIr8jLZGVDJknWX6X62RpdGwPvDUYzOrPHZzDrQHmTMC&s=10" , objectPosition: "center 70%"},
    { id: 3, name: "cindrella's shoes", price: 3000, description: "wear this really pretty shoes and feel like you are in some disney movie.", image: "https://d23.com/app/uploads/2020/06/900w-600h_01_slippers1.jpg" , objectPosition: "center 50%"}
];

// Auth Middleware
const authenticateToken = (req, requireAuth = true) => {
    return (req, res, next) => {
        const authHeader = req.headers['authorization'];
        const token = authHeader && authHeader.split(' ')[1];
        
        if (!token) {
            if (requireAuth) return res.status(401).json({ error: "Access token required" });
            return next();
        }

        jwt.verify(token, JWT_SECRET, (err, user) => {
            if (err) return res.status(403).json({ error: "Invalid or expired token" });
            req.user = user;
            next();
        });
    };
};

// --- ROUTES ---

// Get all products
app.get('/api/products', (req, res) => {
    res.json(products);
});

// Get a single product by ID
app.get('/api/products/:id', (req, res) => {
    const product = products.find(p => p.id === parseInt(req.params.id));
    if (!product) return res.status(404).json({ error: "Product not found" });
    res.json(product);
});

// User Registration
app.post('/api/auth/register', async (req, res) => {
    try {
        const { email, password } = req.body;
        if (users.find(u => u.email === email)) {
            return res.status(400).json({ error: "User already exists" });
        }
        const hashedPassword = await bcrypt.hash(password, 10);
        users.push({ id: users.length + 1, email, password: hashedPassword });
        res.status(201).json({ message: "Registration successful" });
    } catch {
        res.status(500).json({ error: "Error creating user" });
    }
});

// User Login
app.post('/api/auth/login', async (req, res) => {
    const { email, password } = req.body;
    const user = users.find(u => u.email === email);
    if (!user) return res.status(400).json({ error: "User not found" });

    try {
        if (await bcrypt.compare(password, user.password)) {
            const token = jwt.sign({ userId: user.id, email: user.email }, JWT_SECRET, { expiresIn: '1h' });
            res.json({ token, email: user.email });
        } else {
            res.status(400).json({ error: "Invalid credentials" });
        }
    } catch {
        res.status(500).json({ error: "Authentication error" });
    }
});

// Order Processing
app.post('/api/orders', (req, res) => {
    const { cart, userEmail } = req.body;
    if (!cart || cart.length === 0) return res.status(400).json({ error: "Cart is empty" });

    const newOrder = {
        id: orders.length + 1,
        user: userEmail || "Guest",
        items: cart,
        total: cart.reduce((sum, item) => sum + (item.price * item.quantity), 0),
        date: new Date()
    };

    orders.push(newOrder);
    console.log("Order processed successfully:", newOrder);
    res.status(201).json({ success: true, orderId: newOrder.id });
});

// Start server
app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
});