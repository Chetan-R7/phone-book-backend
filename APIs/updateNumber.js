const express = require('express');
const pool = require('../database');
const router = express.Router();
const joi = require('joi');
const authenticationMiddleware = require('../authenticate');

const inputSchema = joi.object({
    name: joi.string().required(),
    contact_no: joi.string().pattern(/^\+?[0-9]{5,15}$/).required()
});

router.put('/contact/name_change',authenticationMiddleware,async(req,res)=>{
    const { value, error } = inputSchema.validate(req.query);
    if(error)
        return res.send("Enter a contact_no which is right");
    const {contact_no,name} = value;
    try{
        const result = await pool.query(`UPDATE contacts 
                                         SET name=$1 
                                         WHERE contact_no = $2 AND u_id = $3 RETURNING *`,
            [name,contact_no,req.users.u_id]
        );
        res.status(201).json({
            name:result.rows[0].name,
            contact_no:result.rows[0].contact_no
        });
    }catch(err){
        console.error(err);
        res.status(201).send("Error in Update contact");
    }
});

module.exports = router;