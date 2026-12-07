// Per attivare l'aggiunta diretta al carrello Amazon su un componente,
// inserisci in `asin` il codice di 10 caratteri presente nell'URL Amazon.it dopo `/dp/` (es. "B0CHX2F5QT").
window.HARDWARE_CATALOG = {
  CPU: [
    // AMD AM4 (DDR4)
    { name: "AMD Ryzen 5 3600", socket: "AM4", ram: "DDR4", price: 85, spec: "6C/12T • AM4", asin: "" },
    { name: "AMD Ryzen 5 5500", socket: "AM4", ram: "DDR4", price: 90, spec: "6C/12T • AM4", asin: "" },
    { name: "AMD Ryzen 5 5600", socket: "AM4", ram: "DDR4", price: 115, spec: "6C/12T • AM4", asin: "" },
    { name: "AMD Ryzen 5 5600X", socket: "AM4", ram: "DDR4", price: 130, spec: "6C/12T • AM4", asin: "" },
    { name: "AMD Ryzen 5 5600G", socket: "AM4", ram: "DDR4", price: 125, spec: "6C/12T • GPU integrata • AM4", asin: "" },
    { name: "AMD Ryzen 7 5700X", socket: "AM4", ram: "DDR4", price: 165, spec: "8C/16T • AM4", asin: "" },
    { name: "AMD Ryzen 7 5700X3D", socket: "AM4", ram: "DDR4", price: 215, spec: "8C/16T • 3D V-Cache • AM4", asin: "" },
    { name: "AMD Ryzen 7 5800X", socket: "AM4", ram: "DDR4", price: 185, spec: "8C/16T • AM4", asin: "" },
    { name: "AMD Ryzen 7 5800X3D", socket: "AM4", ram: "DDR4", price: 310, spec: "8C/16T • 3D V-Cache • AM4", asin: "" },
    { name: "AMD Ryzen 9 5900X", socket: "AM4", ram: "DDR4", price: 260, spec: "12C/24T • AM4", asin: "" },
    { name: "AMD Ryzen 9 5950X", socket: "AM4", ram: "DDR4", price: 340, spec: "16C/32T • AM4", asin: "" },

    // AMD AM5 (DDR5)
    { name: "AMD Ryzen 5 7500F", socket: "AM5", ram: "DDR5", price: 165, spec: "6C/12T • AM5", asin: "" },
    { name: "AMD Ryzen 5 7600", socket: "AM5", ram: "DDR5", price: 195, spec: "6C/12T • AM5", asin: "" },
    { name: "AMD Ryzen 5 7600X", socket: "AM5", ram: "DDR5", price: 210, spec: "6C/12T • AM5", asin: "" },
    { name: "AMD Ryzen 7 7700", socket: "AM5", ram: "DDR5", price: 275, spec: "8C/16T • AM5", asin: "" },
    { name: "AMD Ryzen 7 7700X", socket: "AM5", ram: "DDR5", price: 295, spec: "8C/16T • AM5", asin: "" },
    { name: "AMD Ryzen 7 7800X3D", socket: "AM5", ram: "DDR5", price: 390, spec: "8C/16T • 3D V-Cache • AM5", asin: "" },
    { name: "AMD Ryzen 9 7900X", socket: "AM5", ram: "DDR5", price: 380, spec: "12C/24T • AM5", asin: "" },
    { name: "AMD Ryzen 9 7950X3D", socket: "AM5", ram: "DDR5", price: 590, spec: "16C/32T • 3D V-Cache • AM5", asin: "" },
    { name: "AMD Ryzen 5 9600X", socket: "AM5", ram: "DDR5", price: 255, spec: "6C/12T • Zen 5 • AM5", asin: "" },
    { name: "AMD Ryzen 7 9700X", socket: "AM5", ram: "DDR5", price: 340, spec: "8C/16T • Zen 5 • AM5", asin: "" },
    { name: "AMD Ryzen 7 9800X3D", socket: "AM5", ram: "DDR5", price: 495, spec: "8C/16T • 3D V-Cache Zen 5 • AM5", asin: "" },
    { name: "AMD Ryzen 9 9900X", socket: "AM5", ram: "DDR5", price: 440, spec: "12C/24T • Zen 5 • AM5", asin: "" },
    { name: "AMD Ryzen 9 9950X", socket: "AM5", ram: "DDR5", price: 620, spec: "16C/32T • Zen 5 • AM5", asin: "" },

    // Intel LGA 1700 (DDR4 o DDR5 in base alla scheda madre)
    { name: "Intel Core i3-12100F", socket: "LGA1700", ram: "DDR4/DDR5", price: 85, spec: "4C/8T • LGA 1700", asin: "" },
    { name: "Intel Core i5-12400F", socket: "LGA1700", ram: "DDR4/DDR5", price: 115, spec: "6C/12T • LGA 1700", asin: "" },
    { name: "Intel Core i5-12600KF", socket: "LGA1700", ram: "DDR4/DDR5", price: 165, spec: "10C/16T • LGA 1700", asin: "" },
    { name: "Intel Core i5-13400F", socket: "LGA1700", ram: "DDR4/DDR5", price: 155, spec: "10C/16T • LGA 1700", asin: "" },
    { name: "Intel Core i5-13600KF", socket: "LGA1700", ram: "DDR4/DDR5", price: 230, spec: "14C/20T • LGA 1700", asin: "" },
    { name: "Intel Core i7-13700KF", socket: "LGA1700", ram: "DDR4/DDR5", price: 330, spec: "16C/24T • LGA 1700", asin: "" },
    { name: "Intel Core i5-14400F", socket: "LGA1700", ram: "DDR4/DDR5", price: 175, spec: "10C/16T • LGA 1700", asin: "" },
    { name: "Intel Core i5-14600KF", socket: "LGA1700", ram: "DDR4/DDR5", price: 255, spec: "14C/20T • LGA 1700", asin: "" },
    { name: "Intel Core i7-14700KF", socket: "LGA1700", ram: "DDR4/DDR5", price: 375, spec: "20C/28T • LGA 1700", asin: "" },
    { name: "Intel Core i9-14900KF", socket: "LGA1700", ram: "DDR4/DDR5", price: 495, spec: "24C/32T • LGA 1700", asin: "" },

    // Intel LGA 1851 (DDR5)
    { name: "Intel Core Ultra 5 245K", socket: "LGA1851", ram: "DDR5", price: 310, spec: "14C/14T • LGA 1851", asin: "" },
    { name: "Intel Core Ultra 7 265K", socket: "LGA1851", ram: "DDR5", price: 410, spec: "20C/20T • LGA 1851", asin: "" },
    { name: "Intel Core Ultra 9 285K", socket: "LGA1851", ram: "DDR5", price: 610, spec: "24C/24T • LGA 1851", asin: "" }
  ],

  MOBO: [
    // AM4
    { name: "MSI B550M PRO-VDH WIFI", socket: "AM4", ram: "DDR4", price: 105, spec: "Micro-ATX • AM4 • DDR4 • Wi-Fi", asin: "" },
    { name: "ASUS TUF GAMING B550-PLUS WIFI II", socket: "AM4", ram: "DDR4", price: 145, spec: "ATX • AM4 • DDR4 • Wi-Fi 6", asin: "" },
    { name: "Gigabyte B550 AORUS ELITE V2", socket: "AM4", ram: "DDR4", price: 125, spec: "ATX • AM4 • DDR4", asin: "" },
    { name: "ASRock B550M Pro4", socket: "AM4", ram: "DDR4", price: 95, spec: "Micro-ATX • AM4 • DDR4", asin: "" },

    // AM5
    { name: "MSI PRO B650M-P", socket: "AM5", ram: "DDR5", price: 120, spec: "Micro-ATX • AM5 • DDR5", asin: "" },
    { name: "Gigabyte B650 EAGLE AX", socket: "AM5", ram: "DDR5", price: 155, spec: "ATX • AM5 • DDR5 • Wi-Fi 6E", asin: "" },
    { name: "MSI B650 GAMING PLUS WIFI", socket: "AM5", ram: "DDR5", price: 170, spec: "ATX • AM5 • DDR5 • Wi-Fi 6E", asin: "" },
    { name: "ASUS TUF GAMING B650-PLUS WIFI", socket: "AM5", ram: "DDR5", price: 195, spec: "ATX • AM5 • DDR5 • Wi-Fi 6", asin: "" },
    { name: "MSI MAG B650 TOMAHAWK WIFI", socket: "AM5", ram: "DDR5", price: 210, spec: "ATX • AM5 • DDR5 • Audio/VRM Top", asin: "" },
    { name: "Gigabyte X670 GAMING X AX V2", socket: "AM5", ram: "DDR5", price: 245, spec: "ATX • AM5 • DDR5 • PCIe 5.0", asin: "" },

    // LGA 1700
    { name: "MSI PRO B760M-P DDR4", socket: "LGA1700", ram: "DDR4", price: 105, spec: "Micro-ATX • LGA 1700 • DDR4", asin: "" },
    { name: "ASUS PRIME B760-PLUS D4", socket: "LGA1700", ram: "DDR4", price: 130, spec: "ATX • LGA 1700 • DDR4", asin: "" },
    { name: "MSI B760 GAMING PLUS WIFI (DDR5)", socket: "LGA1700", ram: "DDR5", price: 165, spec: "ATX • LGA 1700 • DDR5 • Wi-Fi", asin: "" },
    { name: "Gigabyte B760 AORUS ELITE AX (DDR5)", socket: "LGA1700", ram: "DDR5", price: 185, spec: "ATX • LGA 1700 • DDR5 • Wi-Fi", asin: "" },
    { name: "MSI MAG Z790 TOMAHAWK WIFI (DDR5)", socket: "LGA1700", ram: "DDR5", price: 240, spec: "ATX • LGA 1700 • DDR5 • Overclock", asin: "" },

    // LGA 1851
    { name: "MSI PRO Z890-P WIFI", socket: "LGA1851", ram: "DDR5", price: 235, spec: "ATX • LGA 1851 • DDR5 • Wi-Fi 7", asin: "" },
    { name: "ASUS TUF GAMING Z890-PLUS WIFI", socket: "LGA1851", ram: "DDR5", price: 285, spec: "ATX • LGA 1851 • DDR5 • Wi-Fi 7", asin: "" },
    { name: "Gigabyte Z890 AORUS ELITE WIFI7", socket: "LGA1851", ram: "DDR5", price: 295, spec: "ATX • LGA 1851 • DDR5 • Wi-Fi 7", asin: "" }
  ],

  RAM: [
    // DDR4
    { name: "Corsair Vengeance LPX 16GB (2x8GB) DDR4 3200MHz CL16", ram: "DDR4", price: 42, spec: "16GB • DDR4 3200MHz", asin: "" },
    { name: "Kingston FURY Beast 16GB (2x8GB) DDR4 3200MHz CL16", ram: "DDR4", price: 44, spec: "16GB • DDR4 3200MHz", asin: "" },
    { name: "Corsair Vengeance LPX 32GB (2x16GB) DDR4 3200MHz CL16", ram: "DDR4", price: 68, spec: "32GB • DDR4 3200MHz", asin: "" },
    { name: "G.Skill Ripjaws V 32GB (2x16GB) DDR4 3600MHz CL18", ram: "DDR4", price: 74, spec: "32GB • DDR4 3600MHz", asin: "" },

    // DDR5
    { name: "Crucial Pro 32GB (2x16GB) DDR5 5600MHz", ram: "DDR5", price: 95, spec: "32GB • DDR5 5600MHz", asin: "" },
    { name: "Corsair Vengeance 32GB (2x16GB) DDR5 6000MHz CL30", ram: "DDR5", price: 118, spec: "32GB • DDR5 6000MHz CL30 • EXPO/XMP", asin: "" },
    { name: "G.Skill Flare X5 32GB (2x16GB) DDR5 6000MHz CL30", ram: "DDR5", price: 115, spec: "32GB • DDR5 6000MHz CL30 • AMD EXPO", asin: "" },
    { name: "Kingston FURY Beast 32GB (2x16GB) DDR5 6000MHz CL30", ram: "DDR5", price: 120, spec: "32GB • DDR5 6000MHz CL30", asin: "" },
    { name: "Corsair Vengeance 64GB (2x32GB) DDR5 6000MHz CL30", ram: "DDR5", price: 225, spec: "64GB • DDR5 6000MHz CL30", asin: "" }
  ],

  GPU: [
    { name: "AMD Radeon RX 6600 8GB", price: 210, spec: "8GB GDDR6 • 1080p Base", asin: "" },
    { name: "AMD Radeon RX 7600 8GB", price: 275, spec: "8GB GDDR6 • 1080p Alto", asin: "" },
    { name: "NVIDIA GeForce RTX 4060 8GB", price: 310, spec: "8GB GDDR6 • DLSS 3 • 1080p", asin: "" },
    { name: "NVIDIA GeForce RTX 4060 Ti 16GB", price: 445, spec: "16GB GDDR6 • 1080p/1440p", asin: "" },
    { name: "AMD Radeon RX 7700 XT 12GB", price: 425, spec: "12GB GDDR6 • 1440p Ottima", asin: "" },
    { name: "AMD Radeon RX 7800 XT 16GB", price: 510, spec: "16GB GDDR6 • 1440p Top", asin: "" },
    { name: "NVIDIA GeForce RTX 4070 SUPER 12GB", price: 630, spec: "12GB GDDR6X • 1440p Ray Tracing", asin: "" },
    { name: "NVIDIA GeForce RTX 4070 Ti SUPER 16GB", price: 840, spec: "16GB GDDR6X • 1440p/4K", asin: "" },
    { name: "AMD Radeon RX 7900 XT 20GB", price: 730, spec: "20GB GDDR6 • 1440p/4K", asin: "" },
    { name: "NVIDIA GeForce RTX 5070 12GB", price: 650, spec: "12GB GDDR7 • Nuova Gen 1440p", asin: "" },
    { name: "NVIDIA GeForce RTX 5070 Ti 16GB", price: 890, spec: "16GB GDDR7 • 1440p/4K", asin: "" },
    { name: "AMD Radeon RX 9070 XT 16GB", price: 690, spec: "16GB GDDR6 • RDNA 4 • 1440p/4K", asin: "" }
  ],

  SSD: [
    { name: "Kingston NV3 1TB NVMe PCIe 4.0", price: 62, spec: "1TB • M.2 NVMe PCIe 4.0", asin: "" },
    { name: "WD_BLACK SN770 1TB NVMe PCIe 4.0", price: 75, spec: "1TB • M.2 NVMe • 5150 MB/s", asin: "" },
    { name: "Samsung 990 EVO Plus 1TB NVMe", price: 85, spec: "1TB • M.2 NVMe • Affidabile", asin: "" },
    { name: "WD_BLACK SN850X 2TB NVMe PCIe 4.0", price: 148, spec: "2TB • M.2 NVMe • 7300 MB/s", asin: "" },
    { name: "Samsung 990 PRO 2TB NVMe PCIe 4.0", price: 165, spec: "2TB • M.2 NVMe • Top Prestazioni", asin: "" },
    { name: "Crucial P3 Plus 2TB NVMe PCIe 4.0", price: 118, spec: "2TB • M.2 NVMe • Buon prezzo", asin: "" }
  ],

  PSU: [
    { name: "MSI MAG A650BN 650W 80+ Bronze", price: 62, spec: "650W • 80+ Bronze", asin: "" },
    { name: "Corsair RM650 650W 80+ Gold Modulare", price: 88, spec: "650W • 80+ Gold • Full Modulare", asin: "" },
    { name: "be quiet! Pure Power 12 M 750W ATX 3.0", price: 112, spec: "750W • 80+ Gold • Silenzioso", asin: "" },
    { name: "Corsair RM750e 750W ATX 3.0 80+ Gold", price: 108, spec: "750W • 80+ Gold • PCIe 5.0", asin: "" },
    { name: "MSI MAG A850GL PCIE5 850W 80+ Gold", price: 118, spec: "850W • 80+ Gold • Full Modulare", asin: "" },
    { name: "Seasonic Focus GX-850 ATX 3.0 850W", price: 145, spec: "850W • 80+ Gold • Top Qualità", asin: "" }
  ],

  CASE: [
    { name: "NZXT H5 Flow (Mesh)", price: 89, spec: "Mid-Tower ATX • Ottimo Airflow", asin: "" },
    { name: "Corsair 4000D Airflow", price: 95, spec: "Mid-Tower ATX • Pulito e spazioso", asin: "" },
    { name: "Lian Li Lancool 216", price: 105, spec: "Mid-Tower ATX • 2 Ventole 160mm", asin: "" },
    { name: "Fractal Design Pop Air", price: 88, spec: "Mid-Tower ATX • Silenzioso", asin: "" },
    { name: "Montech AIR 903 MAX", price: 78, spec: "Mid-Tower ATX • 4 Ventole incluse", asin: "" },
    { name: "Phanteks XT Pro Ultra", price: 79, spec: "Mid-Tower ATX • 4 Ventole 140mm", asin: "" }
  ],

  COOLER: [
    { name: "Thermalright Assassin X 120 Refined SE", price: 22, spec: "Aria 120mm • Ottimo per 65W", asin: "" },
    { name: "Thermalright Peerless Assassin 120 SE", price: 38, spec: "Doppia Torre Aria • Best Buy", asin: "" },
    { name: "Thermalright Phantom Spirit 120 SE", price: 42, spec: "Doppia Torre Aria • Silenzioso", asin: "" },
    { name: "be quiet! Pure Rock 2", price: 39, spec: "Aria 120mm • Molto silenzioso", asin: "" },
    { name: "ARCTIC Liquid Freezer III 240", price: 78, spec: "Liquido AIO 240mm • Top", asin: "" },
    { name: "ARCTIC Liquid Freezer III 360", price: 95, spec: "Liquido AIO 360mm • CPU potenti", asin: "" }
  ]
};