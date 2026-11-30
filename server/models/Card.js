const mongoose = require('mongoose');

const cardSchema = new mongoose.Schema({
  name: { type: String, required: true, unique: true },
  category: { type: String, default: 'ben10' }, // Lets you add 'animals' or 'cricket' later!
  power: Number,
  strength: Number,
  biteforce: Number,
  life: Number,
  agility: Number,
  speed: Number,
});

module.exports = mongoose.model('Card', cardSchema, 'aliens');
