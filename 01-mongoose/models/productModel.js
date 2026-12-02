const { Schema, model } = require('mongoose');

const productSchema = new Schema(
  {
    name: {
      type: String,
      required: true,
      minLength: 2,
      maxLength: 50,
      trim: true,
    },
    price: { type: Number, required: true, min: 0 },
    category: {
      type: String,
      enum: ['phones', 'laptops', 'tablets'],
    },
    inStock: { type: Boolean, default: true },
  },
  { timestamps: true }
);
module.exports = model('Product', productSchema);
