
const mysql = require("mysql2/promise"); // MySQL kütüphanesini dahil eder.
require("dotenv").config(); // .env dosyasındaki ayarları okur.

const db = mysql.createPool({ // Veritabanı bağlantı havuzu oluşturur.
    host: process.env.DB_HOST, // MySQL sunucusunun adresi.
    user: process.env.DB_USER, // MySQL kullanıcı adı.
    password: process.env.DB_PASSWORD, // MySQL şifresi.
    database: process.env.DB_NAME // Kullanacağımız veritabanı.
});

module.exports = db; // Bağlantıyı diğer dosyalarda kullanmamızı sağlar.
