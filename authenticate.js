const express = require('express');
const jwt = require('jsonwebtoken');
require('dotenv').config();
const JWT_KEY = process.env.JWT_KEY;


function authenticationMiddleware(req,res,next){
    const token = req.headers.authorization?.split(' ')[1];
    if(!token)
        return res.send("Token not recieved")
    try{
        decoded = jwt.verify(token,JWT_KEY);
        req.users = decoded;
        next();
    }catch(err){
        console.error(err);
        res.status(500).send("Token is not valid");
    }
}

module.exports = authenticationMiddleware;