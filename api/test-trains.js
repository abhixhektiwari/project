import { TrainModel, initDb } from './db.js';
import fs from 'fs';
import path from 'path';

async function testInsert() {
    await initDb();

    // Drop existing first
    await TrainModel.collection.drop().catch(() => { });

    const trainsPath = path.join(process.cwd(), 'data', 'datameet-railways', 'trains.json');
    const trainsData = JSON.parse(fs.readFileSync(trainsPath, 'utf8'));

    console.log(`Found ${trainsData.features.length} trains.`);

    const firstTen = trainsData.features.slice(0, 10);

    try {
        const result = await TrainModel.insertMany(firstTen);
        console.log('Success!', result.length);
    } catch (err) {
        console.error('Validation Error Details:', err);
        if (err.errors) {
            Object.keys(err.errors).forEach(key => {
                console.error(`- ${key}: ${err.errors[key].message}`);
            });
        }
    }

    console.log('Count:', await TrainModel.countDocuments());
    process.exit(0);
}

testInsert();
