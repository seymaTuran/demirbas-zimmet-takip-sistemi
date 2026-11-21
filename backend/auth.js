
const express = require("express"); // Express'i projeye dahil eder.
const bcrypt = require("bcrypt"); // Şifreleri güvenli şekilde hash'lemek ve doğrulamak için kullanılır.
const jwt = require("jsonwebtoken"); // Giriş yapan kullanıcı için JWT token oluşturur.
const db = require("./db"); // MySQL bağlantısını kullanır.

const router = express.Router(); // Kullanıcı işlemleri için ayrı API yönlendiricisi oluşturur.

// POST /api/auth/kayit
router.post("/kayit", async (req, res) => {
    try {
        const { kullanici_adi, sifre } = req.body || {}; // Formdan gönderilen bilgileri alır.

        // Kullanıcı adının geçerli olup olmadığını kontrol eder.
        if (
            typeof kullanici_adi !== "string" ||
            !/^[a-zA-Z0-9_]{3,50}$/.test(kullanici_adi)
        ) {
            return res.status(400).json({
                mesaj: "Kullanıcı adı 3-50 karakter olmalı; harf, rakam veya alt çizgi içermelidir."
            });
        }

        // Şifrenin güvenlik koşullarını kontrol eder.
        if (
            typeof sifre !== "string" ||
            sifre.length < 8 ||
            Buffer.byteLength(sifre, "utf8") > 72
        ) {
            return res.status(400).json({
                mesaj: "Şifre en az 8 karakter ve en fazla 72 bayt olmalıdır."
            });
        }

        // Şifreyi veritabanına kaydetmeden önce hash'ler.
        const sifreHash = await bcrypt.hash(sifre, 12);

        // Yeni kullanıcıyı normal kullanıcı rolüyle kaydeder.
        const [sonuc] = await db.query(
            "INSERT INTO kullanicilar (kullanici_adi, sifre_hash, rol) VALUES (?, ?, 'kullanici')",
            [kullanici_adi, sifreHash]
        );

        // Başarılı kayıt yanıtını gönderir.
        return res.status(201).json({
            mesaj: "Kullanıcı başarıyla kaydedildi.",
            id: sonuc.insertId
        });

    } catch (hata) {
        // Aynı kullanıcı adı tekrar kullanılırsa hata döndürür.
        if (hata.code === "ER_DUP_ENTRY") {
            return res.status(409).json({
                mesaj: "Bu kullanıcı adı zaten kullanılıyor."
            });
        }

        console.error("Kullanıcı kayıt hatası:", hata);

        return res.status(500).json({
            mesaj: "Kullanıcı kaydedilemedi."
        });
    }
});

// POST /api/auth/giris
router.post("/giris", async (req, res) => {
    try {
        const { kullanici_adi, sifre } = req.body || {}; // Kullanıcının giriş bilgilerini alır.

        // Kullanıcı adı veya şifre boşsa hata döndürür.
        if (
            typeof kullanici_adi !== "string" ||
            kullanici_adi.trim() === "" ||
            typeof sifre !== "string" ||
            sifre === ""
        ) {
            return res.status(400).json({
                mesaj: "Kullanıcı adı ve şifre zorunludur."
            });
        }

        // Kullanıcıyı veritabanında arar.
        const [kullanicilar] = await db.query(
            "SELECT id, kullanici_adi, sifre_hash, rol FROM kullanicilar WHERE kullanici_adi = ?",
            [kullanici_adi]
        );

        // Kullanıcı bulunamazsa girişe izin vermez.
        if (kullanicilar.length === 0) {
            return res.status(401).json({
                mesaj: "Kullanıcı adı veya şifre hatalı."
            });
        }

        const kullanici = kullanicilar[0]; // Veritabanında bulunan kullanıcıyı alır.

        // Girilen şifreyi kayıtlı hash ile karşılaştırır.
        const sifreDogru = await bcrypt.compare(
            sifre,
            kullanici.sifre_hash
        );

        // Şifre yanlışsa girişe izin vermez.
        if (!sifreDogru) {
            return res.status(401).json({
                mesaj: "Kullanıcı adı veya şifre hatalı."
            });
        }

        // JWT gizli anahtarı tanımlanmamışsa hata döndürür.
        if (!process.env.JWT_SECRET) {
            console.error("JWT_SECRET tanımlanmamış.");

            return res.status(500).json({
                mesaj: "Sunucu yapılandırma hatası."
            });
        }

        // Kullanıcı için 1 saat geçerli JWT token oluşturur.
        const token = jwt.sign(
            {
                id: kullanici.id,
                rol: kullanici.rol
            },
            process.env.JWT_SECRET,
            { expiresIn: "1h" }
        );

        // Başarılı giriş yanıtını gönderir.
        return res.status(200).json({
            mesaj: "Giriş başarılı.",
            token: token,
            kullanici: {
                id: kullanici.id,
                kullanici_adi: kullanici.kullanici_adi,
                rol: kullanici.rol
            }
        });

    } catch (hata) {
        console.error("Kullanıcı giriş hatası:", hata);

        return res.status(500).json({
            mesaj: "Giriş işlemi gerçekleştirilemedi."
        });
    }
});

module.exports = router; // API yönlendiricisini server.js dosyasına aktarır.
