
-- Projenin veritabanını seçer.
USE demirbas_zimmet;

-- Zimmet kayıtlarını tutan tabloyu oluşturur.
CREATE TABLE IF NOT EXISTS zimmetler (
    id INT AUTO_INCREMENT PRIMARY KEY,
    demirbas_id INT NOT NULL,
    personel_id INT NOT NULL,
    zimmet_tarihi DATE NOT NULL,
    iade_tarihi DATE DEFAULT NULL,
    durum VARCHAR(20) NOT NULL DEFAULT 'Aktif',

    -- Demirbaş tablosuyla ilişki kurar.
    FOREIGN KEY (demirbas_id) REFERENCES demirbaslar(id),

    -- Personel tablosuyla ilişki kurar.
    FOREIGN KEY (personel_id) REFERENCES personeller(id)
);
