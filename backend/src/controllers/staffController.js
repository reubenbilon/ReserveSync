const { pool } = require("../config/db");
const { z } = require("zod");

const statusSchema = z.object({
  deskStatus: z.enum(["Available", "On Call", "Off Shift"]),
});

const inviteSchema = z.object({
  name: z.string().min(2).optional(),
  email: z.email(),
  role: z.enum(["Doctor", "Receptionist"]),
  departmentId: z.string().optional(),
  specialty: z.string().optional(),
  extension: z.string().optional(),
  directPhone: z.string().optional(),
});

// GET /api/staff -> Doctors with full clinical fields (camelCase for React)
const getDoc = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT id, department_id, name, email, role, specialty, subspecialty,
             credentials, room, experience_years, bio, weekly_schedule
      FROM staff_users
      WHERE role = 'Doctor'
      ORDER BY specialty ASC, name ASC
    `);

    const doctors = result.rows.map((d) => ({
      id: d.id,
      departmentId: d.department_id,
      name: d.name,
      email: d.email,
      role: d.role,
      specialty: d.specialty,
      subspecialty: d.subspecialty,
      credentials: d.credentials,
      room: d.room,
      experienceYears: d.experience_years,
      bio: d.bio,
      weeklySchedule: d.weekly_schedule || {
        Mon: { active: true, startHour: 9, endHour: 17 },
        Tue: { active: true, startHour: 9, endHour: 17 },
        Wed: { active: true, startHour: 9, endHour: 17 },
        Thu: { active: true, startHour: 9, endHour: 17 },
        Fri: { active: true, startHour: 9, endHour: 17 },
      },
    }));

    res.status(200).json(doctors);
  } catch (error) {
    console.error("Failed to fetch doctors:", error.message);
    res.status(500).json({ error: "Failed to fetch doctor list" });
  }
};
// GET /api/staff/all -> All staff (Doctors + Receptionists) for Admin Portal
const getAllStaff = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT id, department_id, name, email, role, specialty, direct_phone,
             extension, desk_status, is_primary_desk, room
      FROM staff_users
      ORDER BY role ASC, specialty ASC, name ASC
    `);
    res.status(200).json(result.rows);
  } catch (error) {
    console.error("Failed to fetch all staff:", error.message);
    res.status(500).json({ error: "Failed to fetch staff directory" });
  }
};

// PATCH /api/staff/:id/status -> Toggle receptionist live status
const updateStaffStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { deskStatus } = statusSchema.parse(req.body);

    const result = await pool.query(
      `UPDATE staff_users
       SET desk_status = $1
       WHERE id = $2
       RETURNING id, name, role, specialty, desk_status, is_primary_desk`,
      [deskStatus, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Staff member not found" });
    }

    res.status(200).json({ message: "Status updated", data: result.rows[0] });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: "Invalid status value", details: error.errors });
    }
    console.error("Failed to update staff status:", error.message);
    res.status(500).json({ error: "Failed to update staff status" });
  }
};

// POST /api/staff/invite -> Invite new Doctor or Receptionist to a department
const inviteStaff = async (req, res) => {
  try {
    const data = inviteSchema.parse(req.body);
    const id = `${data.role === "Doctor" ? "doc" : "rec"}-${Date.now()}`;
    const displayName = data.name || data.email.split("@")[0];

    const clinicRes = await pool.query(`SELECT clinic_id FROM staff_users LIMIT 1`);
    const clinicId = clinicRes.rows[0]?.clinic_id;

    const result = await pool.query(
      `INSERT INTO staff_users
         (id, clinic_id, department_id, name, email, role, specialty, direct_phone, extension, desk_status, is_primary_desk)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'Available', FALSE)
       RETURNING *`,
      [
        id,
        clinicId,
        data.departmentId || null,
        displayName,
        data.email,
        data.role,
        data.specialty || "General",
        data.directPhone || null,
        data.extension || null,
      ]
    );

    res.status(201).json({ message: "Staff invited", data: result.rows[0] });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: "Invalid invite data", details: error.errors });
    }
    console.error("Failed to invite staff:", error.message);
    res.status(500).json({ error: "Failed to invite staff member" });
  }
};

module.exports = { getDoc, getAllStaff, updateStaffStatus, inviteStaff };