import mongoose from 'mongoose';

export const initDb = async () => {
    try {
        const mongoUri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/railway-complaints';
        await mongoose.connect(mongoUri);
        console.log('Connected to MongoDB');
    } catch (error) {
        console.error('Error connecting to MongoDB:', error);
        process.exit(1);
    }
};

const complaintSchema = new mongoose.Schema({
    id: { type: String, required: true, unique: true },
    title: { type: String, required: true },
    category: { type: String, required: true },
    priority: { type: String, required: true },
    status: { type: String, required: true },
    submittedBy: { type: String, required: true },
    trainNumber: { type: String, required: true },
    date: { type: String, required: true },
    description: { type: String, required: true },
    assignedTo: { type: String, required: true },
    location: { type: String, required: true },
    aiAnalysis: { type: String }
}, { timestamps: true });

export const ComplaintModel = mongoose.model('Complaint', complaintSchema);

const userSchema = new mongoose.Schema({
    id: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true }, // will store bcrypt hash
    role: { type: String, enum: ['user', 'admin'], default: 'user' }
}, { timestamps: true });

export const UserModel = mongoose.model('User', userSchema);

// --- RAILWAY DATASET SCHEMAS ---

const stationSchema = new mongoose.Schema({
    type: { type: String, default: 'Feature' },
    geometry: {
        type: { type: String, enum: ['Point'], default: 'Point' },
        coordinates: { type: [Number], index: '2dsphere' } // [longitude, latitude]
    },
    properties: {
        state: String,
        code: { type: String, required: true, unique: true, index: true },
        name: { type: String, required: true },
        zone: String,
        address: String
    }
});

// Text index for IRCTC-style searching
stationSchema.index({ 'properties.name': 'text', 'properties.code': 'text' });

export const StationModel = mongoose.model('Station', stationSchema);

const trainSchema = new mongoose.Schema({
    type: { type: String, default: 'Feature' },
    geometry: {
        type: { type: String, enum: ['LineString', 'MultiLineString'] },
        coordinates: { type: mongoose.Schema.Types.Mixed }
    },
    // We set properties to Mixed because the JSON data types vary drastically (e.g., classes is a long string, sometimes an object, sometimes missing)
    properties: { type: mongoose.Schema.Types.Mixed }
}, { strict: false });

// Text index for Train Name searching
trainSchema.index({ 'properties.name': 'text', 'properties.number': 'text' });

export const TrainModel = mongoose.model('Train', trainSchema);

const scheduleSchema = new mongoose.Schema({
    arrival: String,
    day: Number,
    train_name: String,
    station_name: String,
    station_code: { type: String, index: true },
    id: Number,
    train_number: { type: String, index: true },
    departure: String
});

export const ScheduleModel = mongoose.model('Schedule', scheduleSchema);
