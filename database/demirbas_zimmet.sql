-- Demirbaş Zimmet Takip Sistemi
-- Veritabanı kurulum dosyası

-- Veritabanını oluşturur.
CREATE DATABASE IF NOT EXISTS demirbas_zimmet
CHARACTER SET utf8mb4
COLLATE utf8mb4_0900_ai_ci;

-- Kullanılacak veritabanını seçer.
USE demirbas_zimmet;


-- 1. BİRİMLER TABLOSU
-- Kurumdaki departman ve birimleri saklar.

CREATE TABLE IF NOT EXISTS birimler (
    id INT NOT NULL AUTO_INCREMENT,
    ad VARCHAR(100) NOT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY ad (ad)
) ENGINE=InnoDB
DEFAULT CHARSET=utf8mb4
COLLATE=utf8mb4_0900_ai_ci;


-- 2. PERSONELLER TABLOSU
-- Personel bilgilerini ve bağlı oldukları birimleri saklar.

CREATE TABLE IF NOT EXISTS personeller (
    id INT NOT NULL AUTO_INCREMENT,
    ad_soyad VARCHAR(100) NOT NULL,
    email VARCHAR(150) DEFAULT NULL,
    durum VARCHAR(20) NOT NULL DEFAULT 'Aktif',
    birim_id INT NOT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY email (email),
    KEY fk_personel_birim (birim_id),
    CONSTRAINT fk_personel_birim
        FOREIGN KEY (birim_id) REFERENCES birimler(id)
) ENGINE=InnoDB
DEFAULT CHARSET=utf8mb4
COLLATE=utf8mb4_0900_ai_ci;


-- 3. DEMİRBAŞLAR TABLOSU
-- Fiziksel demirbaşları ve durumlarını saklar.

CREATE TABLE IF NOT EXISTS demirbaslar (
    id INT NOT NULL AUTO_INCREMENT,
    ad VARCHAR(100) NOT NULL,
    durum VARCHAR(20) NOT NULL,
    demirbas_kodu VARCHAR(30) DEFAULT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uq_demirbas_kodu (demirbas_kodu)
) ENGINE=InnoDB
DEFAULT CHARSET=utf8mb4
COLLATE=utf8mb4_0900_ai_ci;


-- 4. KULLANICILAR TABLOSU
-- Kullanıcı hesaplarını, şifre hashlerini ve rollerini saklar.

CREATE TABLE IF NOT EXISTS kullanicilar (
    id INT NOT NULL AUTO_INCREMENT,
    kullanici_adi VARCHAR(50) NOT NULL,
    sifre_hash VARCHAR(255) NOT NULL,
    rol ENUM('yonetici', 'kullanici') NOT NULL
        DEFAULT 'kullanici',
    olusturulma_tarihi TIMESTAMP NULL
        DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY kullanici_adi (kullanici_adi)
) ENGINE=InnoDB
DEFAULT CHARSET=utf8mb4
COLLATE=utf8mb4_0900_ai_ci;


-- 5. ZİMMETLER TABLOSU
-- Demirbaşların personele atanma ve iade bilgilerini saklar.

CREATE TABLE IF NOT EXISTS zimmetler (
    id INT NOT NULL AUTO_INCREMENT,
    demirbas_id INT NOT NULL,
    personel_id INT NOT NULL,
    zimmet_tarihi DATE NOT NULL,
    iade_tarihi DATE DEFAULT NULL,
    durum VARCHAR(20) NOT NULL DEFAULT 'Aktif',
    PRIMARY KEY (id),
    KEY demirbas_id (demirbas_id),
    KEY personel_id (personel_id),
    CONSTRAINT zimmetler_ibfk_1
        FOREIGN KEY (demirbas_id) REFERENCES demirbaslar(id),
    CONSTRAINT zimmetler_ibfk_2
        FOREIGN KEY (personel_id) REFERENCES personeller(id)
) ENGINE=InnoDB
DEFAULT CHARSET=utf8mb4
COLLATE=utf8mb4_0900_ai_ci;