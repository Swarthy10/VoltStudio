# VoltStudio

VoltStudio bağımsız bir simülasyon projesidir ve Arduino ile resmi bir bağlantısı yoktur. Arduino, Arduino’nun tescilli markasıdır.

Tarayıcıda Arduino skeci düzenlemek ve temel pin davranışlarını görmek için yerel bir simülatör.

## Başlatma

`index.html` dosyasını tarayıcıda açın. Kurulum ve internet bağlantısı gerekmez. Örnek seçip Çalıştır düğmesine basın. Durdur mevcut durumu korur, Sıfırla pinleri ve seri monitörü temizler.

## Desteklenenler

- `setup()`, `loop()`, temel değişkenler, atama ve aritmetik
- `if/else`, `while`, `for`, karşılaştırmalar
- `pinMode`, `digitalWrite`, `digitalRead`, `analogRead`, `analogWrite`, `delay`, `millis`, `map`, `constrain`
- `Serial.begin`, `Serial.print`, `Serial.println`
- D2 için basılınca LOW olan buton, A0 için ayarlanabilir analog giriş

Kart temsildir. Simülatör tam bir Arduino C++ derleyicisi veya elektrik devresi modeli değildir. Kütüphaneler, kesmeler, donanım zamanlaması ve kullanıcı tanımlı fonksiyon çağrıları desteklenmez. Kod değişikliklerini saklamak için metni bir .ino dosyasına kopyalayın.

## Dosyalar

- index.html — arayüz
- style.css — görünüm
- simulator.js — yorumlayıcı
- app.js — simülasyon zamanlaması ve arayüz bağlantıları

## Breadboard görünümü

Sabit bağlantı görünümünde 10 kΩ potansiyometre 5V, A0 ve GND uçlarına bağlıdır. Potansiyometre kaydırıcısı A0 değerini değiştirir. Harici LED, seçilen dijital pin ve 220 Ω direnç üzerinden gösterilir. PWM kullanıldığında LED parlaklığı pin değerine göre değişir. Örneğin Analog giriş skecini seçip LED pinini D9 yapabilirsiniz.

Breadboard çizimi temsili ve sabit bağlantılıdır. Serbest kablo yerleştirme ve elektriksel devre çözümü henüz desteklenmez.

## Düzenlenebilir devre alanı

Bileşen listesinden parçaları sürükleyerek yerleştirin veya tıklayarak ekleyin. Seç aracıyla taşıyın ve Sil ile kaldırın. Kablo aracında iki terminali seçerek bağlantı oluşturun. Seç modunda kabloyu seçip Sil düğmesine basın. Örnek yükle başlangıç devresini geri getirir.

Arduino Uno, breadboard, LED, RGB LED, direnç, potansiyometre, buton, buzzer, kondansatör, LDR ve servo bulunur. Potansiyometre ve LDR değerleri ile buton durumu seçili bileşenin ayarlarından değiştirilir. Kablolar ve breadboard sütunları mantıksal bağlantı sağlar. LED ve RGB LED dijital/PWM sinyallerini gösterir. Buzzer ve servo görsel göstergedir.

Bu sürüm elektriksel akım/gerilim çözümü, gerçek servo zamanlaması veya fiziksel bileşen modeli içermez. Direnç mantıksal bağlantı olarak ele alınır. Servo göstergesi PWM değerini temsil eder. Devre düzeni sayfa yenilendiğinde başlangıç örneğine döner.

Devreyi kaydet düğmesi bileşenleri, kabloları ve kodu JSON dosyasına yazar. Devre aç ile dosya geri yüklenir. Kabloyu kaldırmak için Seç aracıyla seçip Sil düğmesine basın.


## Görünüm ve seçim

Tekerlek devre alanında yakınlaştırır veya uzaklaştırır. + ve − düğmeleri aynı işlemi yapar. Görünümü sıfırla başlangıç görünümüne döner. Orta fare tuşunu basılı tutup sürüklemek görünümü kaydırır.

Seç aracı açıkken boş alanda sürükleyerek dikdörtgen içindeki bileşenleri seçin. Shift ile seçime ekleyebilir veya tek tek seçimden çıkarabilirsiniz. Seçili bileşenleri birlikte taşıyabilir ya da Sil ile kaldırabilirsiniz. Breadboard’u kenarından sürükleyin veya Shift ile seçin.

## Motor ve görüş bileşenleri

Bileşen listesine Arduino Nano, L298N, TB6612FNG, DC motor, DC besleme ve görüş sensörü eklendi. Motor örneği düğmesi Nano, L298N ve sensör içeren bir devre ile ilgili skeci yükler.

Görüş sensörü seçildiğinde hedef algılama durumu ve X değeri ayarlanabilir. DET dijital çıkış, X analog çıkış olarak modellenir. Bu genel bir sensör modelidir ve kamera görüntüsü işleme veya belirli bir sensörün haberleşme protokolünü içermez.

Motor sürücüsünde yön girişleri ve PWM etkinleştirme sinyali motor göstergesini etkiler. VM ve GND bağlantılarını beslemeye bağlayın. TB6612FNG için VCC ve STBY de etkin olmalıdır. Model akım, tork ve ısınma hesabı yapmaz.

## Masa ve tekerlek

Masa ve tekerlek bileşenleri listeden yerleştirilebilir. Masanın kenarını sürüklemek, üzerinde tamamen kalan parçaları da taşır. Tekerleği seçip Bağlı motor listesinden bir DC motor seçin. Motorla birlikte hareket eder ve simülasyondaki motor yönünü ve hızını gösterir. Tekerleği tek başına sürüklemek bağlantısını kaldırır.

Motor örneği masayı ve bağlı tekerleği de içerir. Mekanik çarpışma, sürtünme veya aracın zeminde ilerlemesi henüz simüle edilmez.

## Araç parkuru

Uygulama açıldığında iki DC motor, iki tekerlek, Arduino Nano ve L298N içeren örnek araç çalışır. Araç parkurunda hareket izi görünür. Durdur ile duraklatın, konumu sıfırla ile başlangıca dönün. Araç örneği düğmesi skeci ve bağlantıları yeniden yükler.

Parkur modeli tekerlek hızlarından konum ve yön hesaplar. Kayma, kütle, tork ve gerçek donanım dinamikleri modellenmez.

## Parkur duvarları

Araç parkurunda Duvar çiz aracını seçip fareyi basılı tutarak çizgi çizin. Shift ile yatay veya dikey çizilir. Silgi ile bir duvara tıklayın, Geri al son düzenlemeyi geri çevirir. Düzenleme sırasında araç hareketi duraklar. Sürüş veya Aracı çalıştır ile devam eder.

Duvarlar hareket sırasında çarpışma oluşturur ve Devreyi kaydet dosyasına dahil edilir. Konumu sıfırlamak duvarları korur.

## Hazır setuplar ve zemin düzenleme

Parkur üstündeki Hazır setuplar listesinden kare parkur, mesafe sensörlü kaçınma, temas sensörlü kaçınma, üç sensörlü çizgi izleme veya sumo örneğini yükleyip çalıştırın. Her örnek kodu, bağlantıları ve ilgili zemini yükler.

Durdur sonrasında Devam et, kodun ve aracın kaldığı yerden sürmesini sağlar. Konumu sıfırla yalnızca parkur konumunu başlangıca getirir.

Zemin türünü seçip Zemin boya ile parkura sürükleyin. Fırça boyutunu değiştirebilir, yeni renk ve sensör davranışına sahip zemin türleri oluşturabilirsiniz. Çizgi parkuru ve Sumo ringi hazır zeminlerdir. Rakibi taşı ile sumo rakibinin başlangıç konumunu belirleyin. Geri al zemin ve duvar düzenlemelerini geri çevirir.

HC-SR04, temas sensörü, üçlü çizgi sensörü ve analog IR mesafe sensörü bileşenleri eklendi. Mesafe ölçümü, çizgi yansıtması ve temas basitleştirilmiş simülasyonla hesaplanır. Sensörler parkurdaki araca ait kabul edilir. Sumo rakibi temasla itilebilir. Devre dosyası zeminleri, özel zemin türlerini ve rakip konumunu da saklar.

## Robot kontrol ayarları

Çizgi izleme örneği PD düzeltmesi ve son görülen çizgi yönünde arama kullanır. Skecin başındaki `baseSpeed`, `kp`, `kd` ve `searchSpeed` değerlerini düzenleyebilirsiniz.

Sumo örneği sınırda geri çekilme, dönme ve yeniden hedef arama aşamalarını kullanır. Hız ve süreler `attackSpeed`, `scanSpeed`, `reverseSpeed`, `turnSpeed`, `escapeMs` ve `turnMs` ile ayarlanır.

`node tests/robot-benchmark.cjs` ile 60 saniyelik simülasyon testleri çalıştırılabilir. Son testte çizgiye 12 birim yakınlık oranı %93,5 ve sumo merkezinin ring sınırı dışında kaldığı süre %0 ölçüldü. Sonuçlar simülasyon modeline özgüdür.

## Robot kod asistanı

Kod asistanı çevrimdışı açıklama, sınırlı yorumlayıcı kontrolü ve bilinen robot parametreleri için yerel öneriler sunar. Önerilen kod önizlenir, kullanıcı onayıyla uygulanır ve geri alınabilir.

OpenAI modu için Node.js 18 veya üstü ile OPENAI_API_KEY ortam değişkenini yerel sunucu sürecine tanımlayın. İsteğe bağlı OPENAI_MODEL model adını belirler. Ardından `node server.js` komutunu çalıştırıp `http://127.0.0.1:8765` adresini açın. Anahtar tarayıcıya gönderilmez. OpenAI modunu seçip soru gönderdiğinizde mevcut sketch ve bileşen/bağlantı özeti API’ye iletilir. API kullanımı hesabınızda ücret doğurabilir.

OpenAI bağlantısı Responses API ve [Structured Outputs](https://developers.openai.com/api/docs/guides/structured-outputs) kullanır. Yerel yorumlayıcı kontrolü gerçek Arduino derlemesinin yerine geçmez.

Asistan testleri için `node tests/assistant.cjs` çalıştırın. Test, dış API yerine örnek yanıt kullanır.

## GitHub Pages

Statik sürüm GitHub Pages üzerinde çalışır. Kod editörü, devre ve parkur simülasyonu ile yerel öneriler kullanılabilir. OpenAI modu için sunucu gerekir ve Pages üzerinde etkinleşmez. Yerel çalıştırma yönergeleri yukarıdadır.

## Yazı tipi

Arayüz [Nunito](https://github.com/googlefonts/nunito) kullanır. Latin ve Latin Extended dosyaları projede barındırılır. Lisans [SIL OFL 1.1](fonts/OFL-Nunito.txt) dosyasındadır. Kod editörü eş aralıklı yazı tipini korur.
