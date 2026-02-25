import mongoose from 'mongoose';
import dotenv from 'dotenv';
dotenv.config();

const uri = process.env.MONGODB_URI;

if (!uri) {
    console.error('❌ MONGODB_URI not found in .env file');
    process.exit(1);
}

async function verifyDatabase() {
    console.log('🔍 Connecting to MongoDB Atlas...');
    console.log(`📡 Target Database: IMS`);

    try {
        await mongoose.connect(uri);
        console.log('✅ Connected successfully!');

        const db = mongoose.connection.db;
        const collections = await db.listCollections().toArray();

        console.log('\n--- Database Stats (IMS) ---');
        for (const col of collections) {
            const count = await db.collection(col.name).countDocuments();
            console.log(`📦 ${col.name.padEnd(15)}: ${count} documents`);
        }

        // Check for specific collections
        const customersCount = await db.collection('customers').countDocuments();
        const productsCount = await db.collection('products').countDocuments();
        const transactionsCount = await db.collection('transactions').countDocuments();

        console.log('\n--- Data Check ---');
        console.log(`✅ Products in Shop    : ${productsCount}`);
        console.log(`✅ Registered Customers : ${customersCount}`);
        console.log(`✅ Total Sales Record  : ${transactionsCount}`);

        if (productsCount > 0) {
            const products = await db.collection('products').find().toArray();
            console.log('\n--- Current Products ---');
            products.forEach(p => {
                console.log(`- ${p.name} (id: ${p.id}, _id: ${p._id})`);
            });
        }

        // Prove connection by showing all current customers
        if (customersCount > 0) {
            const allCustomers = await db.collection('customers').find().toArray();
            console.log('\n--- Registered Customers ---');
            allCustomers.forEach(c => {
                console.log(`- ${c.name} (Phone: ${c.phone}, Channel: ${c.channel}, id: ${c.id})`);
            });
        }

    } catch (err) {
        console.error('❌ Connection failed:', err.message);
    } finally {
        await mongoose.connection.close();
        console.log('\n🚪 Database connection closed.');
    }
}

verifyDatabase();
