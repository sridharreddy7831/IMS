import mongoose from 'mongoose';

const productSchema = new mongoose.Schema({
    id: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    category: { type: String, required: true },
    price: { type: Number, required: true },
    purchasePrice: { type: Number, required: true },
    stock: { type: Number, required: true, default: 0 },
    status: { type: String, enum: ['In Stock', 'Low Stock', 'Out of Stock'], default: 'In Stock' },
    image: { type: String, default: '' },
    sku: { type: String, required: true },
    gstRate: { type: Number, default: 0 },
    unit: { type: String, default: 'Pieces' },
    mrp: { type: Number, required: true },
    discountPercentage: { type: Number, default: 0 },
    expiryDate: { type: String, default: '' },
    profit: { type: Number, default: 0 },
    returns: { type: String, enum: ['Returnable', 'Not Returnable'], default: 'Returnable' },
    hsnCode: { type: String, default: '' },
    taxType: { type: String, enum: ['Inclusive', 'Exclusive'], default: 'Inclusive' },
    minStock: { type: Number, default: 10 },
    description: { type: String, default: '' },
}, { timestamps: true });

const Product = mongoose.model('Product', productSchema);
export default Product;
