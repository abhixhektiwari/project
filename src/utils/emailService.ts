const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:5000';

/**
 * Generates a random 6-digit OTP
 */
export const generateOTP = (): string => {
    return Math.floor(100000 + Math.random() * 900000).toString();
};

/**
 * Sends an OTP email via the custom backend
 * @param to_email The recipient's email address
 * @param user_name The recipient's name
 * @param otp The 6-digit OTP code
 */
export const sendOTPEmail = async (to_email: string, user_name: string, otp: string): Promise<boolean> => {
    try {
        const response = await fetch(`${BACKEND_URL}/api/send-otp`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                to_email,
                to_name: user_name,
                otp_code: otp,
            }),
        });

        const data = await response.json();

        if (response.ok && data.success) {
            console.log('OTP Email sent successfully via Backend!');
            return true;
        } else {
            console.error('Backend failed to send email:', data.error);
            return false;
        }
    } catch (error) {
        console.error('Failed to connect to backend for OTP:', error);
        return false;
    }
};
