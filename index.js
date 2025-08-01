 // index.js
 
const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');

const pool = require('./db');

const bcrypt = require('bcrypt');

const saltRounds = 10;

const app = express();
app.use(cors());
app.use(cors({ origin: 'http://localhost:5432' }));
app.use(bodyParser.json());

// LOGIN
app.post('/login', async (req, res) => {
    const { username, password } = req.body;

    try {
        const result = await pool.query('SELECT * FROM users WHERE username = $1', [username]);
        if (result.rows.length > 0) {
            const user = result.rows[0];
            const match = await bcrypt.compare(password, user.password);
            if (match) {
                res.status(200).json({ message: 'Login successful', user });
            } else {
                res.status(401).json({ message: 'Invalid password' });
            }
        } else {
            res.status(404).json({ message: 'User not found' });
        }
    } catch (error) {
        console.error('Error during login:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
});

// CREATE USER
app.post('/users', async (req, res) => {
    const { correo, contraseña } = req.body;

    try {
        const hashedPassword = await bcrypt.hash(contraseña, saltRounds);
        const result = await pool.query('INSERT INTO users (username, password) VALUES ($1, $2) RETURNING *', [correo, hashedPassword]);
        res.status(201).json({ message: 'User created successfully', user: result.rows[0] });
    } catch (error) {
        console.error('Error creating user:', error);
        res.status(500).json({ message: 'Internal server error' });
    }

});
// READ ALL
app.get('/users', async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM users');
        res.status(200).json(result.rows);
    } catch (error) {
        console.error('Error fetching users:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
});

// READ ONE
app.get('/users/:id', async (req, res) => {
    const { id } = req.params;

    try {
        const result = await pool.query('SELECT * FROM users WHERE id = $1', [id]);
        if (result.rows.length > 0) {
            res.status(200).json(result.rows[0]);
        } else {
            res.status(404).json({ message: 'User not found' });
        }
    } catch (error) {
        console.error('Error fetching user:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
});

// UPDATE USER
app.put('/users/:id', async (req, res) => {
    const { id } = req.params;
    const { username, password } = req.body;

    try {
        const hashedPassword = await bcrypt.hash(password, saltRounds);
        const result = await pool.query('UPDATE users SET username = $1, password = $2 WHERE id = $3 RETURNING *', [username, hashedPassword, id]);
        if (result.rows.length > 0) {
            res.status(200).json({ message: 'User updated successfully', user: result.rows[0] });
        } else {
            res.status(404).json({ message: 'User not found' });
        }
    } catch (error) {
        console.error('Error updating user:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
}   );

// DELETE USER
app.delete('/users/:id', async (req, res) => {
    const { id } = req.params;

    try {
        const result = await pool.query('DELETE FROM users WHERE id = $1 RETURNING *', [id]);
        if (result.rows.length > 0) {
            res.status(200).json({ message: 'User deleted successfully', user: result.rows[0] });
        } else {
            res.status(404).json({ message: 'User not found' });
        }
    } catch (error) {
        console.error('Error deleting user:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
});

// RUTA DE ESTADISTICAS DEL DASHBOARD
app.get('/api/dashboard/stats', async (req, res) => {
    try {
        const result = await pool.query('SELECT COUNT(*) AS total_users FROM users');
        res.status(200).json(result.rows[0]);
        const totalUsers = result.rows[0].total_users;
        const ingresos_totales = await pool.query('SELECT SUM(amount) AS total_income FROM transactions WHERE type = $1', ['income']);
        const totalIncome = ingresos_totales.rows[0].total_income || 0;
        const gastos_totales = await pool.query('SELECT SUM(amount) AS total_expense FROM transactions WHERE type = $1', ['expense']);
        const activos_hoy = 0; // Placeholder for active users today, implement logic as needed
        const inactivos_hoy = 0; // Placeholder for inactive users today, implement

        res.json({
            total_users: totalUsers,
            total_income: totalIncome,
            total_expense: gastos_totales.rows[0].total_expense || 0,
            active_today: activos_hoy,
            inactive_today: inactivos_hoy
        });
    } catch (error) {
        console.error('Error fetching dashboard stats:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
}
);  

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});