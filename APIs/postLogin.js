const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const joi = require('joi');
const pool = require('../database');
require('dotenv').config({ path: '../.env'});
const router = express.Router();

const JWT_KEY = process.env.JWT_KEY;

const inputSchema = joi.object({
    contact_no: joi.string().pattern(/^\+?[0-9]{5,15}$/).required(),
    password: joi.string().min(6).max(15).required()
});

router.post('/login',async(req,res)=>{
    const { value, error } = inputSchema.validate(req.body);
    if(error)
        return res.send("Enter a contact_no and password in right format");
    const {contact_no,password} = value;
    try{
        const result = await pool.query(`SELECT * 
                                         FROM users 
                                         WHERE contact_no = $1`,
            [contact_no]
        );
        const column = result.rows[0];
        const compare = bcrypt.compareSync(password,result.rows[0].hpassword,(err,match)=>{
            if(err){
                console.error(err);
                return;
            }
            return match;
        });
        if(compare ===false || result.rows.length === 0){
            res.send("Invalid contact_no or password");
        }
        const token = jwt.sign({u_id:column.u_id, contact_no:column.contact_no},
            JWT_KEY,
            {expiresIn:45}
        );
        res.json({token});
    }catch(err){
        console.error(err);
        res.status(500).json("Error in POST LOGIN")
    }
});

module.exports = router;