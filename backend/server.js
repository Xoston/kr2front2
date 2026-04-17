const express = require('express');
const cors = require('cors');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { nanoid } = require('nanoid');

const app = express();
const PORT = 3001;

app.use(cors());
app.use(express.json());

const ACCESS_SECRET = "access_secret_key_for_jwt";
const REFRESH_SECRET = "refresh_secret_key_for_jwt";
const ACCESS_EXPIRES_IN = "15m";
const REFRESH_EXPIRES_IN = "7d";

let users = [];
let products = [];
const refreshTokens = new Set();

const initializeData = async () => {
    const adminPasswordHash = await bcrypt.hash('admin123', 10);
    const sellerPasswordHash = await bcrypt.hash('seller123', 10);
    const userPasswordHash = await bcrypt.hash('user123', 10);

    users = [
        { id: nanoid(), email: 'admin@mail.com', first_name: 'Admin', last_name: 'User', passwordHash: adminPasswordHash, role: 'admin', isBlocked: false },
        { id: nanoid(), email: 'seller@mail.com', first_name: 'Seller', last_name: 'User', passwordHash: sellerPasswordHash, role: 'seller', isBlocked: false },
        { id: nanoid(), email: 'user@mail.com', first_name: 'Simple', last_name: 'User', passwordHash: userPasswordHash, role: 'user', isBlocked: false },
    ];

    products = [
        { id: nanoid(), title: 'Фиолетовый свитер', category: 'Одежда', description: 'Тёплый и стильный.', price: 2500 },
        { id: nanoid(), title: 'Фиолетовая кружка', category: 'Посуда', description: 'Для вкусного чая.', price: 450 },
        { id: nanoid(), title: 'Блокнот в точку', category: 'Канцелярия', description: 'Для важных заметок.', price: 320 },
    ];
};

function generateAccessToken(user) {
    return jwt.sign(
        { sub: user.id, email: user.email, role: user.role },
        ACCESS_SECRET,
        { expiresIn: ACCESS_EXPIRES_IN }
    );
}

function generateRefreshToken(user) {
    return jwt.sign(
        { sub: user.id },
        REFRESH_SECRET,
        { expiresIn: REFRESH_EXPIRES_IN }
    );
}

function authMiddleware(req, res, next) {
    const header = req.headers.authorization || "";
    const [scheme, token] = header.split(" ");

    if (scheme !== "Bearer" || !token) {
        return res.status(401).json({ error: "Missing or invalid Authorization header" });
    }

    try {
        const payload = jwt.verify(token, ACCESS_SECRET);
        const user = users.find(u => u.id === payload.sub);
        
        if (!user || user.isBlocked) {
            return res.status(401).json({ error: "User not found or blocked" });
        }

        req.user = { id: user.id, email: user.email, role: user.role };
        next();
    } catch (err) {
        return res.status(401).json({ error: "Invalid or expired token" });
    }
}

function roleMiddleware(allowedRoles) {
    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({ error: "Authentication required" });
        }

        if (!allowedRoles.includes(req.user.role)) {
            return res.status(403).json({ error: "Forbidden: insufficient rights" });
        }

        next();
    };
}

// Опциональная аутентификация (для гостевого доступа к товарам)
function optionalAuthMiddleware(req, res, next) {
    const header = req.headers.authorization || "";
    const [scheme, token] = header.split(" ");

    if (scheme === "Bearer" && token) {
        try {
            const payload = jwt.verify(token, ACCESS_SECRET);
            const user = users.find(u => u.id === payload.sub);
            
            if (user && !user.isBlocked) {
                req.user = { id: user.id, email: user.email, role: user.role };
            }
        } catch (err) {
            // Токен невалидный, но мы продолжаем как гость
        }
    }
    next();
}

const findUserByEmail = (email) => users.find(u => u.email === email);
const findProductById = (id) => products.find(p => p.id === id);

app.post("/api/auth/register", async (req, res) => {
    const { email, first_name, last_name, password } = req.body;

    if (!email || !first_name || !last_name || !password) {
        return res.status(400).json({ error: "All fields are required: email, first_name, last_name, password" });
    }

    if (findUserByEmail(email)) {
        return res.status(409).json({ error: "User with this email already exists" });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    
    const newUser = {
        id: nanoid(),
        email,
        first_name,
        last_name,
        passwordHash,
        role: 'user',
        isBlocked: false
    };

    users.push(newUser);
    
    const { passwordHash: _, ...userWithoutPassword } = newUser;
    res.status(201).json(userWithoutPassword);
});

app.post("/api/auth/login", async (req, res) => {
    const { email, password } = req.body;

    if (!email || !password) {
        return res.status(400).json({ error: "Email and password are required" });
    }

    const user = findUserByEmail(email);
    if (!user || user.isBlocked) {
        return res.status(401).json({ error: "Invalid credentials or user blocked" });
    }

    const isValid = await bcrypt.compare(password, user.passwordHash);
    if (!isValid) {
        return res.status(401).json({ error: "Invalid credentials" });
    }

    const accessToken = generateAccessToken(user);
    const refreshToken = generateRefreshToken(user);
    refreshTokens.add(refreshToken);

    res.json({
        accessToken,
        refreshToken
    });
});

app.post("/api/auth/refresh", (req, res) => {
    const { refreshToken } = req.body;

    if (!refreshToken) {
        return res.status(400).json({ error: "refreshToken is required" });
    }

    if (!refreshTokens.has(refreshToken)) {
        return res.status(401).json({ error: "Invalid refresh token" });
    }

    try {
        const payload = jwt.verify(refreshToken, REFRESH_SECRET);
        const user = users.find(u => u.id === payload.sub);

        if (!user || user.isBlocked) {
            return res.status(401).json({ error: "User not found or blocked" });
        }

        refreshTokens.delete(refreshToken);
        const newAccessToken = generateAccessToken(user);
        const newRefreshToken = generateRefreshToken(user);
        refreshTokens.add(newRefreshToken);

        res.json({
            accessToken: newAccessToken,
            refreshToken: newRefreshToken
        });
    } catch (err) {
        return res.status(401).json({ error: "Invalid or expired refresh token" });
    }
});

app.get("/api/auth/me", authMiddleware, (req, res) => {
    const user = users.find(u => u.id === req.user.id);
    if (!user) {
        return res.status(404).json({ error: "User not found" });
    }

    const { passwordHash, ...userWithoutPassword } = user;
    res.json(userWithoutPassword);
});

app.get("/api/users", authMiddleware, roleMiddleware(['admin']), (req, res) => {
    const safeUsers = users.map(({ passwordHash, ...user }) => user);
    res.json(safeUsers);
});

app.get("/api/users/:id", authMiddleware, roleMiddleware(['admin']), (req, res) => {
    const user = users.find(u => u.id === req.params.id);
    if (!user) {
        return res.status(404).json({ error: "User not found" });
    }

    const { passwordHash, ...userWithoutPassword } = user;
    res.json(userWithoutPassword);
});

app.put("/api/users/:id", authMiddleware, roleMiddleware(['admin']), async (req, res) => {
    const user = users.find(u => u.id === req.params.id);
    if (!user) {
        return res.status(404).json({ error: "User not found" });
    }

    const { email, first_name, last_name, role, password } = req.body;

    if (email) user.email = email;
    if (first_name) user.first_name = first_name;
    if (last_name) user.last_name = last_name;
    if (role && ['admin', 'seller', 'user'].includes(role)) {
        user.role = role;
    }
    if (password) {
        user.passwordHash = await bcrypt.hash(password, 10);
    }

    const { passwordHash, ...userWithoutPassword } = user;
    res.json(userWithoutPassword);
});

app.delete("/api/users/:id", authMiddleware, roleMiddleware(['admin']), (req, res) => {
    const user = users.find(u => u.id === req.params.id);
    if (!user) {
        return res.status(404).json({ error: "User not found" });
    }

    if (user.id === req.user.id) {
        return res.status(400).json({ error: "Cannot block yourself" });
    }

    user.isBlocked = true;
    res.status(204).send();
});

// Товары доступны гостям без авторизации
app.get("/api/products", optionalAuthMiddleware, (req, res) => {
    res.json(products);
});

app.get("/api/products/:id", optionalAuthMiddleware, (req, res) => {
    const product = findProductById(req.params.id);
    if (!product) {
        return res.status(404).json({ error: "Product not found" });
    }
    res.json(product);
});

// Создание, редактирование и удаление товаров только для авторизованных с нужными ролями
app.post("/api/products", authMiddleware, roleMiddleware(['seller', 'admin']), (req, res) => {
    const { title, category, description, price } = req.body;

    if (!title || !category || !description || price === undefined) {
        return res.status(400).json({ error: "All fields are required: title, category, description, price" });
    }

    const newProduct = {
        id: nanoid(),
        title,
        category,
        description,
        price: Number(price)
    };

    products.push(newProduct);
    res.status(201).json(newProduct);
});

app.put("/api/products/:id", authMiddleware, roleMiddleware(['seller', 'admin']), (req, res) => {
    const product = findProductById(req.params.id);
    if (!product) {
        return res.status(404).json({ error: "Product not found" });
    }

    const { title, category, description, price } = req.body;

    if (title) product.title = title;
    if (category) product.category = category;
    if (description) product.description = description;
    if (price !== undefined) product.price = Number(price);

    res.json(product);
});

app.delete("/api/products/:id", authMiddleware, roleMiddleware(['admin']), (req, res) => {
    const initialLength = products.length;
    products = products.filter(p => p.id !== req.params.id);

    if (products.length === initialLength) {
        return res.status(404).json({ error: "Product not found" });
    }

    res.status(204).send();
});

initializeData().then(() => {
    app.listen(PORT, () => {
        console.log(`Server started on http://localhost:${PORT}`);
        console.log(`Test admin: admin@mail.com / admin123`);
        console.log(`Test seller: seller@mail.com / seller123`);
        console.log(`Test user: user@mail.com / user123`);
    });
});