const express = require('express');
const bcrypt = require('bcrypt');
const joi = require('joi');
const pool = require('../database');
const router = express.Router();

const registerSchema = joi.object({
  name: joi.string().min(3).required(),
  contact_no: joi.string().pattern(/^\+?[0-9]{10,15}$/).required(),
  email: joi.string().email().optional().allow('', null),
  password: joi.string().min(6).required()
});

router.post('/register',async(req,res)=>{
    const { value, error} = registerSchema.validate(req.body);
    if(error){
        console.error(error);
        return res.send("Error in input format\n"+error.details[0].message);
    }
    const {name,contact_no,email,password} = value;
    const hash_pass = bcrypt.hashSync(password,10,(err,result)=>{
        if(err){
            return;
        }
        return result;
    });
    try{
        const result = await pool.query(`INSERT INTO users (name,contact_no,email,hpassword)
                                                     VALUES ($1,$2,$3,$4) RETURNING *`,
            [name,contact_no,email,hash_pass]
        );
        res.status(201).json(result.rows[0]);
    }catch(err){
        console.error(err);
        res.status(500).send({message:"Error in register post"});
    }
});

module.exports = router;