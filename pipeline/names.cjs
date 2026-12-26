// Nama ringkas yang dikenal orang, supaya pencarian "indomie" pun ketemu. Format: KODE|Nama|kata kunci
const T = `BBCA|Bank Central Asia|bca
BBRI|Bank Rakyat Indonesia|bri
BMRI|Bank Mandiri|livin
BBNI|Bank Negara Indonesia|bni
BRIS|Bank Syariah Indonesia|bsi
BBTN|Bank Tabungan Negara|btn kpr
BNGA|Bank CIMB Niaga|
BDMN|Bank Danamon|
NISP|OCBC Indonesia|
PNBN|Bank Panin|
BJBR|Bank BJB|jabar
BJTM|Bank Jatim|
ARTO|Bank Jago|gopay
BBYB|Bank Neo Commerce|
BTPS|BTPN Syariah|
MEGA|Bank Mega|
BNLI|Bank Permata|
BBKP|KB Bank|bukopin
BFIN|BFI Finance|
SRTG|Saratoga Investama|
PNLF|Panin Financial|
ADRO|Alamtri Resources|adaro
AADI|Adaro Andalan|batu bara
PTBA|Bukit Asam|batu bara
ITMG|Indo Tambangraya|batu bara
HRUM|Harum Energy|nikel
INDY|Indika Energy|
BUMI|Bumi Resources|bakrie batu bara
MEDC|Medco Energi|minyak
PGAS|Perusahaan Gas Negara|pgn
AKRA|AKR Corporindo|bbm
ELSA|Elnusa|minyak
ENRG|Energi Mega Persada|minyak
DOID|BUMA Internasional|delta dunia
BSSR|Baramulti Suksessarana|batu bara
GEMS|Golden Energy Mines|batu bara
RAJA|Rukun Raharja|gas
PTRO|Petrosea|
DEWA|Darma Henwa|
TOBA|TBS Energi Utama|
CUAN|Petrindo Jaya Kreasi|
ESSA|ESSA Industries|amonia
ANTM|Aneka Tambang|antam emas
INCO|Vale Indonesia|nikel
MDKA|Merdeka Copper Gold|emas
TINS|Timah|
MBMA|Merdeka Battery|nikel
NCKL|Trimegah Bangun Persada|nikel harita
AMMN|Amman Mineral|tembaga emas
BRMS|Bumi Resources Minerals|emas
PSAB|J Resources|emas
ARCI|Archi Indonesia|emas
SMGR|Semen Indonesia|
INTP|Indocement|tiga roda
INKP|Indah Kiat|kertas
TKIM|Tjiwi Kimia|kertas
BRPT|Barito Pacific|
TPIA|Chandra Asri|
AVIA|Avia Avian|avian cat
MARK|Mark Dynamics|sarung tangan
KRAS|Krakatau Steel|baja
SMBR|Semen Baturaja|
UNVR|Unilever Indonesia|sabun rinso
ICBP|Indofood CBP|indomie
INDF|Indofood Sukses Makmur|bogasari
MYOR|Mayora Indah|kopiko
CPIN|Charoen Pokphand|ayam
JPFA|Japfa Comfeed|ayam
AMRT|Alfamart|
MIDI|Alfamidi|
GGRM|Gudang Garam|rokok
HMSP|Sampoerna|rokok
WIIM|Wismilak|rokok
ULTJ|Ultrajaya|susu
CLEO|Cleo Sariguna|air minum
ROTI|Sari Roti|
AALI|Astra Agro Lestari|sawit
LSIP|London Sumatra|sawit
DSNG|Dharma Satya Nusantara|sawit
TAPG|Triputra Agro|sawit
SSMS|Sawit Sumbermas|
TBLA|Tunas Baru Lampung|sawit gula
GOOD|Garudafood|kacang garuda
CMRY|Cimory|susu
MAIN|Malindo Feedmill|ayam
ACES|Aspirasi Hidup (AZKO)|ace hardware
MAPI|Mitra Adiperkasa|starbucks zara
MAPA|MAP Aktif|sepatu
ERAA|Erajaya|hp ibox
LPPF|Matahari|
SCMA|Surya Citra Media|sctv vidio
MNCN|Media Nusantara Citra|rcti
AUTO|Astra Otoparts|
SMSM|Selamat Sempurna|filter
GJTL|Gajah Tunggal|ban
MSIN|MNC Digital|
FILM|MD Entertainment|film
RALS|Ramayana|
KLBF|Kalbe Farma|promag
SIDO|Sido Muncul|tolak angin
MIKA|Mitra Keluarga|rumah sakit
HEAL|Hermina|rumah sakit
SILO|Siloam|rumah sakit
PRDA|Prodia|lab
TSPC|Tempo Scan|bodrex
KAEF|Kimia Farma|
BSDE|Bumi Serpong Damai|bsd
CTRA|Ciputra|
PWON|Pakuwon Jati|mall
SMRA|Summarecon|
ASRI|Alam Sutera|
LPKR|Lippo Karawaci|
DMAS|Puradelta Lestari|deltamas
BKSL|Sentul City|
PANI|Pantai Indah Kapuk Dua|pik
GOTO|GoTo Gojek Tokopedia|
BUKA|Bukalapak|
EMTK|Elang Mahkota Teknologi|emtek
BELI|Blibli|
MTDL|Metrodata|
DCII|DCI Indonesia|data center
WIFI|Solusi Sinergi Digital|surge
TLKM|Telkom Indonesia|telkomsel
ISAT|Indosat|
EXCL|XLSmart|xl axiata
TOWR|Sarana Menara|menara
TBIG|Tower Bersama|menara
MTEL|Mitratel|menara
JSMR|Jasa Marga|tol
PGEO|Pertamina Geothermal|panas bumi
BREN|Barito Renewables|panas bumi
POWR|Cikarang Listrindo|listrik
PTPP|PP|konstruksi
ADHI|Adhi Karya|konstruksi
SSIA|Surya Semesta|
ASII|Astra International|toyota honda
UNTR|United Tractors|alat berat
HEXA|Hexindo|alat berat
IMPC|Impack Pratama|
ARNA|Arwana Citramulia|keramik
SCCO|Sucaco|kabel
BIRD|Blue Bird|taksi
ASSA|Adi Sarana Armada|anteraja
SMDR|Samudera Indonesia|kapal
TMAS|Temas|kapal
GIAA|Garuda Indonesia|pesawat
IPCC|Indonesia Kendaraan Terminal|
AAPL|Apple|iphone
MSFT|Microsoft|windows
NVDA|Nvidia|chip ai
GOOGL|Alphabet (Google)|youtube
AMZN|Amazon|
META|Meta|facebook instagram whatsapp
TSLA|Tesla|mobil listrik
AVGO|Broadcom|chip
AMD|AMD|chip
TSM|TSMC|chip taiwan
NFLX|Netflix|
JPM|JPMorgan Chase|bank
V|Visa|
MA|Mastercard|
BRK-B|Berkshire Hathaway|warren buffett
KO|Coca-Cola|
PEP|PepsiCo|
MCD|McDonald's|
SBUX|Starbucks|
NKE|Nike|sepatu
COST|Costco|
WMT|Walmart|
DIS|Disney|
PG|Procter & Gamble|
JNJ|Johnson & Johnson|
LLY|Eli Lilly|obat
UNH|UnitedHealth|
XOM|ExxonMobil|minyak
CVX|Chevron|minyak
CAT|Caterpillar|alat berat
BA|Boeing|pesawat
UBER|Uber|
PLTR|Palantir|ai
COIN|Coinbase|kripto
INTC|Intel|chip
ORCL|Oracle|cloud database
ADBE|Adobe|photoshop
CRM|Salesforce|software
CSCO|Cisco|jaringan
QCOM|Qualcomm|chip hp snapdragon
TXN|Texas Instruments|chip
AMAT|Applied Materials|mesin chip
MU|Micron|chip memori
LRCX|Lam Research|mesin chip
KLAC|KLA|mesin chip
ASML|ASML|mesin chip litografi belanda
ARM|Arm Holdings|chip
MRVL|Marvell|chip
IBM|IBM|
NOW|ServiceNow|software
INTU|Intuit|software pajak
SNOW|Snowflake|data cloud
CRWD|CrowdStrike|keamanan siber
PANW|Palo Alto Networks|keamanan siber
NET|Cloudflare|internet
DDOG|Datadog|software
SHOP|Shopify|toko online
APP|AppLovin|iklan
DELL|Dell|laptop server ai
SMCI|Super Micro Computer|server ai
ANET|Arista Networks|jaringan
MSTR|Strategy (MicroStrategy)|bitcoin kripto
SPOT|Spotify|musik
BABA|Alibaba|china e-commerce
PDD|PDD (Temu)|china e-commerce
SE|Sea Limited|shopee garena
GRAB|Grab|ojek online
BKNG|Booking Holdings|hotel agoda
ABNB|Airbnb|penginapan
MAR|Marriott|hotel
HD|Home Depot|bahan bangunan
LOW|Lowe's|bahan bangunan
TGT|Target|supermarket
TJX|TJX|ritel
LULU|Lululemon|pakaian
CMG|Chipotle|restoran
F|Ford|mobil
GM|General Motors|mobil
RIVN|Rivian|mobil listrik
PM|Philip Morris|rokok
MO|Altria|rokok marlboro
MDLZ|Mondelez|oreo
KHC|Kraft Heinz|makanan
CL|Colgate-Palmolive|pasta gigi
RBLX|Roblox|game
BAC|Bank of America|bank
WFC|Wells Fargo|bank
C|Citigroup|bank
GS|Goldman Sachs|bank investasi
MS|Morgan Stanley|bank investasi
AXP|American Express|kartu kredit
BLK|BlackRock|manajer aset ishares
SCHW|Charles Schwab|broker
SPGI|S&P Global|
PYPL|PayPal|pembayaran
HOOD|Robinhood|broker kripto
SOFI|SoFi|bank digital
ABBV|AbbVie|obat
MRK|Merck|obat
PFE|Pfizer|obat vaksin
AMGN|Amgen|obat biotek
TMO|Thermo Fisher|alat lab
ABT|Abbott|alat kesehatan
ISRG|Intuitive Surgical|robot bedah
GILD|Gilead|obat
VRTX|Vertex Pharma|obat biotek
BMY|Bristol Myers Squibb|obat
NVO|Novo Nordisk|ozempic obat
MRNA|Moderna|vaksin
CVS|CVS Health|apotek
GE|GE Aerospace|mesin pesawat
GEV|GE Vernova|turbin listrik
HON|Honeywell|
RTX|RTX (Raytheon)|pertahanan
LMT|Lockheed Martin|pertahanan pesawat tempur
NOC|Northrop Grumman|pertahanan
DE|Deere|traktor alat berat
ETN|Eaton|listrik
UNP|Union Pacific|kereta
UPS|UPS|kurir logistik
FDX|FedEx|kurir logistik
DAL|Delta Air Lines|maskapai
COP|ConocoPhillips|minyak
EOG|EOG Resources|minyak
OXY|Occidental Petroleum|minyak
SLB|SLB (Schlumberger)|jasa minyak
PSX|Phillips 66|kilang minyak
LIN|Linde|gas industri
FCX|Freeport-McMoRan|tembaga freeport
NEM|Newmont|tambang emas
NUE|Nucor|baja
ALB|Albemarle|litium
NEE|NextEra Energy|listrik
DUK|Duke Energy|listrik
SO|Southern Company|listrik
CEG|Constellation Energy|nuklir listrik
VST|Vistra|listrik
T|AT&T|telko
VZ|Verizon|telko
TMUS|T-Mobile US|telko
AMT|American Tower|menara reit
PLD|Prologis|gudang reit
EQIX|Equinix|data center reit
O|Realty Income|reit
SPG|Simon Property|mal reit`;
exports.N = Object.fromEntries(T.split('\n').map((l) => { const [s, n, k] = l.split('|'); return [s, { n, k }]; }));
exports.US = {
  Teknologi: 'AAPL MSFT NVDA GOOGL META AVGO AMD TSM PLTR INTC ORCL ADBE CRM CSCO QCOM TXN AMAT MU LRCX KLAC ASML ARM MRVL IBM NOW INTU SNOW CRWD PANW NET DDOG SHOP APP DELL SMCI ANET MSTR',
  Konsumen: 'AMZN TSLA NFLX KO PEP MCD SBUX NKE COST WMT DIS PG UBER SPOT BABA PDD SE GRAB BKNG ABNB MAR HD LOW TGT TJX LULU CMG F GM RIVN PM MO MDLZ KHC CL RBLX',
  Keuangan: 'JPM V MA BRK-B COIN BAC WFC C GS MS AXP BLK SCHW SPGI PYPL HOOD SOFI',
  Kesehatan: 'JNJ LLY UNH ABBV MRK PFE AMGN TMO ABT ISRG GILD VRTX BMY NVO MRNA CVS',
  Industri: 'CAT BA GE GEV HON RTX LMT NOC DE ETN UNP UPS FDX DAL',
  Energi: 'XOM CVX COP EOG OXY SLB PSX',
  'Bahan baku': 'LIN FCX NEM NUE ALB',
  'Utilitas & telko': 'NEE DUK SO CEG VST T VZ TMUS',
  'Real estat': 'AMT PLD EQIX O SPG',
};
// Berita saham AS diambil tiap jalan untuk yang paling dicari; sisanya bergiliran supaya jumlah permintaannya tetap
exports.UTAMA = 'AAPL MSFT NVDA GOOGL META AVGO AMD TSM PLTR INTC AMZN TSLA NFLX KO PEP MCD SBUX NKE COST WMT DIS PG UBER JPM V MA BRK-B COIN JNJ LLY UNH XOM CVX CAT BA'.split(' ');
