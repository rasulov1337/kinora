# Kinora

[English](README.md) · [Русский](README.ru.md) · **Türkçe**

Kinora, soy ağacınızı oluşturup tarayıcınızda saklayabileceğiniz bir uygulamadır. Tek bir adla başlayın, kuşaklar arasındaki akrabalık bağlarını kurun. Aileniz hakkında yeni bilgiler edindikçe fotoğraflar, yerler ve aile hikâyeleri ekleyin.

Türkçe arayüz için **Tree options → Language → Türkçe** yolunu izleyin. Dili daha sonra **Ağaç ayarları → Dil** bölümünden değiştirebilirsiniz. Kinora seçiminizi bu tarayıcıda hatırlar. Bu kılavuzdaki düğme adları İngilizcedir.

[Hızlı başlangıç](#hızlı-başlangıç) · [Örnek aileyi keşfedin](#örnek-aileyi-keşfedin) · [Yedekleme ve paylaşım](#yedekleme-ve-paylaşım) · [GitHub Pages](#github-pages-ile-yayımlama)

![Kinora’da Bennett ailesinin üç kuşaktan dokuz üyesi ve soy ağacının yanında arama yapılabilen kişi listesi](.github/assets/kinora.png)

## Hızlı başlangıç

[Node.js 24](https://nodejs.org/) ve npm kuruluysa deponun kök dizininde şu komutları çalıştırın.

```sh
npm ci
npm run dev
```

Vite’ın terminalde gösterdiği yerel adresi tarayıcınızda açın. İlk açılışta örnek bir soy ağacı göreceksiniz. Kinora’yı kullanmak için hesap açmanız veya veritabanı sunucusu kurmanız gerekmez. Bağımlılıkları kurduktan sonra yerel sunucuyu internet bağlantısı olmadan çalıştırabilirsiniz.

## Kurulum ve çevrimdışı kullanım

Kinora’yı HTTPS üzerinden açın ve ilk ziyarette uygulama dosyalarının indirilmesini bekleyin. Chrome veya Edge menüsünden **Kinora’yı yükle** seçeneğini seçin. iPhone veya iPad’de Safari’nin **Paylaş → Ana Ekrana Ekle** menüsünü kullanın.

Dosyalar önbelleğe alındıktan sonra Kinora’yı çevrimdışı açabilir, profilleri düzenleyebilir, haritayı inceleyebilir ve soy ağacınızı dışa aktarabilirsiniz. Site verilerini silmeden veya cihaz değiştirmeden önce yedek alın. Yerel olarak denemek için sırasıyla `npm run build` ve `npx vite preview` komutlarını çalıştırıp localhost adresini açın.

## Örnek aileyi keşfedin

Emma Bennett ile Ava Carter arasında nasıl bir akrabalık var? **Emma Bennett** kartını açıp **Show bloodline** seçeneğine tıklayın. Ava’nın adının altında Emma’nın kuzeni olduğunu göreceksiniz. İki dalı da yukarı doğru izlediğinizde ortak büyükanne ve büyükbabaları Eleanor ile Arthur’a ulaşırsınız.

- Emma’nın anne babasını, büyükanne ve büyükbabalarını görmek için **Ancestors** seçeneğini kullanın. Bir kişinin soyundan gelenleri görmek için **Descendants** seçeneğine geçin.
- Başka birinin akrabalarını görmek için kişi listesinden o kişiyi seçin. **Exit view** ile soy ağacının tamamına dönebilirsiniz.
- İki kişi arasındaki akrabalık bağını adım adım izlemek için **Relationships** bölümünü açın. Kinora, akrabalığı kaydettiğiniz ebeveyn bağlantılarına göre belirler.

## Kendi soy ağacınızı oluşturun

Örnek aileyi silmek için **Tree options → Clear tree** seçeneğini kullanın. Daha önce Kinora’dan dışa aktardığınız bir dosyayı yüklemek için **Tree options → Import tree** (`.json`, `.kinora`, `.bloodline`) seçeneğini kullanın.

1. **Bir kişi ekleyin.** Ad, soyadı veya lakaptan biri yeterlidir. Doğum tarihi kesin olarak bilinmiyorsa yılı, tahmini yılı veya bir yıl aralığını girebilirsiniz. HEIC ve HEIF dâhil çeşitli biçimlerdeki grup fotoğraflarından bir kişinin portresini kırpabilirsiniz.
2. **Ebeveynleri bağlayın.** Kayıtlı kişiler arasında arama yapın veya soyadına göre sunulan önerilerden birini seçin. Kinora aynı kuşaktaki kişileri aynı satıra yerleştirir ve kardeşleri doğum tarihine göre sıralar. Bir kartı düzenlemek için karta tıklayın.
3. **Aile geçmişini kaydedin.** **Life and heritage** bölümüne kişinin mensup olduğu tuhumu (klan), yaşadığı yerleri, anıları ve bilgi kaynaklarını ekleyin. Kişi listesinde ada, soyadına, evlilik öncesi soyadına veya tuhuma göre arama yapabilirsiniz.
4. **Tarihleri ve yerleri keşfedin.** **Calendar** bölümünde doğum ve anma günlerini görebilirsiniz. **Map** bölümünde kişilerin doğdukları, yaşadıkları ve vefat ettikleri yerler gösterilir.

## Yedekleme ve paylaşım

**Tarayıcı verilerini temizlemeden veya başka bir cihaza geçmeden önce şifreli bir yedek alın.** Kinora güncel soy ağacını tarayıcının yerel depolama alanında, önceki 20 sürüme kadar olan geçmişi ise IndexedDB’de saklar. Her iki alan da kullandığınız tarayıcı profiline ve sitenin kaynağına (protokol, alan adı ve bağlantı noktası) bağlıdır. Yerel geçmiş şifrelenmez. Tarayıcı verilerini temizlerseniz güncel soy ağacıyla birlikte geçmişi de kaybedebilirsiniz.

| Amaç | **Tree options** menüsündeki seçenek | Sonuç |
| --- | --- | --- |
| Geri yüklenebilir bir yedek almak | **Backups → Download encrypted backup** | Soy ağacının tamamını içeren, parola korumalı bir `.kinora` dosyası |
| Düzenlenebilir kayıtları taşımak | **Export tree → JSON** | Geçerli görünümdeki profiller, fotoğraflar ve bağlantılar, şifrelenmemiş olarak |
| Soy ağacını yazdırmak | **Export tree → PDF** | Geçerli görünümün tek sayfalık şeması |
| Görsel paylaşmak | **Export tree → PNG** | Geçerli görünümün yüksek çözünürlüklü şeması |
| Yalnızca yapıyı paylaşmak | Önce **Privacy mode**, ardından **Export tree** | Kişisel bilgiler olmadan numaralandırılmış kişiler ve aralarındaki bağlantılar |

Soy ağacının tamamını JSON olarak dışa aktarmak için önce tüm ağacın göründüğü ekrana dönün ve gizlilik modunu kapatın. Şifreli bir dosyayı geri yüklemek için **Backups → Restore an encrypted file** seçeneğini açıp dosyanın parolasını girin. Eski `.bloodline` yedekleri de desteklenir.

## Geliştirme

Kinora, TypeScript, React, [React Flow](https://reactflow.dev/) ve Vite kullanır. Ekrandaki soy ağacı ile dışa aktarılan görseller aynı [yerleşim motorunu](src/features/tree/layout/layout.mts) kullanır.

```sh
npm run check
npx playwright install chromium
npm run test:e2e
```

`npm run check` komutu ESLint ve Prettier denetimlerini, birim testlerini ve TypeScript’in katı tür denetimini çalıştırır, ardından uygulamayı üretim için derler. Kodu biçimlendirmek için `npm run format` komutunu kullanın. Her Playwright sürümü için Chromium’u bir kez kurun. Tarayıcı testleri son derlemeyi `/kinora/` yolunda ayrı bir önizleme sunucusunda açar ve örnek verilerle masaüstü ve telefon görünümlerini yalıtılmış tarayıcı oturumlarında denetler. macOS veya Linux’ta kurulu olan Chrome’u kullanmak için `PLAYWRIGHT_CHANNEL=chrome npm run test:e2e` komutunu çalıştırın.

Veri akışı ve proje yapısı için [mimari belgesine](docs/ARCHITECTURE.md) bakın. Derlemeyi kendiniz önizlemek için `npm exec -- vite preview` komutunu çalıştırın.

Vite, yayıma hazır siteyi `dist/` dizinine yazar. Siteyi HTTP üzerinden alan adının kökünde veya depoya ait bir alt yolda sunabilirsiniz.

### GitHub Pages ile yayımlama

1. GitHub deposunda **Settings → Pages → Build and deployment → Source** bölümüne gidip **GitHub Actions** seçeneğini seçin.
2. [Pages iş akışı](.github/workflows/pages.yml), `package-lock.json` ve `public/` dizini dâhil olmak üzere projeyi `main` dalına gönderin. İş akışını elle başlatmak için **Actions → Publish Kinora to GitHub Pages → Run workflow** yolunu izleyin.
3. Dağıtım adımında gösterilen site adresini açın.

Çekme isteklerinde ve `main` dalına gönderilen değişikliklerde tarayıcı testleri de dâhil olmak üzere aynı denetimler çalışır. Yalnızca `main` dalındaki başarılı çalıştırmalar `dist/` içeriğini yayımlayabilir. Ziyaretçiler ilk açılışta örnek aileyi görür. Kişisel fotoğraflarınızı ve dışa aktardığınız dosyaları depoya veya `public/` dizinine eklemeyin.

### Harita verileri

Haritadaki sınırlar [World Atlas](https://github.com/topojson/world-atlas) projesinden alınır. Şehir aramasında `all-the-cities` paketi aracılığıyla [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) lisanslı [GeoNames](https://www.geonames.org/) verileri kullanılır. Seçilen şehirleri ve yuvarlanmış koordinatları içeren `public/data/cities.json` dosyasını yeniden oluşturmak için `node scripts/generate-cities.cjs` komutunu çalıştırın.

## Lisans

Kinora’nın kaynak kodu [MIT Lisansı](LICENSE) kapsamında sunulur. Üçüncü taraf kütüphaneler ve içerikler kendi lisanslarına tabidir.
