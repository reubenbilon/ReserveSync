const express = require('express');
const router = express.Router();
const {getDoc,getAllStaff,updateStaffStatus,inviteStaff} = require("../controllers/staffController");

//get doctors 
router.get("/",getDoc);
//get all staff
router.get("/all",getAllStaff);
//update staff status
router.patch("/:id/status",updateStaffStatus);
//invite staff
router.post("/invite",inviteStaff);

module.exports = router;