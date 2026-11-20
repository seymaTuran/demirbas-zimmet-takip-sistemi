
const express = require("express"); // Express kütüphanesini projeye dahil eder.

const path = require("path"); // Dosya ve klasör yollarını oluşturmak için kullanılır.

const app = express(); // Express uygulamasını oluşturur.


const db = require("./db"); // db.js dosyasındaki MySQL bağlantısını kullanmamızı sağlar.


const PORT = 3000; // Sunucunun çalışacağı port numarası.

app.use(express.static(path.join(__dirname, "../frontend"))); // Frontend dosyalarını Express üzerinden sunar.

app.use(express.json()); // İstekle gönderilen JSON verilerini okumamızı sağlar.

const demirbaslar = [ // Demirbaşları tutacağımız dizi.
    { id: 1, ad: "Laptop", durum: "Müsait" }, // Birinci demirbaş.
    { id: 2, ad: "Monitör", durum: "Zimmetli" }, // İkinci demirbaş.
    { id: 3, ad: "Yazıcı", durum: "Müsait" } // Üçüncü demirbaş.
];


app.post("/api/demirbaslar", async (req, res) => { // Yeni demirbaş ekleme isteğini karşılar.
    const { ad, durum } = req.body; // Gönderilen demirbaş bilgilerini alır.

    if (!ad || !durum) { // Eksik bilgi olup olmadığını kontrol eder.
        return res.status(400).json({ mesaj: "Ad ve durum zorunludur." });
    }

    try {
        const [sonuc] = await db.query(
            "INSERT INTO demirbaslar (ad, durum) VALUES (?, ?)", // MySQL'e yeni kayıt ekler.
            [ad, durum] // Soru işaretlerinin yerine güvenli şekilde değerleri yerleştirir.
        );

        res.status(201).json({ // Başarılı ekleme sonucunu gönderir.
            mesaj: "Demirbaş başarıyla eklendi.",
            demirbas: {
                id: sonuc.insertId, // MySQL'in oluşturduğu yeni ID.
                ad: ad,
                durum: durum
            }
        });
    } catch (hata) {
        console.error("Veritabanı hatası:", hata.message); // Hatayı terminalde gösterir.
        res.status(500).json({ mesaj: "Demirbaş eklenemedi." });
    }
});



app.get("/api/demirbaslar/:id", async (req, res) => { // ID'ye göre demirbaş getirir.
    try {
        const id = Number(req.params.id); // URL'deki ID'yi sayıya dönüştürür.

        if (!Number.isInteger(id) || id <= 0) { // ID'nin geçerli olup olmadığını kontrol eder.
            return res.status(400).json({ mesaj: "Geçersiz ID." });
        }

        const [sonuc] = await db.query(
            "SELECT * FROM demirbaslar WHERE id = ?", // MySQL'de belirtilen ID'yi arar.
            [id] // ID'yi güvenli şekilde SQL sorgusuna gönderir.
        );

        if (sonuc.length === 0) { // Demirbaş bulunamadıysa kontrol eder.
            return res.status(404).json({ mesaj: "Demirbaş bulunamadı." });
        }

        res.json(sonuc[0]); // Bulunan demirbaşı JSON olarak gönderir.

    } catch (hata) {
        console.error("Veritabanı hatası:", hata.message); // Hatayı terminalde gösterir.
        res.status(500).json({ mesaj: "Demirbaş getirilemedi." }); // Hata yanıtı gönderir.
    }
});



app.put("/api/demirbaslar/:id", async (req, res) => { // ID'ye göre demirbaş günceller.
    try {
        const id = Number(req.params.id); // URL'den ID'yi alır.
        const { ad, durum } = req.body; // Gönderilen yeni bilgileri alır.

        if (!Number.isInteger(id) || id <= 0) { // ID'yi kontrol eder.
            return res.status(400).json({ mesaj: "Geçersiz ID." });
        }

        if (typeof ad !== "string" || !ad.trim() ||
            typeof durum !== "string" || !durum.trim()) { // Boş veya eksik bilgileri kontrol eder.
            return res.status(400).json({ mesaj: "Ad ve durum zorunludur." });
        }

        const [sonuc] = await db.query(
            "UPDATE demirbaslar SET ad = ?, durum = ? WHERE id = ?", // MySQL kaydını günceller.
            [ad.trim(), durum.trim(), id] // Yeni bilgileri güvenli şekilde gönderir.
        );

        if (sonuc.affectedRows === 0) { // Kayıt bulunamadıysa kontrol eder.
            return res.status(404).json({ mesaj: "Demirbaş bulunamadı." });
        }

        res.json({
            mesaj: "Demirbaş başarıyla güncellendi.",
            demirbas: { id, ad: ad.trim(), durum: durum.trim() }
        }); // Güncelleme sonucunu gönderir.

    } catch (hata) {
        console.error("Veritabanı hatası:", hata.message); // Hatayı terminale yazar.
        res.status(500).json({ mesaj: "Demirbaş güncellenemedi." });
    }
});



 
app.delete("/api/demirbaslar/:id", async (req, res) => { // ID'ye göre demirbaş siler.
    try {
        const id = Number(req.params.id); // URL'deki ID'yi sayıya dönüştürür.

        if (!Number.isInteger(id) || id <= 0) { // ID'nin geçerli olup olmadığını kontrol eder.
            return res.status(400).json({ mesaj: "Geçersiz ID." });
        }

        const [sonuc] = await db.query(
            "DELETE FROM demirbaslar WHERE id = ?", // MySQL'den ilgili kaydı siler.
            [id] // Silinecek demirbaşın ID'sini güvenli şekilde gönderir.
        );

        if (sonuc.affectedRows === 0) { // Silinecek kayıt bulunamadıysa kontrol eder.
            return res.status(404).json({ mesaj: "Demirbaş bulunamadı." });
        }

        res.json({ mesaj: "Demirbaş başarıyla silindi." }); // Başarı mesajı gönderir.

    } catch (hata) {
        console.error("Veritabanı hatası:", hata.message); // Hatayı terminalde gösterir.
        res.status(500).json({ mesaj: "Demirbaş silinemedi." });
    }
});


app.get("/api/demirbaslar", async (req, res) => { // Tüm demirbaşları MySQL'den getirir.
    try {
        const [sonuc] = await db.query("SELECT * FROM demirbaslar"); // Veritabanındaki tüm demirbaşları sorgular.

        res.json(sonuc); // Gelen kayıtları JSON olarak gönderir.
    } catch (hata) {
        console.error("Veritabanı hatası:", hata.message); // Hatayı terminalde gösterir.

        res.status(500).json({ mesaj: "Demirbaşlar getirilemedi." }); // İstemciye hata mesajı gönderir.
    }
});


/* PERSONELLERİ LİSTELEME API'Sİ */

app.get("/api/personeller", async (req, res) => {
    try {
        // MySQL veritabanından bütün personelleri getirir.
        const [personeller] = await db.query(
            
"SELECT * FROM personeller ORDER BY id ASC"

        );

        // Personel listesini JSON formatında gönderir.
        res.json(personeller);

    } catch (hata) {
        // Hata oluşursa sunucu hata cevabı gönderir.
        console.error("Personel listeleme hatası:", hata);

        res.status(500).json({
            mesaj: "Personeller listelenirken hata oluştu."
        });
    }
});


/* YENİ PERSONEL EKLEME API'Sİ */

app.post("/api/personeller", async (req, res) => {
    try {
        // Kullanıcının gönderdiği bilgileri alır.
        const { ad_soyad, departman, email } = req.body;

        // Zorunlu alanların doldurulup doldurulmadığını kontrol eder.
        if (!ad_soyad?.trim() || !departman?.trim()) {
            return res.status(400).json({
                mesaj: "Ad soyad ve departman alanları zorunludur."
            });
        }

        // Personel bilgilerini MySQL veritabanına kaydeder.
        const [sonuc] = await db.query(
            "INSERT INTO personeller (ad_soyad, departman, email) VALUES (?, ?, ?)",
            [ad_soyad.trim(), departman.trim(), email?.trim() || null]
        );

        // Başarılı işlem sonucunu gönderir.
        res.status(201).json({
            mesaj: "Personel başarıyla eklendi.",
            id: sonuc.insertId
        });

    } catch (hata) {
        // Aynı e-posta adresi tekrar kullanılırsa hata döndürür.
        if (hata.code === "ER_DUP_ENTRY") {
            return res.status(409).json({
                mesaj: "Bu e-posta adresi zaten kayıtlı."
            });
        }

        // Diğer veritabanı hatalarını kaydeder.
        console.error("Personel ekleme hatası:", hata);

        res.status(500).json({
            mesaj: "Personel eklenirken bir hata oluştu."
        });
    }
});


/* PERSONEL SİLME API'Sİ */

app.delete("/api/personeller/:id", async (req, res) => {
    try {
        // Silinecek personelin ID'sini alır.
        const id = req.params.id;

        // ID'nin geçerli bir pozitif tam sayı olduğunu kontrol eder.
        if (!/^[1-9]\d*$/.test(id)) {
            return res.status(400).json({
                mesaj: "Geçersiz personel ID'si."
            });
        }

        // Personeli MySQL veritabanından siler.
        const [sonuc] = await db.query(
            "DELETE FROM personeller WHERE id = ?",
            [id]
        );

        // Bu ID'ye ait personel bulunamadıysa hata döndürür.
        if (sonuc.affectedRows === 0) {
            return res.status(404).json({
                mesaj: "Personel bulunamadı."
            });
        }

        // Başarılı silme sonucunu gönderir.
        res.json({
            mesaj: "Personel başarıyla silindi."
        });

    } catch (hata) {
        // Veritabanı hatasını terminale yazar.
        console.error("Personel silme hatası:", hata);

        // Personel başka kayıtlarda kullanılıyorsa silinmesini engeller.
        if (hata.code === "ER_ROW_IS_REFERENCED_2") {
            return res.status(409).json({
                mesaj: "Bu personele bağlı kayıtlar bulunduğu için silinemez."
            });
        }

        // Diğer hataları kullanıcıya bildirir.
        res.status(500).json({
            mesaj: "Personel silinirken bir hata oluştu."
        });
    }
});


/* PERSONEL GÜNCELLEME API'Sİ */

app.put("/api/personeller/:id", async (req, res) => {
    try {
        // Güncellenecek personelin ID'sini alır.
        const id = req.params.id;

        // Kullanıcının gönderdiği yeni bilgileri alır.
        const { ad_soyad, departman, email } = req.body;

        // ID'nin geçerli olup olmadığını kontrol eder.
        if (!/^[1-9]\d*$/.test(id)) {
            return res.status(400).json({
                mesaj: "Geçersiz personel ID'si."
            });
        }

        // Zorunlu alanların boş olup olmadığını kontrol eder.
        if (!ad_soyad?.trim() || !departman?.trim()) {
            return res.status(400).json({
                mesaj: "Ad soyad ve departman zorunludur."
            });
        }

        // Personelin bilgilerini MySQL'de günceller.
        const [sonuc] = await db.query(
            "UPDATE personeller SET ad_soyad = ?, departman = ?, email = ? WHERE id = ?",
            [ad_soyad.trim(), departman.trim(), email?.trim() || null, id]
        );

        // Personel bulunamazsa hata döndürür.
        if (sonuc.affectedRows === 0) {
            return res.status(404).json({
                mesaj: "Personel bulunamadı."
            });
        }

        // Başarılı güncelleme cevabını gönderir.
        res.json({
            mesaj: "Personel başarıyla güncellendi."
        });

    } catch (hata) {
        // Aynı e-posta adresi kullanılıyorsa hata döndürür.
        if (hata.code === "ER_DUP_ENTRY") {
            return res.status(409).json({
                mesaj: "Bu e-posta adresi zaten kayıtlı."
            });
        }

        // Diğer hataları terminale yazar.
        console.error("Personel güncelleme hatası:", hata);

        res.status(500).json({
            mesaj: "Personel güncellenirken hata oluştu."
        });
    }
});


// ZİMMET KAYITLARINI LİSTELEME API'Sİ
app.get("/api/zimmetler", async (req, res) => {
    try {
        // Zimmetleri demirbaş ve personel bilgileriyle getirir.
        const [zimmetler] = await db.query(`
            SELECT
                z.id,
                z.demirbas_id,
                z.personel_id,
                d.ad AS demirbas_adi,
                p.ad_soyad AS personel_adi,
                z.zimmet_tarihi,
                z.iade_tarihi,
                z.durum
            FROM zimmetler z
            INNER JOIN demirbaslar d ON z.demirbas_id = d.id
            INNER JOIN personeller p ON z.personel_id = p.id
            ORDER BY z.id ASC
        `);

        // Zimmet kayıtlarını JSON olarak gönderir.
        res.json(zimmetler);

    } catch (hata) {
        // Hata ayrıntısını terminale yazar.
        console.error("Zimmet listeleme hatası:", hata);

        // Kullanıcıya genel hata mesajı gönderir.
        res.status(500).json({
            mesaj: "Zimmet kayıtları getirilemedi."
        });
    }
});


// YENİ ZİMMET VERME API'Sİ
app.post("/api/zimmetler", async (req, res) => {

    // Formdan gönderilen bilgileri alır.
    const { demirbas_id, personel_id, zimmet_tarihi } = req.body;

    // ID değerlerini sayıya dönüştürür.
    const demirbasId = Number(demirbas_id);
    const personelId = Number(personel_id);

    // Eksik veya geçersiz bilgileri kontrol eder.
    if (
        !Number.isInteger(demirbasId) || demirbasId <= 0 ||
        !Number.isInteger(personelId) || personelId <= 0 ||
        typeof zimmet_tarihi !== "string" ||
        !/^\d{4}-\d{2}-\d{2}$/.test(zimmet_tarihi)
    ) {
        return res.status(400).json({
            mesaj: "Geçerli demirbaş, personel ve tarih seçiniz."
        });
    }

    let baglanti;

    try {
        // Havuzdan bir veritabanı bağlantısı alır.
        baglanti = await db.getConnection();

        // İşlemleri tek bir transaction içinde başlatır.
        await baglanti.beginTransaction();

        // Demirbaşı kilitleyerek eş zamanlı atamaları engeller.
        const [demirbaslar] = await baglanti.query(
            "SELECT id, durum FROM demirbaslar WHERE id = ? FOR UPDATE",
            [demirbasId]
        );

        // Demirbaşın mevcut olup olmadığını kontrol eder.
        if (demirbaslar.length === 0) {
            await baglanti.rollback();
            return res.status(404).json({
                mesaj: "Demirbaş bulunamadı."
            });
        }

        // Yalnızca müsait demirbaşlara zimmet verilebilir.
        if (demirbaslar[0].durum !== "Müsait") {
            await baglanti.rollback();
            return res.status(409).json({
                mesaj: "Bu demirbaş müsait değil."
            });
        }

        // Personelin veritabanında olup olmadığını kontrol eder.
        const [personeller] = await baglanti.query(
            "SELECT id FROM personeller WHERE id = ?",
            [personelId]
        );

        if (personeller.length === 0) {
            await baglanti.rollback();
            return res.status(404).json({
                mesaj: "Personel bulunamadı."
            });
        }

        // Aynı demirbaş için aktif zimmet var mı kontrol eder.
        const [aktifZimmetler] = await baglanti.query(
            "SELECT id FROM zimmetler WHERE demirbas_id = ? AND durum = 'Aktif'",
            [demirbasId]
        );

        if (aktifZimmetler.length > 0) {
            await baglanti.rollback();
            return res.status(409).json({
                mesaj: "Bu demirbaş zaten zimmetli."
            });
        }

        // Yeni zimmet kaydını oluşturur.
        const [sonuc] = await baglanti.query(
            `INSERT INTO zimmetler
             (demirbas_id, personel_id, zimmet_tarihi, durum)
             VALUES (?, ?, ?, 'Aktif')`,
            [demirbasId, personelId, zimmet_tarihi]
        );

        // Demirbaşın durumunu Zimmetli yapar.
        await baglanti.query(
            "UPDATE demirbaslar SET durum = 'Zimmetli' WHERE id = ?",
            [demirbasId]
        );

        // Her iki veritabanı değişikliğini birlikte kaydeder.
        await baglanti.commit();

        // Başarılı işlem sonucunu frontend'e gönderir.
        res.status(201).json({
            mesaj: "Zimmet başarıyla oluşturuldu.",
            id: sonuc.insertId
        });

    } catch (hata) {
        // Hata oluşursa yapılan değişiklikleri geri alır.
        if (baglanti) {
            await baglanti.rollback();
        }

        console.error("Zimmet oluşturma hatası:", hata);

        res.status(500).json({
            mesaj: "Zimmet oluşturulurken bir hata oluştu."
        });

    } finally {
        // Veritabanı bağlantısını havuza geri bırakır.
        if (baglanti) {
            baglanti.release();
        }
    }
});



app.listen(PORT, () => { // Sunucuyu belirtilen portta başlatır.
    console.log(`Sunucu http://localhost:${PORT} adresinde çalışıyor.`); // Terminale bilgi yazar.
});

