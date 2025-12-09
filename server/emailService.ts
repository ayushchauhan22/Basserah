import nodemailer from "nodemailer";

async function sendOTPEmail(email: string, otp: string, retries = 3) {
    try {
        console.log("SMTP_USER:", process.env.SMTP_USER);
        console.log("SMTP_PASS:", process.env.SMTP_PASS ? "***" : "undefined");

        const transporter = nodemailer.createTransport({
            host: "smtp.gmail.com",
            port: 465,
            secure: true,
            auth: {
                user: process.env.SMTP_USER,
                pass: process.env.SMTP_PASS
            }
        });


        const mailOptions = {
            from: `"MyApp" <${process.env.SMTP_USER}>`,
            to: email,
            subject: "Your OTP Code for Basserah",
            text: `Your OTP code is: ${otp}`,
            html: `<h2>Your OTP Code</h2><p><b>${otp}</b></p>`
        };

        await transporter.sendMail(mailOptions);
        console.log("OTP email sent successfully");
        return true;
    } catch (error: any) {
        console.error("Error sending OTP email:", error);

        // Check if it's a retryable error (e.g., 421, 450, 451, 452)
        const retryableCodes = ['421', '450', '451', '452'];
        const isRetryable = error.code === 'EPROTOCOL' && retryableCodes.some(code => error.response?.includes(code));

        if (isRetryable && retries > 0) {
            const delay = Math.pow(2, 3 - retries) * 1000; // Exponential backoff: 1s, 2s, 4s
            console.log(`Retrying email send in ${delay}ms... (${retries} retries left)`);
            await new Promise(resolve => setTimeout(resolve, delay));
            return sendOTPEmail(email, otp, retries - 1);
        }

        return false;
    }
}

export { sendOTPEmail };
