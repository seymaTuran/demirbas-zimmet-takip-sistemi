const request = require("supertest"); // API istekleri göndermek için kullanılır.
const bcrypt = require("bcrypt"); // Şifre doğrulama işlemlerinde kullanılır.
const jwt = require("jsonwebtoken"); // JWT token oluşturmak için kullanılır.

// Gerçek veritabanı yerine taklit veritabanı kullanır.
jest.mock("../db", () => ({
    query: jest.fn()
}));

const db = require("../db");
const app = require("../server");

// Yalnızca testlerde kullanılan gizli anahtar.
process.env.JWT_SECRET = "otomatik-test-anahtari";

// Örnek test kullanıcısı.
const kullanici = {
    id: 1,
    kullanici_adi: "testkullanici",
    rol: "kullanici"
};

let sifreHash;
let token;

// Testler başlamadan önce şifre hash'i ve token oluşturur.
beforeAll(async () => {
    sifreHash = await bcrypt.hash("Test12345!", 12);

    token = jwt.sign(
        { id: kullanici.id, rol: kullanici.rol },
        process.env.JWT_SECRET,
        { expiresIn: "1h" }
    );
});

// Her test öncesinde taklit sorguları sıfırlar.
beforeEach(() => {
    jest.resetAllMocks();
});

// TEST 1: Doğru bilgilerle giriş.
test("Dogru bilgilerle giris yapilabilmeli", async () => {
    db.query.mockResolvedValueOnce([
        [{ ...kullanici, sifre_hash: sifreHash }]
    ]);

    const cevap = await request(app)
        .post("/api/auth/giris")
        .send({
            kullanici_adi: "testkullanici",
            sifre: "Test12345!"
        });

    expect(cevap.status).toBe(200);
    expect(cevap.body.token).toBeDefined();
});

// TEST 2: Yanlış şifreyle giriş.
test("Yanlis sifreyle giris engellenmeli", async () => {
    db.query.mockResolvedValueOnce([
        [{ ...kullanici, sifre_hash: sifreHash }]
    ]);

    const cevap = await request(app)
        .post("/api/auth/giris")
        .send({
            kullanici_adi: "testkullanici",
            sifre: "YanlisSifre"
        });

    expect(cevap.status).toBe(401);
});

// TEST 3: Geçersiz kullanıcı kaydı.
test("Gecersiz kayit bilgileri reddedilmeli", async () => {
    const cevap = await request(app)
        .post("/api/auth/kayit")
        .send({
            kullanici_adi: "a",
            sifre: "123"
        });

    expect(cevap.status).toBe(400);
    expect(db.query).not.toHaveBeenCalled();
});

// TEST 4: Token olmadan erişim.
test("Tokensiz demirbas erisimi engellenmeli", async () => {
    const cevap = await request(app)
        .get("/api/demirbaslar");

    expect(cevap.status).toBe(401);
});

// TEST 5: Normal kullanıcının demirbaş eklemesi.
test("Normal kullanici demirbas ekleyememeli", async () => {
    db.query.mockResolvedValueOnce([[kullanici]]);

    const cevap = await request(app)
        .post("/api/demirbaslar")
        .set("Authorization", `Bearer ${token}`)
        .send({
            ad: "Laptop",
            kod_on_ek: "LT",
            adet: 1
        });

    expect(cevap.status).toBe(403);
});

// TEST 6: Giriş yapan kullanıcının demirbaşları listelemesi.
test("Giris yapan kullanici demirbaslari listeleyebilmeli", async () => {
    const demirbaslar = [
        {
            id: 1,
            ad: "Laptop",
            durum: "Müsait",
            demirbas_kodu: "LT-001"
        }
    ];

    db.query
        .mockResolvedValueOnce([[kullanici]])
        .mockResolvedValueOnce([demirbaslar]);

    const cevap = await request(app)
        .get("/api/demirbaslar")
        .set("Authorization", `Bearer ${token}`);

    expect(cevap.status).toBe(200);
    expect(cevap.body).toEqual(demirbaslar);
});

// TEST 7: Bulunmayan demirbaşın sorgulanması.
test("Bulunmayan demirbas icin 404 donmeli", async () => {
    db.query
        .mockResolvedValueOnce([[kullanici]])
        .mockResolvedValueOnce([[]]);

    const cevap = await request(app)
        .get("/api/demirbaslar/99999")
        .set("Authorization", `Bearer ${token}`);

    expect(cevap.status).toBe(404);
});