# Türkçe başlangıç

Node.js 22 veya üzerini kur. Depo dizininde aşağıdaki komutları çalıştır.

```sh
node scripts/init.mjs ../sahne forest
cd ../sahne
npm ci
npx playwright install chromium
node render.mjs still
node render.mjs check examples/city.json
```

İlk görsel out/scene/still.png içine yazılır. Şehir için beş önizleme out/city dizinine kaydedilir. scene.json dosyasındaki seed değeri aynı kaldığında aynı ayarlarla aynı yerleşim üretilir. Kamera hareketini ve ışığı [sahne ayarlarından](../references/scene.md) düzenle.

- forest orman yolunu, road kırsal yolu, city şehir caddesini, valley yolsuz araziyi üretir.
- room için [üç modeli indir](../README.md#reading-corner-with-real-models). studio kendi modellerini yerleştirmek için boş bir zemindir.
- FFmpeg kuruluysa `node render.mjs video` sessiz MP4 üretir. `node render.mjs frames scene.json 30 59` sadece belirtilen kareleri yeniler.
- Trafik eğitiminde örnek yol ve çizgi ölçülerini doğrudan kullanma. İlgili proje için resmî standartları kontrol et.
