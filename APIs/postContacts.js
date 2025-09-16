const express = require('express');
const joi = require('joi');
const router = express.Router();
const authenticationMiddleware = require('../authenticate');
const pool = require('../database');

const inputSchema = joi.object({
    name: joi.string().required(),
    contact_no: joi.string().pattern(/^\+?[0-9]{5,15}$/).required()
});

router.post('/contact',authenticationMiddleware,async(req,res)=>{
    const { value, error } = inputSchema.validate(req.body);
    if(error)
        return res.send("Enter a contact_no")
    const {name,contact_no} = value;
    try{
        const result = await pool.query(`INSERT INTO contacts(u_id,name,contact_no) 
                                                     VALUES ($1,$2,$3) 
                                                     RETURNING *`,
            [req.users.u_id,name,contact_no]);
        res.status(201).json(result.rows);
    }catch(err){
        console.error(err);
        res.status(500).send("Error in POST contact");
    }
}); 

module.exports = router;