const express = require("express");
const router = express.Router();
const {getAppoinments, createAppointment, updateAppointment, deleteAppointment,getAppointmentsByDoctor} = require("../controllers/appointmentController");

//Create appointment
router.post("/",createAppointment);
//Get all exisiting appointment
router.get("/",getAppoinments);
//update an existing appointment
router.put("/:id",updateAppointment);
//delete appoinment
router.delete("/:id",deleteAppointment)
// Get appointments for a specific doctor
router.get("/doctor/:doctorId", getAppointmentsByDoctor);

module.exports = router;