const { Pool } = require("pg");

const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
});

const connectDb = async ()=>{
    try{
        await pool.connect();
        console.log('✅ PostgreSQL Connected Successfully (Pool Ready)');
    }catch(error){
        console.error('Database connection failed',error.message);
        process.exit(1);
    }
};

module.exports = {pool,connectDb};