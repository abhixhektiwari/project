import express from 'express';
import nodemailer from 'nodemailer';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import bcrypt from 'bcrypt';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, '.env') });

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 5000;

// SMTP Configuration for Titan Email
const createTransporter = () => {
    return nodemailer.createTransport({
        host: process.env.SMTP_HOST || 'smtp.titan.email',
        port: parseInt(process.env.SMTP_PORT || '465'),
        secure: process.env.SMTP_SECURE === 'true',
        auth: {
            user: process.env.SMTP_USER,
            pass: process.env.SMTP_PASS,
        },
        connectionTimeout: 10000, // 10 seconds
        greetingTimeout: 10000,
        socketTimeout: 10000,
    });
};

let transporter = createTransporter();

// Endpoint to verify the backend is running
app.get('/health', (req, res) => {
    res.json({
        status: 'ok',
        message: 'Backend server is running',
        smtp_user: process.env.SMTP_USER ? 'Configured' : 'Missing',
        smtp_host: process.env.SMTP_HOST || 'smtp.titan.email'
    });
});

app.post('/api/send-otp', async (req, res) => {
    const { to_email, to_name, otp_code } = req.body;

    console.log(`Attempting to send OTP to: ${to_email}`);

    if (!to_email || !otp_code) {
        return res.status(400).json({ error: 'Missing email or OTP code' });
    }

    if (!process.env.SMTP_USER || !process.env.SMTP_PASS || process.env.SMTP_USER === 'your_email@domain.com') {
        console.error('SMTP credentials not configured in server/.env');
        return res.status(500).json({ error: 'SMTP credentials not configured on server' });
    }

    const mailOptions = {
        from: `"Indian Railways Grievance" <${process.env.SMTP_USER}>`,
        to: to_email,
        subject: `Your Verification Code: ${otp_code}`,
        html: `
      <div style="font-family: sans-serif; max-width: 600px; margin: auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 12px;">
        <h2 style="color: #1e40af; text-align: center;">Verification Code</h2>
        <p>Namaste <strong>${to_name || 'Passenger'}</strong>,</p>
        <p>Your one-time password (OTP) for the Indian Railways Grievance Portal is:</p>
        <div style="background: #f1f5f9; padding: 20px; text-align: center; font-size: 32px; font-weight: bold; letter-spacing: 5px; color: #0f172a; border-radius: 8px; margin: 20px 0;">
          ${otp_code}
        </div>
        <p style="color: #64748b; font-size: 14px;">This code will expire in 10 minutes. Please do not share this code with anyone.</p>
        <hr style="border: 0; border-top: 1px solid #e2e8f0; margin: 20px 0;" />
        <p style="text-align: center; color: #94a3b8; font-size: 12px;">© 2026 Indian Railways | Smart Grievance Redressal System</p>
      </div>
    `,
    };

    try {
        // Re-create transporter to ensure fresh connection/env vars
        transporter = createTransporter();
        const info = await transporter.sendMail(mailOptions);
        console.log('Email sent:', info.messageId);
        res.status(200).json({ success: true, message: 'Email sent successfully' });
    } catch (error) {
        console.error('Nodemailer Error:', error.message);
        res.status(500).json({
            success: false,
            error: 'Failed to send email',
            details: error.message
        });
    }
});

import { initDb, ComplaintModel, UserModel, StationModel, TrainModel, ScheduleModel } from './db.js';

// --- RAILWAY DATASET ENDPOINTS (IRCTC-style Search) ---

app.get('/api/stations/search', async (req, res) => {
    try {
        const query = req.query.q;
        if (!query || query.length < 2) {
            return res.json([]); // Require at least 2 chars
        }

        // Use text search on name or exact regex on code
        const stations = await StationModel.find({
            $or: [
                { 'properties.code': new RegExp(`^${query}$`, 'i') },
                { 'properties.name': new RegExp(`^${query}`, 'i') } // starts with
            ]
        }).limit(10).select('properties.name properties.code geometry.coordinates -_id');

        res.json(stations);
    } catch (error) {
        console.error('Station search error:', error);
        res.status(500).json({ error: 'Failed to search stations' });
    }
});

app.get('/api/trains/autocomplete', async (req, res) => {
    try {
        const query = req.query.q;
        if (!query || query.length < 2) {
            return res.json([]);
        }

        const trains = await TrainModel.find({
            $or: [
                { 'properties.number': new RegExp(`^${query}`, 'i') },
                { 'properties.name': new RegExp(`^${query}`, 'i') }
            ]
        }).limit(15).select('properties.name properties.number -_id').lean();

        // Ensure uniqueness for the dropdown
        const uniqueTrains = Array.from(new Map(trains.map(item => [item.properties.number, item])).values());

        res.json(uniqueTrains.slice(0, 10));
    } catch (error) {
        console.error('Train autocomplete error:', error);
        res.status(500).json({ error: 'Failed to search trains' });
    }
});

app.get('/api/trains/search', async (req, res) => {
    try {
        const { from, to } = req.query;
        if (!from || !to) {
            return res.status(400).json({ error: 'Missing source or destination station code' });
        }

        const sourceSchedules = await ScheduleModel.find({ station_code: from.toUpperCase() }).lean();
        const destSchedules = await ScheduleModel.find({ station_code: to.toUpperCase() }).lean();

        // Map dest schedules by train number for O(1) lookup
        const destMap = new Map();
        for (const stop of destSchedules) {
            destMap.set(stop.train_number, stop);
        }

        const validTrainNumbers = [];
        for (const startStop of sourceSchedules) {
            const endStop = destMap.get(startStop.train_number);

            // In the datameet dataset, 'id' is often the sequential stop number for that train.
            if (endStop && Number(startStop.id) < Number(endStop.id)) {
                validTrainNumbers.push(startStop.train_number);
            }
        }

        // Fetch train details
        const trains = await TrainModel.find({ 'properties.number': { $in: validTrainNumbers } })
            .select('properties.number properties.name properties.from_station_name properties.to_station_name properties.duration_h properties.duration_m properties.type -_id')
            .lean();

        // Remove duplicates just in case
        const uniqueTrains = Array.from(new Map(trains.map(item => [item.properties.number, item])).values());

        res.json(uniqueTrains);

    } catch (error) {
        console.error('Train search error:', error);
        res.status(500).json({ error: 'Failed to search trains' });
    }
});

app.get('/api/trains/:number/schedule', async (req, res) => {
    try {
        const { number } = req.params;
        const schedule = await ScheduleModel.find({ train_number: number })
            .sort({ day: 1, arrival: 1 }) // rough sort
            .select('station_name station_code arrival departure day -_id');

        // Also get train route coords if we want to draw it
        const train = await TrainModel.findOne({ 'properties.number': number })
            .select('geometry.coordinates -_id');

        res.json({
            schedule,
            routeCoordinates: train?.geometry?.coordinates || []
        });

    } catch (error) {
        console.error('Train schedule error:', error);
        res.status(500).json({ error: 'Failed to fetch train schedule' });
    }
});

// --- AUTHENTICATION ENDPOINTS ---

app.post('/api/signup', async (req, res) => {
    try {
        const { name, email, password } = req.body;

        if (!name || !email || !password) {
            return res.status(400).json({ error: 'All fields are required' });
        }

        // Check if user already exists
        const existingUser = await UserModel.findOne({ email });
        if (existingUser) {
            return res.status(400).json({ error: 'User with this email already exists' });
        }

        // Hash the password
        const saltRounds = 10;
        const hashedPassword = await bcrypt.hash(password, saltRounds);

        // Create new user
        const newUser = new UserModel({
            id: `USR${Math.floor(Math.random() * 10000)}`,
            name,
            email,
            password: hashedPassword,
            role: email.toLowerCase().includes('admin') ? 'admin' : 'user' // Simple logic to grant admin rights
        });

        await newUser.save();

        // Don't send the password back to the client
        const userObj = newUser.toObject();
        delete userObj.password;

        res.status(201).json({ success: true, user: userObj });
    } catch (error) {
        console.error('Signup error:', error);
        res.status(500).json({ error: 'Server error during signup' });
    }
});

app.post('/api/login', async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({ error: 'Email and password are required' });
        }

        const user = await UserModel.findOne({ email });
        if (!user) {
            return res.status(401).json({ error: 'Invalid email or password' });
        }

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(401).json({ error: 'Invalid email or password' });
        }

        const userObj = user.toObject();
        delete userObj.password;

        res.status(200).json({ success: true, user: userObj });
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ error: 'Server error during login' });
    }
});

// --- COMPLAINT ENDPOINTS ---

app.get('/api/complaints', async (req, res) => {
    try {
        const complaints = await ComplaintModel.find().sort({ date: -1 });
        res.json(complaints);
    } catch (error) {
        console.error('Failed to fetch complaints:', error);
        res.status(500).json({ error: 'Failed to fetch complaints' });
    }
});

app.post('/api/complaints', async (req, res) => {
    try {
        const newComplaint = new ComplaintModel(req.body);
        await newComplaint.save();
        res.status(201).json({ success: true, message: 'Complaint created successfully' });
    } catch (error) {
        console.error('Failed to create complaint:', error);
        res.status(500).json({ error: 'Failed to create complaint' });
    }
});

app.put('/api/complaints/:id', async (req, res) => {
    try {
        const { status, priority, assignedTo } = req.body;
        const { id } = req.params;

        const updateData = {};
        if (status) updateData.status = status;
        if (priority) updateData.priority = priority;
        if (assignedTo) updateData.assignedTo = assignedTo;

        if (Object.keys(updateData).length === 0) {
            return res.status(400).json({ error: 'Nothing to update' });
        }

        const updatedComplaint = await ComplaintModel.findOneAndUpdate({ id }, updateData, { new: true });

        if (!updatedComplaint) {
            return res.status(404).json({ error: 'Complaint not found' });
        }

        res.json({ success: true, message: 'Complaint updated successfully' });
    } catch (error) {
        console.error('Failed to update complaint:', error);
        res.status(500).json({ error: 'Failed to update complaint' });
    }
});

app.delete('/api/complaints/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const result = await ComplaintModel.findOneAndDelete({ id });

        if (!result) {
            return res.status(404).json({ error: 'Complaint not found' });
        }
        res.json({ success: true, message: 'Complaint deleted successfully' });
    } catch (error) {
        console.error('Failed to delete complaint:', error);
        res.status(500).json({ error: 'Failed to delete complaint' });
    }
});

if (process.env.NODE_ENV !== 'production' && !process.env.VERCEL) {
    initDb().then(() => {
        app.listen(PORT, () => {
            console.log(`Backend server running on port ${PORT}`);
            console.log(`Verify it at: http://localhost:5173/health (via proxy) or http://localhost:5000/health`);
        });
    }).catch(err => {
        console.error('Failed to initialize database:', err);
    });
} else {
    // Vercel serverless execution
    initDb().catch(console.error);
}

export default app;
