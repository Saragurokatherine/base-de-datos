 //db.js
 const { Pool } = require('pg');
    
 const pool = new Pool({
    user: 'postgres',
    host: 'localhost',
    database: 'crud_example',      
    password: 'jordi1109',
    port: 5432,
    });

    module.exports = pool;