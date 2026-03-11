import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import mongoose from 'mongoose';
import { initDb, StationModel, TrainModel, ScheduleModel } from './db.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const BATCH_SIZE = 1000;

async function seedDatabase() {
    await initDb();
    console.log('--- Starting Railway Data Seeding ---');

    try {
        // 1. Seed Stations
        const stationsPath = path.join(__dirname, 'data', 'datameet-railways', 'stations.json');
        if (fs.existsSync(stationsPath)) {
            console.log('Loading Stations.json...');
            const stationsData = JSON.parse(fs.readFileSync(stationsPath, 'utf8'));

            const stationCount = await StationModel.countDocuments();
            if (stationCount === 0) {
                console.log(`Found ${stationsData.features.length} stations. Inserting...`);
                // Batch insert stations
                for (let i = 0; i < stationsData.features.length; i += BATCH_SIZE) {
                    const batch = stationsData.features.slice(i, i + BATCH_SIZE);
                    await StationModel.insertMany(batch, { ordered: false }).catch(e => console.error('Bulk write error in stations (ignoring duplicates):', e.message));
                    console.log(`Inserted stations batch: ${i} to ${Math.min(i + BATCH_SIZE, stationsData.features.length)}`);
                }
                console.log('✅ Stations seeding complete!');
            } else {
                console.log(`⚠️ Stations already exist (${stationCount}). Skipping...`);
            }
        } else {
            console.log('❌ stations.json not found in data/datameet-railways/');
        }

        // 2. Seed Trains
        const trainsPath = path.join(__dirname, 'data', 'datameet-railways', 'trains.json');
        if (fs.existsSync(trainsPath)) {
            console.log('\nLoading Trains.json...');
            const trainsData = JSON.parse(fs.readFileSync(trainsPath, 'utf8'));

            const trainCount = await TrainModel.countDocuments();
            if (trainCount === 0) {
                console.log(`Found ${trainsData.features.length} trains. Inserting...`);
                for (let i = 0; i < trainsData.features.length; i += BATCH_SIZE) {
                    const batch = trainsData.features.slice(i, i + BATCH_SIZE);
                    await TrainModel.insertMany(batch, { ordered: false }).catch(e => console.error('Bulk write error in trains:', e));
                    console.log(`Inserted trains batch: ${i} to ${Math.min(i + BATCH_SIZE, trainsData.features.length)}`);
                }
                console.log('✅ Trains seeding complete!');
            } else {
                console.log(`⚠️ Trains already exist (${trainCount}). Skipping...`);
            }
        } else {
            console.log('❌ trains.json not found in data/datameet-railways/');
        }

        // 3. Seed Schedules (Largest file)
        const schedulesPath = path.join(__dirname, 'data', 'datameet-railways', 'schedules.json');
        if (fs.existsSync(schedulesPath)) {
            console.log('\nLoading Schedules.json... (This might take a minute as the file is large)');
            const schedulesData = JSON.parse(fs.readFileSync(schedulesPath, 'utf8'));

            const scheduleCount = await ScheduleModel.countDocuments();
            if (scheduleCount === 0) {
                console.log(`Found ${schedulesData.length} schedule records. Inserting in batches...`);
                for (let i = 0; i < schedulesData.length; i += BATCH_SIZE) {
                    const batch = schedulesData.slice(i, i + BATCH_SIZE);
                    await ScheduleModel.insertMany(batch, { ordered: false }).catch(e => console.error(`Bulk write error in schedules at batch ${i}:`, e.message));
                    if (i % (BATCH_SIZE * 10) === 0) {
                        console.log(`Inserted schedules batch: ${i} to ${Math.min(i + BATCH_SIZE, schedulesData.length)}...`);
                    }
                }
                console.log('✅ Schedules seeding complete!');
            } else {
                console.log(`⚠️ Schedules already exist (${scheduleCount}). Skipping...`);
            }
        } else {
            console.log('❌ schedules.json not found in data/datameet-railways/');
        }

    } catch (error) {
        console.error('Error during seeding:', error);
    } finally {
        console.log('\n--- Seeding Process Finished ---');
        mongoose.connection.close();
        process.exit(0);
    }
}

seedDatabase();
