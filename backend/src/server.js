require('dotenv').config(); //loads secret values from the .env file
const app = require('./app');

const PORT = process.env.PORT || 3000;


app.listen(PORT,()=>{
    console.log(`Server is running on port https://localhost:${PORT}`);
});
