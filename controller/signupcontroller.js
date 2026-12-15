const fs = require("fs")
const jwt = require("jsonwebtoken")
const bcrypt = require("bcrypt")
async function signup(req,res){
    console.log(req.body)

    let allusers = JSON.parse(fs.readFileSync("users.json", "utf-8"))

    const existuser = allusers.find(user => user.email == req.body.useremail)

    if(existuser != undefined){
        console.log("user is logged in")
    }else{

        let hashpass = await bcrypt.hash(req.body.userpass,6)
            console.log(hashpass)
        allusers.push({
            id : (allusers.length > 0) ? allusers.length+1 : 1,
            name: req.body.username,
            email: req.body.useremail,
            password: hashpass
        })
        fs.writeFileSync('users.json',JSON.stringify(allusers),'utf-8')

        const token = jwt.sign({
            username : req.body.username,
            useremail : req.body.useremail
        },"yemerajwtsecrethai", {expiresIn : "1d"})

        res.cookie('jwt-token', token, {
            maxAge: 24*60*1000,
            httpOnly: true
        })
        res.redirect('/home')
    }
}
module.exports = signup