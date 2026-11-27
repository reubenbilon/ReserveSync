const { pool } = require("../config/db");
const { z } = require("zod");

const updateDepartmentSchema = z.object({
  departmentName: z.string().min(2).optional(),
  wingLocation: z.string().min(2).optional(),
  mainPhone: z.string().min(7).optional(),
  extension: z.string().min(2).optional(),
  deskHoursLabel: z.string().min(4).optional(),
  openHour: z.number().int().min(0).max(23).optional(),
  closeHour: z.number().int().min(1).max(24).optional(),
  fallbackPhone: z.string().min(7).optional(),
  averageWaitLabel: z.string().optional(),
  acceptingCalls: z.boolean().optional(),
});

// GET /api/departments
const getDepartments = async (req, res) => {
  try {
    const deptResult = await pool.query(
      `SELECT * FROM departments ORDER BY specialty ASC`
    );
    const recResult = await pool.query(
      `SELECT id, department_id, name, email, specialty, direct_phone, extension, desk_status, is_primary_desk, room
       FROM staff_users
       WHERE role = 'Receptionist'
       ORDER BY is_primary_desk DESC, name ASC`
    );

    const departments = deptResult.rows.map((d) => ({
      id: d.id,
      specialty: d.specialty,
      departmentName: d.department_name,
      wingLocation: d.wing_location,
      mainPhone: d.main_phone,
      extension: d.extension,
      deskHoursLabel: d.desk_hours_label,
      openHour: d.open_hour,
      closeHour: d.close_hour,
      fallbackPhone: d.fallback_phone,
      averageWaitLabel: d.average_wait_label,
      acceptingCalls: d.accepting_calls,
      receptionists: recResult.rows
        .filter((r) => r.department_id === d.id || r.specialty === d.specialty)
        .map((r) => ({
          id: r.id,
          departmentId: r.department_id,
          name: r.name,
          email: r.email,
          specialty: r.specialty,
          directPhone: r.direct_phone,
          extension: r.extension,
          deskStatus: r.desk_status,
          isPrimaryDesk: r.is_primary_desk,
          room: r.room,
        })),
    }));

    res.status(200).json(departments);
  } catch (error) {
    console.error("Failed to fetch departments:", error.message);
    res.status(500).json({ error: "Failed to fetch departments" });
  }
};

// PATCH /api/departments/:id
const updateDepartment = async (req, res) => {
  try {
    const { id } = req.params;
    const data = updateDepartmentSchema.parse(req.body);

    const result = await pool.query(
      `UPDATE departments
       SET department_name    = COALESCE($1, department_name),
           wing_location      = COALESCE($2, wing_location),
           main_phone         = COALESCE($3, main_phone),
           extension          = COALESCE($4, extension),
           desk_hours_label   = COALESCE($5, desk_hours_label),
           open_hour          = COALESCE($6, open_hour),
           close_hour         = COALESCE($7, close_hour),
           fallback_phone     = COALESCE($8, fallback_phone),
           average_wait_label = COALESCE($9, average_wait_label),
           accepting_calls    = COALESCE($10, accepting_calls)
       WHERE id = $11
       RETURNING *`,
      [
        data.departmentName,
        data.wingLocation,
        data.mainPhone,
        data.extension,
        data.deskHoursLabel,
        data.openHour,
        data.closeHour,
        data.fallbackPhone,
        data.averageWaitLabel,
        data.acceptingCalls,
        id,
      ]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Department not found" });
    }

    res.status(200).json({ message: "Department updated", data: result.rows[0] });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: "Invalid department data", details: error.errors });
    }
    console.error("Department update failed:", error.message);
    res.status(500).json({ error: "Failed to update department" });
  }
};

module.exports = { getDepartments, updateDepartment };