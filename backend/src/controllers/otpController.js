const { pool } = require("../config/db");

//creating otp
const createOtp = async (req, res) => {
    try {
        const { phone } = req.body;
        if (!phone) {
            return res.status(400).json({ error: "Phone number required", });
        }
        const otp = Math.floor(100000 + Math.random() * 900000).toString();

        const expiresAt = new Date(Date.now() + 5 * 60 * 1000);

        await pool.query(`
            INSERT INTO otp_codes ( phone , otp, expires_at)
            VALUES($1,$2,$3)
            ON CONFLICT (phone) DO UPDATE
            SET otp = $2, expires_at = $3`,
            [phone, otp, expiresAt]);
        res.status(200).json({
            message: "OTP sent successfully",
            mock_otp: otp
        });
    } catch (error) {
        console.error("Error generating OTP:", error);
        res.status(500).json({ error: "Failed to generate OTP" });
    }
};


//verify otp
const verifyOtp = async (req,res)=>{
    try{
        const {phone,otp} = req.body;

        if(!phone || !otp){
            return res.status(400).json({error: "Phone and otp are required"});
        }
        const result = await pool.query(
            `SELECT * FROM otp_codes WHERE phone = $1 AND otp = $2`,
            [phone,otp]
        );
        if(result.rows.length === 0){
            return res.status(400).json({error: "Invalid otp code"});
        }
        const otpRecord = result.rows[0];
        // Check if 5 minutes have passed
        if(new Date()>new Date(otpRecord.expires_at)){
            await pool.query(`DELETE FROM otp_codes WHERE phone = $1`,
                [phone]
            );
            return res.status(400).json({error: "OPT has expired. Please request a new one "});
        }
        await pool.query(`DELETE FROM otp_codes WHERE phone = $1`,[phone]);
        res.status(200).json({message: "OTP verified successfully! You may book the appointment."});

    }catch(error){
        console.error("Error verifying otp",error);
        res.status(500).json({error:"Failed to verify the otp"});
    }
};
module.exports = {createOtp,verifyOtp};
