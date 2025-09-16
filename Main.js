const express = require('express');
const bodyParser = require('body-parser');
require('dotenv').config();

const app = express();
const port = process.env.port;

app.use(bodyParser.json());

app.get('/',(req,res)=>{
    res.send("API is working");
});

app.use('/api',require('./APIs/postRegister'));
app.use('/api',require('./APIs/postLogin'));
app.use('/api',require('./APIs/postContacts'));
app.use('/api',require('./APIs/postSpam'));
app.use('/api',require('./APIs/getToSearch'));
app.use('/api',require('./APIs/updateNumber'));
app.use('/api',require('./APIs/deleteSpam'));

app.listen(port, ()=>{
    console.log(`The server is live in http://localhost:${port}`);
});