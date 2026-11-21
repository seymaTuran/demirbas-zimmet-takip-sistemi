
USE demirbas_zimmet; -- Projemizin veritabanını seçer.

CREATE TABLE IF NOT EXISTS personeller (
    id INT AUTO_INCREMENT PRIMARY KEY, -- Her personele benzersiz ID verir.
    ad_soyad VARCHAR(100) NOT NULL, -- Personelin adı ve soyadı
    departman VARCHAR(100) NOT NULL, -- Çalıştığı departman
email VARCHAR(150) UNIQUE, -- Personelin e-posta adresi
durum VARCHAR(20) NOT NULL DEFAULT 'Aktif' -- Personelin aktif/pasif durumu

);
-- Sisteme giriş yapacak kullanıcıların bilgilerini saklar.
CREATE TABLE IF NOT EXISTS kullanicilar (
    id INT AUTO_INCREMENT PRIMARY KEY, -- Kullanıcının benzersiz ID'si.
    kullanici_adi VARCHAR(50) NOT NULL UNIQUE, -- Kullanıcı adı.
    sifre_hash VARCHAR(255) NOT NULL, -- bcrypt ile şifrelenmiş parola.
    rol ENUM('yonetici', 'kullanici') NOT NULL DEFAULT 'kullanici', -- Kullanıcı yetkisi.
    olusturulma_tarihi TIMESTAMP DEFAULT CURRENT_TIMESTAMP -- Kayıt tarihi.
);