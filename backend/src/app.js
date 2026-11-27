const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const appointmentRoutes = require("./routes/appointmentRoutes");
const staffRoutes = require("./routes/staffRoutes");
const otpRoutes = require("./routes/otpRoutes");
const departmentRoutes = require("./routes/departmentRoutes");

const app = express();

app.use(helmet());
app.use(cors());
app.use(express.json());

//appointment route
app.use("/api/appointments", appointmentRoutes);
//staff routes
app.use("/api/staff", staffRoutes);
//otp routes
app.use("/api/otp", otpRoutes);
//department routes
app.use("/api/departments", departmentRoutes);
app.get('/health', (req, res) => {
    res.status(200).json({ Status: 'OK', message: 'ReserveSync API is running ' });
});

module.exports = app;