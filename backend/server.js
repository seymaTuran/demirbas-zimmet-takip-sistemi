const express = require("express"); // Express kütüphanesini projeye dahil eder.

const { tokenDogrula, rolKontrol } = require("./authMiddleware"); // JWT ve rol kontrolünü alır.

const path = require("path"); // Dosya ve klasör yollarını oluşturmak için kullanılır.

const app = express(); // Express uygulamasını oluşturur.


const db = require("./db"); // db.js dosyasındaki MySQL bağlantısını kullanmamızı sağlar.

const authRoutes = require("./auth"); // Kullanıcı kayıt ve giriş API'lerini alır.


const PORT = 3000; // Sunucunun çalışacağı port numarası.

app.use(express.static(path.join(__dirname, "../frontend"))); // Frontend dosyalarını Express üzerinden sunar.

app.use(express.json()); // İstekle gönderilen JSON verilerini okumamızı sağlar.

app.use("/api/auth", authRoutes); // Kullanıcı API'lerini /api/auth adresine bağlar.

// Sayısal form değerlerini doğrular; boolean, dizi ve nesneleri kabul etmez.
function pozitifTamSayi(deger) {
    if (typeof deger !== "number" && (typeof deger !== "string" || !/^[1-9]\d*$/.test(deger))) return NaN;
    const sayi = Number(deger);
    return Number.isSafeInteger(sayi) && sayi > 0 && sayi <= 2147483647 ? sayi : NaN;
}

// Türkiye saat dilimine göre bugünün tarihini verir.
function bugununTarihi() {
    const parcalar = new Intl.DateTimeFormat("en-GB", {
        timeZone: "Europe/Istanbul", year: "numeric", month: "2-digit", day: "2-digit"
    }).formatToParts(new Date());
    const al = tip => parcalar.find(p => p.type === tip).value;
    return `${al("year")}-${al("month")}-${al("day")}`;
}

// Tarihin biçimini ve gerçekten var olan bir takvim günü olduğunu kontrol eder.
function tarihGecerli(deger) {
    if (typeof deger !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(deger) || deger < "1000-01-01") return false;
    const tarih = new Date(deger + "T00:00:00Z");
    return !Number.isNaN(tarih.getTime()) && tarih.toISOString().slice(0, 10) === deger;
}

// Personel alanlarının türünü ve e-posta biçimini doğrular.
function personelGecerli(ad, departman, email) {
    return typeof ad === "string" && ad.trim().length > 0 && ad.trim().length <= 100 &&
        typeof departman === "string" && departman.trim().length > 0 && departman.trim().length <= 100 &&
        (email == null || (typeof email === "string" && (email.trim() === "" ||
            (email.trim().length <= 100 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())))));
}

const demirbaslar = [ // Demirbaşları tutacağımız dizi.
    { id: 1, ad: "Laptop", durum: "Müsait" }, // Birinci demirbaş.
    { id: 2, ad: "Monitör", durum: "Zimmetli" }, // İkinci demirbaş.
    { id: 3, ad: "Yazıcı", durum: "Müsait" } // Üçüncü demirbaş.
];


app.post("/api/demirbaslar", tokenDogrula, rolKontrol("yonetici"), async (req, res) => { // Aynı modelden birden fazla fiziksel demirbaş ekler.
    const { ad, kod_on_ek, adet } = req.body || {}; // Form bilgilerini alır.
    const onEk = typeof kod_on_ek === "string" ? kod_on_ek.trim().toUpperCase() : "";
    const sayi = pozitifTamSayi(adet);
    if (typeof ad !== "string" || !ad.trim() || ad.trim().length > 100 ||
        !/^[A-Z0-9]{1,10}$/.test(onEk) || !Number.isInteger(sayi) || sayi < 1 || sayi > 100) {
        return res.status(400).json({ mesaj: "Geçerli ad, kod ön eki ve 1-100 arasında adet giriniz." });
    }

    let baglanti;
    let kilitAlindi = false;
    const kilitAdi = `demirbas_kod_${onEk}`; // Aynı ön ekin eş zamanlı kullanılmasını önler.
    try {
        baglanti = await db.getConnection(); // Tek bir MySQL bağlantısı kullanır.
        const [kilit] = await baglanti.query("SELECT GET_LOCK(?, 10) AS alindi", [kilitAdi]);
        if (kilit[0].alindi !== 1) {
            return res.status(503).json({ mesaj: "Kodlar hazırlanıyor. Lütfen tekrar deneyiniz." });
        }
        kilitAlindi = true;
        await baglanti.beginTransaction(); // Bütün ürünler ya birlikte eklenir ya da hiç eklenmez.

        const [mevcutlar] = await baglanti.query(
            "SELECT demirbas_kodu FROM demirbaslar WHERE demirbas_kodu LIKE ?",
            [`${onEk}-%`]
        );
        const kullanilanlar = new Set();
        for (const kayit of mevcutlar) {
            const eslesme = new RegExp(`^${onEk}-(\\d+)$`).exec(kayit.demirbas_kodu || "");
            if (eslesme) kullanilanlar.add(Number(eslesme[1]));
        }
        let sira = 1;
        const kodlar = [];
        for (let i = 0; i < sayi; i++) {
            while (kullanilanlar.has(sira)) sira++;
            const kod = `${onEk}-${String(sira).padStart(3, "0")}`;
            await baglanti.query(
                "INSERT INTO demirbaslar (ad, durum, demirbas_kodu) VALUES (?, 'Müsait', ?)",
                [ad.trim(), kod]
            );
            kodlar.push(kod);
            kullanilanlar.add(sira++);
        }
        await baglanti.commit();
        res.status(201).json({ mesaj: `${sayi} demirbaş başarıyla eklendi.`, kodlar });
    } catch (hata) {
        if (baglanti) await baglanti.rollback();
        console.error("Çoklu demirbaş ekleme hatası:", hata);
        res.status(hata.code === "ER_DUP_ENTRY" ? 409 : 500).json({
            mesaj: hata.code === "ER_DUP_ENTRY" ? "Demirbaş kodu çakıştı, tekrar deneyiniz." : "Demirbaşlar eklenemedi."
        });
    } finally {
        if (baglanti) {
            if (kilitAlindi) await baglanti.query("SELECT RELEASE_LOCK(?)", [kilitAdi]);
            baglanti.release();
        }
    }
});


app.get("/api/demirbaslar/:id", tokenDogrula, async (req, res) => { // ID'ye göre demirbaş getirir.
    try {
        const id = pozitifTamSayi(req.params.id); // URL'deki ID'yi sayıya dönüştürür.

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



// Ürün grubu, aynı ada sahip fiziksel demirbaşlardan oluşur.
app.get("/api/demirbaslar/:id/grup", tokenDogrula, async (req, res) => {
    const id = pozitifTamSayi(req.params.id); // Seçilen fiziksel ürünün ID'si.
    if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ mesaj: "Geçersiz ID." });
    try {
        const [secili] = await db.query("SELECT ad, demirbas_kodu FROM demirbaslar WHERE id = ?", [id]);
        if (!secili.length) return res.status(404).json({ mesaj: "Demirbaş bulunamadı." });
        const [grup] = await db.query("SELECT COUNT(*) AS toplam FROM demirbaslar WHERE ad = ?", [secili[0].ad]);
        const kod = secili[0].demirbas_kodu || "";
        const eslesme = /^([A-Z0-9]{1,10})-\d+$/.exec(kod); // Kod ön ekini bulur.
        res.json({ ad: secili[0].ad, toplam: grup[0].toplam, kod_on_ek: eslesme ? eslesme[1] : null });
    } catch (hata) {
        console.error("Ürün grubu okuma hatası:", hata);
        res.status(500).json({ mesaj: "Ürün bilgileri alınamadı." });
    }
});

// Bir ürün grubunun adını değiştirir ve istenirse yeni fiziksel adetler ekler.
app.put("/api/demirbaslar/:id/grup", tokenDogrula, rolKontrol("yonetici"), async (req, res) => {
    const id = pozitifTamSayi(req.params.id); // Düzenlenecek grubun örnek ID'si.
    const { ad, toplam_adet } = req.body || {}; // Yeni ortak ad ve hedef toplam adet.
    const hedef = pozitifTamSayi(toplam_adet);
    if (!Number.isInteger(id) || id <= 0 || typeof ad !== "string" || !ad.trim() || ad.trim().length > 100 || !Number.isInteger(hedef) || hedef < 1) {
        return res.status(400).json({ mesaj: "Geçerli ürün adı ve toplam adet giriniz." });
    }

    let baglanti; let kilitAlindi = false; let kilitAdi;
    try {
        baglanti = await db.getConnection(); // Aynı bağlantıda işlem yapar.
        // Stok artırma ve ürün grubu düzenlemelerini seri hale getirir.
        kilitAdi = "demirbas_grup_duzenleme";
        const [kilit] = await baglanti.query("SELECT GET_LOCK(?, 10) AS alindi", [kilitAdi]);
        if (kilit[0].alindi !== 1) return res.status(503).json({ mesaj: "Düzenleme yoğun. Tekrar deneyiniz." });
        kilitAlindi = true;
        await baglanti.beginTransaction(); // İsim ve stok güncellemeleri birlikte kaydedilir.

        const [secili] = await baglanti.query("SELECT ad, demirbas_kodu FROM demirbaslar WHERE id = ? FOR UPDATE", [id]);
        if (!secili.length) { await baglanti.rollback(); return res.status(404).json({ mesaj: "Demirbaş bulunamadı." }); }
        const eskiAd = secili[0].ad;
        const [grup] = await baglanti.query("SELECT id, demirbas_kodu FROM demirbaslar WHERE ad = ? FOR UPDATE", [eskiAd]);
        const eklenecek = hedef - grup.length; // Yeni eklenecek fiziksel ürün sayısı.
        if (eklenecek < 0) { await baglanti.rollback(); return res.status(400).json({ mesaj: "Bu pencereden stok azaltılamaz. Mevcut toplamdan küçük değer girmeyiniz." }); }
        if (eklenecek > 100) { await baglanti.rollback(); return res.status(400).json({ mesaj: "Tek işlemde en fazla 100 yeni demirbaş ekleyebilirsiniz." }); }

        let onEk = null;
        if (eklenecek > 0) {
            const eslesme = /^([A-Z0-9]{1,10})-\d+$/.exec(secili[0].demirbas_kodu || "");
            if (!eslesme) { await baglanti.rollback(); return res.status(400).json({ mesaj: "Bu ürünün geçerli bir kod ön eki yok. Stok artırmak için Yeni Demirbaş Ekle bölümünü kullanınız." }); }
            onEk = eslesme[1];
            // Aynı isimli ürünlerde farklı kod ön ekleri varsa yanlış kod üretilmesini önler.
            const uyumsuz = grup.some(k => k.demirbas_kodu && !k.demirbas_kodu.startsWith(`${onEk}-`));
            if (uyumsuz) { await baglanti.rollback(); return res.status(409).json({ mesaj: "Bu ürün adında farklı kod ön ekleri var. Stok artırmak için Yeni Demirbaş Ekle bölümünü kullanınız." }); }
        }

        await baglanti.query("UPDATE demirbaslar SET ad = ? WHERE ad = ?", [ad.trim(), eskiAd]); // Gruptaki tüm ürünleri yeniden adlandırır.
        const kodlar = [];
        if (eklenecek > 0) {
            const [mevcutlar] = await baglanti.query("SELECT demirbas_kodu FROM demirbaslar WHERE demirbas_kodu LIKE ?", [`${onEk}-%`]);
            const kullanilanlar = new Set(); // Kullanılmış kod numaralarını toplar.
            for (const kayit of mevcutlar) {
                const eslesme = new RegExp(`^${onEk}-(\\d+)$`).exec(kayit.demirbas_kodu || "");
                if (eslesme) kullanilanlar.add(Number(eslesme[1]));
            }
            let sira = 1;
            for (let i = 0; i < eklenecek; i++) {
                while (kullanilanlar.has(sira)) sira++; // Çakışmayan sıra numarasını bulur.
                const kod = `${onEk}-${String(sira).padStart(3, "0")}`;
                await baglanti.query("INSERT INTO demirbaslar (ad, durum, demirbas_kodu) VALUES (?, 'Müsait', ?)", [ad.trim(), kod]);
                kodlar.push(kod);
                kullanilanlar.add(sira++);
            }
        }
        await baglanti.commit(); // Bütün değişiklikleri kaydeder.
        res.json({ mesaj: `Ürün bilgileri güncellendi. ${eklenecek} yeni demirbaş eklendi.`, kodlar });
    } catch (hata) {
        if (baglanti) await baglanti.rollback(); // Hata durumunda bütün değişiklikleri geri alır.
        console.error("Ürün grubu düzenleme hatası:", hata);
        res.status(hata.code === "ER_DUP_ENTRY" ? 409 : 500).json({ mesaj: "Ürün grubu güncellenemedi. Kod çakışması veya veritabanı hatası oluştu." });
    } finally {
        if (baglanti) {
            if (kilitAlindi) await baglanti.query("SELECT RELEASE_LOCK(?)", [kilitAdi]);
            baglanti.release(); // Veritabanı bağlantısını serbest bırakır.
        }
    }
});

app.put("/api/demirbaslar/:id", tokenDogrula, rolKontrol("yonetici"), async (req, res) => { // ID'ye göre demirbaş günceller.
    try {
        const id = pozitifTamSayi(req.params.id); // URL'den ID'yi alır.
        const { ad } = req.body || {}; // Yalnızca ürün adını günceller; durum zimmet işlemleriyle belirlenir.

        if (!Number.isInteger(id) || id <= 0) { // ID'yi kontrol eder.
            return res.status(400).json({ mesaj: "Geçersiz ID." });
        }

        if (typeof ad !== "string" || !ad.trim() || ad.trim().length > 100) { // Ürün adını doğrular.
            return res.status(400).json({ mesaj: "Geçerli bir demirbaş adı giriniz." });
        }

        const [sonuc] = await db.query(
            "UPDATE demirbaslar SET ad = ? WHERE id = ?", // Durumu değiştirmez.
            [ad.trim(), id] // Yeni bilgileri güvenli şekilde gönderir.
        );

        if (sonuc.affectedRows === 0) { // Kayıt bulunamadıysa kontrol eder.
            return res.status(404).json({ mesaj: "Demirbaş bulunamadı." });
        }

        res.json({
            mesaj: "Demirbaş başarıyla güncellendi.",
            demirbas: { id, ad: ad.trim() }
        }); // Güncelleme sonucunu gönderir.

    } catch (hata) {
        console.error("Veritabanı hatası:", hata.message); // Hatayı terminale yazar.
        res.status(500).json({ mesaj: "Demirbaş güncellenemedi." });
    }
});



 
app.delete("/api/demirbaslar/:id", tokenDogrula, rolKontrol("yonetici"), async (req, res) => { // ID'ye göre demirbaş siler.
    try {
        const id = pozitifTamSayi(req.params.id); // URL'deki ID'yi sayıya dönüştürür.

        if (!Number.isInteger(id) || id <= 0) { // ID'nin geçerli olup olmadığını kontrol eder.
            return res.status(400).json({ mesaj: "Geçersiz ID." });
        }

        // Zimmet geçmişi olan fiziksel ürünler silinmez; geçmiş kayıtlar korunur.
        const [gecmis] = await db.query("SELECT id FROM zimmetler WHERE demirbas_id = ? LIMIT 1", [id]);
        if (gecmis.length) return res.status(409).json({ mesaj: "Zimmet geçmişi bulunan demirbaş silinemez." });
        const [urunler] = await db.query("SELECT durum FROM demirbaslar WHERE id = ?", [id]);
        if (urunler.length && urunler[0].durum !== "Müsait") return res.status(409).json({ mesaj: "Yalnızca müsait demirbaş silinebilir." });

        const [sonuc] = await db.query(
            "DELETE FROM demirbaslar WHERE id = ?", // MySQL'den ilgili kaydı siler.
            [id] // Silinecek demirbaşın ID'sini güvenli şekilde gönderir.
        );

        if (sonuc.affectedRows === 0) { // Silinecek kayıt bulunamadıysa kontrol eder.
            return res.status(404).json({ mesaj: "Demirbaş bulunamadı." });
        }

        return res.status(204).end(); // Başarılı silme işleminde boş yanıt gönderir.

    } catch (hata) {
        console.error("Veritabanı hatası:", hata.message); // Hatayı terminalde gösterir.
        res.status(500).json({ mesaj: "Demirbaş silinemedi." });
    }
});


app.get("/api/demirbaslar", tokenDogrula, async (req, res) => { // Tüm demirbaşları MySQL'den getirir.
    try {
        const [sonuc] = await db.query("SELECT * FROM demirbaslar"); // Veritabanındaki tüm demirbaşları sorgular.

        res.json(sonuc); // Gelen kayıtları JSON olarak gönderir.
    } catch (hata) {
        console.error("Veritabanı hatası:", hata.message); // Hatayı terminalde gösterir.

        res.status(500).json({ mesaj: "Demirbaşlar getirilemedi." }); // İstemciye hata mesajı gönderir.
    }
});


/* PERSONELLERİ LİSTELEME API'Sİ */

app.get("/api/personeller", tokenDogrula, async (req, res) => {
    try {
        // MySQL veritabanından bütün personelleri getirir.
        const [personeller] = await db.query(
            
// Aktif ve pasif bütün personelleri listeler.
"SELECT p.id, p.ad_soyad, b.ad AS departman, p.email, p.durum, p.birim_id FROM personeller p INNER JOIN birimler b ON p.birim_id = b.id ORDER BY p.id ASC"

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

app.post("/api/personeller", tokenDogrula, rolKontrol("yonetici"), async (req, res) => {
    let baglanti;
    try {
        // Kullanıcının gönderdiği bilgileri alır.
        const { ad_soyad, departman, email } = req.body || {};

        // Zorunlu alanların doldurulup doldurulmadığını kontrol eder.
        if (!personelGecerli(ad_soyad, departman, email)) {
            return res.status(400).json({
                mesaj: "Geçerli ad soyad, departman ve varsa e-posta giriniz."
            });
        }

        // Birim ve personel değişikliklerini aynı işlemde kaydeder.
        baglanti = await db.getConnection();
        await baglanti.beginTransaction();
        // Birim mevcutsa ID'sini alır, yoksa yeni birim oluşturur.
        const [birim] = await baglanti.query(
            "INSERT INTO birimler (ad) VALUES (?) ON DUPLICATE KEY UPDATE id = LAST_INSERT_ID(id)",
            [departman.trim()]
        );
        const birimId = birim.insertId;

        // Personel bilgilerini MySQL veritabanına kaydeder.
        const [sonuc] = await baglanti.query(
            "INSERT INTO personeller (ad_soyad, birim_id, email) VALUES (?, ?, ?)",
            [ad_soyad.trim(), birimId, email?.trim() || null]
        );

        await baglanti.commit();
        // Başarılı işlem sonucunu gönderir.
        res.status(201).json({
            mesaj: "Personel başarıyla eklendi.",
            id: sonuc.insertId
        });

    } catch (hata) {
        if (baglanti) await baglanti.rollback();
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
    } finally {
        if (baglanti) baglanti.release();
    }
});


/* PERSONEL SİLME API'Sİ */

app.delete("/api/personeller/:id", tokenDogrula, rolKontrol("yonetici"), async (req, res) => {
    const id = req.params.id; // İşlem yapılacak personelin ID'sini alır.

    if (!Number.isSafeInteger(pozitifTamSayi(id))) { // Geçerli bir pozitif tam sayı olup olmadığını kontrol eder.
        return res.status(400).json({ mesaj: "Geçersiz personel ID'si." });
    }

    let baglanti;

    try {
        baglanti = await db.getConnection(); // İşlemler için tek bir veritabanı bağlantısı alır.
        await baglanti.beginTransaction(); // Kontrol ve güncellemeyi birlikte yürütür.

        const [personeller] = await baglanti.query(
            "SELECT id, durum FROM personeller WHERE id = ? FOR UPDATE", // Personel kaydını işlem bitene kadar kilitler.
            [id]
        );

        if (personeller.length === 0 || personeller[0].durum !== "Aktif") {
            await baglanti.rollback(); // Güncellenecek aktif personel yoksa işlemi iptal eder.
            return res.status(404).json({ mesaj: "Aktif personel bulunamadı." });
        }

        const [aktifZimmetler] = await baglanti.query(
            "SELECT id FROM zimmetler WHERE personel_id = ? AND durum = 'Aktif' LIMIT 1", // İade edilmemiş zimmetleri arar.
            [id]
        );

        if (aktifZimmetler.length > 0) {
            await baglanti.rollback(); // Aktif zimmeti olan personelin pasife alınmasını engeller.
            return res.status(409).json({
                mesaj: "Bu personelin aktif zimmetleri var. Önce demirbaşları iade edin."
            });
        }

        await baglanti.query(
            "UPDATE personeller SET durum = 'Pasif' WHERE id = ?", // Personeli silmeden pasife alır; geçmiş zimmetleri korur.
            [id]
        );

        await baglanti.commit(); // Kontrollerden geçen değişikliği kaydeder.
        res.json({ mesaj: "Personel başarıyla pasife alındı." });

    } catch (hata) {
        if (baglanti) await baglanti.rollback(); // Hata durumunda işlemi geri alır.
        console.error("Personel pasife alma hatası:", hata);
        res.status(500).json({ mesaj: "Personel pasife alınırken bir hata oluştu." });
    } finally {
        if (baglanti) baglanti.release(); // Bağlantıyı havuza geri bırakır.
    }
});


/* PASİF PERSONELİ YENİDEN AKTİFLEŞTİRME API'Sİ */
app.put("/api/personeller/:id/aktif", tokenDogrula, rolKontrol("yonetici"), async (req, res) => {
    const id = req.params.id; // Aktifleştirilecek personelin ID'sini alır.

    if (!Number.isSafeInteger(pozitifTamSayi(id))) { // ID'nin geçerli olup olmadığını kontrol eder.
        return res.status(400).json({ mesaj: "Geçersiz personel ID'si." });
    }

    try {
        // Yalnızca pasif personeli aktif yapar; diğer bilgileri ve zimmet geçmişini korur.
        const [sonuc] = await db.query(
            "UPDATE personeller SET durum = 'Aktif' WHERE id = ? AND durum = 'Pasif'",
            [id]
        );

        if (sonuc.affectedRows === 0) { // Personel bulunamadıysa veya zaten aktifse hata verir.
            const [personeller] = await db.query("SELECT id FROM personeller WHERE id = ?", [id]);
            return res.status(personeller.length ? 409 : 404).json({
                mesaj: personeller.length ? "Bu personel zaten aktif." : "Personel bulunamadı."
            });
        }

        res.json({ mesaj: "Personel başarıyla aktife alındı." }); // Başarı mesajı gönderir.
    } catch (hata) {
        console.error("Personel aktifleştirme hatası:", hata);
        res.status(500).json({ mesaj: "Personel aktifleştirilemedi." });
    }
});

/* PERSONEL GÜNCELLEME API'Sİ */

app.put("/api/personeller/:id", tokenDogrula, rolKontrol("yonetici"), async (req, res) => {
    let baglanti;
    try {
        // Güncellenecek personelin ID'sini alır.
        const id = req.params.id;

        // Kullanıcının gönderdiği yeni bilgileri alır.
        const { ad_soyad, departman, email } = req.body || {};

        // ID'nin geçerli olup olmadığını kontrol eder.
        if (!Number.isSafeInteger(pozitifTamSayi(id))) {
            return res.status(400).json({
                mesaj: "Geçersiz personel ID'si."
            });
        }

        // Zorunlu alanların boş olup olmadığını kontrol eder.
        if (!personelGecerli(ad_soyad, departman, email)) {
            return res.status(400).json({
                mesaj: "Geçerli ad soyad, departman ve varsa e-posta giriniz."
            });
        }

        // Birim ve personel değişikliklerini aynı işlemde kaydeder.
        baglanti = await db.getConnection();
        await baglanti.beginTransaction();
        // Birim mevcutsa ID'sini alır, yoksa yeni birim oluşturur.
        const [birim] = await baglanti.query(
            "INSERT INTO birimler (ad) VALUES (?) ON DUPLICATE KEY UPDATE id = LAST_INSERT_ID(id)",
            [departman.trim()]
        );
        const birimId = birim.insertId;

        // Personelin bilgilerini MySQL'de günceller.
        const [sonuc] = await baglanti.query(
            "UPDATE personeller SET ad_soyad = ?, birim_id = ?, email = ? WHERE id = ?",
            [ad_soyad.trim(), birimId, email?.trim() || null, id]
        );

        // Personel bulunamazsa hata döndürür.
        if (sonuc.affectedRows === 0) {
            await baglanti.rollback();
            return res.status(404).json({
                mesaj: "Personel bulunamadı."
            });
        }

        await baglanti.commit();
        // Başarılı güncelleme cevabını gönderir.
        res.json({
            mesaj: "Personel başarıyla güncellendi."
        });

    } catch (hata) {
        if (baglanti) await baglanti.rollback();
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
    } finally {
        if (baglanti) baglanti.release();
    }
});


// ZİMMET KAYITLARINI LİSTELEME API'Sİ
app.get("/api/zimmetler", tokenDogrula, async (req, res) => {
    try {
        // Zimmetleri demirbaş ve personel bilgileriyle getirir.
        const [zimmetler] = await db.query(`
            SELECT
                z.id,
                z.demirbas_id,
                z.personel_id,
                CONCAT(d.ad, " (", COALESCE(d.demirbas_kodu, "Kodsuz"), ")") AS demirbas_adi,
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
app.post("/api/zimmetler", tokenDogrula, async (req, res) => {

    // Formdan gönderilen bilgileri alır.
    const { demirbas_id, personel_id, zimmet_tarihi } = req.body || {};

    // ID değerlerini sayıya dönüştürür.
    const demirbasId = pozitifTamSayi(demirbas_id);
    const personelId = pozitifTamSayi(personel_id);

    // Eksik veya geçersiz bilgileri kontrol eder.
    if (
        !Number.isInteger(demirbasId) || demirbasId <= 0 ||
        !Number.isInteger(personelId) || personelId <= 0 ||
        !tarihGecerli(zimmet_tarihi)
    ) {
        return res.status(400).json({
            mesaj: "Geçerli demirbaş, personel ve tarih seçiniz."
        });
    }

    // Gelecek tarihli zimmet kaydını engeller.
    if (zimmet_tarihi > bugununTarihi()) {
        return res.status(400).json({ mesaj: "Zimmet tarihi bugünden ileri olamaz." });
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
        // Yalnızca aktif personellere zimmet verilmesine izin verir.
const [personeller] = await baglanti.query(
    "SELECT id FROM personeller WHERE id = ? AND durum = 'Aktif'",
    [personelId]
);

        if (personeller.length === 0) {
            await baglanti.rollback();
            return res.status(404).json({
               // Personel bulunamadığında veya pasif olduğunda gösterilecek mesaj.
mesaj: "Personel bulunamadı veya pasif durumda. Yalnızca aktif personele zimmet verilebilir."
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



// ZİMMET TARİHİNİ DÜZENLEME API'Sİ
app.put("/api/zimmetler/:id/tarih", tokenDogrula, async (req, res) => {
    const id = req.params.id; // Düzenlenecek zimmetin ID'sini alır.
    const { zimmet_tarihi } = req.body || {}; // Kullanıcının seçtiği yeni tarihi alır.

    if (!Number.isSafeInteger(pozitifTamSayi(id))) {
        return res.status(400).json({ mesaj: "Geçersiz zimmet ID'si." });
    }

    // Tarihin gerçekten var olan bir takvim günü olduğunu doğrular.
    if (!tarihGecerli(zimmet_tarihi)) {
        return res.status(400).json({ mesaj: "Geçerli bir zimmet tarihi seçiniz." });
    }

    // Gelecek tarihli zimmet kaydını engeller.
    if (zimmet_tarihi > bugununTarihi()) {
        return res.status(400).json({ mesaj: "Zimmet tarihi bugünden ileri olamaz." });
    }

    let baglanti;
    try {
        baglanti = await db.getConnection(); // Veritabanı bağlantısını alır.
        await baglanti.beginTransaction(); // Kontrol ve değişikliği birlikte yürütür.

        const [kayitlar] = await baglanti.query(
            "SELECT id, iade_tarihi, durum FROM zimmetler WHERE id = ? FOR UPDATE",
            [id]
        );
        if (kayitlar.length === 0) {
            await baglanti.rollback();
            return res.status(404).json({ mesaj: "Zimmet kaydı bulunamadı." });
        }

        // İade edilmiş bir kaydın zimmet tarihi, iade tarihinden sonra olamaz.
        const [tarihKontrolu] = await baglanti.query(
            "SELECT (iade_tarihi IS NOT NULL AND DATE(iade_tarihi) < ?) AS hatali FROM zimmetler WHERE id = ?",
            [zimmet_tarihi, id]
        );
        if (Number(tarihKontrolu[0].hatali) === 1) {
            await baglanti.rollback();
            return res.status(409).json({ mesaj: "Zimmet tarihi iade tarihinden sonra olamaz." });
        }

        await baglanti.query(
            "UPDATE zimmetler SET zimmet_tarihi = ? WHERE id = ?",
            [zimmet_tarihi, id]
        );
        await baglanti.commit(); // Yeni tarihi kalıcı olarak kaydeder.
        res.json({ mesaj: "Zimmet tarihi başarıyla güncellendi." });
    } catch (hata) {
        if (baglanti) await baglanti.rollback();
        console.error("Zimmet tarihi güncelleme hatası:", hata);
        res.status(500).json({ mesaj: "Zimmet tarihi güncellenemedi." });
    } finally {
        if (baglanti) baglanti.release();
    }
});

// Zimmet düzenleme: aktif kayıtta demirbaş/personel/tarih, iade edilmişte yalnız tarih.
app.put("/api/zimmetler/:id/duzenle", tokenDogrula, async (req, res) => {
    const id = pozitifTamSayi(req.params.id);
    const { zimmet_tarihi, demirbas_id, personel_id } = req.body || {};
    const gecerliTarih = tarihGecerli(zimmet_tarihi);
    if (!Number.isSafeInteger(id) || id <= 0 || !gecerliTarih) {
        return res.status(400).json({ mesaj: "Geçerli zimmet ID'si ve tarih giriniz." });
    }
    // Gelecek tarihli zimmet kaydını engeller.
    if (zimmet_tarihi > bugununTarihi()) {
        return res.status(400).json({ mesaj: "Zimmet tarihi bugünden ileri olamaz." });
    }

    let baglanti;
    try {
        baglanti = await db.getConnection();
        await baglanti.beginTransaction(); // Bütün değişiklikler birlikte kaydedilir.
        const [kayitlar] = await baglanti.query(
            "SELECT id, demirbas_id, personel_id, durum, iade_tarihi FROM zimmetler WHERE id = ? FOR UPDATE", [id]);
        if (!kayitlar.length) {
            await baglanti.rollback();
            return res.status(404).json({ mesaj: "Zimmet kaydı bulunamadı." });
        }
        const kayit = kayitlar[0];
        const [tarihKontrol] = await baglanti.query(
            "SELECT (iade_tarihi IS NOT NULL AND DATE(iade_tarihi) < ?) AS hatali FROM zimmetler WHERE id = ?",
            [zimmet_tarihi, id]);
        if (Number(tarihKontrol[0].hatali) === 1) {
            await baglanti.rollback();
            return res.status(409).json({ mesaj: "Zimmet tarihi iade tarihinden sonra olamaz." });
        }
        if (kayit.durum !== "Aktif") {
            if (demirbas_id !== undefined || personel_id !== undefined) {
                await baglanti.rollback();
                return res.status(409).json({ mesaj: "İade edilmiş zimmette yalnızca tarih düzenlenebilir." });
            }
            await baglanti.query("UPDATE zimmetler SET zimmet_tarihi = ? WHERE id = ?", [zimmet_tarihi, id]);
        } else {
            const yeniDemirbas = pozitifTamSayi(demirbas_id);
            const yeniPersonel = pozitifTamSayi(personel_id);
            if (!Number.isSafeInteger(yeniDemirbas) || yeniDemirbas <= 0 ||
                !Number.isSafeInteger(yeniPersonel) || yeniPersonel <= 0) {
                await baglanti.rollback();
                return res.status(400).json({ mesaj: "Geçerli demirbaş ve personel seçiniz." });
            }
            // Kilitleri ID sırasına göre alarak eşzamanlı düzenlemelerde çakışmayı azaltır.
            const ids = [...new Set([kayit.demirbas_id, yeniDemirbas])].sort((a, b) => a - b);
            const [urunler] = await baglanti.query(
                `SELECT id, durum FROM demirbaslar WHERE id IN (${ids.map(() => "?").join(",")}) ORDER BY id FOR UPDATE`, ids);
            const eski = urunler.find(u => u.id === kayit.demirbas_id);
            const yeni = urunler.find(u => u.id === yeniDemirbas);
            if (!eski || !yeni || (yeniDemirbas !== kayit.demirbas_id && yeni.durum !== "Müsait")) {
                await baglanti.rollback();
                return res.status(409).json({ mesaj: "Seçilen demirbaş müsait değil veya bulunamadı." });
            }
            const [personeller] = await baglanti.query("SELECT id, durum FROM personeller WHERE id = ?", [yeniPersonel]);
            if (!personeller.length || (yeniPersonel !== kayit.personel_id && personeller[0].durum !== "Aktif")) {
                await baglanti.rollback();
                return res.status(409).json({ mesaj: "Seçilen personel aktif değil veya bulunamadı." });
            }
            if (yeniDemirbas !== kayit.demirbas_id) {
                const [aktifler] = await baglanti.query(
                    "SELECT id FROM zimmetler WHERE demirbas_id = ? AND durum = 'Aktif' LIMIT 1", [yeniDemirbas]);
                if (aktifler.length) {
                    await baglanti.rollback();
                    return res.status(409).json({ mesaj: "Seçilen demirbaş zaten zimmetli." });
                }
            }
            await baglanti.query(
                "UPDATE zimmetler SET demirbas_id = ?, personel_id = ?, zimmet_tarihi = ? WHERE id = ?",
                [yeniDemirbas, yeniPersonel, zimmet_tarihi, id]);
            if (yeniDemirbas !== kayit.demirbas_id) {
                await baglanti.query("UPDATE demirbaslar SET durum = 'Müsait' WHERE id = ?", [kayit.demirbas_id]);
                await baglanti.query("UPDATE demirbaslar SET durum = 'Zimmetli' WHERE id = ?", [yeniDemirbas]);
            }
        }
        await baglanti.commit();
        res.json({ mesaj: "Zimmet bilgileri başarıyla güncellendi." });
    } catch (hata) {
        if (baglanti) await baglanti.rollback();
        console.error("Zimmet düzenleme hatası:", hata);
        res.status(500).json({ mesaj: "Zimmet düzenlenemedi." });
    } finally {
        if (baglanti) baglanti.release();
    }
});

// ZİMMET İADE ETME API'Sİ
app.put("/api/zimmetler/:id/iade", tokenDogrula, async (req, res) => {
    const id = req.params.id; // İade edilecek zimmet kaydının ID'sini alır.

    if (!Number.isSafeInteger(pozitifTamSayi(id))) { // ID'nin geçerli olduğunu kontrol eder.
        return res.status(400).json({ mesaj: "Geçersiz zimmet ID'si." });
    }

    let baglanti;
    try {
        baglanti = await db.getConnection(); // Veritabanı bağlantısını alır.
        await baglanti.beginTransaction(); // İki tabloyu birlikte güncellemek için işlem başlatır.

        const [zimmetler] = await baglanti.query(
            "SELECT id, demirbas_id, durum, DATE_FORMAT(zimmet_tarihi, '%Y-%m-%d') AS zimmet_gunu FROM zimmetler WHERE id = ? FOR UPDATE", // Zimmeti kilitleyerek çift iadeyi önler.
            [id]
        );

        if (zimmetler.length === 0) {
            await baglanti.rollback();
            return res.status(404).json({ mesaj: "Zimmet kaydı bulunamadı." });
        }

        if (zimmetler[0].durum !== "Aktif") {
            await baglanti.rollback();
            return res.status(409).json({ mesaj: "Bu zimmet zaten iade edilmiş." });
        }

        const iadeGunu = bugununTarihi(); // İade tarihini Türkiye saatine göre belirler.
        if (zimmetler[0].zimmet_gunu > iadeGunu) {
            await baglanti.rollback();
            return res.status(409).json({ mesaj: "İade öncesinde gelecek tarihli zimmeti düzeltiniz." });
        }
        const demirbasId = zimmetler[0].demirbas_id;
        await baglanti.query(
            "SELECT id FROM demirbaslar WHERE id = ? FOR UPDATE", // İade edilen demirbaşı da kilitler.
            [demirbasId]
        );

        await baglanti.query(
            "UPDATE zimmetler SET durum = 'İade Edildi', iade_tarihi = ? WHERE id = ?", // Zimmetin iade durumunu ve tarihini kaydeder.
            [iadeGunu, id]
        );

        await baglanti.query(
            "UPDATE demirbaslar SET durum = 'Müsait' WHERE id = ?", // Demirbaşı yeniden müsait yapar.
            [demirbasId]
        );

        await baglanti.commit(); // Her iki değişikliği birlikte kaydeder.
        res.json({ mesaj: "Demirbaş başarıyla iade edildi." });
    } catch (hata) {
        if (baglanti) await baglanti.rollback(); // Hata olursa değişiklikleri geri alır.
        console.error("Zimmet iade hatası:", hata);
        res.status(500).json({ mesaj: "Zimmet iade edilirken bir hata oluştu." });
    } finally {
        if (baglanti) baglanti.release(); // Bağlantıyı havuza geri bırakır.
    }
});


// Sunucuyu yalnızca server.js doğrudan çalıştırıldığında başlatır.
if (require.main === module) {
    app.listen(PORT, () => {
        console.log(`Sunucu http://localhost:${PORT} adresinde çalışıyor.`);
    });
}

// Express uygulamasını Supertest ile otomatik testlerde kullanılabilir yapar.
module.exports = app;
