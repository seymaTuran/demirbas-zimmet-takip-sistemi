# Demirbaş (Envanter) Zimmet Takip Sistemi

## Proje Hakkında

Bu proje, BMB315 Web Programlama dersi kapsamında geliştirilen
bir dönem projesidir.

Sistem; personel, demirbaş, birim ve zimmet kayıtlarının
yönetilmesini, demirbaşların personele atanmasını ve iade
işlemlerinin takip edilmesini amaçlamaktadır.

## Proje Özellikleri

- Kullanıcı kayıt ve giriş işlemleri
- Yönetici ve normal kullanıcı yetkilendirmesi
- Personel ve birim yönetimi
- Demirbaş ekleme, düzenleme, silme ve detay görüntüleme
- Zimmet verme, düzenleme ve iade işlemleri
- Ürün stok özeti
- Arama, filtreleme ve sayfalama
- Responsive arayüz tasarımı
- Web scraping ile başlangıç verilerinin aktarılması
- Otomatik API testleri

## Kullanılan Teknolojiler

- HTML5
- CSS3
- Vanilla JavaScript
- Node.js
- Express.js
- MySQL ve mysql2
- JWT
- bcrypt
- dotenv
- Cheerio
- robots-parser
- Jest ve Supertest
- Git

## Kurulum ve Çalıştırma

### 1. Gereksinimler

- Node.js (22.19.0 veya üzeri)
- npm
- MySQL 8.0
- MySQL Workbench

### 2. Veritabanı Kurulumu

MySQL Workbench üzerinden `database/demirbas_zimmet.sql`
dosyası açılarak çalıştırılır.

Bu dosya aşağıdaki beş tabloyu ve tablolar arasındaki
Foreign Key ilişkilerini oluşturur:

- birimler
- personeller
- demirbaslar
- kullanicilar
- zimmetler

### 3. Bağımlılıkların Yüklenmesi

Proje ana klasöründe terminal açılır ve aşağıdaki
komutlar çalıştırılır:

```bash
cd backend
npm install
```

Windows PowerShell üzerinde npm komutu engellenirse
`npm.cmd install` kullanılabilir.

### 4. Ortam Değişkenlerinin Ayarlanması

Backend klasöründe `.env` isimli bir dosya oluşturulur.

```env
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=MYSQL_SIFRENIZ
DB_NAME=demirbas_zimmet
JWT_SECRET=KENDI_GUVENLI_GIZLI_ANAHTARINIZ
```

DB_USER ve DB_PASSWORD alanları yerel MySQL bağlantı
bilgilerine göre düzenlenmelidir.

JWT_SECRET alanına güçlü ve rastgele oluşturulmuş
bir gizli anahtar yazılmalıdır.

Güvenlik nedeniyle gerçek .env dosyası Git deposuna
ve teslim dosyasına dahil edilmemiştir.

### 5. Uygulamanın Başlatılması

Backend klasöründe aşağıdaki komut çalıştırılır:

```bash
node server.js
```

Uygulamaya tarayıcı üzerinden aşağıdaki adresten erişilir:

http://localhost:3000

## Kullanıcı Rolleri

### Yönetici

- Genel bakış ekranını görüntüleyebilir.
- Demirbaş kayıtlarını yönetebilir.
- Personel kayıtlarını yönetebilir.
- Zimmet verme, düzenleme ve iade işlemlerini yapabilir.

### Normal Kullanıcı

- Genel bakış ekranını görüntüleyebilir.
- Demirbaş ve personel kayıtlarını listeleyebilir.
- Zimmet verme, düzenleme ve iade işlemlerini yapabilir.
- Demirbaş ve personel yönetim işlemlerini yapamaz.

## Örnek Kullanıcı Hesapları

| Kullanıcı Adı | Örnek Şifre | Rol |
|---|---|---|
| testyonetici | Yonetici123! | Yönetici |
| testkullanici | Test12345! | Normal Kullanıcı |

Temiz kurulumda bu hesaplar otomatik olarak oluşturulmaz.
Uygulamanın kayıt ol ekranından yukarıdaki örnek hesaplar
oluşturulmalıdır.

Yeni kayıt olan kullanıcılar varsayılan olarak normal
kullanıcı rolüne sahiptir.

Yönetici hesabını oluşturmak için kayıt işleminden sonra
MySQL Workbench üzerinde aşağıdaki sorgu çalıştırılır:

```sql
USE demirbas_zimmet;

UPDATE kullanicilar
SET rol = 'yonetici'
WHERE kullanici_adi = 'testyonetici';
```

Ardından yönetici hesabıyla giriş yapılır.

Belirtilen şifreler yalnızca yerel test amaçlı örnek
şifrelerdir.

## Web Scraping

Cheerio kütüphanesi kullanılarak örnek e-ticaret
sitesinden dizüstü bilgisayar bilgileri alınmaktadır.

Robots.txt kuralları robots-parser kütüphanesi ile
kontrol edilmektedir.

Başlangıç verilerini MySQL veritabanına aktarmak için
backend klasöründe aşağıdaki komut çalıştırılır:

```bash
node scraper.js
```

Daha önce eklenen ürünlerin tekrar kaydedilmesi
engellenmektedir.

## Otomatik Testler

Jest ve Supertest kullanılarak 7 otomatik API testi
hazırlanmıştır.

Testler; giriş işlemleri, veri doğrulama, kimlik doğrulama,
rol bazlı yetkilendirme, demirbaş listeleme ve bulunamayan
kayıtların kontrolünü kapsamaktadır.

Testleri çalıştırmak için backend klasöründe:

```bash
npm test
```

Windows PowerShell için:

```bash
npm.cmd test
```

Son gerçekleştirilen testlerde 7 testin tamamı
başarıyla sonuçlanmıştır.

## Ekran Görüntüleri

### 1. Giriş Ekranı

![Giriş Ekranı](screenshots/giris.png)

### 2. Genel Bakış Ekranı

![Genel Bakış](screenshots/genel-bakis.png)

### 3. Demirbaş Yönetimi

![Demirbaş Yönetimi](screenshots/demirbaslar.png)

### 4. Personel Yönetimi

![Personel Yönetimi](screenshots/personeller.png)

### 5. Zimmet İşlemleri

![Zimmet İşlemleri](screenshots/zimmetler.png)

## Yapay Zekâ Kullanım Beyanı

Projenin geliştirilmesi sırasında ChatGPT aracından
destek alınmıştır.

Yapay zekâ; proje planlaması, kod örneklerinin oluşturulması,
veritabanı tasarımı, arayüz geliştirme, hata tespiti,
hataların giderilmesi, testlerin hazırlanması ve
dokümantasyon süreçlerinde kullanılmıştır.

Oluşturulan kodlar proje gereksinimlerine göre düzenlenmiş,
uygulamaya entegre edilmiş ve gerçekleştirilen testlerle
kontrol edilmiştir.
