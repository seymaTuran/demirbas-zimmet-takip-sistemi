




let oturumKullanici = null; // Giriş yapan hesabın bilgileri.
let oturumToken = null; // Token yalnızca açık sayfanın belleğinde tutulur.
async function yetkiliFetch(adres, secenekler = {}) {
    if (!oturumToken) throw new Error("Önce giriş yapmalısınız.");
    const headers = new Headers(secenekler.headers);
    headers.set("Authorization", `Bearer ${oturumToken}`); // JWT'yi API'ye gönderir.
    const cevap = await fetch(adres, { ...secenekler, headers });
    if (cevap.status === 401) {
        oturumToken = null; // Geçersiz veya süresi dolmuş oturumu kapatır.
        location.reload();
        throw new Error("Oturum sona erdi.");
    }
    return cevap;
}


async function demirbaslariGetir() { // Backend'den demirbaşları getirir.
    try {
        const cevap = await yetkiliFetch("/api/demirbaslar"); // API'ye GET isteği gönderir.

        if (!cevap.ok) { // Sunucudan başarılı yanıt gelip gelmediğini kontrol eder.
            throw new Error("Demirbaşlar alınamadı.");
        }

        const demirbaslar = await cevap.json(); // Gelen JSON verisini JavaScript dizisine dönüştürür.

        const tablo = document.getElementById("demirbas-tablosu"); // HTML'deki tablo gövdesini bulur.
        tablo.innerHTML = ""; // Önce eski tablo içeriğini temizler.

        demirbaslar.forEach(demirbas => { // Her demirbaş için yeni satır oluşturur.
            const satir = document.createElement("tr");

            const idHucre = document.createElement("td"); // ID hücresini oluşturur.
            idHucre.textContent = demirbas.id;

            const adHucre = document.createElement("td"); // Demirbaş adı hücresini oluşturur.
            adHucre.textContent = demirbas.ad;

            const kodHucre = document.createElement("td"); // Fiziksel ürünün benzersiz kodunu gösterir.
            kodHucre.textContent = demirbas.demirbas_kodu || "—";

            const durumHucre = document.createElement("td"); // Durum hücresini oluşturur.
            durumHucre.textContent = demirbas.durum;

             
const islemHucre = document.createElement("td"); // İşlemler için yeni hücre oluşturur.

const silButonu = document.createElement("button"); // Sil butonunu oluşturur.
silButonu.textContent = "Sil"; // Butonun üzerinde Sil yazar.
silButonu.className = "sil-btn"; // CSS tasarımı için sınıf verir.

silButonu.addEventListener("click", () => { // Sil butonuna tıklanınca çalışır.
    demirbasSil(demirbas.id); // İlgili demirbaşın ID'sini silme fonksiyonuna gönderir.
});


const duzenleButonu = document.createElement("button"); // Düzenle butonunu oluşturur.
duzenleButonu.textContent = "Düzenle"; // Butonun yazısını belirler.
duzenleButonu.className = "duzenle-btn"; // CSS tasarımı için sınıf ekler.

duzenleButonu.addEventListener("click", () => { // Butona tıklanınca çalışır.
    demirbasDuzenle(demirbas.id); // Düzenlenecek demirbaşın ID'sini gönderir.
});

const detayButonu = document.createElement("button"); // Detay butonunu oluşturur.
detayButonu.type = "button";
detayButonu.className = "detay-btn";
detayButonu.textContent = "Detay";
detayButonu.addEventListener("click", () => demirbasDetayGoster(demirbas.id));
islemHucre.appendChild(detayButonu); // Her iki rol de detayları görebilir.

if (yoneticiMi()) islemHucre.appendChild(duzenleButonu); // Yalnızca yönetici düzenleyebilir.


if (yoneticiMi()) islemHucre.appendChild(silButonu); // Yalnızca yönetici silebilir.

satir.append(idHucre, adHucre, kodHucre, durumHucre, islemHucre); // Hücreleri satıra ekler.
tablo.appendChild(satir); // Satırı tabloya ekler.

        });

        // Genel Bakış'ta aynı isimli ürünleri tek satırda gruplar.
        const ozet = new Map();
        demirbaslar.forEach(urun => {
            const ad = urun.ad;
            if (!ozet.has(ad)) ozet.set(ad, { ad, toplam: 0, musait: 0, zimmetli: 0 });
            const grup = ozet.get(ad);
            grup.toplam++;
            if (urun.durum === "Müsait") grup.musait++;
            if (urun.durum === "Zimmetli") grup.zimmetli++;
        });
        const ozetTablo = document.getElementById("stok-ozet-tablosu");
        ozetTablo.innerHTML = "";
        [...ozet.values()].sort((a, b) => a.ad.localeCompare(b.ad, "tr")).forEach(grup => {
            const satir = ozetTablo.insertRow();
            [grup.ad, grup.toplam, grup.musait, grup.zimmetli].forEach(deger => {
                satir.insertCell().textContent = deger;
            });
        });

        document.getElementById("toplam-demirbas").textContent = demirbaslar.length; // Toplam sayıyı gösterir.

        document.getElementById("musait-demirbas").textContent =
            demirbaslar.filter(d => d.durum === "Müsait").length; // Müsait demirbaşları sayar.

        document.getElementById("zimmetli-demirbas").textContent =
            demirbaslar.filter(d => d.durum === "Zimmetli").length; // Zimmetli demirbaşları sayar.

    } catch (hata) {
        console.error("API bağlantı hatası:", hata.message); // Hatayı konsolda gösterir.
        document.getElementById("demirbas-tablosu").textContent =
            "Demirbaşlar yüklenemedi."; // Kullanıcıya hata mesajı gösterir.
    }
}

// İlk veri yükleme, giriş bağlantısı tamamlandığında yapılacak.

const ekleButonu = document.getElementById("demirbas-ekle-btn"); // Yeni demirbaş ekle butonunu bulur.
const formAlani = document.getElementById("demirbas-form-alani"); // Gizli form alanını bulur.
const iptalButonu = document.getElementById("form-iptal-btn"); // İptal butonunu bulur.

ekleButonu.addEventListener("click", () => { // Ekle butonuna tıklandığında çalışır.
    formAlani.hidden = false; // Gizli formu görünür yapar.
    ekleButonu.hidden = true; // Ekle butonunu geçici olarak gizler.
});

iptalButonu.addEventListener("click", () => { // İptal butonuna tıklandığında çalışır.
    formAlani.hidden = true; // Formu tekrar gizler.
    ekleButonu.hidden = false; // Ekle butonunu yeniden gösterir.
});

const demirbasFormu = document.getElementById("demirbas-form"); // Demirbaş ekleme formunu bulur.

demirbasFormu.addEventListener("submit", async (event) => { // Form gönderildiğinde çalışır.
    event.preventDefault(); // Sayfanın yenilenmesini engeller.

    const ad = document.getElementById("demirbas-adi").value.trim(); // Demirbaş adını alır.
    const kod_on_ek = document.getElementById("demirbas-kod-on-ek").value.trim().toUpperCase(); // Kod ön ekini alır.
    const adet = Number(document.getElementById("demirbas-adet").value); // Eklenecek fiziksel ürün sayısını alır.

    try {
        const cevap = await yetkiliFetch("/api/demirbaslar", { // Backend'e POST isteği gönderir.
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ ad, kod_on_ek, adet }) // Ad, kod ön eki ve adedi gönderir.
        });

        const sonuc = await cevap.json(); // Sunucunun yanıtını alır.

        if (!cevap.ok) {
            throw new Error(sonuc.mesaj || "Demirbaş eklenemedi.");
        }

       bildirimGoster(sonuc.mesaj || "Demirbaşlar başarıyla eklendi!", "basarili"); // Başarı bildirimi gösterir.

        demirbasFormu.reset(); // Form alanlarını temizler.
        formAlani.hidden = true; // Formu kapatır.
        ekleButonu.hidden = false; // Ekle butonunu tekrar gösterir.

        await demirbaslariGetir(); // Tabloyu ve istatistikleri yeniler.

    } catch (hata) {
        bildirimGoster(hata.message, "hata"); // Hata mesajını sayfa içinde gösterir.
    }
});



let silinecekDemirbasId = null; // Silinmesi beklenen demirbaşın ID'sini tutar.

async function demirbasSil(id) {
    silinecekDemirbasId = id; // Seçilen demirbaşın ID'sini kaydeder.

    document.getElementById("silme-modal").hidden = false; // Onay penceresini açar.
}

// Vazgeç butonuna basıldığında:
document.getElementById("silme-iptal").addEventListener("click", () => {
    document.getElementById("silme-modal").hidden = true; // Pencereyi kapatır.
    silinecekDemirbasId = null; // Bekleyen silme işlemini iptal eder.
});

// Evet, Sil butonuna basıldığında:
document.getElementById("silme-onay").addEventListener("click", async () => {

    if (silinecekDemirbasId === null) return;

    try {
        const cevap = await yetkiliFetch(`/api/demirbaslar/${silinecekDemirbasId}`, {
            method: "DELETE"
        });

        // 204 yanıtında gövde yoktur; yalnızca hata yanıtını JSON olarak okur.
        if (!cevap.ok) {
            const sonuc = await cevap.json();
            throw new Error(sonuc.mesaj || "Demirbaş silinemedi.");
        }

        document.getElementById("silme-modal").hidden = true;
        silinecekDemirbasId = null;

        await demirbaslariGetir();

    } catch (hata) {
        alert(hata.message);
    }
});

let bildirimZamanlayici; // Bildirimin kapanma süresini tutar.

function bildirimGoster(mesaj, tur = "basarili") { // Sayfa içinde bildirim gösterir.
    const bildirim = document.getElementById("bildirim"); // Bildirim kutusunu bulur.
    const bildirimMetin = document.getElementById("bildirim-metin"); // Mesaj alanını bulur.

    clearTimeout(bildirimZamanlayici); // Önceki kapanma zamanlayıcısını durdurur.

    bildirimMetin.textContent = mesaj; // Bildirim mesajını yazar.
    bildirim.className = `bildirim ${tur}`; // Başarı veya hata tasarımını seçer.
    bildirim.hidden = false; // Bildirimi görünür yapar.

    bildirimZamanlayici = setTimeout(() => { // Dört saniye sonra çalışır.
        bildirim.hidden = true; // Bildirimi kapatır.
    }, 4000);
}

document.getElementById("bildirim-kapat").addEventListener("click", () => {
    clearTimeout(bildirimZamanlayici); // Otomatik kapanma süresini iptal eder.
    document.getElementById("bildirim").hidden = true; // Bildirimi kapatır.
});


let duzenlenecekDemirbasId = null; // Düzenlenecek ürün grubundan seçilen fiziksel ürünün ID'si.

async function demirbasDuzenle(id) { // Düzenle penceresini ürün grubunun stok bilgileriyle açar.
    try {
        const cevap = await yetkiliFetch(`/api/demirbaslar/${id}/grup`); // Ürün grubunun bilgilerini ister.
        const grup = await cevap.json(); // Gelen yanıtı okur.
        if (!cevap.ok) throw new Error(grup.mesaj || "Ürün bilgileri alınamadı.");

        duzenlenecekDemirbasId = id; // Seçilen ID'yi saklar.
        document.getElementById("duzenle-ad").value = grup.ad; // Ortak ürün adını gösterir.
        document.getElementById("duzenle-mevcut-adet").value = grup.toplam; // Mevcut toplamı gösterir.
        const yeniAdet = document.getElementById("duzenle-yeni-adet");
        yeniAdet.value = grup.toplam; // Başlangıçta mevcut toplamı yazar.
        yeniAdet.min = grup.toplam; // Bu pencereden stok azaltılmasını engeller.
        yeniAdet.max = grup.toplam + 100; // Bir işlemde en fazla 100 yeni ürün ekler.
        document.getElementById("duzenle-stok-bilgi").textContent =
            `Kod ön eki: ${grup.kod_on_ek || "Yok"}. Stok artırılırsa yeni ürünler Müsait olarak eklenir. Stok azaltma bu pencerede yapılamaz.`;
        document.getElementById("duzenle-modal").hidden = false; // Pencereyi açar.
    } catch (hata) {
        bildirimGoster(hata.message, "hata"); // Hata bildirimi gösterir.
    }
}

document.getElementById("duzenle-iptal").addEventListener("click", () => {
    document.getElementById("duzenle-modal").hidden = true; // Pencereyi kapatır.
    duzenlenecekDemirbasId = null; // Seçili kaydı temizler.
});

document.getElementById("duzenle-form").addEventListener("submit", async (event) => {
    event.preventDefault(); // Sayfanın yenilenmesini önler.
    if (duzenlenecekDemirbasId === null) return; // Seçim yoksa işlem yapmaz.

    const ad = document.getElementById("duzenle-ad").value.trim(); // Yeni ürün adını alır.
    const toplam_adet = Number(document.getElementById("duzenle-yeni-adet").value); // Yeni toplamı alır.
    const kaydetButonu = document.getElementById("duzenle-kaydet");
    kaydetButonu.disabled = true; // Çift tıklamayla tekrar kayıt yapılmasını engeller.
    try {
        const cevap = await yetkiliFetch(`/api/demirbaslar/${duzenlenecekDemirbasId}/grup`, {
            method: "PUT", // Ürün grubunun adını ve stok sayısını günceller.
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ ad, toplam_adet }) // Sunucuya yalnızca gerekli alanları gönderir.
        });
        const sonuc = await cevap.json(); // Sunucunun yanıtını okur.
        if (!cevap.ok) throw new Error(sonuc.mesaj || "Demirbaş güncellenemedi.");

        document.getElementById("duzenle-modal").hidden = true; // Pencereyi kapatır.
        duzenlenecekDemirbasId = null; // Seçili ID'yi temizler.
        await demirbaslariGetir(); // Detay tablosunu ve Genel Bakış özetini yeniler.
        bildirimGoster(sonuc.mesaj, "basarili"); // Başarı bildirimi gösterir.
    } catch (hata) {
        bildirimGoster(hata.message, "hata"); // Hata bildirimi gösterir.
    } finally {
        kaydetButonu.disabled = false; // Kaydet butonunu yeniden açar.
    }
});


/* SAYFALAR ARASINDA GEÇİŞ */
const menuGenel = document.getElementById("menu-genel");
const menuDemirbaslar = document.getElementById("menu-demirbaslar");
const menuPersoneller = document.getElementById("menu-personeller");
const menuZimmet = document.getElementById("menu-zimmet");
const personellerBolumu = document.getElementById("personeller-bolumu");
const zimmetBolumu = document.getElementById("zimmet-bolumu");
const demirbaslarBolumu = document.getElementById("demirbaslar-bolumu");
const genelStokBolumu = document.getElementById("genel-stok-bolumu");
const genelBaslik = document.querySelector(".ana-icerik > header");
const istatistikler = document.querySelector(".ana-icerik > .istatistikler");

let detayIstekNo = 0; // Eski API yanıtlarının ekranı değiştirmesini engeller.
function sayfaGoster(sayfa) { // Sadece seçilen sayfayı gösterir.
    detayIstekNo++;
    document.getElementById("demirbas-detay-bolumu").hidden = sayfa !== "detay";
    genelBaslik.hidden = sayfa !== "genel";
    istatistikler.hidden = sayfa !== "genel";
    genelStokBolumu.hidden = sayfa !== "genel";
    demirbaslarBolumu.hidden = sayfa !== "demirbaslar";
    personellerBolumu.hidden = sayfa !== "personeller";
    zimmetBolumu.hidden = sayfa !== "zimmet";
    document.querySelectorAll(".yan-menu nav a").forEach(menu => menu.classList.remove("aktif"));
    ({ genel: menuGenel, demirbaslar: menuDemirbaslar, personeller: menuPersoneller, zimmet: menuZimmet, detay: menuDemirbaslar })[sayfa].classList.add("aktif");
}
menuGenel.addEventListener("click", event => {
    event.preventDefault(); sayfaGoster("genel");
    demirbaslariGetir(); personelleriGetir();
});
menuDemirbaslar.addEventListener("click", event => {
    event.preventDefault(); sayfaGoster("demirbaslar"); demirbaslariGetir();
});
menuPersoneller.addEventListener("click", event => {
    event.preventDefault(); sayfaGoster("personeller"); personelleriGetir();
});
menuZimmet.addEventListener("click", event => {
    event.preventDefault(); sayfaGoster("zimmet"); zimmetleriListele();
});

/* PERSONEL EKLEME FORMUNU AÇMA VE KAPATMA */

// Yeni Personel Ekle butonunu seçer.
const personelEkleButonu = document.getElementById("personel-ekle-btn");

// Personel ekleme formunun bulunduğu alanı seçer.
const personelFormAlani = document.getElementById("personel-form-alani");

// Vazgeç butonunu seçer.
const personelIptalButonu = document.getElementById("personel-iptal");

// Yeni Personel Ekle butonuna tıklandığında çalışır.
personelEkleButonu.addEventListener("click", () => {
    personelFormAlani.hidden = false; // Formu görünür yapar.
    document.getElementById("personel-ad").focus(); // İmleci ad alanına getirir.
});

// Vazgeç butonuna tıklandığında çalışır.
personelIptalButonu.addEventListener("click", () => {
    personelFormAlani.hidden = true; // Formu gizler.
    document.getElementById("personel-form").reset(); // Girilen bilgileri temizler.
});

/* YENİ PERSONELİ VERİTABANINA KAYDETME */

document.getElementById("personel-form").addEventListener("submit", async (event) => {
    event.preventDefault(); // Form gönderilince sayfanın yenilenmesini engeller.

    // Kullanıcının forma yazdığı bilgileri alır.
    const ad_soyad = document.getElementById("personel-ad").value.trim();
    const departman = document.getElementById("personel-departman").value.trim();
    const email = document.getElementById("personel-email").value.trim();

    try {
        // Personel bilgilerini backend API'sine gönderir.
        const cevap = await yetkiliFetch("/api/personeller", {
            method: "POST", // Yeni personel kaydı oluşturur.
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ ad_soyad, departman, email })
        });

        // Sunucunun cevabını okur.
        const sonuc = await cevap.json();

        // İşlem başarısızsa hata oluşturur.
        if (!cevap.ok) {
            throw new Error(sonuc.mesaj || "Personel eklenemedi.");
        }

        // Formu temizler.
        document.getElementById("personel-form").reset();

        // Form alanını kapatır.
        personelFormAlani.hidden = true;

        await personelleriGetir(); // Yeni personeli veritabanından alarak tabloyu günceller.

        // Sayfanın içinde başarı bildirimi gösterir.
        bildirimGoster("Personel başarıyla eklendi!", "basarili");

    } catch (hata) {
        // Hata mesajını sayfanın içinde gösterir.
        bildirimGoster(hata.message, "hata");
    }
});

/* PERSONELLERİ VERİTABANINDAN GETİRME */

async function personelleriGetir() {
    try {
        // MySQL'deki personelleri API üzerinden getirir.
        const cevap = await yetkiliFetch("/api/personeller");

        // Sunucudan gelen JSON verisini okur.
        const personeller = await cevap.json();

        // Sunucu hata döndürürse işlemi durdurur.
        if (!cevap.ok) {
            throw new Error(personeller.mesaj || "Personeller getirilemedi.");
        }


// MySQL'den gelen toplam personel sayısını hesaplar.
const toplamPersonel = personeller.length;

// Genel Bakış sayfasındaki Personel Sayısı kartını günceller.
document.getElementById("personel-sayisi").textContent = toplamPersonel;


        // Personel tablosunun gövdesini bulur.
        const tablo = document.getElementById("personel-tablo");

        // Önce eski satırları temizler.
        tablo.innerHTML = "";

        // Her personel için yeni bir tablo satırı oluşturur.
        personeller.forEach((personel) => {
            const satir = document.createElement("tr");

            // Personelin bilgilerini sırayla hücrelere ekler.
            [
                personel.id,
                personel.ad_soyad,
                personel.departman,
                personel.email || "-"
            ].forEach((bilgi) => {
                const hucre = document.createElement("td");
                hucre.textContent = bilgi;
                satir.appendChild(hucre);
            });

            // Personelin aktif/pasif durumunu renkli etiketle gösterir.
            const durumHucre = document.createElement("td");
            const durumEtiketi = document.createElement("span");
            const aktifMi = personel.durum === "Aktif";
            durumEtiketi.textContent = aktifMi ? "Aktif" : "Pasif";
            durumEtiketi.style.cssText = aktifMi
                ? "display:inline-block;padding:5px 12px;border-radius:16px;background:#dcfce7;color:#166534;font-weight:600;"
                : "display:inline-block;padding:5px 12px;border-radius:16px;background:#fee2e2;color:#991b1b;font-weight:600;";
            durumHucre.appendChild(durumEtiketi);
            satir.appendChild(durumHucre);

            // İşlemler sütununu şimdilik boş oluşturur.
            
 // İşlemler sütununu oluşturur.
const islemHucre = document.createElement("td");

// Personel silme butonunu oluşturur.
const silButonu = document.createElement("button");


// Personeli silmek yerine pasife alma işlemi yapılacak.
silButonu.textContent = "Pasife Al";

// Mevcut kırmızı silme butonu tasarımını kullanır.
silButonu.className = "sil-btn";

// Butona basıldığında seçilen personelin ID'sini gönderir.
silButonu.addEventListener("click", () => {
    personelSil(personel.id);
});


/* PERSONEL DÜZENLE BUTONU */

// Personel için Düzenle butonu oluşturur.
const personelDuzenleButonu = document.createElement("button");

// Butonun yazısını belirler.
personelDuzenleButonu.textContent = "Düzenle";

// Mevcut mor buton tasarımını kullanır.
personelDuzenleButonu.className = "duzenle-btn";

// Tıklanınca ilgili personelin ID'sini gönderir.
personelDuzenleButonu.addEventListener("click", () => {
    personelDuzenle(personel.id);
});

// Düzenle butonunu Sil butonundan önce ekler.
if (yoneticiMi()) islemHucre.appendChild(personelDuzenleButonu);


// Pasif personel tekrar pasife alınamaz; butonu yalnızca aktifken gösterir.
if (yoneticiMi() && personel.durum === "Aktif") {
    islemHucre.appendChild(silButonu);
} else if (yoneticiMi()) {
    // Pasif personel için yeniden aktifleştirme butonu gösterir.
    const aktifButonu = document.createElement("button");
    aktifButonu.type = "button";
    aktifButonu.textContent = "Aktife Al";
    aktifButonu.className = "duzenle-btn"; // Var olan mor buton tasarımını kullanır.
    aktifButonu.addEventListener("click", () => personelAktifeAl(personel.id));
    islemHucre.appendChild(aktifButonu);
}

// İşlemler sütununu tablo satırına ekler.
satir.appendChild(islemHucre);


            // Oluşturulan satırı tabloya ekler.
            tablo.appendChild(satir);
        });

    } catch (hata) {
        // Hataları sayfa içinde gösterir.
        bildirimGoster(hata.message, "hata");
    }
}

// Sayfa ilk açıldığında personelleri listeler.
// Personel verileri giriş sonrasında yüklenecek.


/* PERSONEL SİLME ONAY PENCERESİ */

let silinecekPersonelId = null; // Silinmek istenen personelin ID'sini tutar.

// Personelin Sil butonuna basıldığında çalışır.
function personelSil(id) {
    silinecekPersonelId = id; // Silinecek personelin ID'sini saklar.

    // Sayfa içindeki onay penceresini açar.
    document.getElementById("personel-sil-modal").hidden = false;
}

// Vazgeç butonuna basıldığında çalışır.
document.getElementById("personel-sil-iptal").addEventListener("click", () => {

    // Onay penceresini kapatır.
    document.getElementById("personel-sil-modal").hidden = true;

    // Bekleyen silme işlemini iptal eder.
    silinecekPersonelId = null;
});

/* PERSONEL SİLME İŞLEMİNİ GERÇEKLEŞTİRME */

// Evet, Sil butonuna basıldığında çalışır.
document.getElementById("personel-sil-onay").addEventListener("click", async () => {

    // Silinecek personel seçilmemişse işlemi durdurur.
    if (silinecekPersonelId === null) return;

    try {
        // Seçilen personeli silmek için backend'e istek gönderir.
        const cevap = await yetkiliFetch(`/api/personeller/${silinecekPersonelId}`, {
            method: "DELETE"
        });

        // Sunucudan gelen cevabı okur.
        const sonuc = await cevap.json();

        // Sunucu hata döndürürse işlemi durdurur.
        if (!cevap.ok) {
            throw new Error(sonuc.mesaj || "Personel silinemedi.");
        }

        // Silme onay penceresini kapatır.
        document.getElementById("personel-sil-modal").hidden = true;

        // Silinecek personelin ID'sini temizler.
        silinecekPersonelId = null;

        // Personel tablosunu yeniden günceller.
        await personelleriGetir();

        // Başarı mesajını sayfa içinde gösterir.
        bildirimGoster("Personel başarıyla pasife alındı!", "basarili");

    } catch (hata) {
        // Hata mesajını sayfa içinde gösterir.
        bildirimGoster(hata.message, "hata");
    }
});


/* PERSONEL DÜZENLEME PENCERESİNİ AÇMA VE KAPATMA */

// Düzenlenecek personelin ID'sini saklar.
let duzenlenecekPersonelId = null;

// Düzenle butonuna basıldığında çalışır.
async function personelDuzenle(id) {
    try {
        // Personellerin güncel bilgilerini sunucudan getirir.
        const cevap = await yetkiliFetch("/api/personeller");
        const personeller = await cevap.json();

        // Sunucu hata döndürürse işlemi durdurur.
        if (!cevap.ok) {
            throw new Error(personeller.mesaj || "Personeller getirilemedi.");
        }

        // Düzenlenecek personeli ID'sine göre bulur.
        const personel = personeller.find(p => Number(p.id) === Number(id));

        // Personel bulunamazsa hata gösterir.
        if (!personel) {
            throw new Error("Personel bulunamadı.");
        }

        // Düzenlenecek personelin ID'sini saklar.
        duzenlenecekPersonelId = personel.id;

        // Mevcut bilgileri form alanlarına yerleştirir.
        document.getElementById("personel-duzenle-ad").value = personel.ad_soyad;
        document.getElementById("personel-duzenle-departman").value = personel.departman;
        document.getElementById("personel-duzenle-email").value = personel.email || "";

        // Düzenleme penceresini açar.
        document.getElementById("personel-duzenle-modal").hidden = false;

    } catch (hata) {
        // Hata mesajını sayfa içinde gösterir.
        bildirimGoster(hata.message, "hata");
    }
}

// Vazgeç butonuna basıldığında çalışır.
document.getElementById("personel-duzenle-iptal").addEventListener("click", () => {

    // Düzenleme penceresini kapatır.
    document.getElementById("personel-duzenle-modal").hidden = true;

    // Seçilen personelin ID'sini temizler.
    duzenlenecekPersonelId = null;
});


/* PERSONEL BİLGİLERİNİ GÜNCELLEME */

// Düzenleme formu gönderildiğinde çalışır.
document.getElementById("personel-duzenle-form").addEventListener("submit", async (event) => {

    event.preventDefault(); // Sayfanın yenilenmesini engeller.

    // Düzenlenecek personel seçilmemişse işlemi durdurur.
    if (duzenlenecekPersonelId === null) return;

    // Formdaki güncel bilgileri alır.
    const ad_soyad = document.getElementById("personel-duzenle-ad").value.trim();
    const departman = document.getElementById("personel-duzenle-departman").value.trim();
    const email = document.getElementById("personel-duzenle-email").value.trim();

    try {
        // Güncellenen bilgileri backend'e gönderir.
        const cevap = await yetkiliFetch(`/api/personeller/${duzenlenecekPersonelId}`, {
            method: "PUT", // Mevcut personel kaydını günceller.
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ ad_soyad, departman, email })
        });

        // Sunucudan gelen cevabı okur.
        const sonuc = await cevap.json();

        // Güncelleme başarısızsa hata oluşturur.
        if (!cevap.ok) {
            throw new Error(sonuc.mesaj || "Personel güncellenemedi.");
        }

        // Düzenleme penceresini kapatır.
        document.getElementById("personel-duzenle-modal").hidden = true;

        // Düzenlenen personelin ID'sini temizler.
        duzenlenecekPersonelId = null;

        // Personel tablosunu yeniden günceller.
        await personelleriGetir();

        // Başarı mesajını sayfanın içinde gösterir.
        bildirimGoster("Personel başarıyla güncellendi!", "basarili");

    } catch (hata) {
        // Hata mesajını sayfanın içinde gösterir.
        bildirimGoster(hata.message, "hata");
    }
});


// ZİMMET FORMUNU AÇMA VE KAPATMA

// Yeni Zimmet Ver butonunu seçer.
const zimmetEkleButonu = document.getElementById("zimmet-ekle-btn");

// Gizli zimmet formunu seçer.
const zimmetFormAlani = document.getElementById("zimmet-form-alani");

// Vazgeç butonunu seçer.
const zimmetIptalButonu = document.getElementById("zimmet-iptal-btn");

// Yeni Zimmet Ver butonuna basılınca formu açar.
zimmetEkleButonu.addEventListener("click", () => {
    document.getElementById("zimmet-tarihi").max = turkiyeTarihiISO(new Date()); // Gelecek günleri sınırlar.
    zimmetFormAlani.hidden = false;
});

// Vazgeç butonuna basılınca formu kapatır.
zimmetIptalButonu.addEventListener("click", () => {
    zimmetFormAlani.hidden = true;

    // Formdaki girilen bilgileri temizler.
    document.getElementById("zimmet-form").reset();
});

// ZİMMET FORMUNA DEMİRBAŞLARI GETİRME

// Demirbaş seçim kutusunu bulur.
const zimmetDemirbasSecimi = document.getElementById("zimmet-demirbas");

// Veritabanındaki demirbaşları getirir.
async function zimmetDemirbaslariniGetir() {
    try {
        // Backend API'sinden demirbaş listesini alır.
        const cevap = await yetkiliFetch("/api/demirbaslar");

        // Sunucudan gelen cevabı kontrol eder.
        if (!cevap.ok) {
            throw new Error("Demirbaşlar getirilemedi.");
        }

        // JSON verisini JavaScript dizisine dönüştürür.
        const demirbaslar = await cevap.json();

        // Önce eski seçenekleri temizler.
        zimmetDemirbasSecimi.innerHTML =
            '<option value="">Demirbaş seçiniz</option>';

        // Her demirbaşı seçim kutusuna ekler.
        
        // Sadece müsait demirbaşları filtreler.
        demirbaslar
        .filter((demirbas) => demirbas.durum === "Müsait")
        .forEach((demirbas) => {

            const secenek = document.createElement("option");

            // Seçeneğin değeri demirbaşın ID'si olur.
            secenek.value = demirbas.id;

            // Kullanıcıya demirbaşın adı gösterilir.
            secenek.textContent = `${demirbas.ad} (${demirbas.demirbas_kodu || "Kodsuz"})`; // Aynı adlı ürünleri ayırt eder.

            zimmetDemirbasSecimi.appendChild(secenek);
        });

    } catch (hata) {
        // Hata varsa tarayıcı konsoluna yazar.
        console.error("Zimmet demirbaş listesi hatası:", hata);
    }
}

// Yeni Zimmet Ver butonuna basılınca listeyi günceller.
zimmetEkleButonu.addEventListener("click", zimmetDemirbaslariniGetir);


// ZİMMET FORMUNA PERSONELLERİ GETİRME

// Personel seçim kutusunu bulur.
const zimmetPersonelSecimi = document.getElementById("zimmet-personel");

// Veritabanındaki personelleri getirir.
async function zimmetPersonelleriniGetir() {
    try {
        // Backend API'sinden personel listesini alır.
        const cevap = await yetkiliFetch("/api/personeller");

        // Sunucu yanıtını kontrol eder.
        if (!cevap.ok) {
            throw new Error("Personeller getirilemedi.");
        }

        // Gelen JSON verisini JavaScript dizisine dönüştürür.
        const personeller = await cevap.json();

        // Önce eski seçenekleri temizler.
        zimmetPersonelSecimi.innerHTML =
            '<option value="">Personel seçiniz</option>';

        // Zimmet yalnızca aktif personellere verilebilir.
        personeller.filter((personel) => personel.durum === "Aktif").forEach((personel) => {
            const secenek = document.createElement("option");

            // Seçeneğin değeri personelin ID'si olur.
            secenek.value = personel.id;

            // Kullanıcıya personelin adı ve soyadı gösterilir.
            secenek.textContent = personel.ad_soyad;

            zimmetPersonelSecimi.appendChild(secenek);
        });

    } catch (hata) {
        // Hata varsa tarayıcı konsoluna yazar.
        console.error("Zimmet personel listesi hatası:", hata);
    }
}

// Yeni Zimmet Ver butonuna basılınca personelleri yükler.
zimmetEkleButonu.addEventListener("click", zimmetPersonelleriniGetir);


// ZİMMET FORMUNU VERİTABANINA BAĞLAMA

// Zimmet formunu bulur.
const zimmetForm = document.getElementById("zimmet-form");

// Form gönderildiğinde çalışır.
zimmetForm.addEventListener("submit", async (olay) => {

    // Sayfanın yenilenmesini engeller.
    olay.preventDefault();

    // Kullanıcının seçtiği bilgileri alır.
    const demirbas_id = Number(
        document.getElementById("zimmet-demirbas").value
    );

    const personel_id = Number(
        document.getElementById("zimmet-personel").value
    );

    const zimmet_tarihi =
        document.getElementById("zimmet-tarihi").value;

    try {
        // Bilgileri backend API'sine gönderir.
        const cevap = await yetkiliFetch("/api/zimmetler", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                demirbas_id,
                personel_id,
                zimmet_tarihi
            })
        });

        // Sunucudan gelen sonucu okur.
        const sonuc = await cevap.json();

// İşlem başarısızsa sağ üstte kırmızı bildirim gösterir.
if (!cevap.ok) {
    bildirimGoster(sonuc.mesaj, "hata");
    return;
}


        

// İşlem başarılıysa sağ üstte yeşil bildirim gösterir.
bildirimGoster(sonuc.mesaj, "basarili");

// Formu temizler ve kapatır.
zimmetForm.reset();
zimmetFormAlani.hidden = true;

// Yeni zimmet kaydını tabloda göstermek için listeyi yeniler.
await zimmetleriListele();

// Zimmet verildikten sonra Genel Bakış sayaçlarını ve demirbaş listesini de yeniler.
await demirbaslariGetir();

// Demirbaş seçim kutusundaki güncel durumları getirir.
await zimmetDemirbaslariniGetir();


    } catch (hata) {
       
// Sunucuya bağlanılamazsa kırmızı bildirim gösterir.
bildirimGoster("Sunucuyla bağlantı kurulamadı.", "hata");

    }
});

// API'den gelen tarihleri Türkiye takvim gününe dönüştürür.
// YYYY-MM-DD biçimindeki tarihleri olduğu gibi bırakır; saat bilgisi varsa İstanbul saat dilimini kullanır.
function turkiyeTarihiISO(deger) {
    if (!deger) return "";
    const metin = String(deger);
    if (/^\d{4}-\d{2}-\d{2}$/.test(metin)) return metin;
    const tarih = new Date(metin);
    if (Number.isNaN(tarih.getTime())) return metin.slice(0, 10);
    const parcalar = new Intl.DateTimeFormat("en-GB", {
        timeZone: "Europe/Istanbul", year: "numeric", month: "2-digit", day: "2-digit"
    }).formatToParts(tarih);
    const al = (tip) => parcalar.find(parca => parca.type === tip).value;
    return `${al("year")}-${al("month")}-${al("day")}`;
}

// ZİMMET KAYITLARINI TABLODA GÖSTERME

// Zimmet listesinin tablo gövdesini seçer.
const zimmetTablo = document.getElementById("zimmet-tablo");

// Veritabanındaki zimmet kayıtlarını getirir.
async function zimmetleriListele() {
    try {
        // Backend API'sinden zimmet kayıtlarını ister.
        const cevap = await yetkiliFetch("/api/zimmetler");

        // Sunucudan başarılı cevap gelip gelmediğini kontrol eder.
        if (!cevap.ok) {
            throw new Error("Zimmet listesi getirilemedi.");
        }

        // Gelen JSON verisini JavaScript dizisine dönüştürür.
        const zimmetler = await cevap.json();

        // Eski tablo satırlarını temizler.
        zimmetTablo.innerHTML = "";

        // Hiç zimmet yoksa bilgilendirme satırı ekler.
        if (zimmetler.length === 0) {
            const satir = zimmetTablo.insertRow();
            const hucre = satir.insertCell();

            hucre.colSpan = 7;
            hucre.textContent = "Henüz zimmet kaydı bulunmuyor.";
            return;
        }

        // Her zimmet kaydı için tabloya yeni satır ekler.
        zimmetler.forEach((zimmet) => {
            const satir = zimmetTablo.insertRow();

            // Tablo hücrelerine verileri güvenli şekilde yazar.
            satir.insertCell().textContent = zimmet.id;
            satir.insertCell().textContent = zimmet.demirbas_adi;
            satir.insertCell().textContent = zimmet.personel_adi;

            // Tarihi Türkiye biçiminde gösterir.
            const tarih = turkiyeTarihiISO(zimmet.zimmet_tarihi);
            const [yil, ay, gun] = tarih.split("-");

            satir.insertCell().textContent = `${gun}.${ay}.${yil}`;

            // İade tarihi varsa gün.ay.yıl biçiminde gösterir; yoksa çizgi koyar.
            const iadeTarihi = zimmet.iade_tarihi;
            if (iadeTarihi) {
                const [iadeYil, iadeAy, iadeGun] = turkiyeTarihiISO(iadeTarihi).split("-");
                satir.insertCell().textContent = `${iadeGun}.${iadeAy}.${iadeYil}`;
            } else {
                satir.insertCell().textContent = "—";
            }

            // Zimmetin aktif veya iade edilmiş durumunu gösterir.
            satir.insertCell().textContent = zimmet.durum;

            // Her zimmet için tarih düzenleme butonu oluşturur.
            const islemHucre = satir.insertCell();
            const duzenleButonu = document.createElement("button");
            duzenleButonu.type = "button";
            duzenleButonu.textContent = "Düzenle";
            duzenleButonu.className = "duzenle-btn"; // Mevcut mor buton tasarımını kullanır.
            duzenleButonu.addEventListener("click", () => zimmetTarihiDuzenle(zimmet));
            islemHucre.appendChild(duzenleButonu);

            // Yalnızca aktif zimmetlerde İade Et butonu gösterilir.
            if (zimmet.durum === "Aktif") {
                const iadeButonu = document.createElement("button");
                iadeButonu.type = "button";
                iadeButonu.textContent = "İade Et";
                iadeButonu.className = "duzenle-btn"; // Mevcut buton tasarımını kullanır.
                iadeButonu.addEventListener("click", () => zimmetIadeEt(zimmet.id, iadeButonu));
                islemHucre.appendChild(iadeButonu);
            }
        });

    } catch (hata) {
        // Listeleme sırasında oluşan hatayı konsola yazar.
        console.error("Zimmet listeleme hatası:", hata);
    }
}

// Zimmet İşlemleri menüsüne basıldığında listeyi yeniler.
// Zimmet listesi sayfaGoster menü işleyicisinde yenilenir.











// İade onay penceresinde bekleyen zimmet bilgisini tutar.
let iadeEdilecekZimmet = null;
const zimmetIadeModal = document.getElementById("zimmet-iade-modal");
const zimmetIadeOnayButonu = document.getElementById("zimmet-iade-onay");

// İade Et butonuna basılınca tarayıcı uyarısı yerine özel pencere açılır.
function zimmetIadeEt(id, buton) {
    iadeEdilecekZimmet = { id, buton }; // Onay bekleyen zimmeti saklar.
    zimmetIadeModal.hidden = false; // Mor-beyaz onay penceresini gösterir.
    zimmetIadeOnayButonu.focus(); // Klavye kullananlar için onay butonunu seçer.
}

// Vazgeç seçilirse veritabanına hiçbir istek gönderilmez.
document.getElementById("zimmet-iade-iptal").addEventListener("click", () => {
    zimmetIadeModal.hidden = true; // Pencereyi kapatır.
    iadeEdilecekZimmet = null; // Bekleyen işlemi iptal eder.
});

// Kullanıcı iade işlemini onayladığında mevcut API'yi çağırır.
zimmetIadeOnayButonu.addEventListener("click", async () => {
    if (!iadeEdilecekZimmet || zimmetIadeOnayButonu.disabled) return;

    const { id, buton } = iadeEdilecekZimmet;
    zimmetIadeOnayButonu.disabled = true; // Çift tıklamayla tekrar istek gönderilmesini engeller.
    buton.disabled = true;

    try {
        const cevap = await yetkiliFetch(`/api/zimmetler/${id}/iade`, { method: "PUT" });
        const sonuc = await cevap.json();
        if (!cevap.ok) throw new Error(sonuc.mesaj || "Zimmet iade edilemedi.");

        zimmetIadeModal.hidden = true; // Başarılı işlemde pencereyi kapatır.
        iadeEdilecekZimmet = null;
        bildirimGoster(sonuc.mesaj || "Zimmet başarıyla iade edildi.", "basarili");
        await zimmetleriListele(); // Zimmet durumunu yeniler.
        await demirbaslariGetir(); // Demirbaşın müsait durumunu yeniler.
        await zimmetDemirbaslariniGetir(); // Yeni zimmet formunu günceller.
    } catch (hata) {
        bildirimGoster(hata.message, "hata"); // Hata bildirimini gösterir.
        buton.disabled = false; // Yeniden denemeye izin verir.
    } finally {
        zimmetIadeOnayButonu.disabled = false; // Onay butonunu yeniden kullanılabilir yapar.
    }
});

/* PASİF PERSONELİ YENİDEN AKTİFLEŞTİRME */
let aktifYapilacakPersonelId = null; // Onay bekleyen personelin ID'sini saklar.
const personelAktifModal = document.getElementById("personel-aktif-modal");
const personelAktifOnay = document.getElementById("personel-aktif-onay");

function personelAktifeAl(id) { // Aktife Al butonuna basılınca onay penceresini açar.
    aktifYapilacakPersonelId = id;
    personelAktifModal.hidden = false;
    personelAktifOnay.focus();
}

document.getElementById("personel-aktif-iptal").addEventListener("click", () => {
    personelAktifModal.hidden = true; // Vazgeçilince pencereyi kapatır.
    aktifYapilacakPersonelId = null; // Herhangi bir değişiklik yapmaz.
});

personelAktifOnay.addEventListener("click", async () => {
    if (aktifYapilacakPersonelId === null || personelAktifOnay.disabled) return;

    personelAktifOnay.disabled = true; // Aynı isteğin iki kez gönderilmesini önler.
    try {
        const cevap = await yetkiliFetch(`/api/personeller/${aktifYapilacakPersonelId}/aktif`, {
            method: "PUT" // Backend'deki aktifleştirme API'sini çağırır.
        });
        const sonuc = await cevap.json();
        if (!cevap.ok) throw new Error(sonuc.mesaj || "Personel aktifleştirilemedi.");

        personelAktifModal.hidden = true; // Başarılı işlemde pencereyi kapatır.
        aktifYapilacakPersonelId = null;
        await personelleriGetir(); // Güncel personel durumunu tabloda gösterir.
        bildirimGoster(sonuc.mesaj || "Personel aktife alındı.", "basarili");
    } catch (hata) {
        bildirimGoster(hata.message, "hata"); // Hata varsa bildirimi gösterir.
    } finally {
        personelAktifOnay.disabled = false; // Butonu yeniden kullanılabilir yapar.
    }
});


/* ZİMMET TARİHİNİ DÜZENLEME PENCERESİ */
let duzenlenecekZimmetId = null; // Düzenlenecek zimmet kaydını saklar.
const zimmetTarihModal = document.getElementById("zimmet-tarih-modal");
const zimmetTarihForm = document.getElementById("zimmet-tarih-form");

async function zimmetTarihiDuzenle(zimmet) {
    duzenlenecekZimmetId = zimmet.id; // Düzenlenen kaydın ID'si.
    const aktif = zimmet.durum === "Aktif";
    document.getElementById("zimmet-tarih-bilgi").textContent = `${zimmet.demirbas_adi} — ${zimmet.personel_adi}`;
    document.getElementById("zimmet-duzenle-secimler").hidden = !aktif;
    document.getElementById("zimmet-duzenle-uyari").hidden = aktif;
    document.getElementById("zimmet-yeni-tarih").value = turkiyeTarihiISO(zimmet.zimmet_tarihi);
    const bugun = turkiyeTarihiISO(new Date()); // Türkiye saatine göre bugün.
    const iade = turkiyeTarihiISO(zimmet.iade_tarihi);
    document.getElementById("zimmet-yeni-tarih").max = iade && iade < bugun ? iade : bugun; // En erken üst sınırı uygular.
    if (aktif) {
        try {
            const [dCevap, pCevap] = await Promise.all([yetkiliFetch("/api/demirbaslar"), yetkiliFetch("/api/personeller")]);
            if (!dCevap.ok || !pCevap.ok) throw new Error("Seçenekler yüklenemedi.");
            const [demirbaslar, personeller] = await Promise.all([dCevap.json(), pCevap.json()]);
            const dSec = document.getElementById("zimmet-duzenle-demirbas");
            const pSec = document.getElementById("zimmet-duzenle-personel");
            dSec.replaceChildren(); pSec.replaceChildren();
            demirbaslar.filter(d => d.durum === "Müsait" || d.id === zimmet.demirbas_id).forEach(d => {
                const o = new Option(`${d.ad} (${d.demirbas_kodu || "Kodsuz"})`, d.id);
                dSec.add(o);
            });
            personeller.filter(p => p.durum === "Aktif" || p.id === zimmet.personel_id).forEach(p => {
                pSec.add(new Option(p.ad_soyad + (p.durum !== "Aktif" ? " (Pasif)" : ""), p.id));
            });
            dSec.value = String(zimmet.demirbas_id);
            pSec.value = String(zimmet.personel_id);
        } catch (hata) {
            bildirimGoster(hata.message, "hata");
            duzenlenecekZimmetId = null;
            return;
        }
    }
    zimmetTarihModal.hidden = false; // Düzenleme penceresini gösterir.
}

// Vazgeç butonuna basılırsa hiçbir değişiklik kaydedilmez.
document.getElementById("zimmet-tarih-iptal").addEventListener("click", () => {
    zimmetTarihModal.hidden = true;
    duzenlenecekZimmetId = null;
});

zimmetTarihForm.addEventListener("submit", async (olay) => {
    olay.preventDefault(); // Sayfanın yenilenmesini engeller.
    if (duzenlenecekZimmetId === null) return;

    const kaydetButonu = document.getElementById("zimmet-tarih-kaydet");
    const zimmet_tarihi = document.getElementById("zimmet-yeni-tarih").value;
    kaydetButonu.disabled = true; // Aynı anda iki kayıt isteğini engeller.
    try {
        const cevap = await yetkiliFetch(`/api/zimmetler/${duzenlenecekZimmetId}/duzenle`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                zimmet_tarihi,
                demirbas_id: document.getElementById("zimmet-duzenle-secimler").hidden ? undefined : Number(document.getElementById("zimmet-duzenle-demirbas").value),
                personel_id: document.getElementById("zimmet-duzenle-secimler").hidden ? undefined : Number(document.getElementById("zimmet-duzenle-personel").value)
            })
        });
        const sonuc = await cevap.json();
        if (!cevap.ok) throw new Error(sonuc.mesaj || "Zimmet tarihi güncellenemedi.");

        zimmetTarihModal.hidden = true;
        duzenlenecekZimmetId = null;
        bildirimGoster(sonuc.mesaj, "basarili"); // Başarı bildirimi gösterir.
        await zimmetleriListele(); // Güncel zimmeti tabloda gösterir.
        await demirbaslariGetir(); // Demirbaş durumlarını ve Genel Bakış sayılarını yeniler.
    } catch (hata) {
        bildirimGoster(hata.message, "hata"); // Hata mesajını gösterir.
    } finally {
        kaydetButonu.disabled = false;
    }
});

/* GİRİŞ VE KAYIT EKRANI GEÇİŞLERİ */
const girisFormu = document.getElementById("giris-form"); // Giriş formunu seçer.
const kayitFormu = document.getElementById("kayit-form"); // Kayıt formunu seçer.
const kimlikMesaj = document.getElementById("kimlik-mesaj"); // Sayfa içi mesaj alanı.
function kimlikFormuGoster(kayit) {
    girisFormu.reset(); // Önceki bilgileri temizler.
    kayitFormu.reset();
    girisFormu.hidden = kayit; // Kayıt açıldığında giriş formunu gizler.
    kayitFormu.hidden = !kayit;
    kimlikMesaj.textContent = "";
    document.getElementById(kayit ? "kayit-ad" : "giris-ad").focus();
}
document.getElementById("kayit-ac").addEventListener("click", () => kimlikFormuGoster(true));
document.getElementById("giris-ac").addEventListener("click", () => kimlikFormuGoster(false));

// Kayıt ve giriş formlarını gerçek API'ye bağlar.
async function kimlikGonder(event, kayit) {
    event.preventDefault();
    const form = event.currentTarget;
    const onEk = kayit ? "kayit" : "giris";
    const kullanici_adi = document.getElementById(onEk + "-ad").value.trim();
    const sifre = document.getElementById(onEk + "-sifre").value;
    const butonlar = form.querySelectorAll("button");
    butonlar.forEach(b => b.disabled = true);
    kimlikMesaj.textContent = "İşlem yapılıyor...";
    try {
        const cevap = await fetch(`/api/auth/${onEk}`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ kullanici_adi, sifre })
        });
        const sonuc = await cevap.json();
        if (!cevap.ok) throw new Error(sonuc.mesaj || "İşlem başarısız.");
        if (kayit) {
            kimlikFormuGoster(false);
            document.getElementById("giris-ad").value = kullanici_adi;
            kimlikMesaj.textContent = "Kayıt başarılı. Giriş yapabilirsiniz.";
            return;
        }
        if (typeof sonuc.token !== "string" || !sonuc.token) throw new Error("Oturum tokenı alınamadı.");
        if (!sonuc.kullanici || !["yonetici", "kullanici"].includes(sonuc.kullanici.rol)) throw new Error("Kullanıcı rolü alınamadı.");
        oturumKullanici = sonuc.kullanici;
        oturumToken = sonuc.token; // Başarılı girişten sonra tokenı saklar.
        oturumBilgisiGoster();
        form.reset();
        kimlikMesaj.textContent = "";
        document.getElementById("kimlik-ekrani").hidden = true;
        document.querySelector(".uygulama").hidden = false;
        sayfaGoster("genel");
        await Promise.all([demirbaslariGetir(), personelleriGetir()]);
    } catch (hata) {
        kimlikMesaj.textContent = hata.message;
    } finally {
        butonlar.forEach(b => b.disabled = false);
    }
}
girisFormu.addEventListener("submit", event => kimlikGonder(event, false));
kayitFormu.addEventListener("submit", event => kimlikGonder(event, true));

/* ROL BİLGİSİ VE OTURUM YÖNETİMİ */
function yoneticiMi() {
    return oturumKullanici?.rol === "yonetici"; // Arayüz yetkisini belirler.
}
function oturumBilgisiGoster() {
    document.getElementById("oturum-ad").textContent = oturumKullanici.kullanici_adi;
    document.getElementById("oturum-rol").textContent = yoneticiMi() ? "Yönetici" : "Normal Kullanıcı";
    document.getElementById("demirbas-ekle-btn").hidden = !yoneticiMi();
    document.getElementById("personel-ekle-btn").hidden = !yoneticiMi();
}
document.getElementById("cikis-btn").addEventListener("click", () => {
    oturumToken = null; // Bellekteki JWT'yi temizler.
    oturumKullanici = null;
    location.reload(); // Eski verileri temizleyerek giriş ekranına döner.
});

// Arama ve durum filtresi: mevcut tablo satırlarını silmeden görünürlüğünü değiştirir.
function listeFiltresiKur(ad, tabloId, aramaSutunlari, durumSutunu) {
    const tablo = document.getElementById(tabloId);
    const arama = document.getElementById(ad + "-arama");
    const filtre = document.getElementById(ad + "-filtre");
    const sonuc = document.getElementById(ad + "-sonuc");
    const normal = metin => metin.trim().toLocaleLowerCase("tr-TR");
    const onceki = document.getElementById(ad + "-onceki");
    const sonraki = document.getElementById(ad + "-sonraki");
    const sayfaBilgisi = document.getElementById(ad + "-sayfa");
    const sayfaBoyutu = 10; // Bir sayfada en fazla 10 kayıt gösterilir.
    let sayfa = 1; // Her listenin sayfa numarası bağımsızdır.
    function uygula() {
        const eslesenSatirlar = [];
        for (const satir of tablo.rows) {
            // Boş liste mesajlarını veri satırı olarak sayma.
            if (satir.cells.length <= durumSutunu) continue;
            const eslesen = aramaSutunlari.some(i => normal(satir.cells[i].textContent).includes(normal(arama.value)));
            const durum = ad === "zimmet" ? (satir.cells[4].textContent.trim() === "—" ? "İade Edilmeyen" : "İade Edilen") : satir.cells[durumSutunu].textContent.trim();
            satir.hidden = true; // Önce tüm veri satırlarını gizle.
            if (eslesen && (!filtre.value || durum === filtre.value)) eslesenSatirlar.push(satir);
        }
        const sayi = eslesenSatirlar.length;
        const toplamSayfa = Math.max(1, Math.ceil(sayi / sayfaBoyutu));
        sayfa = Math.max(1, Math.min(sayfa, toplamSayfa)); // Silme sonrası geçerli sayfada kal.
        const baslangic = (sayfa - 1) * sayfaBoyutu;
        eslesenSatirlar.slice(baslangic, baslangic + sayfaBoyutu).forEach(satir => { satir.hidden = false; });
        sonuc.textContent = sayi ? `${sayi} kayıt` : "Eşleşen kayıt yok.";
        sayfaBilgisi.textContent = sayi ? `${sayfa} / ${toplamSayfa} sayfa · ${baslangic + 1}–${Math.min(baslangic + sayfaBoyutu, sayi)} / ${sayi} kayıt` : "0 kayıt";
        onceki.disabled = sayfa <= 1;
        sonraki.disabled = sayfa >= toplamSayfa;
    }
    // Arama veya filtre değişince ilk sayfaya dön.
    function filtreDegisti() { sayfa = 1; uygula(); }
    arama.addEventListener("input", filtreDegisti);
    filtre.addEventListener("change", filtreDegisti);
    onceki.addEventListener("click", () => { sayfa--; uygula(); });
    sonraki.addEventListener("click", () => { sayfa++; uygula(); });
    // API tabloyu yenilediğinde mevcut filtreyi yeniden uygula.
    new MutationObserver(uygula).observe(tablo, {childList: true, subtree: true});
    uygula();
}
listeFiltresiKur("demirbas", "demirbas-tablosu", [1, 2], 3);
listeFiltresiKur("personel", "personel-tablo", [1, 2], 4);
listeFiltresiKur("zimmet", "zimmet-tablo", [1, 2], 5);

// Seçilen demirbaşın güncel bilgilerini mevcut detay API'sinden alır.
async function demirbasDetayGoster(id) {
    const istekNo = ++detayIstekNo;
    try {
        const cevap = await yetkiliFetch(`/api/demirbaslar/${id}`);
        const urun = await cevap.json();
        if (istekNo !== detayIstekNo) return; // Kullanıcı başka ekrana geçtiyse yanıtı kullanma.
        if (!cevap.ok) throw new Error(urun.mesaj || "Demirbaş bilgileri alınamadı.");
        document.getElementById("detay-id").textContent = urun.id;
        document.getElementById("detay-ad").textContent = urun.ad;
        document.getElementById("detay-kod").textContent = urun.demirbas_kodu || "—";
        document.getElementById("detay-durum").textContent = urun.durum;
        sayfaGoster("detay"); // Listeyi gizler, detay ekranını açar.
        document.getElementById("demirbas-detay-bolumu").scrollIntoView({block: "start"});
    } catch (hata) {
        if (istekNo === detayIstekNo) bildirimGoster(hata.message, "hata");
    }
}
document.getElementById("detay-geri").addEventListener("click", () => {
    sayfaGoster("demirbaslar"); // Mevcut arama, filtre ve sayfa bilgilerini korur.
});




