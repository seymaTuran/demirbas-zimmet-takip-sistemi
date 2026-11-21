const express = require("express"); // Express'i projeye dahil eder.
const bcrypt = require("bcrypt"); // Şifreleri güvenli şekilde hash'lemek için kullanılır.
const db = require("./db"); // MySQL bağlantısını kullanır.

const router = express.Router(); // Kullanıcı işlemleri için ayrı API yönlendiricisi oluşturur.

// POST /api/auth/kayit
router.post("/kayit", async (req, res) => {
    try {
        const { kullanici_adi, sifre } = req.body; // Formdan gönderilen bilgileri alır.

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

module.exports = router; // API yönlendiricisini server.js dosyasına aktarır.