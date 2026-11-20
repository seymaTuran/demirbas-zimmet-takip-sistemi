
USE demirbas_zimmet; -- Projemizin veritabanını seçer.

CREATE TABLE IF NOT EXISTS personeller (
    id INT AUTO_INCREMENT PRIMARY KEY, -- Her personele benzersiz ID verir.
    ad_soyad VARCHAR(100) NOT NULL, -- Personelin adı ve soyadı
    departman VARCHAR(100) NOT NULL, -- Çalıştığı departman
email VARCHAR(150) UNIQUE, -- Personelin e-posta adresi
durum VARCHAR(20) NOT NULL DEFAULT 'Aktif' -- Personelin aktif/pasif durumu

);
