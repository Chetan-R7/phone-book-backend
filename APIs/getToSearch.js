const express = require('express');
const joi = require('joi');
const pool = require('../database');
const router = express.Router();
const authenticationMiddleware = require('../authenticate');

async function spamLikelihood(contact_no){
    const SpamCount = await  pool.query(`SELECT COUNT(*) 
                                         FROM spam 
                                         WHERE contact_no = $1`,
        [contact_no]
    );
    const count = SpamCount.rows[0].count;
    if(count<2)
        return "Not spam";
    else if(count<4)
        return "Less likely to be spam";
    else if(count<7)
        return "More likely to be spam";
    else 
        return "Spam";
}

const searchSchema = joi.object({
    contact_no: joi.string().pattern(/^\+?[0-9]{5,15}$/)
});

router.get('/search/name',authenticationMiddleware,async(req,res)=>{
    const name = req.query.name;
    if(!name)  return res.send("Enter a name");
    try{
        const exactUsersNameMatch = await pool.query(`SELECT u.u_id,u.name,u.contact_no,
                                                      CASE
                                                        WHEN EXISTS(
                                                                    SELECT 1
                                                                    FROM contacts c 
                                                                    WHERE c.u_id = u.u_id AND contact_no = $1)
                                                         THEN u.email
                                                         ELSE null
                                                         END AS email
                                                      FROM users u
                                                      WHERE name ILIKE $2`,
            [req.users.contact_no,`${name}%`]
        );
        const partialUsersNameMatch= await pool.query(`SELECT u.u_id,u.name,u.contact_no,
                                                       CASE 
                                                            WHEN EXISTS(
                                                            SELECT 1 
                                                            FROM contacts c 
                                                            WHERE c.u_id = u.u_id AND contact_no = $1)
                                                         THEN u.email
                                                         ELSE null
                                                         END AS email
                                                        FROM users u
                                                        WHERE name ILIKE $2 AND name NOT ILIKE $3`,
            [req.users.contact_no,`%${name}%`,`${name}%`]
        );
        const exactContactsNameMatch = await pool.query(`SELECT * 
                                                         FROM contacts 
                                                         WHERE name ILIKE $1`,
            [`${name}%`]
        );
        const partialContactsNameMatch = await pool.query(`SELECT * 
                                                           FROM contacts 
                                                           WHERE name ILIKE $1 
                                                                    AND 
                                                                not(name ILIKE $2)`,
            [`%${name}%`,`${name}%`]
        );
        const UsersNameMatch = [...exactUsersNameMatch.rows,...partialUsersNameMatch.rows];
        const ContactsNameMatch= [...exactContactsNameMatch.rows,...partialContactsNameMatch.rows];
        const NameMatch = [...UsersNameMatch,...ContactsNameMatch];
        const matched_contacts =await Promise.all(NameMatch.map(async user=>({
            name:user.name,
            contact_no:user.contact_no,
            email:user.email,
            spamLikelihood:await spamLikelihood(user.contact_no)
        })));
        res.json(matched_contacts);
    }catch(err){
        console.error(err);
        res.status(500).json("Error in search by name GET");
    }
});

router.get('/search/contact_no',authenticationMiddleware,async(req,res)=>{
    const { value, error } = searchSchema.validate(req.query.contact_no);
    if(error) 
        return res.send("Enter a contact_no ");
    const contact_no = value;
    try{
        const UsersNameMatch = await pool.query(`SELECT * 
                                                FROM users 
                                                WHERE contact_no = $1`,
            [contact_no]
        );
        if(UsersNameMatch.length !== 0){
            const check_userid_in_searched_contacts = await pool.query(`SELECT * 
                                                                    FROM contacts 
                                                                    WHERE u_id=$1 AND contact_no=$2`,
                [UsersNameMatch.rows[0].u_id,req.users.contact_no]
            );
            res.send([{
                name:UsersNameMatch.rows[0].name,
                contact_no:UsersNameMatch.rows[0].contact_no,
                email:check_userid_in_searched_contacts.rows.length ? UsersNameMatch.rows[0].email : null,
                spam:await spamLikelihood(UsersNameMatch.contact_no)
            }]);
        }  
        const ContactsNameMatch= await pool.query(`SELECT *
                                                   FROM contacts 
                                                   WHERE contact_no = $1`,
            [contact_no]
        );
        res.status(201).send({
            name:ContactsNameMatch.rows[0].name,
            contact_no:ContactsNameMatch.rows[0].contact_no,
            spam:await spamLikelihood(ContactsNameMatch.rows[0].contact_no)
        });
    }catch(err){
        console.error(err);
        res.status(500).send("ERROR in Get by contact_no");
    }
});

module.exports = router;