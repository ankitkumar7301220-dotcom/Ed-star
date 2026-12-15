const mongoose = require("mongoose")
const courseschema = mongoose.Schema({
    name: {
        type : String,
        required: true
    
    },

    duration: {
        type : Number,
        required: true
    },

    price: {
        type : Number,
        required: true
    },

    description: {
        type : String,
        required: true
    },

    level: {
        type : String,
        reuired: true
    },
    instructor: {
        type : String,
        required : true
    },
    category: {
        type : String,
        required: true
    }

    
});