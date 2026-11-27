const { pool } = require("../config/db");
const { z } = require('zod');

// zod blueprint (Schema)
const appointmentSchema = z.object({
    doctorId: z.string(),
    patientName: z.string().min(2, "Name must be at least 2 characters"),
    patientPhone: z.string().min(10, "Phone number is too short"),
    symptoms: z.string().min(4, "please describe symptoms"),
    day: z.string(),
    dateLabel: z.string(),
    timeSlot: z.string()
});

// Schema for updating appointments (fields are optional)
const updateSchema = z.object({
    status: z.string().optional(),
    internalNotes: z.string().optional()
});


const getAppoinments = async (req, res) => {
    try {
        //Existing GET function
        const result = await pool.query(`
            SELECT appointments.*, staff_users.name AS doctor_name, staff_users.specialty AS specialty
            FROM appointments
            JOIN staff_users ON appointments.doctor_id = staff_users.id
            ORDER BY appointments.created_at DESC 
            `);

        const formatData = result.rows.map(apt => ({
            id: apt.id,
            referenceCode: apt.reference_code,
            doctorId: apt.doctor_id,
            doctorName: apt.doctor_name,
            specialty: apt.specialty,
            patientName: apt.patient_name,
            patientPhone: apt.patient_phone,
            symptoms: apt.symptoms,
            day: apt.day,
            dateLabel: apt.date_label,
            timeSlot: apt.time_slot,
            status: apt.status,
            internalNotes: apt.internal_notes,
            createdAt: apt.created_at
        }));

        res.status(200).json(formatData);
    } catch (error) {
        console.error('Error fetching appointments', error.message);
        res.status(500).json({ error: 'failed to fetch appointments' });
    }
};


//new POST function
const createAppointment = async (req, res) => {
    try {
        //validate incoming data using zod Schema
        const validateData = appointmentSchema.parse(req.body);
        //Generating id to match the fornt end format
        const id = `apt-${Date.now()}`;
        const referenceCode = `RS-${Math.floor(1000 + Math.random() * 9000)}`;

        //Insert into postgresSQL
        const result = await pool.query(

            `INSERT INTO appointments
            (id, reference_code,doctor_id,patient_name,patient_phone,symptoms,day,date_label,time_slot)
            VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
            RETURNING *`,
            [
                id, referenceCode, validateData.doctorId, validateData.patientName, validateData.patientPhone, validateData.symptoms, validateData.day,
                validateData.dateLabel, validateData.timeSlot
            ]);
        res.status(200).json({ message: " Appointment created succesfully", data: result.rows[0] });
    } catch (error) {
        // Catch Zod validation errors or Database errors
        if (error instanceof z.ZodError) {
            return res.status(400).json({ error: "Invalid booking data", details: error.errors })
        }
        console.error("Appointment creation failed", error);
        res.status(500).json({ error: "Database insertion failed" });

    }
};

const updateAppointment = async(req,res)=>{
    try{
        const {id} = req.params;

        const validateData = updateSchema.parse(req.body);

        //update database
        const result = await pool.query(
            `UPDATE appointments
            SET status = COALESCE($1,status),
                internal_notes = COALESCE($2,internal_notes)
            WHERE id = $3
            RETURNING *`,
            [validateData.status,validateData.internalNotes,id]
        );

        if(result.rows.length === 0){
            return res.status(400).json({error:"Appointment not found"});
        }
        res.status(200).json({message:"Appointment updated successfully", data: result.rows[0]});
    }catch(error){
        if(error instanceof z.ZodError){
            return res.status(400).json({error: "Invalid update data",details: error.errors});
        }
        console.error("Appointment update failed",error);
        res.status(500).json({error:"database update failed"});
    }
};

//delete an appoinment
const deleteAppointment = async(req,res)=>{
    try{
        const {id} = req.params;

        const result = await pool.query(
            `DELETE FROM appointments
            WHERE id = $1
            RETURNING *`,
            [id]
        );
        if(result.rows.length === 0){
            res.status(400).json({error: "Appointment not found"});
        }
        res.status(200).json({message:"Appointment deleted successfully",
            deleteId: result.rows[0]
        });
    }catch(error){
        console.error("Appointment deletion failed",error);
        return res.status(500).json({error: "database deletion failed"})
    }
};
// 6. New GET function for a specific doctor's schedule
const getAppointmentsByDoctor = async (req, res) => {
    try {
        // Extract the doctorId from the URL (e.g., /api/appointments/doctor/doc-ortho-1)
        const { doctorId } = req.params;

        const result = await pool.query(`
            SELECT appointments.*, staff_users.name AS doctor_name, staff_users.role AS specialty
            FROM appointments
            JOIN staff_users ON appointments.doctor_id = staff_users.id
            WHERE appointments.doctor_id = $1
            ORDER BY appointments.created_at DESC 
        `, [doctorId]);

        // Map the data exactly like we did in the main GET route
        const formatData = result.rows.map(apt => ({
            id: apt.id,
            referenceCode: apt.reference_code,
            doctorId: apt.doctor_id,
            doctorName: apt.doctor_name,
            specialty: apt.specialty, 
            patientName: apt.patient_name,
            patientPhone: apt.patient_phone,
            symptoms: apt.symptoms,
            day: apt.day,
            dateLabel: apt.date_label,
            timeSlot: apt.time_slot,
            status: apt.status,
            internalNotes: apt.internal_notes,
            createdAt: apt.created_at
        }));

        res.status(200).json(formatData);
    } catch (error) {
        console.error('Error fetching doctor appointments', error.message);
        res.status(500).json({ error: 'Failed to fetch doctor appointments' });
    }
};


module.exports =  {getAppoinments, createAppointment,updateAppointment,deleteAppointment,getAppointmentsByDoctor};