const cheerio = require("cheerio"); // HTML verilerini ayrıştırır.
const robotsParser = require("robots-parser"); // Robots.txt kurallarını kontrol eder.
const crypto = require("node:crypto"); // Sabit ve benzersiz ürün kodları üretir.
const db = require("./db"); // MySQL bağlantısını kullanır.

const url = "https://webscraper.io/test-sites/e-commerce/static/computers/laptops";
const robotsUrl = "https://webscraper.io/robots.txt";
const botAdi = "DemirbasTakipBot";

async function urunleriGetir() {
    try {
        // Veri çekmeden önce robots.txt kurallarını kontrol eder.
        const robotsCevap = await fetch(robotsUrl);
        if (!robotsCevap.ok) {
            throw new Error("Robots.txt dosyasına erişilemedi.");
        }
        const robots = robotsParser(robotsUrl, await robotsCevap.text());
        if (robots.isAllowed(url, botAdi) !== true) {
            throw new Error("Robots.txt kuralları veri çekmeye izin vermiyor.");
        }
        console.log("Robots.txt kontrolü başarılı.");

        // İzin verilen sayfanın HTML içeriğini alır.
        const cevap = await fetch(url, {
            headers: { "User-Agent": botAdi },
            redirect: "error"
        });
        if (!cevap.ok) {
            throw new Error("Siteye erişilemedi: " + cevap.status);
        }
        const $ = cheerio.load(await cevap.text());
        const urunler = new Map(); // Aynı kaynak ürününü bir kez saklar.

        $("a.title").each((index, element) => {
            const ad = ($(element).attr("title") || $(element).text()).trim();
            const href = $(element).attr("href");
            if (!ad || ad.length > 100 || !href) return;

            // Ürün bağlantısından sabit kod üretir; ürün sayfasına istek göndermez.
            const kaynak = new URL(href, url).href;
            const kod = "WEB-" + crypto.createHash("sha256")
                .update(kaynak).digest("hex").slice(0, 20).toUpperCase();
            urunler.set(kod, ad);
        });

        console.log("Bulunan ürün sayısı:", urunler.size);
        let eklenen = 0;
        let atlanan = 0;

        // Her ürünü parametreli SQL sorgusuyla kaydeder.
        for (const [kod, ad] of urunler) {
            try {
                await db.query(
                    "INSERT INTO demirbaslar (ad, durum, demirbas_kodu) VALUES (?, ?, ?)",
                    [ad, "Müsait", kod]
                );
                eklenen++;
                console.log("Eklendi:", ad, kod);
            } catch (hata) {
                // Benzersiz kod zaten varsa mevcut kaydı değiştirmez.
                if (hata.code === "ER_DUP_ENTRY") {
                    atlanan++;
                    console.log("Zaten kayıtlı:", ad);
                } else {
                    throw hata;
                }
            }
        }
        console.log("Eklenen ürün sayısı:", eklenen);
        console.log("Atlanan ürün sayısı:", atlanan);
    } catch (hata) {
        console.error("Web scraping hatası:", hata.message);
        process.exitCode = 1;
    } finally {
        await db.end(); // MySQL bağlantı havuzunu kapatır.
    }
}

urunleriGetir(); // Aktarma işlemini başlatır.
