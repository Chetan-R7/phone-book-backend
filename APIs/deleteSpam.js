const express = require('express');
const joi = require('joi');
const pool = require('../database');
const router = express.Router();
const authenticationMiddleware = require('../authenticate');

const hamSchema = joi.object({
    contact_no: joi.string().pattern(/^\+?[0-9]{5,15}$/).required()
});

router.delete('/spam/ham',authenticationMiddleware,async(req,res)=>{
    const { value, error } = hamSchema.validate(req.query.contact_no);
    if(error)
        return res.send("Enter a correct phone number");
    const contact_no = value;
    try{
        const results = await pool.query(`SELECT * 
                                          FROM spam 
                                          WHERE contact_no = $1 
                                                    AND
                                                reported_u_id = $2`,
            [contact_no,req.users.u_id]
        );
        if(results.rows.length === 0){
            return res.send("User with such contact hasn't been reported as spam");
        }
        const result = await pool.query(`DELETE FROM spam
                                         WHERE contact_no = $1 
                                                    AND
                                                reported_u_id = $2`,
            [contact_no,req.users.u_id]
        );
        res.status(201).send("Updated as ham");
    }catch(err){
        console.error(err);
        res.status(500).send("ERROR in spam DELETE");
    }
});

module.exports = router;