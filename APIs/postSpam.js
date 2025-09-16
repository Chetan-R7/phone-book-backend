const express = require('express');
const pool = require('../database');
const router = express.Router();
const joi = require('joi');
const authenticationMiddleware = require('../authenticate');

const contactSchema = joi.object({
    contact_no: joi.string().pattern(/^\+?[0-9]{5,15}$/).required()
});

router.post('/spam',authenticationMiddleware,async(req,res)=>{
    const { value, error} = contactSchema(req.body);
    if(error)
        return res.send("Enter a right contact_no");
    const {contact_no} = value;
    try{
        const result = await pool.query(`INSERT INTO spam(reported_u_id,contact_no)
                                                     VALUES($1,$2) RETURNING *`,
            [req.users.u_id,contact_no]
        );
        res.status(201).json(result.rows[0]);
    }catch(err){
        console.error(err);
        res.status(500).send("Error in spam POST");
    }
});

module.exports = router;