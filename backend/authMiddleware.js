
const jwt = require("jsonwebtoken"); // JWT token'larını doğrulamak için kullanılır.
const db = require("./db"); // Kullanıcı bilgilerini MySQL'den kontrol etmek için kullanılır.

// Kullanıcının giriş yapıp yapmadığını kontrol eden middleware.
async function tokenDogrula(req, res, next) {
    try {
        // Authorization başlığını alır.
        const authorization = req.headers.authorization;

        // Token yoksa veya Bearer biçiminde değilse erişimi engeller.
        if (
            typeof authorization !== "string" ||
            !authorization.startsWith("Bearer ")
        ) {
            return res.status(401).json({
                mesaj: "Bu işlem için giriş yapmalısınız."
            });
        }

        // Bearer kelimesinden sonraki token'ı alır.
        const token = authorization.slice(7).trim();

        // Token boşsa erişimi engeller.
        if (!token) {
            return res.status(401).json({
                mesaj: "Geçersiz token."
            });
        }

        // Sunucuda JWT gizli anahtarı tanımlı değilse hata döndürür.
        if (!process.env.JWT_SECRET) {
            console.error("JWT_SECRET tanımlanmamış.");

            return res.status(500).json({
                mesaj: "Sunucu yapılandırma hatası."
            });
        }

        // Token'ın imzasını ve geçerlilik süresini kontrol eder.
        const cozulmusToken = jwt.verify(token, process.env.JWT_SECRET, {
            algorithms: ["HS256"]
        });

        // Token içindeki kullanıcı kimliğinin geçerli olduğunu kontrol eder.
        if (
            !Number.isSafeInteger(cozulmusToken.id) ||
            cozulmusToken.id <= 0
        ) {
            return res.status(401).json({
                mesaj: "Geçersiz token."
            });
        }

        // Kullanıcının hâlâ veritabanında bulunup bulunmadığını kontrol eder.
        const [kullanicilar] = await db.query(
            "SELECT id, kullanici_adi, rol FROM kullanicilar WHERE id = ?",
            [cozulmusToken.id]
        );

        // Kullanıcı silinmişse erişimi engeller.
        if (kullanicilar.length === 0) {
            return res.status(401).json({
                mesaj: "Kullanıcı bulunamadı."
            });
        }

        // Güncel kullanıcı bilgilerini isteğe ekler.
        req.kullanici = kullanicilar[0];

        // Doğrulama başarılıysa sonraki API işlemine geçer.
        next();

    } catch (hata) {
        // Süresi dolmuş veya değiştirilmiş token'ları reddeder.
        if (
            hata.name === "TokenExpiredError" ||
            hata.name === "JsonWebTokenError" ||
            hata.name === "NotBeforeError"
        ) {
            return res.status(401).json({
                mesaj: "Oturum geçersiz veya süresi dolmuş."
            });
        }

        console.error("Token doğrulama hatası:", hata);

        return res.status(500).json({
            mesaj: "Kimlik doğrulama işlemi başarısız."
        });
    }
}

// Belirli rollere erişim izni veren middleware.
function rolKontrol(...izinliRoller) {
    return (req, res, next) => {
        // Kullanıcı doğrulanmamışsa erişimi engeller.
        if (!req.kullanici) {
            return res.status(401).json({
                mesaj: "Bu işlem için giriş yapmalısınız."
            });
        }

        // Kullanıcının rolü izin verilen roller arasında değilse engeller.
        if (!izinliRoller.includes(req.kullanici.rol)) {
            return res.status(403).json({
                mesaj: "Bu işlem için yetkiniz bulunmuyor."
            });
        }

        // Kullanıcı yetkiliyse işlemi devam ettirir.
        next();
    };
}

// Middleware fonksiyonlarını diğer dosyalarda kullanılabilir yapar.
module.exports = { tokenDogrula, rolKontrol };
