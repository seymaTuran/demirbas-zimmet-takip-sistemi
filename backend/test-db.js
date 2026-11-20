
const db = require("./db"); // db.js dosyasındaki MySQL bağlantısını alır.

async function baglantiyiTestEt() { // Bağlantıyı test eden fonksiyon.
    try {
        const [sonuc] = await db.query("SELECT 1 AS test"); // MySQL'e basit bir sorgu gönderir.

        console.log("MySQL bağlantısı başarılı!"); // Bağlantı başarılıysa mesaj verir.
        console.log(sonuc); // Sorgunun sonucunu gösterir.
    } catch (hata) {
        console.log("MySQL bağlantı hatası:", hata.message); // Hata varsa nedenini gösterir.
    } finally {
        await db.end(); // Test bitince bağlantı havuzunu kapatır.
    }
}

baglantiyiTestEt(); // Test fonksiyonunu çalıştırır.
